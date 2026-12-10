import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { execFile } from 'child_process';
import {
  BackgroundClip,
  ColorGradePresetId,
  HardwareEncoderInfo,
  TransitionType,
  VideoTemplateConfig,
} from '../../shared/types';
import {
  buildPostGradeTintAndOverlayFilter,
  getColorGradePreset,
  resolveVideoClipPlayback,
} from '../../shared/visual-effects-utils';
import { hwAccelService } from './hw-accel-service';

let electronApp: any = null;
try {
  electronApp = require('electron').app;
} catch {
  electronApp = null;
}

const MAX_PROXY_CACHE_BYTES = 2 * 1024 * 1024 * 1024; // 2 GB LRU cap
const VIDEO_EXT_RE = /\.(mp4|webm|mov|mkv|m4v)(\?.*)?$/i;
const IMAGE_EXT_RE = /\.(png|jpe?g|webp|bmp|gif|tiff?)(\?.*)?$/i;

export interface ComputedClipSequence {
  clip: BackgroundClip;
  index: number;
  startFrame: number; // Scripture-relative start frame
  rawDurationFrames: number; // Non-overlapping slot length
  durationFrames: number; // Extended duration including transition overlap
  isVideo: boolean;
  isLoop: boolean;
  effectivePlaybackRate: number;
  transition: TransitionType;
  transitionDurationFrames: number;
  trimStartSeconds: number;
  trimEndSeconds?: number;
}

export interface BackgroundProxyEntry {
  cacheKey: string;
  sourcePath: string;
  proxyPath: string;
  durationSeconds: number;
  frameCount: number;
  width: number;
  height: number;
  fps: number;
  isImageProxy: boolean;
  fromCache: boolean;
}

export interface ProxyPreparationStats {
  uniqueSources: number;
  totalClips: number;
  cacheHits: number;
  newlyEncoded: number;
  deduplicatedReuses: number;
}

export interface HybridEligibilityResult {
  eligible: boolean;
  mode: 'recitation-video' | 'single-loop' | 'multi-clip' | 'none';
  reason?: string;
}

export interface ChunkBackgroundSpec {
  inputArgs: string[];
  filterPrefix: string;
  bgOutputLabel: string;
  foregroundInputIndex: number;
}

export interface SourceColorInfo {
  inColorMatrix: 'bt709' | 'bt601' | 'bt2020' | 'auto';
  inRange: 'pc' | 'auto';
  isHdr: boolean;
}

function execFileAsync(
  file: string,
  args: string[],
  timeoutMs = 120000
): Promise<{ ok: boolean; stdout: string; stderr: string }> {
  return new Promise((resolve) => {
    try {
      execFile(
        file,
        args,
        { timeout: timeoutMs, maxBuffer: 10 * 1024 * 1024, windowsHide: true },
        (err, stdout, stderr) => {
          resolve({
            ok: !err,
            stdout: String(stdout || ''),
            stderr: String(stderr || ''),
          });
        }
      );
    } catch (e: any) {
      resolve({ ok: false, stdout: '', stderr: e?.message || 'exec error' });
    }
  });
}

function isRemoteUrl(src: string): boolean {
  return /^(https?|data|blob):/i.test(src);
}

function mapTransitionToXfade(transition: TransitionType): string {
  switch (transition) {
    case 'dip-black':
      return 'fadeblack';
    case 'slide-left':
      return 'slideleft';
    case 'blur-fade':
      return 'dissolve';
    case 'zoom-fade':
    case 'crossfade':
    default:
      return 'fade';
  }
}

class BackgroundMediaOptimizer {
  private tonemapSupportCache = new Map<string, boolean>();

  public async supportsTonemapFilters(ffmpegPath: string): Promise<boolean> {
    if (this.tonemapSupportCache.has(ffmpegPath)) {
      return this.tonemapSupportCache.get(ffmpegPath)!;
    }
    const res = await execFileAsync(ffmpegPath, ['-hide_banner', '-filters'], 5000);
    const supported =
      res.ok && res.stdout.includes('zscale') && res.stdout.includes('tonemap');
    this.tonemapSupportCache.set(ffmpegPath, supported);
    return supported;
  }

  public async probeSourceColorInfo(
    ffmpegPath: string,
    filePath: string
  ): Promise<SourceColorInfo> {
    const ffprobePath = path.join(
      path.dirname(ffmpegPath),
      process.platform === 'win32' ? 'ffprobe.exe' : 'ffprobe'
    );
    const probeBin = fs.existsSync(ffprobePath) ? ffprobePath : 'ffprobe';
    const res = await execFileAsync(
      probeBin,
      [
        '-v',
        'error',
        '-select_streams',
        'v:0',
        '-show_entries',
        'stream=width,height,color_space,color_transfer,color_range',
        '-of',
        'json',
        filePath,
      ],
      10000
    );

    let inColorMatrix: SourceColorInfo['inColorMatrix'] = 'auto';
    let inRange: SourceColorInfo['inRange'] = 'auto';
    let isHdr = false;

    if (res.ok) {
      try {
        const parsed = JSON.parse(res.stdout);
        const s = parsed?.streams?.[0];
        if (s) {
          const width = Number(s.width || 0);
          const height = Number(s.height || 0);
          const cs = String(s.color_space || '').toLowerCase();
          const trc = String(s.color_transfer || '').toLowerCase();
          const rng = String(s.color_range || '').toLowerCase();

          if (cs === 'bt709') {
            inColorMatrix = 'bt709';
          } else if (cs === 'bt470bg' || cs === 'smpte170m' || cs === 'fcc') {
            inColorMatrix = 'bt601';
          } else if (cs === 'bt2020nc' || cs === 'bt2020c') {
            inColorMatrix = 'bt2020';
          } else if (width >= 1280 || height >= 720) {
            // Untagged HD videos default to BT.709 in Chromium/Electron LivePreview
            inColorMatrix = 'bt709';
          }

          if (rng === 'pc' || rng === 'jpeg') {
            inRange = 'pc';
          }

          isHdr = trc === 'smpte2084' || trc === 'arib-std-b67';
        }
      } catch {
        // Use safe defaults
      }
    }

    return { inColorMatrix, inRange, isHdr };
  }

  public getProxyCacheDir(): string {
    const base = electronApp
      ? path.join(electronApp.getPath('userData'), 'render_cache', 'bg_proxies')
      : path.join(process.cwd(), '.cache', 'render_cache', 'bg_proxies');

    if (!fs.existsSync(base)) {
      fs.mkdirSync(base, { recursive: true });
    }
    return base;
  }

  public pruneCacheIfNeeded(maxBytes = MAX_PROXY_CACHE_BYTES): void {
    try {
      const cacheDir = this.getProxyCacheDir();
      if (!fs.existsSync(cacheDir)) return;

      const entries = fs
        .readdirSync(cacheDir)
        .filter((f) => f.endsWith('.mp4'))
        .map((f) => {
          const full = path.join(cacheDir, f);
          const stat = fs.statSync(full);
          return {
            mp4: full,
            meta: full.replace(/\.mp4$/, '.json'),
            size: stat.size,
            atimeMs: Math.max(stat.atimeMs, stat.mtimeMs),
          };
        })
        .sort((a, b) => a.atimeMs - b.atimeMs);

      let totalSize = entries.reduce((sum, e) => sum + e.size, 0);
      for (const entry of entries) {
        if (totalSize <= maxBytes) break;
        try {
          fs.unlinkSync(entry.mp4);
          if (fs.existsSync(entry.meta)) fs.unlinkSync(entry.meta);
          totalSize -= entry.size;
        } catch {
          // Ignore file removal error
        }
      }
    } catch {
      // Ignore cache pruning errors
    }
  }

  public getTargetDimensions(config: VideoTemplateConfig): { width: number; height: number } {
    let width = 1920;
    let height = 1080;

    if (config.aspectRatio === '9:16') {
      width = 1080;
      height = 1920;
    } else if (config.aspectRatio === '1:1') {
      width = 1080;
      height = 1080;
    }

    if (config.resolution === '4k') {
      width = Math.round(width * 2);
      height = Math.round(height * 2);
    } else if (config.resolution === '720p') {
      width = Math.round(width * (720 / 1080));
      height = Math.round(height * (720 / 1080));
    }

    return { width, height };
  }

  public computeClipSequences(
    clips: BackgroundClip[],
    scriptureDurationInFrames: number,
    fps: number
  ): ComputedClipSequence[] {
    if (!clips || clips.length === 0 || scriptureDurationInFrames <= 0) return [];

    const totalWeight = clips.reduce(
      (sum, c) =>
        sum +
        (c.percentage !== undefined && c.percentage > 0
          ? c.percentage
          : (c.durationRatio || 1.0) * 100),
      0
    );
    const validTotalWeight = totalWeight > 0 ? totalWeight : clips.length;

    let accumulatedWeight = 0;
    const items: ComputedClipSequence[] = [];

    clips.forEach((clip, index) => {
      const isLast = index === clips.length - 1;
      const weight =
        clip.percentage !== undefined && clip.percentage > 0
          ? clip.percentage
          : clip.durationRatio && clip.durationRatio > 0
          ? clip.durationRatio * 100
          : 100 / clips.length;

      const startFrame = Math.min(
        scriptureDurationInFrames - 1,
        Math.round((accumulatedWeight / validTotalWeight) * scriptureDurationInFrames)
      );

      accumulatedWeight += weight;

      const endFrame = isLast
        ? scriptureDurationInFrames
        : Math.min(
            scriptureDurationInFrames,
            Math.round((accumulatedWeight / validTotalWeight) * scriptureDurationInFrames)
          );

      const rawDuration = Math.max(1, endFrame - startFrame);

      if (startFrame < scriptureDurationInFrames && rawDuration > 0) {
        const maxTransitionAllowed = Math.max(0, Math.floor(rawDuration / 2));
        const transFrames = Math.min(maxTransitionAllowed, clip.transitionDurationFrames || 24);
        const extendedDuration = isLast ? rawDuration : rawDuration + transFrames;
        const finalDuration = Math.max(
          1,
          Math.min(scriptureDurationInFrames - startFrame, extendedDuration)
        );

        const isVideo = clip.type === 'video' || VIDEO_EXT_RE.test(clip.source);
        const slotDurationSeconds = Math.max(0.1, finalDuration / fps);
        const trimStart = clip.trimStartSeconds || 0;

        let isLoop = false;
        let effectivePlaybackRate = clip.speed && clip.speed > 0 ? clip.speed : 1.0;

        if (isVideo) {
          const playback = resolveVideoClipPlayback(clip, slotDurationSeconds);
          isLoop = playback.isLoop;
          effectivePlaybackRate = playback.effectivePlaybackRate;
        }

        const transition: TransitionType =
          index === 0 || finalDuration <= 2 ? 'cut' : clip.transition || 'crossfade';

        items.push({
          clip,
          index,
          startFrame,
          rawDurationFrames: rawDuration,
          durationFrames: finalDuration,
          isVideo,
          isLoop,
          effectivePlaybackRate,
          transition,
          transitionDurationFrames: transFrames,
          trimStartSeconds: trimStart,
          trimEndSeconds: clip.trimEndSeconds,
        });
      }
    });

    return items;
  }

  public canUseHybridBackgroundCompositor(
    config: VideoTemplateConfig,
    cleanMediaFilePath: (p?: string | null) => string,
    hwInfo: HardwareEncoderInfo
  ): HybridEligibilityResult {
    if (!hwInfo.supportsHybridCompositor) {
      return { eligible: false, mode: 'none', reason: 'System FFmpeg not found' };
    }

    if (config.useRecitationVideoAsBackground && config.recitationVideoPath) {
      const cleanRec = cleanMediaFilePath(config.recitationVideoPath);
      if (cleanRec && !isRemoteUrl(cleanRec) && fs.existsSync(cleanRec)) {
        return { eligible: true, mode: 'recitation-video' };
      }
      return { eligible: false, mode: 'none', reason: 'Recitation video not local on disk' };
    }

    const activeClips: BackgroundClip[] =
      config.backgroundClips && config.backgroundClips.length > 0
        ? config.backgroundClips
        : config.backgroundPath
        ? [
            {
              id: 'single',
              type: config.backgroundType,
              source: config.backgroundPath,
              name: 'Single Background',
              percentage: 100,
              durationRatio: 1,
              speed: 1,
              loopVideo: config.backgroundType === 'video',
              autoFitSpeed: config.backgroundType !== 'video',
              trimStartSeconds: 0,
              kenBurns: config.kenBurnsEffect,
              transition: 'cut',
              transitionDurationFrames: 0,
            },
          ]
        : [];

    if (activeClips.length === 0) {
      return { eligible: false, mode: 'none', reason: 'No background clips configured' };
    }

    let hasLocalVideo = false;
    for (const clip of activeClips) {
      const clean = cleanMediaFilePath(clip.source);
      if (!clean || isRemoteUrl(clean) || !fs.existsSync(clean)) {
        return {
          eligible: false,
          mode: 'none',
          reason: `Clip "${clip.name}" is remote or missing locally`,
        };
      }
      const isVideo = clip.type === 'video' || VIDEO_EXT_RE.test(clean);
      if (isVideo) {
        hasLocalVideo = true;
      } else if (!IMAGE_EXT_RE.test(clean) && clip.type !== 'image') {
        return { eligible: false, mode: 'none', reason: `Unsupported clip type: ${clip.type}` };
      } else if (clip.kenBurns ?? config.kenBurnsEffect) {
        // If a static image has Ken Burns zoom enabled, let Remotion render it natively
        return {
          eligible: false,
          mode: 'none',
          reason: 'Static image with Ken Burns zoom uses Remotion native renderer',
        };
      }
    }

    if (!hasLocalVideo) {
      return { eligible: false, mode: 'none', reason: 'No video clips in background timeline' };
    }

    if (
      activeClips.length === 1 &&
      (activeClips[0].type === 'video' || VIDEO_EXT_RE.test(activeClips[0].source)) &&
      activeClips[0].loopVideo !== false
    ) {
      return { eligible: true, mode: 'single-loop' };
    }

    return { eligible: true, mode: 'multi-clip' };
  }

  private buildRgbGradingCoreParts(
    width: number,
    height: number,
    fps: number,
    overlayOpacity: number,
    colorGrade: ColorGradePresetId = 'natural',
    blurPx = 0,
    filmGrain = 0,
    sourceColorInfo?: SourceColorInfo,
    supportsTonemap = false
  ): string[] {
    const gradePreset = getColorGradePreset(colorGrade);
    const inMatrix = sourceColorInfo?.inColorMatrix || 'auto';
    const inRange = sourceColorInfo?.inRange || 'auto';

    const parts = [
      `scale=${width}:${height}:force_original_aspect_ratio=increase:flags=lanczos`,
      `crop=${width}:${height}`,
      `fps=${fps}`,
      'setsar=1',
    ];

    if (sourceColorInfo?.isHdr && supportsTonemap) {
      parts.push(
        'zscale=t=linear:npl=100',
        'format=gbrpf32le',
        'zscale=p=bt709',
        'tonemap=tonemap=hable:desat=0',
        'zscale=t=bt709:m=bt709:r=tv',
        'format=gbrp'
      );
    } else {
      parts.push(
        `scale=in_color_matrix=${inMatrix}:in_range=${inRange}:flags=lanczos`,
        'format=gbrp'
      );
    }

    if (gradePreset.ffmpegFilter) {
      parts.push(gradePreset.ffmpegFilter);
    }

    const clampedBlur = Math.max(0, Math.min(14, blurPx || 0));
    if (clampedBlur > 0.2) {
      parts.push(`gblur=sigma=${(clampedBlur * 0.85).toFixed(2)}`);
    }

    const clampedGrain = Math.max(0, Math.min(10, filmGrain || 0));
    if (clampedGrain > 0.2) {
      const strength = Math.max(1, Math.round(clampedGrain * 1.4));
      parts.push(`noise=alls=${strength}:allf=t+u`);
    }

    const postOverlayFilter = buildPostGradeTintAndOverlayFilter(
      gradePreset.cssTintRgba,
      overlayOpacity
    );
    if (postOverlayFilter) {
      parts.push(postOverlayFilter);
    }

    return parts;
  }

  /**
   * Builds an sRGB (`gbrp`) linear grading chain matching CSS filters, tint, dark overlay, and vignette.
   */
  public buildGradingFilter(
    width: number,
    height: number,
    fps: number,
    overlayOpacity: number,
    vignetteIntensity: number,
    colorGrade: ColorGradePresetId = 'natural',
    blurPx = 0,
    filmGrain = 0,
    sourceColorInfo?: SourceColorInfo,
    supportsTonemap = false
  ): string {
    const parts = this.buildRgbGradingCoreParts(
      width,
      height,
      fps,
      overlayOpacity,
      colorGrade,
      blurPx,
      filmGrain,
      sourceColorInfo,
      supportsTonemap
    );

    const clampedVignette = Math.max(0, Math.min(1.0, vignetteIntensity || 0));
    if (clampedVignette > 0.01) {
      const angle = 0.2 + clampedVignette * 0.75;
      parts.push(`vignette=angle=${angle.toFixed(3)}:eval=init`);
    }

    return parts.join(',');
  }

  /**
   * Builds a `-filter_complex` subgraph `[inputLabel]->[outputLabel]` in sRGB (`gbrp`)
   * with pixel-accurate CSS radial-gradient elliptical vignette matching LivePreview.
   */
  public buildGradingFilterGraph(
    inputLabel: string,
    outputLabel: string,
    width: number,
    height: number,
    fps: number,
    overlayOpacity: number,
    vignetteIntensity: number,
    colorGrade: ColorGradePresetId = 'natural',
    blurPx = 0,
    filmGrain = 0,
    sourceColorInfo?: SourceColorInfo,
    supportsTonemap = false
  ): string {
    const parts = this.buildRgbGradingCoreParts(
      width,
      height,
      fps,
      overlayOpacity,
      colorGrade,
      blurPx,
      filmGrain,
      sourceColorInfo,
      supportsTonemap
    );

    const clampedVignette = Math.max(0, Math.min(1.0, vignetteIntensity || 0));
    if (clampedVignette <= 0.01) {
      return `[${inputLabel}]${parts.join(',')}[${outputLabel}]`;
    }

    // Match BackgroundLayer CSS:
    // radial-gradient(ellipse at center, transparent 35%, rgba(0,0,0,0.5*v) 75%, rgba(0,0,0,0.95*v) 100%)
    const a1 = 0.5 * clampedVignette;
    const a2 = 0.95 * clampedVignette;
    const vignetteExpr =
      `st(0,hypot(2*X/W-1,2*Y/H-1)/1.41421356);` +
      `255*if(lte(ld(0),0.35),0,if(lte(ld(0),0.75),${a1.toFixed(4)}*(ld(0)-0.35)/0.40,${a1.toFixed(4)}+${(a2 - a1).toFixed(4)}*min(1,(ld(0)-0.75)/0.25)))`;

    const baseLabel = `${outputLabel}_vbase`;
    const vigLabel = `${outputLabel}_vig`;
    return (
      `[${inputLabel}]${parts.join(',')}[${baseLabel}];` +
      `color=c=black:s=${width}x${height}:r=${fps},trim=end_frame=1,format=rgba,geq=r=0:g=0:b=0:a='${vignetteExpr}'[${vigLabel}];` +
      `[${baseLabel}][${vigLabel}]overlay=0:0:eof_action=repeat:format=rgb[${outputLabel}]`
    );
  }

  private async probeProxyDurationAndFrames(
    ffmpegPath: string,
    filePath: string,
    fps: number
  ): Promise<{ durationSeconds: number; frameCount: number }> {
    try {
      const { Input, FilePathSource, ALL_FORMATS } = require('mediabunny');
      const input = new Input({
        formats: ALL_FORMATS,
        source: new FilePathSource(filePath),
      });
      const dur = await input.computeDuration();
      if (typeof dur === 'number' && !isNaN(dur) && dur > 0) {
        return {
          durationSeconds: dur,
          frameCount: Math.max(1, Math.round(dur * fps)),
        };
      }
    } catch {
      // Fallback to ffprobe
    }

    const ffprobePath = path.join(path.dirname(ffmpegPath), process.platform === 'win32' ? 'ffprobe.exe' : 'ffprobe');
    const probeBin = fs.existsSync(ffprobePath) ? ffprobePath : 'ffprobe';
    const res = await execFileAsync(
      probeBin,
      [
        '-v',
        'error',
        '-show_entries',
        'format=duration:stream=nb_frames',
        '-of',
        'json',
        filePath,
      ],
      10000
    );
    if (res.ok) {
      try {
        const parsed = JSON.parse(res.stdout);
        const dur = Number(parsed?.format?.duration || 0);
        const nbFrames = Number(parsed?.streams?.[0]?.nb_frames || 0);
        if (dur > 0) {
          return {
            durationSeconds: dur,
            frameCount: nbFrames > 0 ? nbFrames : Math.max(1, Math.round(dur * fps)),
          };
        }
      } catch {
        // Ignore parse error
      }
    }
    return { durationSeconds: 1, frameCount: fps };
  }

  public async prepareDeduplicatedProxies({
    sequences,
    config,
    hwInfo,
    cleanMediaFilePath,
    onProgress,
  }: {
    sequences: ComputedClipSequence[];
    config: VideoTemplateConfig;
    hwInfo: HardwareEncoderInfo;
    cleanMediaFilePath: (p?: string | null) => string;
    onProgress?: (msg: string) => void;
  }): Promise<{
    proxyMap: Map<string, BackgroundProxyEntry>;
    clipToCacheKey: Map<number, string>;
    stats: ProxyPreparationStats;
  }> {
    this.pruneCacheIfNeeded();

    const cacheDir = this.getProxyCacheDir();
    const { width, height } = this.getTargetDimensions(config);
    const fps = config.fps || 30;
    const overlayOpacity = config.overlayOpacity ?? 0.45;
    const vignetteIntensity = config.vignetteIntensity ?? 0.85;
    const colorGrade: ColorGradePresetId = config.backgroundColorGrade || 'natural';
    const blurPx = config.backgroundBlur ?? 0;
    const filmGrain = config.backgroundFilmGrain ?? 0;

    const proxyMap = new Map<string, BackgroundProxyEntry>();
    const clipToCacheKey = new Map<number, string>();
    const uniqueTasks = new Map<
      string,
      {
        cacheKey: string;
        sourcePath: string;
        isVideo: boolean;
        seamlessLoop: boolean;
        sourceSpanSeconds: number;
        trimStartSeconds: number;
        trimEndSeconds?: number;
      }
    >();

    for (const seq of sequences) {
      const cleanPath = cleanMediaFilePath(seq.clip.source);
      const canonicalPath = path.resolve(cleanPath);
      const stat = fs.statSync(canonicalPath);
      const trimStart = seq.trimStartSeconds || 0;
      const trimEnd = seq.trimEndSeconds || 0;

      let sourceDur = seq.clip.sourceDurationSeconds;
      if (seq.isVideo && seq.isLoop && (!sourceDur || sourceDur <= 0)) {
        const probedSrc = await this.probeProxyDurationAndFrames(hwInfo.ffmpegPath, canonicalPath, fps);
        sourceDur = probedSrc.durationSeconds;
      }
      const sourceSpanSeconds =
        sourceDur && sourceDur > trimStart
          ? trimEnd > trimStart
            ? Math.min(sourceDur - trimStart, trimEnd - trimStart)
            : sourceDur - trimStart
          : 0;
      const seamlessLoop = Boolean(seq.isVideo && seq.isLoop && sourceSpanSeconds >= 2.5);

      const keyPayload = [
        'proxy-v5',
        canonicalPath,
        stat.mtimeMs,
        stat.size,
        width,
        height,
        fps,
        trimStart.toFixed(3),
        trimEnd.toFixed(3),
        overlayOpacity.toFixed(3),
        vignetteIntensity.toFixed(3),
        colorGrade,
        blurPx.toFixed(2),
        filmGrain.toFixed(2),
        seq.isVideo ? 'video' : 'image',
        seamlessLoop ? 'xfadeloop' : 'linear',
      ].join('|');

      const cacheKey = crypto.createHash('sha256').update(keyPayload).digest('hex').slice(0, 24);
      clipToCacheKey.set(seq.index, cacheKey);

      if (!uniqueTasks.has(cacheKey)) {
        uniqueTasks.set(cacheKey, {
          cacheKey,
          sourcePath: canonicalPath,
          isVideo: seq.isVideo,
          seamlessLoop,
          sourceSpanSeconds,
          trimStartSeconds: trimStart,
          trimEndSeconds: seq.trimEndSeconds,
        });
      }
    }

    let cacheHits = 0;
    let newlyEncoded = 0;
    const supportsTonemap = await this.supportsTonemapFilters(hwInfo.ffmpegPath);

    const taskList = Array.from(uniqueTasks.values());
    for (let i = 0; i < taskList.length; i++) {
      const task = taskList[i];
      const proxyPath = path.join(cacheDir, `${task.cacheKey}.mp4`);
      const metaPath = path.join(cacheDir, `${task.cacheKey}.json`);

      if (fs.existsSync(proxyPath) && fs.statSync(proxyPath).size > 1024 && fs.existsSync(metaPath)) {
        try {
          const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
          if (meta.durationSeconds > 0 && meta.frameCount > 0) {
            // Touch mtime so LRU keeps active entries fresh
            const now = new Date();
            try {
              fs.utimesSync(proxyPath, now, now);
            } catch {}
            proxyMap.set(task.cacheKey, {
              cacheKey: task.cacheKey,
              sourcePath: task.sourcePath,
              proxyPath,
              durationSeconds: meta.durationSeconds,
              frameCount: meta.frameCount,
              width,
              height,
              fps,
              isImageProxy: !task.isVideo,
              fromCache: true,
            });
            cacheHits++;
            continue;
          }
        } catch {
          // Re-encode invalid cache entry
        }
      }

      onProgress?.(
        `Preparing background proxy ${i + 1}/${taskList.length} (${path.basename(task.sourcePath)})...`
      );

      const sourceColorInfo: SourceColorInfo = task.isVideo
        ? await this.probeSourceColorInfo(hwInfo.ffmpegPath, task.sourcePath)
        : { inColorMatrix: 'auto', inRange: 'auto', isHdr: false };

      const gradingGraph = this.buildGradingFilterGraph(
        '0:v',
        'graded',
        width,
        height,
        fps,
        overlayOpacity,
        vignetteIntensity,
        colorGrade,
        blurPx,
        filmGrain,
        sourceColorInfo,
        supportsTonemap
      );

      const encodeProxy = async (forceSoftware: boolean): Promise<boolean> => {
        const enc = hwAccelService.buildVideoEncodeArgs(hwInfo, {
          resolution: config.resolution || '1080p',
          exportQuality: config.exportQuality === 'master' ? 'master' : 'balanced',
          useHardwareEncoder: config.useHardwareEncoder !== false,
          fps,
          forceSoftware,
          isIntermediateProxy: true,
        });

        const args: string[] = ['-hide_banner', '-loglevel', 'error', '-y', ...enc.preInputArgs];

        if (task.isVideo) {
          if (!forceSoftware && hwInfo.hwDecodeAccel === 'videotoolbox') {
            args.push('-hwaccel', 'videotoolbox');
          }
          if (task.trimStartSeconds > 0) {
            args.push('-ss', task.trimStartSeconds.toFixed(4));
          }
          if (task.trimEndSeconds && task.trimEndSeconds > task.trimStartSeconds) {
            args.push('-t', (task.trimEndSeconds - task.trimStartSeconds).toFixed(4));
          }
          args.push('-i', task.sourcePath);
        } else {
          args.push('-loop', '1', '-t', '1.0', '-i', task.sourcePath);
        }

        // Short GOP (1s) makes seeking / looping across chunks ultra-fast
        const proxyCodecArgs = enc.codecArgs.map((arg, idx, arr) =>
          idx > 0 && arr[idx - 1] === '-g' ? String(fps) : arg
        );

        let usedSeamlessFilter = false;
        if (task.seamlessLoop && task.sourceSpanSeconds >= 2.5) {
          const totalFrames = Math.floor(task.sourceSpanSeconds * fps);
          const fadeFrames = Math.min(
            Math.round(fps * 1.0),
            Math.max(Math.round(fps * 0.4), Math.floor(totalFrames * 0.2))
          );
          const safeEndFrames = totalFrames - 1;
          if (safeEndFrames > fadeFrames * 2 + 4) {
            const fadeSec = (fadeFrames / fps).toFixed(6);
            const mainDurSec = ((safeEndFrames - fadeFrames) / fps).toFixed(6);
            const offsetSec = ((safeEndFrames - fadeFrames * 2) / fps).toFixed(6);
            const fc = `${gradingGraph};[graded]split[m][h];[m]trim=start=${fadeSec}:duration=${mainDurSec},setpts=PTS-STARTPTS[main];[h]trim=start=0:duration=${fadeSec},setpts=PTS-STARTPTS[head];[main][head]xfade=transition=fade:duration=${fadeSec}:offset=${offsetSec},${enc.vfSuffix}[outv]`;
            args.push('-an', '-filter_complex', fc, '-map', '[outv]', ...proxyCodecArgs, '-movflags', '+faststart', proxyPath);
            usedSeamlessFilter = true;
          }
        }

        if (!usedSeamlessFilter) {
          const fc = `${gradingGraph};[graded]${enc.vfSuffix}[outv]`;
          args.push('-an', '-filter_complex', fc, '-map', '[outv]', ...proxyCodecArgs, '-movflags', '+faststart', proxyPath);
        }

        const res = await execFileAsync(hwInfo.ffmpegPath, args, 300000);
        if (!res.ok) {
          console.warn(
            `[BackgroundMediaOptimizer] Proxy encode (${enc.encoderUsed}) failed: ${res.stderr}`
          );
          return false;
        }
        return fs.existsSync(proxyPath) && fs.statSync(proxyPath).size > 1024;
      };

      let encodedOk = await encodeProxy(false);
      if (!encodedOk && hwInfo.isHardware) {
        encodedOk = await encodeProxy(true);
      }

      if (!encodedOk) {
        throw new Error(`Failed to prepare background proxy for ${path.basename(task.sourcePath)}`);
      }

      const probed = await this.probeProxyDurationAndFrames(hwInfo.ffmpegPath, proxyPath, fps);
      fs.writeFileSync(
        metaPath,
        JSON.stringify({
          sourcePath: task.sourcePath,
          durationSeconds: probed.durationSeconds,
          frameCount: probed.frameCount,
          width,
          height,
          fps,
        }),
        'utf8'
      );

      proxyMap.set(task.cacheKey, {
        cacheKey: task.cacheKey,
        sourcePath: task.sourcePath,
        proxyPath,
        durationSeconds: probed.durationSeconds,
        frameCount: probed.frameCount,
        width,
        height,
        fps,
        isImageProxy: !task.isVideo,
        fromCache: false,
      });
      newlyEncoded++;
    }

    const totalClips = sequences.length;
    const uniqueSources = uniqueTasks.size;
    return {
      proxyMap,
      clipToCacheKey,
      stats: {
        uniqueSources,
        totalClips,
        cacheHits,
        newlyEncoded,
        deduplicatedReuses: Math.max(0, totalClips - uniqueSources),
      },
    };
  }

  public buildChunkBackgroundSpec({
    chunkStartFrame,
    chunkEndFrame,
    scriptureStartFrame,
    outroStartFrame,
    hasPrecedingFadeIn,
    width,
    height,
    fps,
    mode,
    recitationVideoPath,
    recitationStartFromFrame = 0,
    sequences,
    proxyMap,
    clipToCacheKey,
    overlayOpacity,
    vignetteIntensity,
    colorGrade = 'natural',
    backgroundBlur = 0,
    backgroundFilmGrain = 0,
    hwDecodeAccel = null,
    sourceColorInfo,
    supportsTonemap = false,
  }: {
    chunkStartFrame: number;
    chunkEndFrame: number;
    scriptureStartFrame: number;
    outroStartFrame: number;
    hasPrecedingFadeIn: boolean;
    width: number;
    height: number;
    fps: number;
    mode: 'recitation-video' | 'single-loop' | 'multi-clip';
    recitationVideoPath?: string;
    recitationStartFromFrame?: number;
    sequences: ComputedClipSequence[];
    proxyMap: Map<string, BackgroundProxyEntry>;
    clipToCacheKey: Map<number, string>;
    overlayOpacity: number;
    vignetteIntensity: number;
    colorGrade?: ColorGradePresetId;
    backgroundBlur?: number;
    backgroundFilmGrain?: number;
    hwDecodeAccel?: HardwareEncoderInfo['hwDecodeAccel'];
    sourceColorInfo?: SourceColorInfo;
    supportsTonemap?: boolean;
  }): ChunkBackgroundSpec {
    const chunkDurationFrames = Math.max(1, chunkEndFrame - chunkStartFrame + 1);
    const chunkDurationSec = (chunkDurationFrames / fps).toFixed(6);

    const scriptureFrameStart = Math.max(chunkStartFrame, scriptureStartFrame);
    const scriptureFrameEndExcl = Math.min(chunkEndFrame + 1, outroStartFrame);
    const activeScriptureFrames = Math.max(0, scriptureFrameEndExcl - scriptureFrameStart);

    // Case 1: Pure non-scripture chunk (Intro, Title Card, or Outro only)
    if (activeScriptureFrames <= 0) {
      return {
        inputArgs: [],
        filterPrefix: `color=c=black:s=${width}x${height}:r=${fps}:d=${chunkDurationSec},format=rgba[bg]`,
        bgOutputLabel: 'bg',
        foregroundInputIndex: 0,
      };
    }

    const leadingBlackFrames = Math.max(0, scriptureFrameStart - chunkStartFrame);
    const trailingBlackFrames = Math.max(0, chunkEndFrame + 1 - scriptureFrameEndExcl);
    const activeDurSec = (activeScriptureFrames / fps).toFixed(6);
    const relStartFrame = scriptureFrameStart - scriptureStartFrame;
    const relEndExcl = scriptureFrameEndExcl - scriptureStartFrame;

    const wrapWithFadeAndPadding = (label: string, chains: string[]): string => {
      let current = label;
      if (hasPrecedingFadeIn && relStartFrame < 12) {
        const fadeFramesRemaining = Math.max(1, 12 - relStartFrame);
        const fadeStartAlpha = relStartFrame / 12;
        if (fadeStartAlpha <= 0.01) {
          chains.push(
            `[${current}]fade=t=in:st=0:d=${(fadeFramesRemaining / fps).toFixed(6)}[bgfade]`
          );
          current = 'bgfade';
        }
      }
      if (leadingBlackFrames > 0 || trailingBlackFrames > 0) {
        const tpadParts: string[] = [];
        if (leadingBlackFrames > 0) {
          tpadParts.push(`start_duration=${(leadingBlackFrames / fps).toFixed(6)}:start_mode=add`);
        }
        if (trailingBlackFrames > 0) {
          tpadParts.push(`stop_duration=${(trailingBlackFrames / fps).toFixed(6)}:stop_mode=add`);
        }
        tpadParts.push('color=black');
        chains.push(`[${current}]tpad=${tpadParts.join(':')}[bgpad]`);
        current = 'bgpad';
      }
      if (current !== 'bg') {
        chains.push(`[${current}]setpts=PTS-STARTPTS[bg]`);
      }
      return chains.join(';');
    };

    // Case 2: Continuous Recitation Video
    if (mode === 'recitation-video' && recitationVideoPath) {
      const seekFrame = Math.max(0, recitationStartFromFrame + relStartFrame);
      const seekSec = (seekFrame / fps).toFixed(6);
      const gradingGraph = this.buildGradingFilterGraph(
        '0:v',
        'bggraded',
        width,
        height,
        fps,
        overlayOpacity,
        vignetteIntensity,
        colorGrade,
        backgroundBlur,
        backgroundFilmGrain,
        sourceColorInfo,
        supportsTonemap
      );
      const chains = [
        gradingGraph,
        `[bggraded]tpad=stop_mode=clone:stop_duration=${activeDurSec},trim=duration=${activeDurSec},setpts=PTS-STARTPTS[bgraw]`,
      ];
      const filterPrefix = wrapWithFadeAndPadding('bgraw', chains);
      const inputArgs =
        hwDecodeAccel === 'videotoolbox'
          ? ['-hwaccel', 'videotoolbox', '-ss', seekSec, '-i', recitationVideoPath]
          : ['-ss', seekSec, '-i', recitationVideoPath];
      return {
        inputArgs,
        filterPrefix,
        bgOutputLabel: 'bg',
        foregroundInputIndex: 1,
      };
    }

    // Case 3: Single Looping Video Fast-Path
    if (mode === 'single-loop' && sequences.length === 1) {
      const seq = sequences[0];
      const cacheKey = clipToCacheKey.get(seq.index)!;
      const proxy = proxyMap.get(cacheKey)!;

      const rate = seq.effectivePlaybackRate || 1.0;
      const sourceFrameOffset = Math.round(relStartFrame * rate) % Math.max(1, proxy.frameCount);
      const loopStartSec = (sourceFrameOffset / fps).toFixed(6);
      const sourceFramesNeeded = Math.ceil(activeScriptureFrames * rate) + 2;
      const fitsWithoutWrap = sourceFrameOffset + sourceFramesNeeded <= proxy.frameCount;

      // Never combine `-stream_loop -1` with pre-input `-ss` (FFmpeg re-seeks to `-ss` on every loop).
      const inputArgs =
        sourceFrameOffset === 0
          ? ['-stream_loop', '-1', '-i', proxy.proxyPath]
          : fitsWithoutWrap
          ? ['-ss', loopStartSec, '-i', proxy.proxyPath]
          : ['-stream_loop', '-1', '-i', proxy.proxyPath];

      const trimStartFilter =
        sourceFrameOffset > 0 && !fitsWithoutWrap
          ? `trim=start=${loopStartSec},setpts=PTS-STARTPTS,`
          : '';
      const speedFilter =
        Math.abs(rate - 1.0) > 0.005 ? `setpts=PTS/${rate.toFixed(6)},fps=${fps},` : `fps=${fps},`;

      const chains = [
        `[0:v]${trimStartFilter}${speedFilter}trim=duration=${activeDurSec},setpts=PTS-STARTPTS,format=yuv420p[bgraw]`,
      ];
      const filterPrefix = wrapWithFadeAndPadding('bgraw', chains);
      return {
        inputArgs,
        filterPrefix,
        bgOutputLabel: 'bg',
        foregroundInputIndex: 1,
      };
    }

    // Case 4: Multi-Clip / Repeated-Clip Timeline
    const overlapping = sequences.filter((seq) => {
      const seqEnd = seq.startFrame + seq.rawDurationFrames;
      return seqEnd > relStartFrame && seq.startFrame < relEndExcl;
    });

    const selected = overlapping.length > 0 ? overlapping : [sequences[sequences.length - 1]];

    const inputArgs: string[] = [];
    const chains: string[] = [];

    // Build contiguous slices across [relStartFrame, relEndExcl) with overlap windows for transitions
    interface SlicePlan {
      seq: ComputedClipSequence;
      sliceStartRel: number;
      sliceDurationFrames: number;
      xfadeWithPrev?: {
        transition: string;
        durationFrames: number;
        offsetFramesFromChunkActiveStart: number;
      };
    }

    const slices: SlicePlan[] = [];
    for (let i = 0; i < selected.length; i++) {
      const seq = selected[i];
      const slotStart = seq.startFrame;
      const slotEnd = seq.startFrame + seq.rawDurationFrames;

      const visibleStart = Math.max(relStartFrame, slotStart);
      const visibleEnd = Math.min(relEndExcl, slotEnd);
      const baseFrames = Math.max(1, visibleEnd - visibleStart);

      if (i === 0) {
        slices.push({
          seq,
          sliceStartRel: visibleStart,
          sliceDurationFrames: baseFrames,
        });
      } else {
        const prev = slices[slices.length - 1];
        const rawTrans = seq.transition === 'cut' ? 0 : seq.transitionDurationFrames;
        const clampedTrans = Math.min(
          rawTrans,
          Math.max(0, prev.sliceDurationFrames - 2),
          Math.max(0, baseFrames - 2)
        );

        if (clampedTrans >= 2) {
          // Extend previous slice by clampedTrans so xfade has overlap frames
          prev.sliceDurationFrames += clampedTrans;
          slices.push({
            seq,
            sliceStartRel: visibleStart,
            sliceDurationFrames: baseFrames,
            xfadeWithPrev: {
              transition: mapTransitionToXfade(seq.transition),
              durationFrames: clampedTrans,
              offsetFramesFromChunkActiveStart: visibleStart - relStartFrame,
            },
          });
        } else {
          slices.push({
            seq,
            sliceStartRel: visibleStart,
            sliceDurationFrames: baseFrames,
          });
        }
      }
    }

    slices.forEach((slice, idx) => {
      const cacheKey = clipToCacheKey.get(slice.seq.index)!;
      const proxy = proxyMap.get(cacheKey)!;
      const sliceDurSec = (slice.sliceDurationFrames / fps).toFixed(6);
      const localFrameInClip = Math.max(0, slice.sliceStartRel - slice.seq.startFrame);
      const rate = slice.seq.effectivePlaybackRate || 1.0;

      if (proxy.isImageProxy) {
        inputArgs.push('-stream_loop', '-1', '-i', proxy.proxyPath);
        chains.push(
          `[${idx}:v]fps=${fps},trim=duration=${sliceDurSec},setpts=PTS-STARTPTS,format=yuv420p,settb=AVTB[s${idx}]`
        );
      } else if (slice.seq.isLoop) {
        const phaseFrames = Math.round(localFrameInClip * rate) % Math.max(1, proxy.frameCount);
        const seekSec = (phaseFrames / fps).toFixed(6);
        const sourceFramesNeeded = Math.ceil(slice.sliceDurationFrames * rate) + 2;
        const fitsWithoutWrap = phaseFrames + sourceFramesNeeded <= proxy.frameCount;

        // Never combine `-stream_loop -1` with pre-input `-ss` (FFmpeg re-seeks to `-ss` on every loop).
        if (phaseFrames === 0) {
          inputArgs.push('-stream_loop', '-1', '-i', proxy.proxyPath);
        } else if (fitsWithoutWrap) {
          inputArgs.push('-ss', seekSec, '-i', proxy.proxyPath);
        } else {
          inputArgs.push('-stream_loop', '-1', '-i', proxy.proxyPath);
        }

        const trimStartFilter =
          phaseFrames > 0 && !fitsWithoutWrap ? `trim=start=${seekSec},setpts=PTS-STARTPTS,` : '';
        const speedFilter =
          Math.abs(rate - 1.0) > 0.005 ? `setpts=PTS/${rate.toFixed(6)},fps=${fps},` : `fps=${fps},`;
        chains.push(
          `[${idx}:v]${trimStartFilter}${speedFilter}trim=duration=${sliceDurSec},setpts=PTS-STARTPTS,format=yuv420p,settb=AVTB[s${idx}]`
        );
      } else {
        const sourceFrame = Math.min(
          Math.max(0, proxy.frameCount - 1),
          Math.round(localFrameInClip * rate)
        );
        const seekSec = (sourceFrame / fps).toFixed(6);
        inputArgs.push('-ss', seekSec, '-i', proxy.proxyPath);
        const speedFilter =
          Math.abs(rate - 1.0) > 0.005 ? `setpts=PTS/${rate.toFixed(6)},fps=${fps},` : '';
        chains.push(
          `[${idx}:v]${speedFilter}tpad=stop_mode=clone:stop_duration=${sliceDurSec},trim=duration=${sliceDurSec},fps=${fps},setpts=PTS-STARTPTS,format=yuv420p,settb=AVTB[s${idx}]`
        );
      }
    });

    let currentLabel = 's0';
    if (slices.length > 1) {
      for (let idx = 1; idx < slices.length; idx++) {
        const slice = slices[idx];
        const outLabel = idx === slices.length - 1 ? 'bgraw' : `m${idx}`;
        if (slice.xfadeWithPrev) {
          const dSec = (slice.xfadeWithPrev.durationFrames / fps).toFixed(6);
          const offSec = (slice.xfadeWithPrev.offsetFramesFromChunkActiveStart / fps).toFixed(6);
          chains.push(
            `[${currentLabel}][s${idx}]xfade=transition=${slice.xfadeWithPrev.transition}:duration=${dSec}:offset=${offSec}[${outLabel}]`
          );
        } else {
          chains.push(`[${currentLabel}][s${idx}]concat=n=2:v=1:a=0[${outLabel}]`);
        }
        currentLabel = outLabel;
      }
    } else {
      chains.push(`[s0]copy[bgraw]`);
      currentLabel = 'bgraw';
    }

    const filterPrefix = wrapWithFadeAndPadding(currentLabel, chains);
    return {
      inputArgs,
      filterPrefix,
      bgOutputLabel: 'bg',
      foregroundInputIndex: slices.length,
    };
  }
}

export const backgroundMediaOptimizer = new BackgroundMediaOptimizer();
