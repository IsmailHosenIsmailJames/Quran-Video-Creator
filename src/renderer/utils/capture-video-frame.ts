import { BackgroundClip, VideoTemplateConfig } from '../../shared/types';
import { getMediaUrl } from '../../shared/media-url';
import { ThumbnailConfig } from '../../shared/thumbnail-types';

function isVideoSource(type: string | undefined, source: string): boolean {
  return type === 'video' || /\.(mp4|webm|mov|mkv|m4v)(\?.*)?$/i.test(source);
}

function isCrossOriginHttpUrl(url: string): boolean {
  if (!/^https?:\/\//i.test(url)) return false;
  if (typeof window === 'undefined') return false;
  try {
    const parsed = new URL(url, window.location.href);
    return parsed.origin !== window.location.origin;
  } catch {
    return false;
  }
}

const MAX_CAPTURED_FRAME_DIM = 1920;

function captureFrameFromVideoElement(videoEl: HTMLVideoElement): string | null {
  if (!videoEl.videoWidth || !videoEl.videoHeight) return null;
  const srcW = videoEl.videoWidth;
  const srcH = videoEl.videoHeight;
  const scale = Math.min(1, MAX_CAPTURED_FRAME_DIM / Math.max(srcW, srcH));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(srcW * scale));
  canvas.height = Math.max(1, Math.round(srcH * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);
  const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
  if (!dataUrl || dataUrl === 'data:,' || dataUrl.length < 100) return null;
  return dataUrl;
}

function captureFrameFromVideoUrl(
  url: string,
  targetTimeSec: number,
  options?: { wrapLoop?: boolean; timeoutMs?: number }
): Promise<{ dataUrl: string | null; error?: string }> {
  return new Promise((resolve) => {
    const video = document.createElement('video');
    if (isCrossOriginHttpUrl(url)) {
      video.crossOrigin = 'anonymous';
    }
    video.muted = true;
    video.playsInline = true;
    video.preload = 'auto';

    let settled = false;
    let seekIssued = false;
    const finish = (dataUrl: string | null, error?: string) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeoutId);
      video.onloadedmetadata = null;
      video.onseeked = null;
      video.onloadeddata = null;
      video.onerror = null;
      video.onstalled = null;
      video.onabort = null;
      video.removeAttribute('src');
      try {
        video.load();
      } catch {
        // Ignore cleanup errors
      }
      resolve({ dataUrl, error });
    };

    const timeoutId = setTimeout(
      () => finish(null, 'Timed out waiting for video frame to decode.'),
      options?.timeoutMs ?? 10000
    );

    const tryCapture = () => {
      try {
        const dataUrl = captureFrameFromVideoElement(video);
        if (dataUrl) finish(dataUrl);
        else finish(null, 'Decoded video frame was empty or tainted.');
      } catch (err: any) {
        finish(null, err?.message || 'Canvas security error while reading video frame.');
      }
    };

    video.onloadedmetadata = () => {
      const rawDuration = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 1;
      const safeEnd = Math.max(0, rawDuration - 0.12);
      let desired = Math.max(0, targetTimeSec);
      if (options?.wrapLoop && rawDuration > 0.25) {
        desired = desired % rawDuration;
      }
      const clampedTime = Math.max(0, Math.min(safeEnd, desired));
      if (Math.abs(video.currentTime - clampedTime) < 0.05 && video.readyState >= 2) {
        tryCapture();
        return;
      }
      seekIssued = true;
      try {
        video.currentTime = clampedTime;
      } catch (err: any) {
        finish(null, err?.message || 'Could not seek video to playhead position.');
      }
    };

    video.onseeked = () => {
      if (video.readyState >= 2) {
        tryCapture();
      }
    };

    video.onloadeddata = () => {
      if (!seekIssued && targetTimeSec <= 0.05) {
        tryCapture();
      }
    };

    video.onerror = () => finish(null, 'Failed to load video source for frame capture.');
    video.onabort = () => finish(null, 'Video frame capture was aborted.');
    video.onstalled = () => {
      // Only fail if stalled before metadata/frame ready and close to timeout; let timeout guard long stalls
    };
    video.src = url;
  });
}

function resolveActiveBackgroundAtFrame(
  config: VideoTemplateConfig,
  currentFrame: number,
  totalDurationInFrames: number
): { kind: 'video' | 'preset' | 'image'; source: string; seekSec: number; wrapLoop?: boolean } | null {
  const fps = config.fps || 30;
  const isIntroActive = Boolean(
    config.enableIntroVideo &&
      (config.introMode === 'custom-video' ? config.introVideoPath : true) &&
      !(Boolean(config.skipIntroForShorts) && config.aspectRatio === '9:16')
  );
  const introFrames = isIntroActive
    ? Math.max(1, Math.round((config.introVideoDurationSeconds || 4) * fps))
    : 0;

  const isTitleCardActive = Boolean(
    config.enableSurahTitleCard &&
      !(Boolean(config.skipTitleCardForShorts) && config.aspectRatio === '9:16')
  );
  const titleCardFrames = isTitleCardActive
    ? Math.max(1, Math.round((config.titleCardDurationSeconds || 3.5) * fps))
    : 0;

  const isOutroActive = Boolean(
    config.enableOutroVideo &&
      (config.outroMode === 'custom-video' ? config.outroVideoPath : true) &&
      !(Boolean(config.skipOutroForShorts) && config.aspectRatio === '9:16')
  );
  const outroFrames = isOutroActive
    ? Math.max(1, Math.round((config.outroVideoDurationSeconds || 4.5) * fps))
    : 0;

  const preScriptureFrames = introFrames + titleCardFrames;
  const recitationFrames = Math.max(1, totalDurationInFrames - preScriptureFrames - outroFrames);
  const localFrame = Math.max(0, Math.min(recitationFrames - 1, currentFrame - preScriptureFrames));

  if (config.useRecitationVideoAsBackground && config.recitationVideoPath) {
    return {
      kind: 'video',
      source: config.recitationVideoPath,
      seekSec: localFrame / fps,
    };
  }

  const clips: BackgroundClip[] = config.backgroundClips || [];
  if (clips.length === 0) {
    if (!config.backgroundPath) return null;
    if (isVideoSource(config.backgroundType, config.backgroundPath)) {
      return { kind: 'video', source: config.backgroundPath, seekSec: localFrame / fps };
    }
    return {
      kind: config.backgroundType === 'preset' ? 'preset' : 'image',
      source: config.backgroundPath,
      seekSec: 0,
    };
  }

  const totalWeight = clips.reduce(
    (sum, c) =>
      sum + (c.percentage !== undefined && c.percentage > 0 ? c.percentage : (c.durationRatio || 1) * 100),
    0
  );
  const validWeight = totalWeight > 0 ? totalWeight : clips.length;
  const targetRatio = localFrame / recitationFrames;

  let acc = 0;
  let chosenClip = clips[0];
  let clipStartRatio = 0;
  let clipSpanRatio = 1;

  for (let i = 0; i < clips.length; i++) {
    const c = clips[i];
    const w =
      c.percentage !== undefined && c.percentage > 0 ? c.percentage : (c.durationRatio || 1) * 100;
    const frac = w / validWeight;
    const endRatio = i === clips.length - 1 ? 1 : acc + frac;
    if (targetRatio <= endRatio || i === clips.length - 1) {
      chosenClip = c;
      clipStartRatio = acc;
      clipSpanRatio = Math.max(0.001, endRatio - acc);
      break;
    }
    acc = endRatio;
  }

  if (isVideoSource(chosenClip.type, chosenClip.source)) {
    const withinRatio = Math.max(0, Math.min(1, (targetRatio - clipStartRatio) / clipSpanRatio));
    const slotDurationSec = (clipSpanRatio * recitationFrames) / fps;
    const speed = chosenClip.speed && chosenClip.speed > 0 ? chosenClip.speed : 1;
    const seekSec = (chosenClip.trimStartSeconds || 0) + withinRatio * slotDurationSec * speed;
    return {
      kind: 'video',
      source: chosenClip.source,
      seekSec,
      wrapLoop: chosenClip.loopVideo !== false,
    };
  }

  return {
    kind: chosenClip.type === 'preset' ? 'preset' : 'image',
    source: chosenClip.source,
    seekSec: 0,
  };
}

export interface CaptureFrameResult {
  patch: Partial<ThumbnailConfig> | null;
  error?: string;
}

/**
 * Captures the current video frame (preferring the active Remotion player video element or
 * offscreen decode at the timeline playhead) with explicit status/error reporting.
 */
export async function captureBackgroundFrameWithStatus(
  config: VideoTemplateConfig,
  currentFrame: number,
  totalDurationInFrames: number
): Promise<CaptureFrameResult> {
  // 1. Prefer mounted Remotion player video element if ready
  const liveVideoEl =
    document.querySelector('.remotion-player-video') ||
    document.querySelector('[data-remotion-player] video') ||
    Array.from(document.querySelectorAll('video')).find((v) => v.readyState >= 2 && v.videoWidth > 0);
  if (liveVideoEl instanceof HTMLVideoElement && liveVideoEl.videoWidth > 0 && liveVideoEl.readyState >= 2) {
    try {
      const dataUrl = captureFrameFromVideoElement(liveVideoEl);
      if (dataUrl) {
        return { patch: { bgType: 'captured-frame', bgCapturedDataUrl: dataUrl } };
      }
    } catch {
      // fall through to offscreen resolution
    }
  }

  // 2. Resolve active background at current playhead frame
  const activeBg = resolveActiveBackgroundAtFrame(config, currentFrame, totalDurationInFrames);
  if (!activeBg) {
    return {
      patch: null,
      error: 'No active video or background image found in the current timeline.',
    };
  }

  if (activeBg.kind === 'video') {
    const mediaUrl = getMediaUrl(activeBg.source);
    const result = await captureFrameFromVideoUrl(mediaUrl, activeBg.seekSec, {
      wrapLoop: activeBg.wrapLoop,
    });
    if (result.dataUrl) {
      return { patch: { bgType: 'captured-frame', bgCapturedDataUrl: result.dataUrl } };
    }
    return {
      patch: null,
      error: result.error || 'Could not decode video frame at playhead.',
    };
  }

  if (activeBg.kind === 'preset') {
    return { patch: { bgType: 'preset', bgPresetUrl: activeBg.source } };
  }

  return { patch: { bgType: 'custom', bgCustomUrl: activeBg.source } };
}

/**
 * Captures the current video frame (from live DOM or offscreen video at playhead)
 * or falls back to the active background image/preset for Thumbnail Studio.
 */
export async function captureBackgroundFrameForThumbnail(
  config: VideoTemplateConfig,
  currentFrame: number,
  totalDurationInFrames: number
): Promise<Partial<ThumbnailConfig> | null> {
  const res = await captureBackgroundFrameWithStatus(config, currentFrame, totalDurationInFrames);
  return res.patch;
}

export interface SampledVideoFrame {
  timeSec: number;
  dataUrl: string;
  lumaScore: number;
}

/**
 * Samples evenly spaced frames across the active background video so the user can pick the best
 * non-black, high-clarity shot for the thumbnail background with one click.
 */
export async function sampleVideoFramesForPicker(
  config: VideoTemplateConfig,
  totalDurationInFrames: number,
  count: number = 6
): Promise<{ frames: SampledVideoFrame[]; error?: string }> {
  const fps = config.fps || 30;
  const totalSec = Math.max(1, totalDurationInFrames / fps);
  const safeCount = Math.max(2, Math.min(8, count));
  const frames: SampledVideoFrame[] = [];

  for (let i = 0; i < safeCount; i++) {
    const frac = (i + 0.5) / safeCount;
    const frameIdx = Math.round(frac * Math.max(1, totalDurationInFrames - 1));
    const activeBg = resolveActiveBackgroundAtFrame(config, frameIdx, totalDurationInFrames);
    if (!activeBg || activeBg.kind !== 'video') continue;
    const mediaUrl = getMediaUrl(activeBg.source);
    const res = await captureFrameFromVideoUrl(mediaUrl, activeBg.seekSec, {
      wrapLoop: activeBg.wrapLoop,
      timeoutMs: 8000,
    });
    if (res.dataUrl) {
      frames.push({
        timeSec: Math.round(frac * totalSec),
        dataUrl: res.dataUrl,
        lumaScore: 1,
      });
    }
  }

  if (frames.length === 0) {
    return { frames: [], error: 'No video frames could be sampled from the active background.' };
  }
  return { frames };
}
