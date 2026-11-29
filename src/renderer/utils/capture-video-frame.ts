import { BackgroundClip, VideoTemplateConfig } from '../../shared/types';
import { getMediaUrl } from '../../shared/media-url';
import { ThumbnailConfig } from '../../shared/thumbnail-types';

function isVideoSource(type: string | undefined, source: string): boolean {
  return type === 'video' || /\.(mp4|webm|mov|mkv|m4v)(\?.*)?$/i.test(source);
}

function captureFrameFromVideoElement(videoEl: HTMLVideoElement): string | null {
  if (!videoEl.videoWidth || !videoEl.videoHeight) return null;
  const canvas = document.createElement('canvas');
  canvas.width = videoEl.videoWidth;
  canvas.height = videoEl.videoHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/png');
}

function captureFrameFromVideoUrl(url: string, targetTimeSec: number): Promise<string | null> {
  return new Promise((resolve) => {
    const video = document.createElement('video');
    video.crossOrigin = 'anonymous';
    video.muted = true;
    video.playsInline = true;
    video.preload = 'auto';

    let settled = false;
    const finish = (result: string | null) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeoutId);
      video.removeAttribute('src');
      video.load();
      resolve(result);
    };

    const timeoutId = setTimeout(() => finish(null), 8000);

    video.onloadedmetadata = () => {
      const duration = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 1;
      const clampedTime = Math.max(0, Math.min(Math.max(0, duration - 0.05), targetTimeSec));
      if (Math.abs(video.currentTime - clampedTime) < 0.05) {
        // Already at target frame; wait for first frame readiness
        if (video.readyState >= 2) {
          try {
            finish(captureFrameFromVideoElement(video));
          } catch {
            finish(null);
          }
          return;
        }
      }
      video.currentTime = clampedTime;
    };

    video.onseeked = () => {
      try {
        finish(captureFrameFromVideoElement(video));
      } catch {
        finish(null);
      }
    };

    video.onloadeddata = () => {
      if (targetTimeSec <= 0.05) {
        try {
          finish(captureFrameFromVideoElement(video));
        } catch {
          finish(null);
        }
      }
    };

    video.onerror = () => finish(null);
    video.src = url;
  });
}

function resolveActiveBackgroundAtFrame(
  config: VideoTemplateConfig,
  currentFrame: number,
  totalDurationInFrames: number
): { kind: 'video' | 'preset' | 'image'; source: string; seekSec: number } | null {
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
    return { kind: 'video', source: chosenClip.source, seekSec };
  }

  return {
    kind: chosenClip.type === 'preset' ? 'preset' : 'image',
    source: chosenClip.source,
    seekSec: 0,
  };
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
  // 1. Try mounted video element first if available
  const liveVideoEl =
    document.querySelector('video') || document.querySelector('.remotion-player-video');
  if (liveVideoEl instanceof HTMLVideoElement && liveVideoEl.videoWidth > 0) {
    try {
      const dataUrl = captureFrameFromVideoElement(liveVideoEl);
      if (dataUrl) {
        return { bgType: 'captured-frame', bgCapturedDataUrl: dataUrl };
      }
    } catch {
      // fall through to offscreen resolution
    }
  }

  // 2. Resolve active background at current playhead frame
  const activeBg = resolveActiveBackgroundAtFrame(config, currentFrame, totalDurationInFrames);
  if (!activeBg) return null;

  if (activeBg.kind === 'video') {
    const mediaUrl = getMediaUrl(activeBg.source);
    const dataUrl = await captureFrameFromVideoUrl(mediaUrl, activeBg.seekSec);
    if (dataUrl) {
      return { bgType: 'captured-frame', bgCapturedDataUrl: dataUrl };
    }
    return null;
  }

  if (activeBg.kind === 'preset') {
    return { bgType: 'preset', bgPresetUrl: activeBg.source };
  }

  return { bgType: 'custom', bgCustomUrl: activeBg.source };
}
