import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useStudioStore } from '../../store/studio-store';
import { RenderProgressPayload, RenderSessionCheckResult, ExportQualityPreset, VideoTemplateConfig, AyahSequenceData } from '../../../shared/types';
import { getSurahByNumber } from '../../../shared/surahs';
import { getTranslationBookName } from '../../../shared/surah-localization';
import { generateYouTubeDescription } from '../../../shared/youtube-seo-generator';
import {
  X,
  Film,
  Download,
  CheckCircle2,
  AlertCircle,
  FolderOpen,
  RotateCcw,
  Sparkles,
  Copy,
  Check,
  Youtube,
  Zap,
  Cpu,
  Smartphone,
} from 'lucide-react';

function calcDurationFramesForConfig(cfg: VideoTemplateConfig, items: AyahSequenceData[]): number {
  const fps = cfg.fps || 30;
  const introFrames =
    cfg.enableIntroVideo &&
    (cfg.introMode === 'custom-video' ? cfg.introVideoPath : true) &&
    !(Boolean(cfg.skipIntroForShorts) && cfg.aspectRatio === '9:16')
      ? Math.max(1, Math.round((cfg.introVideoDurationSeconds || 4) * fps))
      : 0;
  const titleFrames =
    cfg.enableSurahTitleCard &&
    !(Boolean(cfg.skipTitleCardForShorts) && cfg.aspectRatio === '9:16')
      ? Math.max(1, Math.round((cfg.titleCardDurationSeconds || 3.5) * fps))
      : 0;
  const outroFrames =
    cfg.enableOutroVideo &&
    (cfg.outroMode === 'custom-video' ? cfg.outroVideoPath : true) &&
    !(Boolean(cfg.skipOutroForShorts) && cfg.aspectRatio === '9:16')
      ? Math.max(1, Math.round((cfg.outroVideoDurationSeconds || 4.5) * fps))
      : 0;
  const bodyFrames = items.reduce((s, a) => s + Math.max(1, a.durationInFrames || 0), 0);
  return Math.max(30, introFrames + titleFrames + bodyFrames + outroFrames);
}

const formatDuration = (ms: number): string => {
  if (ms <= 0) return '0s';
  const totalSeconds = Math.ceil(ms / 1000);
  if (totalSeconds < 60) return `${totalSeconds}s`;
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  if (minutes < 60) {
    return seconds > 0 ? `${minutes}m ${seconds}s` : `${minutes}m`;
  }
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  return `${hours}h ${remainingMinutes}m`;
};

export const ExportDialog: React.FC = () => {
  const {
    config,
    updateConfig,
    ayahs,
    totalDurationInFrames,
    isExportModalOpen,
    setExportModalOpen,
    reciters,
    setActiveTab,
    customTimestamp,
  } = useStudioStore();

  const [outputPath, setOutputPath] = useState<string>('');
  const [exportedFilePath, setExportedFilePath] = useState<string>('');
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const [renderProgress, setRenderProgress] = useState<RenderProgressPayload | null>(null);
  const [sessionCheck, setSessionCheck] = useState<RenderSessionCheckResult | null>(null);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [elapsedRenderTime, setElapsedRenderTime] = useState<number | null>(null);
  const [hasCopiedDesc, setHasCopiedDesc] = useState<boolean>(false);
  const [alsoExportShorts, setAlsoExportShorts] = useState<boolean>(false);
  const renderStartTimeRef = useRef<number | null>(null);
  const batchQueueRef = useRef<{
    config: VideoTemplateConfig;
    totalFrames: number;
    outputPath: string;
    forceFresh: boolean;
  } | null>(null);
  const batchTriggerRef = useRef<{
    config: VideoTemplateConfig;
    ayahs: AyahSequenceData[];
  }>({ config, ayahs });
  batchTriggerRef.current = { config, ayahs };

  const handleCopyDescription = async () => {
    try {
      const desc = generateYouTubeDescription(config, ayahs, reciter, undefined, customTimestamp);
      await navigator.clipboard.writeText(desc);
      setHasCopiedDesc(true);
      setTimeout(() => setHasCopiedDesc(false), 3000);
    } catch (e) {
      console.error('Failed to copy description:', e);
    }
  };

  // Requirement: Export file name includes reciter name, style of recitation (optional), surah name, starting ayah, ending ayah number, and translation book name
  const reciter = reciters[config.reciterIndex];
  const surahMeta = getSurahByNumber(config.surahNumber);
  const surahName = surahMeta ? surahMeta.nameTransliterated : `Surah_${config.surahNumber}`;
  const translationBookName = useMemo(() => getTranslationBookName(config), [
    config.primaryTranslationFile,
    config.secondaryTranslationFile,
    config.showPrimaryTranslation,
    config.showSecondaryTranslation,
  ]);

  const defaultFileName = useMemo(() => {
    const safeReciter = (reciter?.name || 'Reciter').replace(/[\\/:*?"<>|]/g, '').trim();
    const safeStyle = reciter?.style ? reciter.style.replace(/[\\/:*?"<>|]/g, '').trim() : '';
    const isSalat =
      config.recitationMode === 'salat-jammat' &&
      Array.isArray(config.salatSegments) &&
      config.salatSegments.length > 0;
    const safeSurah = isSalat
      ? `Salat Jamaah (${config.salatSegments!.map((s) => s.surah_name_en || `Surah ${s.surah_number}`).slice(0, 2).join(' & ')})`
          .replace(/[\\/:*?"<>|]/g, '')
          .trim()
      : (surahName || 'Surah').replace(/[\\/:*?"<>|]/g, '').trim();
    const ayahPart = isSalat
      ? `${config.salatSegments!.length} Segments`
      : config.fromAyah === config.toAyah
      ? `Ayah ${config.fromAyah}`
      : `Ayah ${config.fromAyah}-${config.toAyah}`;
    const safeTranslation = translationBookName
      ? translationBookName.replace(/[\\/:*?"<>|]/g, '').trim()
      : '';

    const parts = [
      safeReciter,
      safeStyle || null,
      safeSurah,
      ayahPart,
      safeTranslation || null,
    ].filter(Boolean);
    return `${parts.join(' - ')}.mp4`;
  }, [
    reciter,
    surahName,
    config.fromAyah,
    config.toAyah,
    config.recitationMode,
    config.salatSegments,
    translationBookName,
  ]);

  const effectiveDefaultFileName = useMemo(() => {
    const raw = (config.customExportFileName || '').trim().replace(/[\\/:*?"<>|]/g, '');
    if (!raw) return defaultFileName;
    return raw.toLowerCase().endsWith('.mp4') ? raw : `${raw}.mp4`;
  }, [config.customExportFileName, defaultFileName]);

  useEffect(() => {
    const api = window.electronAPI;
    if (!api) return;

    const cleanup = api.onRenderProgress((payload: RenderProgressPayload) => {
      const nextQueued = batchQueueRef.current;
      if (payload.status === 'completed' && nextQueued) {
        batchQueueRef.current = null;
        setRenderProgress({
          jobId: 'batch-next',
          progress: 0.02,
          status: 'rendering',
          message: 'Queue (2/2): Rendering 9:16 Vertical Shorts version...',
        });
        api
          .startRender(
            nextQueued.config,
            batchTriggerRef.current.ayahs,
            nextQueued.totalFrames,
            nextQueued.outputPath,
            { forceFresh: nextQueued.forceFresh }
          )
          .then((res: { jobId: string }) => {
            setActiveJobId(res.jobId);
          })
          .catch((err: any) => {
            setIsExporting(false);
            setRenderProgress({
              jobId: 'batch-err',
              progress: 0,
              status: 'failed',
              error: err?.message || 'Batch 9:16 export failed',
            });
          });
        return;
      }

      if (payload.status === 'cancelled' || payload.status === 'failed') {
        batchQueueRef.current = null;
      }

      setRenderProgress(payload);
      if (payload.status === 'completed' || payload.status === 'failed' || payload.status === 'cancelled') {
        setIsExporting(false);
        if (payload.status === 'completed') {
          setSessionCheck(null);
          if (renderStartTimeRef.current) {
            setElapsedRenderTime(Date.now() - renderStartTimeRef.current);
          }
        }
      }
    });

    return () => cleanup();
  }, []);

  // Check for any previous interrupted session for the current file path
  useEffect(() => {
    if (!outputPath || !isExportModalOpen) return;
    const api = window.electronAPI;
    if (!api?.checkRenderSession) return;

    let isMounted = true;
    api.checkRenderSession(config, totalDurationInFrames, outputPath).then((res: RenderSessionCheckResult | null) => {
      if (isMounted) {
        setSessionCheck(res);
      }
    });

    return () => {
      isMounted = false;
    };
  }, [outputPath, isExportModalOpen, config, totalDurationInFrames]);

  if (!isExportModalOpen) return null;

  const handleSelectSaveLocation = async () => {
    const api = window.electronAPI;
    if (!api) return;
    const selected = await api.selectSavePath(effectiveDefaultFileName);
    if (selected) {
      setOutputPath(selected);
      setExportedFilePath(selected);
    }
  };

  const handleDiscardCheckpoint = async () => {
    if (!outputPath) return;
    const api = window.electronAPI;
    if (api?.discardRenderSession) {
      await api.discardRenderSession(config, totalDurationInFrames, outputPath);
    }
    setSessionCheck(null);
  };

  const handleStartExport = async (forceFresh = false) => {
    const api = window.electronAPI;
    if (!api) return;

    let targetPath = outputPath;
    if (!targetPath) {
      const selected = await api.selectSavePath(effectiveDefaultFileName);
      if (!selected) return;
      targetPath = selected;
      setOutputPath(selected);
    }

    if (alsoExportShorts && config.aspectRatio !== '9:16') {
      const shortsPath = targetPath.replace(/\.mp4$/i, '') + '_Shorts_9x16.mp4';
      const shortsConfig: VideoTemplateConfig = {
        ...config,
        aspectRatio: '9:16',
        textScaleMultiplier: Math.max(config.textScaleMultiplier ?? 1.0, 1.35),
      };
      batchQueueRef.current = {
        config: shortsConfig,
        totalFrames: calcDurationFramesForConfig(shortsConfig, ayahs),
        outputPath: shortsPath,
        forceFresh,
      };
    } else {
      batchQueueRef.current = null;
    }

    setExportedFilePath(targetPath);
    renderStartTimeRef.current = Date.now();
    setElapsedRenderTime(null);
    setIsExporting(true);

    const isResuming = sessionCheck && !forceFresh;
    const startProgress = isResuming ? Math.max(0.05, (sessionCheck.percentComplete / 100) * 0.9) : 0.01;

    setRenderProgress({
      jobId: 'init',
      progress: startProgress,
      status: 'rendering',
      message: isResuming
        ? `Resuming export from checkpoint: ${sessionCheck.completedChunks}/${sessionCheck.totalChunks} segments saved...`
        : 'Initializing render session and checkpoint engine...',
    });

    try {
      const result = await api.startRender(config, ayahs, totalDurationInFrames, targetPath, { forceFresh });
      setActiveJobId(result.jobId);
    } catch (err: any) {
      console.error('Failed to start render:', err);
      setIsExporting(false);
      setRenderProgress({
        jobId: 'error',
        progress: 0,
        status: 'failed',
        error: err?.message || 'Failed to start rendering',
      });
    }
  };

  const handleCancelExport = async () => {
    if (!activeJobId) return;
    const api = window.electronAPI;
    if (api) {
      await api.cancelRender(activeJobId);
    }
    setIsExporting(false);
  };

  const handleLocateFile = async () => {
    const filePath = exportedFilePath || outputPath;
    if (!filePath) return;
    const api = window.electronAPI;
    if (api?.showInFolder) {
      await api.showInFolder(filePath);
    }
  };

  const getEstimatedRemaining = (): string | null => {
    if (!renderProgress || renderProgress.status !== 'rendering') return null;

    if (renderProgress.renderEstimatedTime && renderProgress.renderEstimatedTime > 0) {
      return formatDuration(renderProgress.renderEstimatedTime);
    }

    if (
      renderProgress.currentFrame &&
      renderProgress.totalFrames &&
      renderProgress.currentFrame > 2 &&
      renderStartTimeRef.current
    ) {
      const elapsed = Date.now() - renderStartTimeRef.current;
      const remainingFrames = Math.max(0, renderProgress.totalFrames - renderProgress.currentFrame);
      const estRemainingMs = (elapsed / renderProgress.currentFrame) * remainingFrames;
      return formatDuration(estRemainingMs);
    }

    return null;
  };

  const percentage = Math.round((renderProgress?.progress || 0) * 100);
  const estimatedTimeText = getEstimatedRemaining();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in select-none">
      <div className="bg-gray-900 border border-gray-800 rounded-3xl w-full max-w-lg max-h-[90vh] shadow-2xl overflow-hidden flex flex-col">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-800/80 bg-gray-950/40 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400">
              <Film className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">Export Quran Video</h2>
              <p className="text-xs text-gray-400">
                Surah {config.surahNumber} • Verses {config.fromAyah}–{config.toAyah}
              </p>
            </div>
          </div>
          {!isExporting && (
            <button
              onClick={() => setExportModalOpen(false)}
              className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 transition"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Modal Content */}
        <div className="p-6 space-y-5 overflow-y-auto custom-scrollbar flex-1 min-h-0">
          {/* Resolution & FPS */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-gray-400">Video Resolution</label>
              <select
                disabled={isExporting}
                value={config.resolution}
                onChange={(e) => updateConfig({ resolution: e.target.value as any })}
                className="w-full bg-gray-950 border border-gray-800 rounded-xl px-3 py-2.5 text-white text-xs disabled:opacity-50"
              >
                <option value="1080p">1080p Full HD (Recommended)</option>
                <option value="4k">4K Ultra HD (Master Quality)</option>
                <option value="720p">720p HD (Fast Export)</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-gray-400">Frame Rate (FPS)</label>
              <select
                disabled={isExporting}
                value={config.fps}
                onChange={(e) => updateConfig({ fps: Number(e.target.value) as any })}
                className="w-full bg-gray-950 border border-gray-800 rounded-xl px-3 py-2.5 text-white text-xs disabled:opacity-50"
              >
                <option value={30}>30 FPS (Cinematic Pacing)</option>
                <option value={60}>60 FPS (Ultra Smooth Motion)</option>
              </select>
            </div>
          </div>

          {/* Quality & Hardware Acceleration */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-gray-400">Encoding Quality</label>
              <select
                disabled={isExporting}
                value={config.exportQuality || 'balanced'}
                onChange={(e) =>
                  updateConfig({ exportQuality: e.target.value as ExportQualityPreset })
                }
                className="w-full bg-gray-950 border border-gray-800 rounded-xl px-3 py-2 text-white text-xs disabled:opacity-50"
              >
                <option value="fast">Fast Draft (Smallest / Quickest)</option>
                <option value="balanced">Balanced Studio (Recommended)</option>
                <option value="master">Master Archival (High CRF Software)</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-gray-400">Hardware Encoder</label>
              <button
                type="button"
                disabled={isExporting || (config.exportQuality || 'balanced') === 'master'}
                onClick={() =>
                  updateConfig({ useHardwareEncoder: config.useHardwareEncoder === false })
                }
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl border text-xs font-medium transition disabled:opacity-50 ${
                  config.useHardwareEncoder !== false &&
                  (config.exportQuality || 'balanced') !== 'master'
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                    : 'bg-gray-950 border-gray-800 text-gray-400'
                }`}
                title="Uses VideoToolbox / GPU encoder when supported (Master Archival uses software CRF)"
              >
                <span className="flex items-center gap-1.5 truncate">
                  <Cpu className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {(config.exportQuality || 'balanced') === 'master'
                      ? 'Software CRF'
                      : config.useHardwareEncoder !== false
                      ? 'GPU Auto (VideoToolbox)'
                      : 'Software x264'}
                  </span>
                </span>
                <span className="text-[10px] font-mono uppercase">
                  {config.useHardwareEncoder !== false &&
                  (config.exportQuality || 'balanced') !== 'master'
                    ? 'ON'
                    : 'OFF'}
                </span>
              </button>
            </div>
          </div>

          {config.aspectRatio !== '9:16' && (
            <label className="flex items-center justify-between p-3 rounded-xl bg-gray-950/90 border border-gray-800 cursor-pointer hover:border-amber-500/40 transition">
              <span className="flex items-center gap-2 text-xs text-gray-200 font-medium">
                <Smartphone className="w-4 h-4 text-amber-400 shrink-0" />
                <span>Also export 9:16 Vertical (Shorts / Reels) right after</span>
              </span>
              <input
                type="checkbox"
                disabled={isExporting}
                checked={alsoExportShorts}
                onChange={(e) => setAlsoExportShorts(e.target.checked)}
                className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
              />
            </label>
          )}

          {/* Export File Name Preview / Override */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-gray-400">Export File Name</label>
              <span className="text-[10px] text-amber-400/90 font-mono">
                {config.recitationMode === 'salat-jammat'
                  ? 'Reciter • Salat Jama\'ah • Segments'
                  : translationBookName
                  ? reciter?.style
                    ? 'Reciter • Style • Surah • Ayahs • Translation'
                    : 'Reciter • Surah • Ayahs • Translation'
                  : reciter?.style
                  ? 'Reciter • Style • Surah • Ayahs'
                  : 'Reciter • Surah • Ayahs'}
              </span>
            </div>
            <div className="px-3 py-2 rounded-xl bg-gray-950 border border-gray-800 flex items-center justify-between gap-2 shadow-inner">
              <input
                type="text"
                disabled={isExporting}
                value={config.customExportFileName ?? ''}
                placeholder={defaultFileName}
                onChange={(e) => updateConfig({ customExportFileName: e.target.value })}
                className="flex-1 bg-transparent text-xs font-mono font-medium text-amber-300 placeholder:text-amber-300/75 focus:outline-none truncate disabled:opacity-50"
              />
              {Boolean(config.customExportFileName) && !isExporting && (
                <button
                  type="button"
                  onClick={() => updateConfig({ customExportFileName: undefined })}
                  className="text-[10px] text-gray-400 hover:text-white px-1.5 py-0.5 rounded bg-gray-900"
                  title="Reset to automatic template name"
                >
                  Auto
                </button>
              )}
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20 uppercase flex-shrink-0 font-semibold">
                MP4
              </span>
            </div>
          </div>

          {/* Export Destination */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-gray-400">Save Destination</label>
            <div className="flex gap-2">
              <input
                type="text"
                readOnly
                disabled={isExporting}
                value={outputPath || 'Click browse to select output location...'}
                placeholder="Click browse to select output location..."
                className="flex-1 bg-gray-950 border border-gray-800 rounded-xl px-3 py-2 text-xs text-gray-300 font-mono truncate disabled:opacity-50"
              />
              <button
                disabled={isExporting}
                onClick={handleSelectSaveLocation}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gray-800 hover:bg-gray-700 text-white text-xs font-medium transition disabled:opacity-50"
              >
                <FolderOpen className="w-4 h-4 text-amber-400" />
                Browse
              </button>
            </div>
          </div>

          {/* Load Shedding & Power-Loss Checkpoint Recovery Banner */}
          {sessionCheck && sessionCheck.hasExistingSession && !isExporting && (
            <div className="p-3.5 rounded-2xl bg-gradient-to-r from-amber-500/15 via-amber-500/10 to-transparent border border-amber-500/35 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-lg shadow-amber-950/20">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-amber-500/20 text-amber-400 shrink-0">
                  <Zap className="w-4 h-4 fill-amber-400 stroke-none" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="text-xs font-bold text-white">Interrupted Render Saved Locally</h4>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-400 text-black font-extrabold font-mono">
                      {sessionCheck.percentComplete}% Done
                    </span>
                  </div>
                  <p className="text-[11px] text-gray-300 pt-0.5">
                    Found {sessionCheck.completedChunks} of {sessionCheck.totalChunks} finished segments on disk. Resume immediately without re-rendering!
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                <button
                  type="button"
                  onClick={handleDiscardCheckpoint}
                  className="px-2.5 py-1.5 rounded-xl bg-gray-800 hover:bg-gray-700 text-gray-300 hover:text-white text-xs font-medium transition"
                  title="Delete previous segments and start from frame 0"
                >
                  Discard
                </button>
                <button
                  type="button"
                  onClick={() => handleStartExport(false)}
                  className="px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-xs font-bold transition shadow-md shadow-amber-500/20 flex items-center gap-1.5 active:scale-95"
                >
                  <Zap className="w-3.5 h-3.5 fill-black stroke-none" />
                  <span>Resume ({sessionCheck.percentComplete}%)</span>
                </button>
              </div>
            </div>
          )}

          {/* Quick YouTube Thumbnail Creator Shortcut */}
          <div className="p-3.5 rounded-xl bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent border border-amber-500/25 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-semibold text-white">YouTube Thumbnail</h4>
                <p className="text-[11px] text-gray-400">
                  Generate matching 1280x720 thumbnail with calligraphy, ayah & reciter info
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setExportModalOpen(false);
                setActiveTab('thumbnail');
              }}
              className="px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 text-xs font-semibold transition shrink-0"
            >
              Open Thumbnail Studio
            </button>
          </div>

          {/* Render Progress Bar Area */}
          {renderProgress && (
            <div className="space-y-2.5 p-4 rounded-2xl bg-gray-950 border border-gray-800">
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 font-medium text-white">
                  {renderProgress.status === 'completed' && (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  )}
                  {renderProgress.status === 'failed' && (
                    <AlertCircle className="w-3.5 h-3.5 text-rose-400" />
                  )}
                  {renderProgress.status === 'rendering'
                    ? renderProgress.message || 'Rendering & Encoding H.264...'
                    : renderProgress.status === 'completed'
                    ? 'Rendering Completed Successfully!'
                    : renderProgress.status === 'cancelled'
                    ? 'Rendering Cancelled'
                    : 'Rendering Failed'}
                </span>
                <span className="font-mono text-amber-400 font-bold">{percentage}%</span>
              </div>

              <div className="w-full bg-gray-800 rounded-full h-2.5 overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${
                    renderProgress.status === 'completed'
                      ? 'bg-emerald-500'
                      : renderProgress.status === 'failed'
                      ? 'bg-rose-500'
                      : 'bg-gradient-to-r from-amber-500 to-amber-300'
                  }`}
                  style={{ width: `${percentage}%` }}
                />
              </div>

              {renderProgress.status === 'rendering' ? (
                renderProgress.currentFrame && renderProgress.totalFrames ? (
                  <div className="flex justify-between items-center text-[11px] text-gray-400 font-mono">
                    <div className="flex items-center gap-1.5 truncate">
                      {renderProgress.isResumed && (
                        <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] font-semibold border border-amber-500/30 flex items-center gap-1 shrink-0">
                          <Zap className="w-2.5 h-2.5 fill-amber-300 stroke-none" />
                          <span>Resumed</span>
                        </span>
                      )}
                      <span className="truncate">
                        {renderProgress.currentChunk && renderProgress.totalChunks ? (
                          <>Segment {renderProgress.currentChunk}/{renderProgress.totalChunks} • Frame {renderProgress.currentFrame} of {renderProgress.totalFrames}</>
                        ) : (
                          <>Frame {renderProgress.currentFrame} of {renderProgress.totalFrames}</>
                        )}
                      </span>
                    </div>
                    {estimatedTimeText ? (
                      <span className="text-amber-400/90 font-medium shrink-0 pl-2">
                        ETA: <span className="text-white font-semibold">{estimatedTimeText}</span>
                      </span>
                    ) : (
                      <span className="text-gray-500 shrink-0 pl-2">Calculating ETA...</span>
                    )}
                  </div>
                ) : (
                  <div className="flex justify-between items-center text-[11px] text-gray-400 font-mono">
                    <div className="flex items-center gap-1.5 truncate">
                      {renderProgress.isResumed && (
                        <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] font-semibold border border-amber-500/30 flex items-center gap-1 shrink-0">
                          <Zap className="w-2.5 h-2.5 fill-amber-300 stroke-none" />
                          <span>Resumed</span>
                        </span>
                      )}
                      <span className="truncate">{renderProgress.message || 'Preparing composition & bundler...'}</span>
                    </div>
                    <span className="text-gray-500 shrink-0 pl-2">In Progress</span>
                  </div>
                )
              ) : renderProgress.status === 'completed' ? (
                <div className="flex justify-between items-center text-[11px] text-emerald-400/90 font-mono">
                  <span>Export finished: {renderProgress.totalFrames || totalDurationInFrames} frames</span>
                  {elapsedRenderTime ? (
                    <span>Total time: {formatDuration(elapsedRenderTime)}</span>
                  ) : null}
                </div>
              ) : null}

              {renderProgress.error && (
                <p className="text-xs text-rose-400 pt-1">{renderProgress.error}</p>
              )}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-between gap-3 px-6 py-4 border-t border-gray-800 bg-gray-950/40">
          {isExporting ? (
            <div className="flex items-center justify-end w-full">
              <button
                onClick={handleCancelExport}
                className="px-4 py-2 rounded-xl bg-gray-800 hover:bg-gray-700 text-rose-400 text-xs font-medium transition"
              >
                Cancel Render
              </button>
            </div>
          ) : renderProgress?.status === 'completed' ? (
            <>
              <button
                onClick={() => setExportModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-medium text-gray-400 hover:text-white transition"
              >
                Close
              </button>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleLocateFile}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gray-800 hover:bg-gray-750 border border-gray-700 text-white text-xs font-semibold transition active:scale-98"
                  title="Show exported MP4 file in folder"
                >
                  <FolderOpen className="w-3.5 h-3.5 text-amber-400" />
                  <span>Locate File</span>
                </button>
                <button
                  onClick={handleCopyDescription}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold transition active:scale-98 ${
                    hasCopiedDesc
                      ? 'bg-emerald-500/20 border-emerald-500/60 text-emerald-300'
                      : 'bg-gray-800 hover:bg-gray-750 border-gray-700 text-white'
                  }`}
                  title="Copy full YouTube description with chapter timestamps to clipboard"
                >
                  {hasCopiedDesc ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400 stroke-[3]" />
                      <span>Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-amber-400" />
                      <span>Copy Description</span>
                    </>
                  )}
                </button>
                <button
                  onClick={() => {
                    setExportModalOpen(false);
                    setActiveTab('youtube');
                  }}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold transition shadow-md shadow-red-600/30 active:scale-98"
                  title="Open YouTube SEO Kit for Titles, Chapters, and Tags"
                >
                  <Youtube className="w-3.5 h-3.5 fill-white stroke-none" />
                  <span>YouTube Kit</span>
                </button>
                <button
                  onClick={() => handleStartExport(true)}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-xs font-bold transition shadow-lg shadow-amber-500/20 active:scale-98"
                >
                  <RotateCcw className="w-3.5 h-3.5 stroke-[2.5]" />
                  <span>Re-render</span>
                </button>
              </div>
            </>
          ) : (
            <div className="flex items-center justify-end w-full gap-3">
              <button
                onClick={() => setExportModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-medium text-gray-400 hover:text-white transition"
              >
                Close
              </button>
              <button
                onClick={() => handleStartExport(false)}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-xs font-bold transition shadow-lg shadow-amber-500/20 active:scale-[0.98]"
              >
                {sessionCheck && sessionCheck.hasExistingSession ? (
                  <>
                    <Zap className="w-4 h-4 fill-black stroke-none" />
                    <span>Resume Export ({sessionCheck.percentComplete}%)</span>
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4 stroke-[2.5]" />
                    <span>{renderProgress?.status === 'failed' ? 'Retry Rendering' : 'Start Rendering'}</span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
