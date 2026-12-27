import path from 'path';
import fs from 'fs';
import { spawn } from 'child_process';
import { bundle } from '@remotion/bundler';
import {
  renderMedia,
  renderFrames,
  openBrowser,
  selectComposition,
  ensureBrowser,
  makeCancelSignal,
  RenderInternals,
} from '@remotion/renderer';
import { BrowserWindow, app } from 'electron';
import {
  VideoTemplateConfig,
  AyahSequenceData,
  QuranVideoCompositionProps,
  HardwareEncoderInfo,
  BackgroundClip,
  ExportPerformanceMode,
} from '../../shared/types';
import { localMediaServer } from './local-media-server';
import { recitationService } from './recitation-service';
import { renderSessionManager } from './render-session-manager';
import { hwAccelService, resolveWorkerConcurrency } from './hw-accel-service';
import {
  backgroundMediaOptimizer,
  BackgroundProxyEntry,
  ComputedClipSequence,
  SourceColorInfo,
} from './background-media-optimizer';
import {
  checkForegroundDedupEligibility,
  planChunkForegroundFrames,
  computeChunkUniqueFrameCounts,
  ChunkFrameDedupPlan,
} from '../../shared/foreground-frame-planner';
import {
  RenderEtaEstimator,
  estimateConcatRemainingMs,
} from '../../shared/render-eta-estimator';
import { buildAudioMasteringFilters } from '../../shared/visual-effects-utils';
import { resolveActiveReciterInfo } from '../../shared/reciter-utils';

function getRenderScale(resolution?: VideoTemplateConfig['resolution']): number {
  if (resolution === '4k') return 2;
  if (resolution === '720p') return 720 / 1080;
  return 1;
}

class RemotionRunnerService {
  private activeJobs = new Map<string, { cancel: () => void }>();
  private cachedDevBundle: { signature: string; location: string } | null = null;
  private probedDurationCache = new Map<string, number>();

  private computeDevBundleSignature(): string {
    const dirs = [
      path.resolve('src/remotion'),
      path.resolve('src/shared'),
      path.resolve('public/Quran fonts'),
    ];
    const parts: string[] = [];
    const walk = (dir: string) => {
      if (!fs.existsSync(dir)) return;
      const entries = fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
      for (const entry of entries) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          walk(full);
        } else {
          try {
            const st = fs.statSync(full);
            parts.push(`${full}:${st.mtimeMs}:${st.size}`);
          } catch {}
        }
      }
    };
    for (const d of dirs) walk(d);
    return require('crypto').createHash('sha256').update(parts.join('|')).digest('hex').slice(0, 24);
  }

  private ensureSafeWorkingDirectory(): void {
    try {
      if (process.cwd() === '/' || (app && app.isPackaged)) {
        const targetDir = app
          ? app.getPath('userData')
          : path.join(process.env.HOME || '', '.quran-video-creator');
        if (!fs.existsSync(targetDir)) {
          fs.mkdirSync(targetDir, { recursive: true });
        }
        process.chdir(targetDir);
      }
    } catch (err) {
      console.warn('[RemotionRunner] Could not chdir:', err);
    }
  }

  private findHeadlessShellInDir(baseDir: string): string | null {
    if (!fs.existsSync(baseDir)) return null;

    const platform = process.platform === 'darwin'
      ? (process.arch === 'arm64' ? 'mac-arm64' : 'mac-x64')
      : process.platform === 'win32'
      ? 'win64'
      : (process.arch === 'arm64' ? 'linux-arm64' : 'linux64');

    const exeName = process.platform === 'win32' ? 'chrome-headless-shell.exe' : 'chrome-headless-shell';

    const candidates = [
      path.join(baseDir, 'chrome-headless-shell', platform, `chrome-headless-shell-${platform}`, exeName),
      path.join(baseDir, 'chrome-headless-shell', platform, `chrome-headless-shell-${platform}`, 'headless_shell'),
      path.join(baseDir, platform, `chrome-headless-shell-${platform}`, exeName),
      path.join(baseDir, `chrome-headless-shell-${platform}`, exeName),
      path.join(baseDir, exeName),
    ];

    for (const cand of candidates) {
      if (fs.existsSync(cand)) {
        if (process.platform !== 'win32') {
          try {
            fs.chmodSync(cand, 0o755);
          } catch {}
        }
        return cand;
      }
    }

    return null;
  }

  private findSystemBrowser(): string | null {
    const candidates: string[] = [];

    if (process.platform === 'darwin') {
      candidates.push(
        '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
        path.join(process.env.HOME || '', 'Applications/Google Chrome.app/Contents/MacOS/Google Chrome'),
        '/Applications/Chromium.app/Contents/MacOS/Chromium',
        '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
        '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge'
      );
    } else if (process.platform === 'win32') {
      const localApp = process.env.LOCALAPPDATA || '';
      const progFiles = process.env.PROGRAMFILES || 'C:\\Program Files';
      const progFilesX86 = process.env['PROGRAMFILES(X86)'] || 'C:\\Program Files (x86)';

      candidates.push(
        path.join(progFiles, 'Google\\Chrome\\Application\\chrome.exe'),
        path.join(progFilesX86, 'Google\\Chrome\\Application\\chrome.exe'),
        path.join(localApp, 'Google\\Chrome\\Application\\chrome.exe'),
        path.join(progFiles, 'Microsoft\\Edge\\Application\\msedge.exe'),
        path.join(progFilesX86, 'Microsoft\\Edge\\Application\\msedge.exe')
      );
    } else if (process.platform === 'linux') {
      candidates.push(
        '/usr/bin/google-chrome',
        '/usr/bin/chromium',
        '/usr/bin/chromium-browser',
        '/snap/bin/chromium'
      );
    }

    for (const cand of candidates) {
      if (fs.existsSync(cand)) {
        return cand;
      }
    }

    return null;
  }

  private getBinariesDirectory(): string | undefined {
    if (!app?.isPackaged) return undefined;

    const platformArch = process.platform === 'darwin'
      ? (process.arch === 'arm64' ? 'compositor-darwin-arm64' : 'compositor-darwin-x64')
      : process.platform === 'win32'
      ? 'compositor-win32-x64-msvc'
      : (process.arch === 'arm64' ? 'compositor-linux-arm64-gnu' : 'compositor-linux-x64-gnu');

    const candidates = [
      path.join(process.resourcesPath, 'app.asar.unpacked', 'node_modules', '@remotion', platformArch),
      path.join(app.getAppPath(), '..', 'app.asar.unpacked', 'node_modules', '@remotion', platformArch),
      path.join(process.resourcesPath, 'node_modules', '@remotion', platformArch),
    ];

    for (const cand of candidates) {
      if (fs.existsSync(cand)) {
        if (process.platform !== 'win32') {
          for (const bin of ['ffmpeg', 'ffprobe', 'remotion']) {
            const p = path.join(cand, bin);
            if (fs.existsSync(p)) {
              try { fs.chmodSync(p, 0o755); } catch {}
            }
          }
        }
        return cand;
      }
    }

    return undefined;
  }

  private async resolveBrowserExecutable(
    jobId: string,
    mainWindow: BrowserWindow
  ): Promise<string> {
    this.ensureSafeWorkingDirectory();

    // 1. Check packaged extraResources or asar.unpacked
    if (app?.isPackaged) {
      const packagedSearchDirs = [
        path.join(process.resourcesPath, '.remotion'),
        path.join(process.resourcesPath, 'chrome-headless-shell'),
        path.join(process.resourcesPath, 'app.asar.unpacked', 'node_modules', '.remotion'),
      ];
      for (const dir of packagedSearchDirs) {
        const found = this.findHeadlessShellInDir(dir);
        if (found) {
          console.log(`[RemotionRunner] Using packaged headless browser: ${found}`);
          return found;
        }
      }
    }

    // 2. Previously downloaded headless shell in userData/.remotion
    if (app) {
      const userDataDir = path.join(app.getPath('userData'), '.remotion');
      const foundInUserData = this.findHeadlessShellInDir(userDataDir);
      if (foundInUserData) {
        console.log(`[RemotionRunner] Using cached headless browser in userData: ${foundInUserData}`);
        return foundInUserData;
      }
    }

    // 3. Dev node_modules/.remotion
    const devRemotion = path.join(process.cwd(), 'node_modules/.remotion');
    const foundInDev = this.findHeadlessShellInDir(devRemotion);
    if (foundInDev) {
      console.log(`[RemotionRunner] Using development headless browser: ${foundInDev}`);
      return foundInDev;
    }

    // 4. System browser (Google Chrome / Chromium)
    const systemBrowser = this.findSystemBrowser();
    if (systemBrowser) {
      console.log(`[RemotionRunner] Using detected system browser: ${systemBrowser}`);
      return systemBrowser;
    }

    // 5. Download headless shell to userData/.remotion safely
    console.log('[RemotionRunner] No local browser found. Downloading Chrome Headless Shell...');
    mainWindow.webContents.send('render:progress', {
      jobId,
      progress: 0.03,
      status: 'rendering',
      message: 'Downloading Chrome render engine...',
    });

    const result = await ensureBrowser({
      chromeMode: 'headless-shell',
      onBrowserDownload: () => ({
        version: null,
        onProgress: ({ percent }) => {
          mainWindow.webContents.send('render:progress', {
            jobId,
            progress: 0.03 + (percent * 0.07),
            status: 'rendering',
            message: `Downloading Chrome render engine (${Math.round(percent * 100)}%)...`,
          });
        },
      }),
    });

    if (result && 'path' in result && result.path && fs.existsSync(result.path)) {
      if (process.platform !== 'win32') {
        try { fs.chmodSync(result.path, 0o755); } catch {}
      }
      return result.path;
    }

    throw new Error('Unable to find or download Chromium headless browser for video export.');
  }

  private getPrebundledPath(): string | null {
    const candidates = [
      // Packaged extraResources location
      path.join(process.resourcesPath, 'remotion-bundle'),
      // Packaged app.asar.unpacked / dist location
      path.join(app ? app.getAppPath() : process.cwd(), 'dist/remotion-bundle'),
      path.join(process.cwd(), 'dist/remotion-bundle'),
    ];

    for (const candidate of candidates) {
      if (fs.existsSync(candidate) && fs.existsSync(path.join(candidate, 'index.html'))) {
        return candidate;
      }
    }
    return null;
  }

  private resolveEntryPoint(): string {
    const devPath = path.join(process.cwd(), 'src/remotion/index.ts');
    if (fs.existsSync(devPath)) {
      return devPath;
    }
    const distPath = path.resolve(__dirname, '../remotion/index.js');
    if (fs.existsSync(distPath)) {
      return distPath;
    }
    return devPath;
  }

  private async fileHasAudioStream(filePath: string): Promise<boolean> {
    try {
      if (!filePath || !fs.existsSync(filePath)) return false;
      const { Input, FilePathSource, ALL_FORMATS } = require('mediabunny');
      const input = new Input({
        formats: ALL_FORMATS,
        source: new FilePathSource(filePath),
      });
      const audioTracks = await input.getAudioTracks();
      return Array.isArray(audioTracks) && audioTracks.length > 0;
    } catch {
      return false;
    }
  }

  private async generateMasterAudioFastPath({
    config,
    ayahs,
    totalDurationInFrames,
    audioOutputPath,
    binariesDirectory,
    cleanMediaFilePath,
    cancelSignal,
    systemFfmpegPath,
    isSystemFfmpeg,
    isCancelled,
  }: {
    config: VideoTemplateConfig;
    ayahs: AyahSequenceData[];
    totalDurationInFrames: number;
    audioOutputPath: string;
    binariesDirectory?: string | null;
    cleanMediaFilePath: (p?: string | null) => string;
    cancelSignal?: any;
    systemFfmpegPath?: string | null;
    isSystemFfmpeg?: boolean;
    isCancelled?: () => boolean;
  }): Promise<boolean> {
    const fps = config.fps || 30;
    const isIntroActive = Boolean(
      config.enableIntroVideo &&
        (config.introMode === 'custom-video' ? config.introVideoPath : true) &&
        !(Boolean(config.skipIntroForShorts) && config.aspectRatio === '9:16')
    );
    const introDurationInFrames = isIntroActive
      ? Math.max(1, Math.round((config.introVideoDurationSeconds || 4) * fps))
      : 0;

    const isTitleCardActive = Boolean(
      config.enableSurahTitleCard &&
        !(Boolean(config.skipTitleCardForShorts) && config.aspectRatio === '9:16')
    );
    const titleCardDurationInFrames = isTitleCardActive
      ? Math.max(1, Math.round((config.titleCardDurationSeconds || 3.5) * fps))
      : 0;

    const isOutroActive = Boolean(
      config.enableOutroVideo &&
        (config.outroMode === 'custom-video' ? config.outroVideoPath : true) &&
        !(Boolean(config.skipOutroForShorts) && config.aspectRatio === '9:16')
    );
    const outroDurationInFrames = isOutroActive
      ? Math.max(1, Math.round((config.outroVideoDurationSeconds || 4.5) * fps))
      : 0;

    const scriptureStartFrame = introDurationInFrames + titleCardDurationInFrames;
    const outroStartFrame = Math.max(0, totalDurationInFrames - outroDurationInFrames);
    const totalDurationSeconds = totalDurationInFrames / fps;
    const speed = config.recitationSpeed || 1.0;

    // Collect optional unmuted custom intro/outro video audio streams safely
    const extraAudioClips: Array<{
      path: string;
      delayMs: number;
      durationSec: number;
      playbackRate: number;
    }> = [];
    if (
      isIntroActive &&
      config.introMode === 'custom-video' &&
      !config.introMuted &&
      config.introVideoPath
    ) {
      const cleanIntro = cleanMediaFilePath(config.introVideoPath);
      if (cleanIntro && (await this.fileHasAudioStream(cleanIntro))) {
        extraAudioClips.push({
          path: cleanIntro,
          delayMs: 0,
          durationSec: introDurationInFrames / fps,
          playbackRate: 1.0,
        });
      }
    }
    if (
      isOutroActive &&
      config.outroMode === 'custom-video' &&
      !config.outroMuted &&
      config.outroVideoPath
    ) {
      const cleanOutro = cleanMediaFilePath(config.outroVideoPath);
      if (cleanOutro && (await this.fileHasAudioStream(cleanOutro))) {
        extraAudioClips.push({
          path: cleanOutro,
          delayMs: Math.round((outroStartFrame / fps) * 1000),
          durationSec: outroDurationInFrames / fps,
          playbackRate: 1.0,
        });
      }
    }

    const effectiveAudioPath =
      config.useRecitationVideoAudio && config.recitationVideoPath
        ? config.recitationVideoPath
        : config.customAudioPath;

    const isFullAudioMode = Boolean(
      effectiveAudioPath &&
        (config.recitationAudioMode === 'full-surah-file' ||
          config.hasCustomTimestamp ||
          (config.useRecitationVideoAudio && Boolean(config.recitationVideoPath)))
    );

    const buildAtempoChain = (rate: number): string[] => {
      const chain: string[] = [];
      if (Math.abs(rate - 1.0) > 0.005) {
        let remaining = rate;
        while (remaining > 2.0) {
          chain.push('atempo=2.0');
          remaining /= 2.0;
        }
        while (remaining < 0.5) {
          chain.push('atempo=0.5');
          remaining /= 0.5;
        }
        chain.push(`atempo=${remaining.toFixed(4)}`);
      }
      return chain;
    };

    const outDir = path.dirname(audioOutputPath);
    if (!fs.existsSync(outDir)) {
      fs.mkdirSync(outDir, { recursive: true });
    }

    const timedClips: Array<{
      path: string;
      delayMs: number;
      durationSec?: number;
      playbackRate: number;
      startOffsetSec?: number;
    }> = [...extraAudioClips];

    if (isFullAudioMode && effectiveAudioPath) {
      const cleanAudioPath = cleanMediaFilePath(effectiveAudioPath);
      if (!cleanAudioPath || !fs.existsSync(cleanAudioPath)) {
        console.warn('[RemotionRunner] Master audio fast-path: Source audio missing:', cleanAudioPath);
        return false;
      }

      let cursorFrame = scriptureStartFrame;
      let separatePreambleFrames = 0;
      for (const a of ayahs || []) {
        const dur = Math.max(1, a.durationInFrames || 0);
        if (a.isSeparatePreambleAudio) {
          separatePreambleFrames += dur;
          if (a.audioUrl) {
            const cleanPreamblePath = cleanMediaFilePath(a.audioUrl);
            if (!cleanPreamblePath || !fs.existsSync(cleanPreamblePath)) {
              console.warn('[RemotionRunner] Master audio fast-path: Preamble audio missing:', cleanPreamblePath);
              return false;
            }
            timedClips.push({
              path: cleanPreamblePath,
              delayMs: Math.round((cursorFrame / fps) * 1000),
              durationSec: dur / fps,
              playbackRate: a.preamblePlaybackRate ?? 1.0,
            });
          }
        }
        cursorFrame += dur;
      }

      let startOffsetSeconds = 0;
      if (ayahs && ayahs.length > 0) {
        const firstMainAyah = ayahs.find((a) => !a.isSeparatePreambleAudio) || ayahs[0];
        const offsetMs = firstMainAyah.audioStartMs || 0;
        if (offsetMs > 0) {
          startOffsetSeconds = offsetMs / 1000;
        }
      }

      timedClips.push({
        path: cleanAudioPath,
        delayMs: Math.round(((scriptureStartFrame + separatePreambleFrames) / fps) * 1000),
        playbackRate: speed,
        startOffsetSec: startOffsetSeconds,
      });
    } else {
      // Online CDN / per-ayah mode fast-path when all segments exist on disk (up to 45 segments)
      const audioItems = (ayahs || []).filter((a) => !a.isInterstitial && Boolean(a.audioUrl));
      if (audioItems.length === 0 || audioItems.length > 45) {
        return false;
      }

      let cursorFrame = scriptureStartFrame;
      for (const a of ayahs || []) {
        const dur = Math.max(1, a.durationInFrames || 0);
        if (!a.isInterstitial && a.audioUrl) {
          const cleanSegmentPath = cleanMediaFilePath(a.audioUrl);
          if (!cleanSegmentPath || !fs.existsSync(cleanSegmentPath)) {
            return false;
          }
          const isPreamble = Boolean(a.preambleType || a.ayah === -1 || a.ayah === 0);
          timedClips.push({
            path: cleanSegmentPath,
            delayMs: Math.round((cursorFrame / fps) * 1000),
            durationSec: dur / fps,
            playbackRate: a.preamblePlaybackRate ?? (isPreamble ? 1.0 : speed),
          });
        }
        cursorFrame += dur;
      }
    }

    if (timedClips.length === 0) return false;

    const ffmpegArgs: string[] = ['-hide_banner', '-y'];
    const masteringFilters = buildAudioMasteringFilters(
      config,
      totalDurationSeconds,
      Boolean(isSystemFfmpeg)
    );
    const masteringSuffix =
      masteringFilters.length > 0
        ? `,atrim=0:${totalDurationSeconds.toFixed(4)},asetpts=PTS-STARTPTS,${masteringFilters.join(',')}`
        : '';

    if (timedClips.length === 1 && !timedClips[0].durationSec) {
      const clip = timedClips[0];
      ffmpegArgs.push('-i', clip.path, '-vn');
      const filters: string[] = [];
      if (clip.startOffsetSec && clip.startOffsetSec > 0) {
        // Post-input trim avoids inaccurate bitrate-estimated MP3 -ss seeking on hour-long files
        filters.push(`atrim=start=${clip.startOffsetSec.toFixed(4)}`, 'asetpts=PTS-STARTPTS');
      }
      filters.push(...buildAtempoChain(clip.playbackRate));
      if (clip.delayMs > 0) filters.push(`adelay=${clip.delayMs}:all=1`);
      filters.push('apad');
      if (masteringFilters.length > 0) {
        filters.push(`atrim=0:${totalDurationSeconds.toFixed(4)}`, 'asetpts=PTS-STARTPTS', ...masteringFilters);
      }
      ffmpegArgs.push('-af', filters.join(','));
    } else {
      const filterChains: string[] = [];
      const mixLabels: string[] = [];

      timedClips.forEach((clip, idx) => {
        ffmpegArgs.push('-i', clip.path);

        const steps: string[] = [];
        if (clip.startOffsetSec && clip.startOffsetSec > 0) {
          steps.push(`atrim=start=${clip.startOffsetSec.toFixed(4)}`, 'asetpts=PTS-STARTPTS');
        }
        steps.push(...buildAtempoChain(clip.playbackRate));
        if (clip.durationSec && clip.durationSec > 0) {
          steps.push(`atrim=0:${clip.durationSec.toFixed(4)}`, 'asetpts=PTS-STARTPTS');
        }
        steps.push('aresample=48000', 'aformat=sample_fmts=fltp:channel_layouts=stereo');
        if (clip.delayMs > 0) {
          steps.push(`adelay=${clip.delayMs}:all=1`);
        }
        const label = `c${idx}`;
        filterChains.push(`[${idx}:a]${steps.join(',')}[${label}]`);
        mixLabels.push(`[${label}]`);
      });

      const combineOp =
        mixLabels.length === 1
          ? `${mixLabels[0]}apad${masteringSuffix}[outa]`
          : `${mixLabels.join('')}amix=inputs=${mixLabels.length}:duration=longest:dropout_transition=0:normalize=0,apad${masteringSuffix}[outa]`;
      filterChains.push(combineOp);
      ffmpegArgs.push('-filter_complex', filterChains.join(';'), '-map', '[outa]');
    }

    // Remotion's custom bundled FFmpeg requires explicit muxer format for audio containers
    if (audioOutputPath.endsWith('.m4a') || audioOutputPath.endsWith('.mp4')) {
      ffmpegArgs.push('-f', 'mp4');
    } else if (audioOutputPath.endsWith('.aac')) {
      ffmpegArgs.push('-f', 'adts');
    }

    ffmpegArgs.push(
      '-t',
      totalDurationSeconds.toFixed(4),
      '-c:a',
      'aac',
      '-b:a',
      '192k',
      audioOutputPath
    );

    console.log(
      `[RemotionRunner] Executing native FFmpeg master audio fast-path: clips=${timedClips.length}, mode=${isFullAudioMode ? 'full' : 'cdn'}, speed=${speed}, totalDuration=${totalDurationSeconds}s, mastering=${masteringFilters.length}`
    );

    if (systemFfmpegPath) {
      await new Promise<void>((resolve, reject) => {
        const audioProc = spawn(systemFfmpegPath, ffmpegArgs, {
          stdio: ['ignore', 'ignore', 'pipe'],
          windowsHide: true,
        });
        let errText = '';
        audioProc.stderr?.on('data', (d) => {
          if (errText.length < 8192) errText += d.toString();
        });
        cancelSignal?.(() => {
          try {
            audioProc.kill('SIGKILL');
          } catch {}
        });
        audioProc.on('error', reject);
        audioProc.on('close', (code) => {
          if (isCancelled?.() || code === 0) resolve();
          else reject(new Error(`Master audio FFmpeg failed (code ${code}): ${errText.trim()}`));
        });
      });
    } else {
      await RenderInternals.callFf({
        args: ffmpegArgs,
        bin: 'ffmpeg',
        indent: false,
        logLevel: 'info',
        binariesDirectory: binariesDirectory ?? null,
        cancelSignal,
      });
    }

    if (fs.existsSync(audioOutputPath) && fs.statSync(audioOutputPath).size > 512) {
      console.log(`[RemotionRunner] Master audio fast-path completed successfully: ${audioOutputPath}`);
      return true;
    }

    return false;
  }

  private async renderChunkWithSystemFfmpeg({
    hwInfo,
    config,
    ayahs,
    totalDurationInFrames,
    composition,
    bundleLocation,
    sharedBrowser,
    inputProps,
    chunk,
    concurrency,
    offthreadVideoThreads,
    chromiumOptions,
    binariesDirectory,
    cancelSignal,
    isCancelled,
    forceSoftware,
    hybridContext,
    chunkVideoPath,
    onFrameProgress,
    onChunkStats,
  }: {
    hwInfo: HardwareEncoderInfo;
    config: VideoTemplateConfig;
    ayahs: AyahSequenceData[];
    totalDurationInFrames: number;
    composition: any;
    bundleLocation: string;
    sharedBrowser: any;
    inputProps: QuranVideoCompositionProps;
    chunk: { startFrame: number; endFrame: number; durationInFrames: number };
    concurrency: number;
    offthreadVideoThreads: number;
    chromiumOptions: {
      enableMultiProcessOnLinux: boolean;
      disableWebSecurity: boolean;
      gl: 'angle' | 'angle-egl' | null;
    };
    binariesDirectory?: string;
    cancelSignal: any;
    isCancelled: () => boolean;
    forceSoftware: boolean;
    hybridContext: {
      mode: 'recitation-video' | 'single-loop' | 'multi-clip';
      scriptureStartFrame: number;
      outroStartFrame: number;
      hasPrecedingFadeIn: boolean;
      width: number;
      height: number;
      recitationVideoPath?: string;
      recitationStartFromFrame: number;
      sourceColorInfo?: SourceColorInfo;
      supportsTonemap?: boolean;
      vignetteMaskPath?: string | null;
      sequences: ComputedClipSequence[];
      proxyMap: Map<string, BackgroundProxyEntry>;
      clipToCacheKey: Map<number, string>;
    } | null;
    chunkVideoPath: string;
    onFrameProgress: (info: {
      outputFramesDone: number;
      uniqueFramesRendered: number;
      backpressureWallMs: number;
      nowMs: number;
    }) => void;
    onChunkStats?: (stats: {
      uniqueRendered: number;
      startupMs: number;
      chromiumActiveMs: number;
      ffmpegDrainMs: number;
      backpressureWallMs: number;
      endMs: number;
    }) => void;
  }): Promise<{ encoderUsed: string; isHardware: boolean }> {
    const fps = config.fps || 30;
    const exportQuality = config.exportQuality || 'balanced';
    const enc = hwAccelService.buildVideoEncodeArgs(hwInfo, {
      resolution: config.resolution || '1080p',
      exportQuality,
      useHardwareEncoder: config.useHardwareEncoder !== false,
      fps,
      forceSoftware,
    });

    const chunkDurationFrames = Math.max(1, chunk.endFrame - chunk.startFrame + 1);
    const ffmpegArgs: string[] = ['-hide_banner', '-loglevel', 'error', '-y', ...enc.preInputArgs];

    if (hybridContext) {
      const bgSpec = backgroundMediaOptimizer.buildChunkBackgroundSpec({
        chunkStartFrame: chunk.startFrame,
        chunkEndFrame: chunk.endFrame,
        scriptureStartFrame: hybridContext.scriptureStartFrame,
        outroStartFrame: hybridContext.outroStartFrame,
        hasPrecedingFadeIn: hybridContext.hasPrecedingFadeIn,
        width: hybridContext.width,
        height: hybridContext.height,
        fps,
        mode: hybridContext.mode,
        recitationVideoPath: hybridContext.recitationVideoPath,
        recitationStartFromFrame: hybridContext.recitationStartFromFrame,
        sequences: hybridContext.sequences,
        proxyMap: hybridContext.proxyMap,
        clipToCacheKey: hybridContext.clipToCacheKey,
        overlayOpacity: config.overlayOpacity ?? 0.45,
        vignetteIntensity: config.vignetteIntensity ?? 0.85,
        colorGrade: config.backgroundColorGrade || 'natural',
        backgroundBlur: config.backgroundBlur ?? 0,
        backgroundFilmGrain: config.backgroundFilmGrain ?? 0,
        hwDecodeAccel: forceSoftware ? null : hwInfo.hwDecodeAccel,
        sourceColorInfo: hybridContext.sourceColorInfo,
        supportsTonemap: hybridContext.supportsTonemap,
        vignetteMaskPath: hybridContext.vignetteMaskPath,
      });

      const overlayGraph = bgSpec.useYuv420Overlay
        ? `${bgSpec.filterPrefix};[${bgSpec.foregroundInputIndex}:v]scale=out_color_matrix=bt709:out_range=tv:flags=lanczos,format=yuva420p[fg];[${bgSpec.bgOutputLabel}][fg]overlay=0:0:shortest=1:format=yuv420,${enc.yuvVfSuffix}[outv]`
        : `${bgSpec.filterPrefix};[${bgSpec.bgOutputLabel}][${bgSpec.foregroundInputIndex}:v]overlay=0:0:shortest=1:format=rgb,${enc.vfSuffix}[outv]`;

      ffmpegArgs.push(
        ...bgSpec.inputArgs,
        '-framerate',
        String(fps),
        '-f',
        'image2pipe',
        '-vcodec',
        'png',
        '-i',
        'pipe:0',
        '-filter_complex',
        overlayGraph,
        '-map',
        '[outv]'
      );
    } else {
      ffmpegArgs.push(
        '-framerate',
        String(fps),
        '-f',
        'image2pipe',
        '-vcodec',
        'mjpeg',
        '-i',
        'pipe:0',
        '-vf',
        enc.vfSuffix
      );
    }

    ffmpegArgs.push(
      '-an',
      '-frames:v',
      String(chunkDurationFrames),
      ...enc.codecArgs,
      chunkVideoPath
    );

    const ffProc = spawn(hwInfo.ffmpegPath, ffmpegArgs, {
      stdio: ['pipe', 'pipe', 'pipe'],
      windowsHide: true,
    });

    let stderrBuf = '';
    ffProc.stderr?.on('data', (d) => {
      if (stderrBuf.length < 16384) {
        stderrBuf += d.toString();
      }
    });

    let ffmpegClosed = false;
    let pipeError: Error | null = null;
    const backpressureWaiters: Array<() => void> = [];
    const notifyWaiters = () => {
      while (backpressureWaiters.length > 0) {
        const w = backpressureWaiters.shift();
        w?.();
      }
    };

    ffProc.stdin?.on('error', (err: any) => {
      if (err?.code !== 'EPIPE') {
        pipeError = err instanceof Error ? err : new Error(String(err));
      }
      ffmpegClosed = true;
      notifyWaiters();
    });

    const ffExitPromise = new Promise<void>((resolve, reject) => {
      ffProc.on('error', (err) => {
        ffmpegClosed = true;
        pipeError = err;
        notifyWaiters();
        reject(err);
      });
      ffProc.on('close', (code, signal) => {
        ffmpegClosed = true;
        notifyWaiters();
        if (isCancelled()) {
          resolve();
        } else if (code === 0) {
          resolve();
        } else {
          reject(
            new Error(
              `FFmpeg (${enc.encoderUsed}) exited with code ${code}${signal ? ` (${signal})` : ''}: ${stderrBuf.trim() || 'unknown error'}`
            )
          );
        }
      });
    });

    cancelSignal(() => {
      ffmpegClosed = true;
      try {
        ffProc.kill('SIGKILL');
      } catch {}
      notifyWaiters();
    });

    const dedupEligibility = checkForegroundDedupEligibility(config, Boolean(hybridContext));
    let dedupPlan: ChunkFrameDedupPlan | null = null;
    if (dedupEligibility.eligible) {
      const candidatePlan = planChunkForegroundFrames({
        config,
        ayahs,
        totalDurationInFrames,
        chunkStartFrame: chunk.startFrame,
        chunkEndFrame: chunk.endFrame,
        isHybridVideoBackground: Boolean(hybridContext),
      });
      if (candidatePlan.uniqueFrames.length < chunkDurationFrames) {
        dedupPlan = candidatePlan;
        console.log(
          `[RemotionRunner] Foreground frame dedup: rendering ${dedupPlan.uniqueFrames.length}/${chunkDurationFrames} frames (${dedupPlan.savingsPercent}% skipped) for frames ${chunk.startFrame}–${chunk.endFrame}`
        );
      }
    }

    const useDedup = Boolean(dedupPlan);
    const pendingFrames = new Map<number, Buffer>();
    const refCounts = dedupPlan ? new Map<number, number>(dedupPlan.runLengths) : null;
    let nextExpectedFrame = chunk.startFrame;
    let flushActive: Promise<void> | null = null;

    const writeBuffer = async (buf: Buffer): Promise<void> => {
      if (ffmpegClosed || pipeError || !ffProc.stdin || ffProc.stdin.destroyed) {
        throw pipeError || new Error('FFmpeg stdin closed unexpectedly');
      }
      const canContinue = ffProc.stdin.write(buf);
      if (!canContinue) {
        await new Promise<void>((resolve) => {
          const onDone = () => {
            ffProc.stdin?.removeListener('drain', onDone);
            ffProc.stdin?.removeListener('close', onDone);
            resolve();
          };
          ffProc.stdin?.once('drain', onDone);
          ffProc.stdin?.once('close', onDone);
          if (ffmpegClosed) onDone();
        });
      }
    };

    const hasMoreToFlush = (): boolean => {
      if (nextExpectedFrame > chunk.endFrame) return false;
      if (dedupPlan) {
        const srcFrame = dedupPlan.frameToSource[nextExpectedFrame - chunk.startFrame];
        return pendingFrames.has(srcFrame);
      }
      return pendingFrames.has(nextExpectedFrame);
    };

    const chunkStartTime = Date.now();
    let firstFrameAtMs: number | null = null;
    let uniqueFramesRendered = 0;
    let latestOutputFramesDone = 0;
    let lastProgressEmitMs = 0;

    // Reference-counted union interval tracker so overlapping worker waits are never double-counted
    let activeBackpressureWaiters = 0;
    let bpIntervalStartMs: number | null = null;
    let backpressureAccumMs = 0;

    const enterBackpressure = () => {
      if (activeBackpressureWaiters === 0) {
        bpIntervalStartMs = Date.now();
      }
      activeBackpressureWaiters++;
    };
    const exitBackpressure = () => {
      if (activeBackpressureWaiters <= 0) return;
      activeBackpressureWaiters--;
      if (activeBackpressureWaiters === 0 && bpIntervalStartMs !== null) {
        backpressureAccumMs += Math.max(0, Date.now() - bpIntervalStartMs);
        bpIntervalStartMs = null;
      }
    };
    const getBackpressureWallMs = (nowMs: number): number =>
      backpressureAccumMs +
      (bpIntervalStartMs !== null ? Math.max(0, nowMs - bpIntervalStartMs) : 0);

    const emitFrameProgress = (force = false) => {
      if (isCancelled()) return;
      const nowMs = Date.now();
      if (!force && nowMs - lastProgressEmitMs < 250) return;
      lastProgressEmitMs = nowMs;
      onFrameProgress({
        outputFramesDone: latestOutputFramesDone,
        uniqueFramesRendered,
        backpressureWallMs: getBackpressureWallMs(nowMs),
        nowMs,
      });
    };

    const triggerFlush = (): Promise<void> => {
      if (flushActive) return flushActive;
      if (!hasMoreToFlush() || ffmpegClosed || pipeError || isCancelled()) {
        return Promise.resolve();
      }

      let finishedSync = false;
      const promise = (async () => {
        try {
          if (dedupPlan && refCounts) {
            let flushedAny = false;
            while (
              nextExpectedFrame <= chunk.endFrame &&
              !ffmpegClosed &&
              !pipeError &&
              !isCancelled()
            ) {
              const srcFrame = dedupPlan.frameToSource[nextExpectedFrame - chunk.startFrame];
              const buf = pendingFrames.get(srcFrame);
              if (!buf) break;
              const remaining = (refCounts.get(srcFrame) || 1) - 1;
              if (remaining <= 0) {
                pendingFrames.delete(srcFrame);
                refCounts.delete(srcFrame);
              } else {
                refCounts.set(srcFrame, remaining);
              }
              nextExpectedFrame++;
              flushedAny = true;
              notifyWaiters();
              await writeBuffer(buf);
            }
            if (flushedAny && !isCancelled()) {
              latestOutputFramesDone = nextExpectedFrame - chunk.startFrame;
              emitFrameProgress(latestOutputFramesDone >= chunkDurationFrames);
            }
          } else {
            while (
              pendingFrames.has(nextExpectedFrame) &&
              !ffmpegClosed &&
              !pipeError &&
              !isCancelled()
            ) {
              const buf = pendingFrames.get(nextExpectedFrame)!;
              pendingFrames.delete(nextExpectedFrame);
              nextExpectedFrame++;
              notifyWaiters();
              await writeBuffer(buf);
            }
          }
        } catch (err) {
          if (!pipeError) {
            pipeError = err instanceof Error ? err : new Error(String(err));
          }
          ffmpegClosed = true;
          notifyWaiters();
        } finally {
          finishedSync = true;
          flushActive = null;
          if (hasMoreToFlush() && !ffmpegClosed && !pipeError && !isCancelled()) {
            void triggerFlush();
          }
        }
      })();

      if (!finishedSync) {
        flushActive = promise;
      }
      return promise;
    };

    const effectiveInputProps: QuranVideoCompositionProps = hybridContext
      ? { ...inputProps, renderBackground: false }
      : inputProps;

    // Remotion renderFrames() feeds composition.props (serializedResolvedPropsWithCustomSchema)
    // to window.remotion_setBundleMode(), so renderBackground MUST be updated on composition.props too.
    const effectiveComposition = hybridContext
      ? {
          ...composition,
          props: {
            ...(composition?.props || {}),
            renderBackground: false,
          },
        }
      : composition;

    const renderScale = getRenderScale(config.resolution);
    let renderFramesFinishedAtMs = chunkStartTime;

    try {
      await renderFrames({
        composition: effectiveComposition,
        serveUrl: bundleLocation,
        outputDir: null,
        scale: renderScale,
        ...(dedupPlan
          ? { frames: dedupPlan.uniqueFrames }
          : { frameRange: [chunk.startFrame, chunk.endFrame] as [number, number] }),
        inputProps: effectiveInputProps as unknown as Record<string, unknown>,
        ...(hybridContext
          ? { imageFormat: 'png' as const }
          : {
              imageFormat: 'jpeg' as const,
              jpegQuality: exportQuality === 'master' ? 98 : 92,
            }),
        concurrency,
        offthreadVideoThreads,
        puppeteerInstance: sharedBrowser,
        chromiumOptions,
        binariesDirectory,
        cancelSignal,
        muted: true,
        onStart: () => {},
        onFrameUpdate: (framesRendered) => {
          if (isCancelled() || useDedup) return;
          if (firstFrameAtMs === null && framesRendered > 0) {
            firstFrameAtMs = Date.now();
          }
          latestOutputFramesDone = Math.max(latestOutputFramesDone, framesRendered);
          emitFrameProgress(framesRendered >= chunkDurationFrames);
        },
        onFrameBuffer: async (buffer, frame) => {
          if (isCancelled() || ffmpegClosed || pipeError) return;
          if (firstFrameAtMs === null) {
            firstFrameAtMs = Date.now();
          }
          uniqueFramesRendered++;
          pendingFrames.set(frame, buffer);
          const fl = triggerFlush();
          if (useDedup) {
            emitFrameProgress(false);
          }
          if (pendingFrames.size >= Math.max(8, concurrency * 3) && !ffmpegClosed && !pipeError) {
            enterBackpressure();
            try {
              await Promise.race([
                fl,
                new Promise<void>((resolve) => {
                  backpressureWaiters.push(resolve);
                }),
              ]);
            } finally {
              exitBackpressure();
            }
          }
        },
      });

      renderFramesFinishedAtMs = Date.now();

      while (hasMoreToFlush() && !ffmpegClosed && !pipeError && !isCancelled()) {
        await triggerFlush();
      }
      if (pipeError && !isCancelled()) {
        throw pipeError;
      }
    } catch (renderErr) {
      ffmpegClosed = true;
      try {
        ffProc.kill('SIGKILL');
      } catch {}
      throw renderErr;
    }

    try {
      ffProc.stdin?.end();
    } catch {}

    await ffExitPromise;

    if (onChunkStats && !isCancelled()) {
      const endMs = Date.now();
      const totalBpMs = getBackpressureWallMs(endMs);
      const startupMs =
        firstFrameAtMs !== null
          ? Math.max(0, firstFrameAtMs - chunkStartTime)
          : Math.min(1500, (endMs - chunkStartTime) * 0.2);
      const chromiumActiveMs =
        firstFrameAtMs !== null
          ? Math.max(0, renderFramesFinishedAtMs - firstFrameAtMs)
          : Math.max(0, renderFramesFinishedAtMs - chunkStartTime - startupMs);
      const ffmpegDrainMs = Math.max(0, endMs - renderFramesFinishedAtMs);
      onChunkStats({
        uniqueRendered: uniqueFramesRendered || (dedupPlan ? dedupPlan.uniqueFrames.length : chunkDurationFrames),
        startupMs,
        chromiumActiveMs,
        ffmpegDrainMs,
        backpressureWallMs: totalBpMs,
        endMs,
      });
    }

    return { encoderUsed: enc.encoderUsed, isHardware: enc.isHardware };
  }

  public async renderVideo(
    jobId: string,
    config: VideoTemplateConfig,
    ayahs: AyahSequenceData[],
    totalDurationInFrames: number,
    outputPath: string,
    mainWindow: BrowserWindow,
    options?: { forceFresh?: boolean }
  ): Promise<void> {
    mainWindow.webContents.send('render:progress', {
      jobId,
      progress: 0.02,
      status: 'rendering',
      message: 'Initializing render session and checkpoint engine...',
    });

    const { cancelSignal, cancel } = makeCancelSignal();
    let isCancelled = false;

    this.activeJobs.set(jobId, {
      cancel: () => {
        isCancelled = true;
        try {
          cancel();
        } catch (e) {
          // ignore
        }
      },
    });

    let currentSessionDir: string | null = null;
    let currentManifest: any = null;
    let sharedBrowser: any = null;

    try {
      // 0. Initialize or restore session checkpoint
      const { manifest, sessionDir, isResumed } = renderSessionManager.initOrCreateSession(
        config,
        totalDurationInFrames,
        outputPath,
        options?.forceFresh
      );
      currentSessionDir = sessionDir;
      currentManifest = manifest;

      const prebundled = this.getPrebundledPath();
      let bundleLocation: string;

      if (app?.isPackaged && prebundled) {
        bundleLocation = prebundled;
        mainWindow.webContents.send('render:progress', {
          jobId,
          progress: 0.06,
          status: 'rendering',
          message: 'Loading pre-bundled composition...',
        });
      } else if (prebundled && !fs.existsSync(path.join(process.cwd(), 'src/remotion/index.ts'))) {
        bundleLocation = prebundled;
        mainWindow.webContents.send('render:progress', {
          jobId,
          progress: 0.06,
          status: 'rendering',
          message: 'Loading pre-bundled composition...',
        });
      } else {
        const bundleSig = this.computeDevBundleSignature();
        if (
          this.cachedDevBundle &&
          this.cachedDevBundle.signature === bundleSig &&
          fs.existsSync(this.cachedDevBundle.location)
        ) {
          bundleLocation = this.cachedDevBundle.location;
          console.log('[RemotionRunner] Reusing cached Remotion dev bundle across export.');
          mainWindow.webContents.send('render:progress', {
            jobId,
            progress: 0.06,
            status: 'rendering',
            message: 'Reusing cached composition bundle...',
          });
        } else {
          const entryPoint = this.resolveEntryPoint();
          bundleLocation = await bundle({
            entryPoint,
            publicDir: path.resolve('public'),
            onProgress: (progress) => {
              if (isCancelled) return;
              mainWindow.webContents.send('render:progress', {
                jobId,
                progress: progress * 0.06,
                status: 'rendering',
                message: `Preparing bundles (${Math.round(progress * 100)}%)...`,
              });
            },
          });
          this.cachedDevBundle = { signature: bundleSig, location: bundleLocation };
        }
      }

      if (isCancelled) {
        this.activeJobs.delete(jobId);
        mainWindow.webContents.send('render:progress', {
          jobId,
          progress: 0,
          status: 'cancelled',
          message: 'Render cancelled',
        });
        return;
      }

      // Ensure local media streaming server is active so headless Chromium can fetch custom videos and audio
      await localMediaServer.start();

      const cleanMediaFilePath = (rawPath?: string | null): string => {
        if (!rawPath) return '';
        let clean = rawPath;
        if (clean.startsWith('app-media://local/')) {
          clean = clean.slice('app-media://local'.length);
        } else if (clean.startsWith('app-media://local')) {
          clean = clean.slice('app-media://local'.length);
        } else if (clean.startsWith('app-media://')) {
          clean = clean.replace(/^app-media:\/\/(\/)?/, '/');
        }
        clean = decodeURIComponent(clean);
        if (/^\/[a-zA-Z]:/.test(clean)) {
          clean = clean.slice(1);
        } else if (
          !/^[a-zA-Z]:/.test(clean) &&
          !clean.startsWith('/') &&
          !clean.startsWith('http://') &&
          !clean.startsWith('https://') &&
          !clean.startsWith('data:') &&
          !clean.startsWith('blob:')
        ) {
          clean = '/' + clean;
        }
        return clean;
      };

      const probeDuration = async (filePath?: string | null): Promise<number | undefined> => {
        try {
          if (!filePath) return undefined;
          const cleanPath = cleanMediaFilePath(filePath);
          if (!fs.existsSync(cleanPath)) return undefined;
          const st = fs.statSync(cleanPath);
          const cacheKey = `${path.resolve(cleanPath)}|${st.mtimeMs}|${st.size}`;
          const cached = this.probedDurationCache.get(cacheKey);
          if (cached !== undefined) return cached;
          const { Input, FilePathSource, ALL_FORMATS } = require('mediabunny');
          const input = new Input({
            formats: ALL_FORMATS,
            source: new FilePathSource(cleanPath),
          });
          const duration = await input.computeDuration();
          if (typeof duration === 'number' && !isNaN(duration) && duration > 0) {
            this.probedDurationCache.set(cacheKey, duration);
            return duration;
          }
          return undefined;
        } catch {
          return undefined;
        }
      };

      // Guarantee every video clip has a deterministic pre-probed duration before rendering
      const rawClipsWithDuration: BackgroundClip[] = await Promise.all(
        (config.backgroundClips || []).map(async (clip) => {
          let duration = clip.sourceDurationSeconds;
          const isVideo = clip.type === 'video' || /\.(mp4|webm|mov|mkv|m4v)(\?.*)?$/i.test(clip.source);
          if (isVideo && (!duration || duration <= 0)) {
            duration = await probeDuration(clip.source);
          }
          return {
            ...clip,
            sourceDurationSeconds: duration,
          };
        })
      );

      if (rawClipsWithDuration.length === 0 && config.backgroundPath) {
        const isVideo = config.backgroundType === 'video' || /\.(mp4|webm|mov|mkv|m4v)(\?.*)?$/i.test(config.backgroundPath);
        const duration = isVideo ? await probeDuration(config.backgroundPath) : undefined;
        rawClipsWithDuration.push({
          id: 'single',
          type: config.backgroundType,
          source: config.backgroundPath,
          name: 'Single Background',
          percentage: 100,
          durationRatio: 1,
          speed: 1,
          loopVideo: isVideo,
          autoFitSpeed: !isVideo,
          sourceDurationSeconds: duration,
          trimStartSeconds: 0,
          kenBurns: config.kenBurnsEffect,
          transition: 'cut',
          transitionDurationFrames: 0,
        });
      }

      const preparedClips: BackgroundClip[] = rawClipsWithDuration.map((clip) => ({
        ...clip,
        source: localMediaServer.getMediaUrl(clip.source),
      }));

      const configWithProbedClips: VideoTemplateConfig = {
        ...config,
        backgroundClips: rawClipsWithDuration,
      };

      // Sanitize logo path if present
      let sanitizedLogoPath: string | undefined = undefined;
      if (config.logoPath) {
        const cleanLogo = cleanMediaFilePath(config.logoPath);
        if (cleanLogo.startsWith('http://') || cleanLogo.startsWith('https://') || cleanLogo.startsWith('data:')) {
          sanitizedLogoPath = cleanLogo;
        } else if (fs.existsSync(cleanLogo)) {
          sanitizedLogoPath = localMediaServer.getMediaUrl(cleanLogo);
        } else {
          console.warn(`[RemotionRunner] Logo file not found on disk, ignoring: ${cleanLogo}`);
          sanitizedLogoPath = undefined;
        }
      }

      let sanitizedIntroVideoPath: string | undefined = undefined;
      if (config.introVideoPath) {
        const cleanIntro = cleanMediaFilePath(config.introVideoPath);
        if (cleanIntro.startsWith('http://') || cleanIntro.startsWith('https://')) {
          sanitizedIntroVideoPath = cleanIntro;
        } else if (fs.existsSync(cleanIntro)) {
          sanitizedIntroVideoPath = localMediaServer.getMediaUrl(cleanIntro);
        } else {
          console.warn(`[RemotionRunner] Intro video not found on disk, ignoring: ${cleanIntro}`);
          sanitizedIntroVideoPath = undefined;
        }
      }

      let sanitizedIntroCustomLogo: string | undefined = undefined;
      if (config.introCustomLogo) {
        const cleanIntroLogo = cleanMediaFilePath(config.introCustomLogo);
        if (cleanIntroLogo.startsWith('http://') || cleanIntroLogo.startsWith('https://') || cleanIntroLogo.startsWith('data:')) {
          sanitizedIntroCustomLogo = cleanIntroLogo;
        } else if (fs.existsSync(cleanIntroLogo)) {
          sanitizedIntroCustomLogo = localMediaServer.getMediaUrl(cleanIntroLogo);
        } else {
          sanitizedIntroCustomLogo = undefined;
        }
      }

      let sanitizedOutroVideoPath: string | undefined = undefined;
      if (config.outroVideoPath) {
        const cleanOutro = cleanMediaFilePath(config.outroVideoPath);
        if (cleanOutro.startsWith('http://') || cleanOutro.startsWith('https://')) {
          sanitizedOutroVideoPath = cleanOutro;
        } else if (fs.existsSync(cleanOutro)) {
          sanitizedOutroVideoPath = localMediaServer.getMediaUrl(cleanOutro);
        } else {
          console.warn(`[RemotionRunner] Outro video not found on disk, ignoring: ${cleanOutro}`);
          sanitizedOutroVideoPath = undefined;
        }
      }

      let sanitizedOutroCustomLogo: string | undefined = undefined;
      if (config.outroCustomLogo) {
        const cleanOutroLogo = cleanMediaFilePath(config.outroCustomLogo);
        if (cleanOutroLogo.startsWith('http://') || cleanOutroLogo.startsWith('https://') || cleanOutroLogo.startsWith('data:')) {
          sanitizedOutroCustomLogo = cleanOutroLogo;
        } else if (fs.existsSync(cleanOutroLogo)) {
          sanitizedOutroCustomLogo = localMediaServer.getMediaUrl(cleanOutroLogo);
        } else {
          sanitizedOutroCustomLogo = undefined;
        }
      }

      // Sanitize recitation video path if present
      let sanitizedRecitationVideoPath: string | undefined = undefined;
      if (config.recitationVideoPath) {
        const cleanRecitationVideo = cleanMediaFilePath(config.recitationVideoPath);
        if (cleanRecitationVideo.startsWith('http://') || cleanRecitationVideo.startsWith('https://')) {
          sanitizedRecitationVideoPath = cleanRecitationVideo;
        } else if (fs.existsSync(cleanRecitationVideo)) {
          sanitizedRecitationVideoPath = localMediaServer.getMediaUrl(cleanRecitationVideo);
        } else {
          sanitizedRecitationVideoPath = localMediaServer.getMediaUrl(cleanRecitationVideo);
        }
      }

      // Sanitize custom reciter portrait path if present
      let sanitizedCustomReciterImagePath: string | undefined = undefined;
      if (config.customReciterImagePath) {
        const cleanReciterImg = cleanMediaFilePath(config.customReciterImagePath);
        if (
          cleanReciterImg.startsWith('http://') ||
          cleanReciterImg.startsWith('https://') ||
          cleanReciterImg.startsWith('data:')
        ) {
          sanitizedCustomReciterImagePath = cleanReciterImg;
        } else if (fs.existsSync(cleanReciterImg)) {
          sanitizedCustomReciterImagePath = localMediaServer.getMediaUrl(cleanReciterImg);
        }
      }

      // Convert any local filesystem or app-media paths into HTTP streaming URLs for Headless Chrome
      const sanitizedConfig: VideoTemplateConfig = {
        ...config,
        logoPath: sanitizedLogoPath,
        customReciterImagePath: sanitizedCustomReciterImagePath,
        introCustomLogo: sanitizedIntroCustomLogo,
        introVideoPath: sanitizedIntroVideoPath,
        outroCustomLogo: sanitizedOutroCustomLogo,
        outroVideoPath: sanitizedOutroVideoPath,
        backgroundPath: localMediaServer.getMediaUrl(config.backgroundPath),
        backgroundClips: preparedClips,
        customAudioPath: config.customAudioPath
          ? localMediaServer.getMediaUrl(config.customAudioPath)
          : undefined,
        bismillahCustomAudioPath: config.bismillahCustomAudioPath
          ? localMediaServer.getMediaUrl(config.bismillahCustomAudioPath)
          : undefined,
        taawwudhCustomAudioPath: config.taawwudhCustomAudioPath
          ? localMediaServer.getMediaUrl(config.taawwudhCustomAudioPath)
          : undefined,
        recitationVideoPath: sanitizedRecitationVideoPath,
      };

      // Ensure all recitation audio tracks are cached locally on disk before rendering begins
      const cachedLocalAyahs: AyahSequenceData[] = [];
      const sanitizedAyahs: AyahSequenceData[] = [];
      const totalAyahs = (ayahs || []).length;
      for (let i = 0; i < totalAyahs; i++) {
        if (isCancelled) break;
        const ayah = ayahs[i];
        let localAudio = ayah.audioUrl;

        if (localAudio) {
          const isRemote = localAudio.startsWith('http://') || localAudio.startsWith('https://');
          const remoteUrl = isRemote ? localAudio : recitationService.getRemoteUrlForPath(localAudio);

          let destPath = localAudio;
          if (isRemote) {
            const reciters = recitationService.getReciters();
            if (ayah.ayah === -1) {
              const tIdx =
                config.taawwudhReciterIndex !== undefined
                  ? config.taawwudhReciterIndex
                  : config.reciterIndex;
              const tReciter = reciters[tIdx] || reciters[0];
              const cacheDir = recitationService.getAudioCacheDir(
                localAudio.includes('Alafasy_128kbps') ? null : tReciter
              );
              destPath = path.join(
                cacheDir,
                localAudio.includes('Alafasy_128kbps') ? 'audhubillah_alafasy.mp3' : 'audhubillah.mp3'
              );
            } else if (ayah.ayah === 0) {
              const bIdx =
                config.bismillahAudioSource === 'specific-qari' &&
                config.bismillahReciterIndex !== undefined
                  ? config.bismillahReciterIndex
                  : config.reciterIndex;
              const bReciter = reciters[bIdx] || reciters[0];
              const cacheDir = recitationService.getAudioCacheDir(bReciter);
              destPath = path.join(cacheDir, '001001.mp3');
            } else {
              const reciter = reciters[config.reciterIndex] || reciters[0];
              const cacheDir = recitationService.getAudioCacheDir(reciter);
              const surahPadded = String(ayah.surah).padStart(3, '0');
              const ayahPadded = String(ayah.ayah).padStart(3, '0');
              destPath = path.join(cacheDir, `${surahPadded}${ayahPadded}.mp3`);
            }
          }

          let isCached = false;
          try {
            isCached = fs.existsSync(destPath) && fs.statSync(destPath).size > 512;
          } catch {}

          if (!isCached && remoteUrl) {
            mainWindow.webContents.send('render:progress', {
              jobId,
              progress: 0.06 + (i / totalAyahs) * 0.04,
              status: 'rendering',
              message: `Caching recitation audio for offline render (${i + 1}/${totalAyahs})...`,
            });
            localAudio = await recitationService.ensureAudioCached(remoteUrl, destPath);
          } else if (isCached) {
            localAudio = destPath;
          }
        }

        cachedLocalAyahs.push({
          ...ayah,
          audioUrl: localAudio,
        });
        sanitizedAyahs.push({
          ...ayah,
          audioUrl: localMediaServer.getMediaUrl(localAudio),
        });
      }

      const reciters = recitationService.getReciters();
      const reciter = resolveActiveReciterInfo(sanitizedConfig, reciters);

      const effectiveRawAudioPath =
        config.useRecitationVideoAudio && config.recitationVideoPath
          ? cleanMediaFilePath(config.recitationVideoPath)
          : config.customAudioPath
          ? cleanMediaFilePath(config.customAudioPath)
          : '';
      const isFullAudioEnvNeeded = Boolean(
        config.showWaveform &&
          effectiveRawAudioPath &&
          (config.recitationAudioMode === 'full-surah-file' ||
            config.hasCustomTimestamp ||
            (config.useRecitationVideoAudio && Boolean(config.recitationVideoPath)))
      );
      const fullAudioWaveformEnvelope = isFullAudioEnvNeeded
        ? await recitationService.getWaveformEnvelope(effectiveRawAudioPath)
        : null;

      const inputProps: QuranVideoCompositionProps = {
        config: sanitizedConfig,
        ayahs: sanitizedAyahs,
        totalDurationInFrames,
        reciterInfo: reciter,
        mediaServerPort: localMediaServer.getPort(),
        fullAudioWaveformEnvelope: fullAudioWaveformEnvelope || undefined,
      };

      // 1. Resolve browser, hardware encoder, and compositor binaries
      const browserExecutable = await this.resolveBrowserExecutable(jobId, mainWindow);
      const binariesDirectory = this.getBinariesDirectory();
      const hwInfo = await hwAccelService.detectHardwareEncoder();

      if (isCancelled) {
        this.activeJobs.delete(jobId);
        mainWindow.webContents.send('render:progress', {
          jobId,
          progress: 0,
          status: 'cancelled',
          message: 'Render cancelled',
        });
        return;
      }

      const cpuCount = require('os').cpus().length || 4;
      const is4K = config.resolution === '4k';
      const is720p = config.resolution === '720p';
      const renderScale = getRenderScale(config.resolution);
      const exportQuality = config.exportQuality || 'balanced';
      const perfMode: ExportPerformanceMode = config.exportPerformanceMode || 'high';
      const preferHwEncoder =
        config.useHardwareEncoder !== false && exportQuality !== 'master';

      const concurrency = resolveWorkerConcurrency(hwInfo, is4K, perfMode);
      const offthreadVideoThreads =
        perfMode === 'turbo'
          ? Math.min(cpuCount, Math.max(4, Math.floor(cpuCount * 0.75)))
          : perfMode === 'balanced'
          ? Math.max(2, Math.min(6, Math.floor(cpuCount * 0.5)))
          : Math.min(8, Math.max(3, Math.floor(cpuCount * 0.6)));
      const resolvedGl: 'angle' | 'angle-egl' | null =
        process.platform === 'linux' && config.useGpuRasterization === true
          ? 'angle-egl'
          : hwInfo.chromiumGl;
      const chromiumOptions = {
        enableMultiProcessOnLinux: true,
        disableWebSecurity: true,
        gl: resolvedGl,
      };

      const x264Preset =
        exportQuality === 'fast'
          ? 'ultrafast'
          : exportQuality === 'master'
          ? 'medium'
          : 'veryfast';

      const crfValue = is4K
        ? exportQuality === 'fast'
          ? 22
          : exportQuality === 'master'
          ? 15
          : 18
        : is720p
        ? exportQuality === 'fast'
          ? 26
          : exportQuality === 'master'
          ? 19
          : 23
        : exportQuality === 'fast'
        ? 25
        : exportQuality === 'master'
        ? 18
        : 22;

      const hwBitrate = is4K
        ? exportQuality === 'fast'
          ? '24M'
          : '36M'
        : is720p
        ? exportQuality === 'fast'
          ? '4.5M'
          : '6.5M'
        : exportQuality === 'fast'
        ? '8M'
        : '13M';

      mainWindow.webContents.send('render:progress', {
        jobId,
        progress: 0.1,
        status: 'rendering',
        message: `Starting ${hwInfo.displayName} render engine (${concurrency} workers • ${perfMode})...`,
      });

      // Check hybrid eligibility before selectComposition so Chromium never fetches background
      // OffthreadVideo frames via /proxy when FFmpeg handles the background layer.
      const hybridEligibility = backgroundMediaOptimizer.canUseHybridBackgroundCompositor(
        configWithProbedClips,
        cleanMediaFilePath,
        hwInfo
      );

      // Open ONE persistent browser instance shared across selectComposition and all chunks
      // Match Chromium deviceScaleFactor to target output resolution (720p / 1080p / 4K)
      sharedBrowser = await openBrowser('chrome', {
        browserExecutable,
        chromiumOptions,
        forceDeviceScaleFactor: renderScale,
      });

      // 2. Select Composition
      const selectProps: QuranVideoCompositionProps = hybridEligibility.eligible
        ? { ...inputProps, renderBackground: false }
        : inputProps;

      const composition = await selectComposition({
        serveUrl: bundleLocation,
        id: 'QuranVideo',
        inputProps: selectProps as unknown as Record<string, unknown>,
        puppeteerInstance: sharedBrowser,
        binariesDirectory,
      });

      console.log(
        `[RemotionRunner] Configured render performance: cpuCount=${cpuCount}, mode=${perfMode}, concurrency=${concurrency}, offthreadVideoThreads=${offthreadVideoThreads}, scale=${Number(renderScale.toFixed(4))}, quality=${exportQuality}, hw=${preferHwEncoder}, encoder=${hwInfo.encoder}, systemFfmpeg=${hwInfo.isSystemFfmpeg}, vramMB=${hwInfo.vramMB}, gttMB=${hwInfo.gttMB ?? 'n/a'}, ramMB=${hwInfo.systemRamMB ?? 'n/a'}, gl=${resolvedGl ?? 'default'}`
      );

      // 2b. Prepare Hybrid Background Compositor & Deduplicated Proxy Cache if eligible

      let hybridContext: {
        mode: 'recitation-video' | 'single-loop' | 'multi-clip';
        scriptureStartFrame: number;
        outroStartFrame: number;
        hasPrecedingFadeIn: boolean;
        width: number;
        height: number;
        recitationVideoPath?: string;
        recitationStartFromFrame: number;
        sourceColorInfo?: SourceColorInfo;
        supportsTonemap?: boolean;
        vignetteMaskPath?: string | null;
        sequences: ComputedClipSequence[];
        proxyMap: Map<string, BackgroundProxyEntry>;
        clipToCacheKey: Map<number, string>;
      } | null = null;

      if (hybridEligibility.eligible && hybridEligibility.mode !== 'none') {
        const fps = config.fps || 30;
        const isIntroActive = Boolean(
          config.enableIntroVideo &&
            (config.introMode === 'custom-video' ? config.introVideoPath : true) &&
            !(Boolean(config.skipIntroForShorts) && config.aspectRatio === '9:16')
        );
        const introDurationInFrames = isIntroActive
          ? Math.max(1, Math.round((config.introVideoDurationSeconds || 4) * fps))
          : 0;
        const isTitleCardActive = Boolean(
          config.enableSurahTitleCard &&
            !(Boolean(config.skipTitleCardForShorts) && config.aspectRatio === '9:16')
        );
        const titleCardDurationInFrames = isTitleCardActive
          ? Math.max(1, Math.round((config.titleCardDurationSeconds || 3.5) * fps))
          : 0;
        const isOutroActive = Boolean(
          config.enableOutroVideo &&
            (config.outroMode === 'custom-video' ? config.outroVideoPath : true) &&
            !(Boolean(config.skipOutroForShorts) && config.aspectRatio === '9:16')
        );
        const outroDurationInFrames = isOutroActive
          ? Math.max(1, Math.round((config.outroVideoDurationSeconds || 4.5) * fps))
          : 0;

        const scriptureStartFrame = introDurationInFrames + titleCardDurationInFrames;
        const nonScriptureFrames = introDurationInFrames + titleCardDurationInFrames + outroDurationInFrames;
        const scriptureDurationInFrames = Math.max(1, totalDurationInFrames - nonScriptureFrames);
        const outroStartFrame = scriptureStartFrame + scriptureDurationInFrames;

        const precedingTransition = isTitleCardActive
          ? config.titleCardTransition || 'dip-black'
          : config.introTransition || 'dip-black';
        const hasPrecedingFadeIn =
          (isIntroActive || isTitleCardActive) &&
          (precedingTransition === 'dip-black' || precedingTransition === 'crossfade');

        const { width, height } = backgroundMediaOptimizer.getTargetDimensions(config);

        if (hybridEligibility.mode === 'recitation-video') {
          let recitationStartFromFrame = 0;
          if (ayahs && ayahs.length > 0) {
            const firstMainAyah = ayahs.find((a) => !a.isSeparatePreambleAudio) || ayahs[0];
            const offsetMs = firstMainAyah.audioStartMs || 0;
            if (offsetMs > 0) {
              recitationStartFromFrame = Math.max(0, Math.round((offsetMs / 1000) * fps));
            }
          }

          const cleanRecitationVideoPath = cleanMediaFilePath(config.recitationVideoPath);
          const [sourceColorInfo, supportsTonemap, vignetteMaskPath] = await Promise.all([
            backgroundMediaOptimizer.probeSourceColorInfo(
              hwInfo.ffmpegPath,
              cleanRecitationVideoPath
            ),
            backgroundMediaOptimizer.supportsTonemapFilters(hwInfo.ffmpegPath),
            backgroundMediaOptimizer.getOrCreateVignetteMaskPath(
              hwInfo.ffmpegPath,
              width,
              height,
              config.vignetteIntensity ?? 0.85
            ),
          ]);

          hybridContext = {
            mode: 'recitation-video',
            scriptureStartFrame,
            outroStartFrame,
            hasPrecedingFadeIn,
            width,
            height,
            recitationVideoPath: cleanRecitationVideoPath,
            recitationStartFromFrame,
            sourceColorInfo,
            supportsTonemap,
            vignetteMaskPath,
            sequences: [],
            proxyMap: new Map(),
            clipToCacheKey: new Map(),
          };
          console.log(`[RemotionRunner] Hybrid GPU compositor active: mode=recitation-video (${hwInfo.displayName})`);
        } else {
          const sequences = backgroundMediaOptimizer.computeClipSequences(
            rawClipsWithDuration,
            scriptureDurationInFrames,
            fps
          );
          const { proxyMap, clipToCacheKey, stats } =
            await backgroundMediaOptimizer.prepareDeduplicatedProxies({
              sequences,
              config: configWithProbedClips,
              hwInfo,
              cleanMediaFilePath,
              isCancelled: () => isCancelled,
              onProgress: (msg) => {
                if (isCancelled) return;
                mainWindow.webContents.send('render:progress', {
                  jobId,
                  progress: 0.105,
                  status: 'rendering',
                  message: msg,
                });
              },
            });

          hybridContext = {
            mode: hybridEligibility.mode,
            scriptureStartFrame,
            outroStartFrame,
            hasPrecedingFadeIn,
            width,
            height,
            recitationStartFromFrame: 0,
            sequences,
            proxyMap,
            clipToCacheKey,
          };

          const cacheTag =
            stats.cacheHits > 0 && stats.newlyEncoded === 0
              ? ' • instant cache hit, 0 re-encode'
              : stats.cacheHits > 0
              ? ` • ${stats.cacheHits} cached, ${stats.newlyEncoded} encoded`
              : '';
          const summaryMsg =
            hybridEligibility.mode === 'single-loop'
              ? `Single loop background proxy ready on ${hwInfo.displayName}${cacheTag}`
              : `Prepared ${stats.uniqueSources} unique background source(s) on ${hwInfo.displayName}` +
                (stats.deduplicatedReuses > 0 ? ` (reused across ${stats.totalClips} timeline slots)` : '') +
                cacheTag;
          console.log(`[RemotionRunner] Hybrid GPU compositor active: mode=${hybridEligibility.mode}, ${summaryMsg}`);
          mainWindow.webContents.send('render:progress', {
            jobId,
            progress: 0.11,
            status: 'rendering',
            message: summaryMsg,
          });
        }
      } else {
        console.log(
          `[RemotionRunner] Using direct render pipe (${hwInfo.isSystemFfmpeg ? hwInfo.displayName : 'Remotion bundled FFmpeg'}): ${hybridEligibility.reason || 'non-video background'}`
        );
      }

      // 3. Audio Synchronization Track (Rendered once up front for continuous sync)
      const audioPath = path.join(sessionDir, manifest.audioFileName);
      if (!manifest.audioCompleted) {
        if (isCancelled) return;
        mainWindow.webContents.send('render:progress', {
          jobId,
          progress: 0.11,
          status: 'rendering',
          message: 'Synchronizing master audio track for frame-accurate playback...',
        });

        try {
          // Attempt high-speed native FFmpeg audio synthesis first (bypasses Chromium DOM evaluation)
          let fastPathOk = false;
          try {
            fastPathOk = await this.generateMasterAudioFastPath({
              config,
              ayahs: cachedLocalAyahs,
              totalDurationInFrames,
              audioOutputPath: audioPath,
              binariesDirectory,
              cleanMediaFilePath,
              cancelSignal,
              systemFfmpegPath: hwInfo.isSystemFfmpeg ? hwInfo.ffmpegPath : null,
              isSystemFfmpeg: hwInfo.isSystemFfmpeg,
              isCancelled: () => isCancelled,
            });
          } catch (fpErr: any) {
            console.warn('[RemotionRunner] Fast-path master audio attempt failed, will fall back:', fpErr?.message);
            fastPathOk = false;
          }

          if (fastPathOk && fs.existsSync(audioPath) && fs.statSync(audioPath).size > 512) {
            manifest.audioCompleted = true;
            manifest.hasAudio = true;
            renderSessionManager.saveManifest(sessionDir, manifest);
          } else {
            console.log('[RemotionRunner] Rendering master audio track via Remotion Chromium fallback...');
            await renderMedia({
              composition,
              serveUrl: bundleLocation,
              codec: 'aac',
              outputLocation: audioPath,
              inputProps: inputProps as unknown as Record<string, unknown>,
              puppeteerInstance: sharedBrowser,
              binariesDirectory,
              cancelSignal,
            });

            if (fs.existsSync(audioPath) && fs.statSync(audioPath).size > 512) {
              manifest.audioCompleted = true;
              manifest.hasAudio = true;
              renderSessionManager.saveManifest(sessionDir, manifest);
            } else {
              manifest.audioCompleted = true;
              manifest.hasAudio = false;
              renderSessionManager.saveManifest(sessionDir, manifest);
            }
          }
        } catch (audioErr: any) {
          console.warn('[RemotionRunner] Audio track notice:', audioErr?.message);
          manifest.audioCompleted = true;
          manifest.hasAudio = false;
          renderSessionManager.saveManifest(sessionDir, manifest);
        }
      }

      if (isCancelled) {
        this.activeJobs.delete(jobId);
        mainWindow.webContents.send('render:progress', {
          jobId,
          progress: 0,
          status: 'cancelled',
          message: 'Render cancelled',
        });
        return;
      }

      // 4. Segment-Based Video Rendering (Safe against load shedding)
      const totalChunks = manifest.chunks.length;
      const initialCompleted = manifest.chunks.filter((c) => c.completed).length;

      // Pre-compute exact per-chunk unique Chromium frame counts so ETA is accurate from chunk 0
      const isDedupActive =
        hwInfo.isSystemFfmpeg &&
        checkForegroundDedupEligibility(config, Boolean(hybridContext)).eligible;
      const chunkUniqueCounts = isDedupActive
        ? computeChunkUniqueFrameCounts({
            config,
            ayahs: sanitizedAyahs,
            totalDurationInFrames,
            isHybridVideoBackground: Boolean(hybridContext),
            chunks: manifest.chunks,
          })
        : manifest.chunks.map((c) => c.durationInFrames);

      const etaEstimator = new RenderEtaEstimator({
        chunks: manifest.chunks.map((c, idx) => {
          const chunkPath = path.join(sessionDir, c.videoFileName);
          const isValidDone = Boolean(
            c.completed && fs.existsSync(chunkPath) && fs.statSync(chunkPath).size > 1024
          );
          return {
            index: idx,
            startFrame: c.startFrame,
            endFrame: c.endFrame,
            outputFrames: c.durationInFrames,
            uniqueFrames: chunkUniqueCounts[idx] ?? c.durationInFrames,
            completed: isValidDone,
          };
        }),
        totalFrames: totalDurationInFrames,
        fps: config.fps || 30,
        concurrency,
        isDedupActive,
      });

      if (isResumed && initialCompleted > 0) {
        const initialFramesDone = manifest.chunks
          .filter((c) => c.completed)
          .reduce((sum, c) => sum + c.durationInFrames, 0);

        mainWindow.webContents.send('render:progress', {
          jobId,
          progress: 0.12 + (initialFramesDone / totalDurationInFrames) * 0.82,
          currentFrame: initialFramesDone,
          totalFrames: totalDurationInFrames,
          currentChunk: initialCompleted,
          totalChunks,
          isResumed: true,
          status: 'rendering',
          message: `Resuming: ${initialCompleted} of ${totalChunks} segments (${Math.round((initialFramesDone / totalDurationInFrames) * 100)}%) already completed!`,
        });
      }

      let sessionForceSoftware = false;

      for (let i = 0; i < totalChunks; i++) {
        if (isCancelled) break;
        const chunk = manifest.chunks[i];
        const chunkVideoPath = path.join(sessionDir, chunk.videoFileName);

        if (chunk.completed && fs.existsSync(chunkVideoPath) && fs.statSync(chunkVideoPath).size > 1024) {
          console.log(`[RemotionRunner] Segment ${i + 1}/${totalChunks} already rendered. Skipping.`);
          continue;
        }

        const priorCompletedFrames = manifest.chunks
          .slice(0, i)
          .filter((c) => c.completed)
          .reduce((sum, c) => sum + c.durationInFrames, 0);

        etaEstimator.beginChunk(i, Date.now());
        const initialChunkEta = etaEstimator.getCurrentEstimateMs(Date.now());

        mainWindow.webContents.send('render:progress', {
          jobId,
          progress: 0.12 + (priorCompletedFrames / totalDurationInFrames) * 0.82,
          currentFrame: priorCompletedFrames,
          totalFrames: totalDurationInFrames,
          currentChunk: i + 1,
          totalChunks,
          isResumed,
          renderEstimatedTime: initialChunkEta,
          status: 'rendering',
          message: `Rendering segment ${i + 1} of ${totalChunks} (frames ${chunk.startFrame}–${chunk.endFrame})...`,
        });

        const sendFrameProgress = (
          outputFramesDone: number,
          uniqueFramesRendered: number,
          backpressureWallMs: number,
          nowMs: number
        ) => {
          if (isCancelled) return;
          const globalRenderedFrames = priorCompletedFrames + outputFramesDone;
          const progress = 0.12 + (globalRenderedFrames / totalDurationInFrames) * 0.82;

          const scaledRemainingTime = etaEstimator.recordChunkProgress({
            nowMs,
            uniqueRendered: uniqueFramesRendered,
            outputFramesDone,
            backpressureWallMs,
          });

          mainWindow.webContents.send('render:progress', {
            jobId,
            progress: Math.min(0.95, progress),
            currentFrame: globalRenderedFrames,
            totalFrames: totalDurationInFrames,
            currentChunk: i + 1,
            totalChunks,
            isResumed,
            renderEstimatedTime: scaledRemainingTime,
            status: 'rendering',
            message: `Rendering segment ${i + 1} of ${totalChunks} (frame ${globalRenderedFrames} of ${totalDurationInFrames})`,
          });
        };

        const chunkStatsRef: {
          current: {
            uniqueRendered: number;
            startupMs: number;
            chromiumActiveMs: number;
            ffmpegDrainMs: number;
            backpressureWallMs: number;
            endMs: number;
          } | null;
        } = { current: null };

        if (hwInfo.isSystemFfmpeg) {
          const runSystemFfmpegChunk = (forceSw: boolean) =>
            this.renderChunkWithSystemFfmpeg({
              hwInfo,
              config,
              ayahs: sanitizedAyahs,
              totalDurationInFrames,
              composition,
              bundleLocation,
              sharedBrowser,
              inputProps,
              chunk,
              concurrency,
              offthreadVideoThreads,
              chromiumOptions,
              binariesDirectory,
              cancelSignal,
              isCancelled: () => isCancelled,
              forceSoftware: forceSw,
              hybridContext,
              chunkVideoPath,
              onFrameProgress: ({ outputFramesDone, uniqueFramesRendered, backpressureWallMs, nowMs }) =>
                sendFrameProgress(outputFramesDone, uniqueFramesRendered, backpressureWallMs, nowMs),
              onChunkStats: (stats) => {
                chunkStatsRef.current = stats;
              },
            });

          try {
            await runSystemFfmpegChunk(sessionForceSoftware);
          } catch (chunkErr: any) {
            if (isCancelled) break;
            if (!sessionForceSoftware && preferHwEncoder && hwInfo.isHardware && i === 0) {
              console.warn(
                `[RemotionRunner] Hardware encoder (${hwInfo.encoder}) failed on segment 1 (${chunkErr?.message}). Falling back to tuned CPU x264 (${x264Preset})...`
              );
              sessionForceSoftware = true;
              chunkStatsRef.current = null;
              etaEstimator.beginChunk(i, Date.now());
              try {
                if (fs.existsSync(chunkVideoPath)) fs.unlinkSync(chunkVideoPath);
              } catch {}
              await runSystemFfmpegChunk(true);
            } else {
              throw chunkErr;
            }
          }
        } else {
          // Bundled FFmpeg fallback (only supports NVENC and VideoToolbox HW acceleration)
          const bundledHwSupported =
            preferHwEncoder &&
            (hwInfo.encoder === 'h264_nvenc' || hwInfo.encoder === 'h264_videotoolbox');

          await renderMedia({
            composition,
            serveUrl: bundleLocation,
            codec: 'h264',
            scale: renderScale,
            outputLocation: chunkVideoPath,
            frameRange: [chunk.startFrame, chunk.endFrame],
            inputProps: inputProps as unknown as Record<string, unknown>,
            ...(bundledHwSupported
              ? {
                  hardwareAcceleration: 'if-possible' as const,
                  videoBitrate: hwBitrate,
                }
              : {
                  hardwareAcceleration: 'disable' as const,
                  crf: crfValue,
                  x264Preset,
                }),
            concurrency,
            offthreadVideoThreads,
            cancelSignal,
            puppeteerInstance: sharedBrowser,
            binariesDirectory,
            muted: true,
            onProgress: ({ renderedFrames }) => {
              sendFrameProgress(renderedFrames, renderedFrames, 0, Date.now());
            },
          });
        }

        if (isCancelled) break;

        // Verify newly rendered chunk on disk and update checkpoint manifest atomically
        if (fs.existsSync(chunkVideoPath) && fs.statSync(chunkVideoPath).size > 1024) {
          chunk.completed = true;
          chunk.fileSizeBytes = fs.statSync(chunkVideoPath).size;
          renderSessionManager.saveManifest(sessionDir, manifest);

          const chunkStats = chunkStatsRef.current;
          const doneMs = chunkStats ? chunkStats.endMs : Date.now();
          const updatedEta = etaEstimator.completeChunk({
            chunkIndex: i,
            nowMs: doneMs,
            uniqueRendered: chunkStats ? chunkStats.uniqueRendered : chunk.durationInFrames,
            outputFrames: chunk.durationInFrames,
            startupMs: chunkStats?.startupMs,
            chromiumActiveMs: chunkStats?.chromiumActiveMs,
            ffmpegDrainMs: chunkStats?.ffmpegDrainMs,
            backpressureWallMs: chunkStats?.backpressureWallMs,
          });
          const diag = etaEstimator.getDiagnostics();
          console.log(
            `[RemotionRunner] Segment ${i + 1}/${totalChunks} done: unique=${chunkStats?.uniqueRendered ?? chunk.durationInFrames}/${chunk.durationInFrames}, startup=${Math.round(chunkStats?.startupMs ?? 0)}ms, chromium=${Math.round(chunkStats?.chromiumActiveMs ?? 0)}ms, drain=${Math.round(chunkStats?.ffmpegDrainMs ?? 0)}ms, bp=${Math.round(chunkStats?.backpressureWallMs ?? 0)}ms, rU=${diag.msPerUniqueFrame ? diag.msPerUniqueFrame.toFixed(1) : 'n/a'}ms, rF=${diag.msPerOutputFrame ? diag.msPerOutputFrame.toFixed(1) : 'n/a'}ms, scale=${diag.scaleEma.toFixed(2)}, eta=${updatedEta ? Math.round(updatedEta / 1000) : 'n/a'}s`
          );
        } else {
          throw new Error(`Segment ${i + 1} failed to write valid video output to disk.`);
        }
      }

      if (isCancelled) {
        this.activeJobs.delete(jobId);
        mainWindow.webContents.send('render:progress', {
          jobId,
          progress: 0,
          status: 'cancelled',
          message: 'Render cancelled. Progress saved locally for instant resume.',
        });
        return;
      }

      // 5. Final Fast Lossless Stream-Copy Muxing (2-3 seconds total, zero re-encoding)
      mainWindow.webContents.send('render:progress', {
        jobId,
        progress: 0.96,
        status: 'encoding',
        message: 'Stitching video segments together losslessly (0% quality loss)...',
      });

      const concatListPath = path.join(sessionDir, 'chunks.txt');
      const fileEntries = manifest.chunks
        .map((c) => {
          const p = path.join(sessionDir, c.videoFileName).replace(/\\/g, '/');
          return `file '${p}'`;
        })
        .join('\n');
      fs.writeFileSync(concatListPath, fileEntries, 'utf8');

      const outputDir = path.dirname(outputPath);
      if (!fs.existsSync(outputDir)) {
        fs.mkdirSync(outputDir, { recursive: true });
      }

      const hasAudioFile = manifest.hasAudio && fs.existsSync(audioPath) && fs.statSync(audioPath).size > 512;
      const ffmpegArgs = hasAudioFile
        ? [
            '-hide_banner',
            '-f', 'concat',
            '-safe', '0',
            '-i', concatListPath,
            '-i', audioPath,
            '-c:v', 'copy',
            '-c:a', 'copy',
            '-shortest',
            '-movflags', '+faststart',
            '-y',
            outputPath,
          ]
        : [
            '-hide_banner',
            '-f', 'concat',
            '-safe', '0',
            '-i', concatListPath,
            '-c:v', 'copy',
            '-movflags', '+faststart',
            '-y',
            outputPath,
          ];

      if (hwInfo.isSystemFfmpeg) {
        const concatStartTimeMs = Date.now();
        const totalDurationSeconds = totalDurationInFrames / (config.fps || 30);
        let lastConcatProgressMs = 0;

        await new Promise<void>((resolve, reject) => {
          const concatProc = spawn(hwInfo.ffmpegPath, ffmpegArgs, {
            stdio: ['ignore', 'ignore', 'pipe'],
            windowsHide: true,
          });
          let errText = '';
          concatProc.stderr?.on('data', (d) => {
            const text = d.toString();
            errText = (errText + text).slice(-8192);
            if (isCancelled) return;
            const nowMs = Date.now();
            if (nowMs - lastConcatProgressMs < 500) return;
            const timeMatches = text.match(/time=(\d{2,}):(\d{2}):(\d{2}\.\d+)/g);
            if (!timeMatches || timeMatches.length === 0) return;
            const lastMatch = timeMatches[timeMatches.length - 1].match(/time=(\d{2,}):(\d{2}):(\d{2}\.\d+)/);
            if (!lastMatch) return;
            const outTimeSec =
              Number(lastMatch[1]) * 3600 + Number(lastMatch[2]) * 60 + Number(lastMatch[3]);
            if (!Number.isFinite(outTimeSec) || totalDurationSeconds <= 0) return;
            lastConcatProgressMs = nowMs;
            const frac = Math.max(0, Math.min(1, outTimeSec / totalDurationSeconds));
            const concatEta = estimateConcatRemainingMs({
              elapsedMs: nowMs - concatStartTimeMs,
              outTimeSeconds: outTimeSec,
              totalDurationSeconds,
            });
            mainWindow.webContents.send('render:progress', {
              jobId,
              progress: 0.96 + frac * 0.03,
              currentFrame: totalDurationInFrames,
              totalFrames: totalDurationInFrames,
              renderEstimatedTime: concatEta,
              status: 'encoding',
              message:
                frac >= 0.985
                  ? 'Optimizing MP4 header for instant playback (faststart)...'
                  : 'Stitching video segments together losslessly (0% quality loss)...',
            });
          });
          cancelSignal(() => {
            try {
              concatProc.kill('SIGKILL');
            } catch {}
          });
          concatProc.on('error', reject);
          concatProc.on('close', (code) => {
            if (isCancelled || code === 0) resolve();
            else reject(new Error(`Final concat failed (code ${code}): ${errText.trim()}`));
          });
        });
      } else {
        await RenderInternals.callFf({
          args: ffmpegArgs,
          bin: 'ffmpeg',
          indent: false,
          logLevel: 'info',
          binariesDirectory: binariesDirectory ?? null,
          cancelSignal,
        });
      }

      if (isCancelled) {
        this.activeJobs.delete(jobId);
        mainWindow.webContents.send('render:progress', {
          jobId,
          progress: 0,
          status: 'cancelled',
          message: 'Render cancelled. Progress saved locally for instant resume.',
        });
        return;
      }

      if (!fs.existsSync(outputPath) || fs.statSync(outputPath).size < 1024) {
        throw new Error('Final stitched video output file was not created or is empty.');
      }

      // 6. Clean up session files now that final video is confirmed
      renderSessionManager.cleanupSession(sessionDir);

      this.activeJobs.delete(jobId);
      mainWindow.webContents.send('render:progress', {
        jobId,
        progress: 1.0,
        currentFrame: totalDurationInFrames,
        totalFrames: totalDurationInFrames,
        status: 'completed',
        message: 'Export completed successfully!',
      });
    } catch (err: any) {
      this.activeJobs.delete(jobId);
      const isUserCancel = isCancelled || err?.message?.includes('cancelled');

      // Preserve session state in manifest so user can resume later
      if (currentSessionDir && currentManifest) {
        currentManifest.status = isUserCancel ? 'interrupted' : 'failed';
        renderSessionManager.saveManifest(currentSessionDir, currentManifest);
      }

      mainWindow.webContents.send('render:progress', {
        jobId,
        progress: 0,
        status: isUserCancel ? 'cancelled' : 'failed',
        error: err?.message || 'Rendering failed',
        message: isUserCancel ? 'Render cancelled' : 'Render encountered an error',
      });

      if (!isUserCancel) {
        console.error('Render error:', err);
      }
    } finally {
      if (sharedBrowser) {
        try {
          await sharedBrowser.close({ silent: true });
        } catch {}
      }
    }
  }

  public cancelRender(jobId: string): void {
    const job = this.activeJobs.get(jobId);
    if (job) {
      job.cancel();
      this.activeJobs.delete(jobId);
    }
  }
}

export const remotionRunner = new RemotionRunnerService();
