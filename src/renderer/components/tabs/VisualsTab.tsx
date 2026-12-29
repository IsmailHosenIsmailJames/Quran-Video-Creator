import React, { useRef, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useStudioStore } from '../../store/studio-store';
import { AccordionSection } from '../common/AccordionSection';
import { ProFeatureNotice } from '../common/ProFeatureNotice';
import {
  BACKGROUND_PRESETS,
  KEN_BURNS_MOTION_OPTIONS,
  AMBIENT_EFFECT_OPTIONS,
  READING_PROGRESS_BAR_OPTIONS,
} from '../../../shared/constants';
import { getMediaUrl } from '../../../shared/media-url';
import { COLOR_GRADE_PRESETS } from '../../../shared/visual-effects-utils';
import { VIDEO_STYLE_PRESETS, VideoPresetScope } from '../../../shared/video-presets';
import {
  TransitionType,
  BackgroundClip,
  BackgroundGradientScrim,
  ColorGradePresetId,
  KenBurnsIntensity,
  KenBurnsMotionType,
  AmbientEffectType,
  ReadingProgressBarStyle,
  isSalatJammatManifest,
} from '../../../shared/types';
import { formatDurationMs } from '../../../shared/custom-timestamp-utils';
import {
  Image,
  Video,
  Monitor,
  Smartphone,
  Square,
  Check,
  Sliders,
  Sparkles,
  Plus,
  Film,
  Upload,
  Trash2,
  CheckCircle2,
  Volume2,
  Layers,
  RotateCcw,
  Repeat,
} from 'lucide-react';

const TRANSITION_CYCLE: TransitionType[] = [
  'zoom-fade',
  'crossfade',
  'blur-fade',
  'slide-left',
  'dip-black',
];

export const VisualsTab: React.FC = () => {
  const {
    config,
    updateConfig,
    addBackgroundClip,
    addBackgroundClips,
    removeBackgroundClip,
    updateBackgroundClip,
    resetBackgroundClips,
    setActiveTab,
    applyVideoStylePreset,
    activeVideoPresetId,
    customTimestamp,
    selectRecitationVideo,
    clearRecitationVideo,
    toggleRecitationVideoBackground,
    toggleRecitationVideoAudio,
    searchFilterQuery,
    isProMode,
    visualsSubView,
    setVisualsSubView,
  } = useStudioStore(
    useShallow((s) => ({
      config: s.config,
      updateConfig: s.updateConfig,
      addBackgroundClip: s.addBackgroundClip,
      addBackgroundClips: s.addBackgroundClips,
      removeBackgroundClip: s.removeBackgroundClip,
      updateBackgroundClip: s.updateBackgroundClip,
      resetBackgroundClips: s.resetBackgroundClips,
      setActiveTab: s.setActiveTab,
      applyVideoStylePreset: s.applyVideoStylePreset,
      activeVideoPresetId: s.activeVideoPresetId,
      customTimestamp: s.customTimestamp,
      selectRecitationVideo: s.selectRecitationVideo,
      clearRecitationVideo: s.clearRecitationVideo,
      toggleRecitationVideoBackground: s.toggleRecitationVideoBackground,
      toggleRecitationVideoAudio: s.toggleRecitationVideoAudio,
      searchFilterQuery: s.searchFilterQuery,
      isProMode: s.isProMode,
      visualsSubView: s.visualsSubView,
      setVisualsSubView: s.setVisualsSubView,
    }))
  );

  const recitationFileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDraggingVideo, setIsDraggingVideo] = useState(false);
  const [singlePhotoScope, setSinglePhotoScope] = useState<VideoPresetScope>('atmosphere');

  const handleSelectRecitationVideo = async () => {
    const api = window.electronAPI;
    if (api?.selectMediaFile) {
      const filePath = await api.selectMediaFile('video');
      if (filePath) {
        await selectRecitationVideo(filePath);
      }
    } else {
      recitationFileInputRef.current?.click();
    }
  };

  const handleRecitationFileInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const filePath = (file as any).path || file.name;
    await selectRecitationVideo(filePath);
    e.target.value = '';
  };

  const handleVideoDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingVideo(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    const filePath = (file as any).path || file.name;
    await selectRecitationVideo(filePath);
  };

  const handleSelectMedia = async (type: 'video' | 'image') => {
    const api = window.electronAPI;
    if (!api) return;
    const filePaths = await api.selectMediaFiles(type);
    if (!filePaths || filePaths.length === 0) return;

    const currentClips = config.backgroundClips || [];
    const baseTransitionIdx = currentClips.length;
    const newClipItems: Array<Omit<BackgroundClip, 'id'>> = [];

    for (let i = 0; i < filePaths.length; i++) {
      const filePath = filePaths[i];
      const isVideoFile = type === 'video' || /\.(mp4|webm|mov|mkv)(\?.*)?$/i.test(filePath);
      const actualType: 'video' | 'image' = isVideoFile ? 'video' : 'image';
      const fileName = filePath.split(/[/\\]/).pop() || `${actualType} clip`;

      let sourceDurationSeconds: number | undefined = undefined;
      if (isVideoFile && api.probeMediaDuration) {
        try {
          sourceDurationSeconds = await api.probeMediaDuration(filePath);
        } catch {
          // ignore
        }
      }

      const assignedTransition = TRANSITION_CYCLE[(baseTransitionIdx + i) % TRANSITION_CYCLE.length];

      newClipItems.push({
        type: actualType,
        source: filePath,
        name: fileName,
        durationRatio: 1.0,
        speed: 1.0,
        loopVideo: isVideoFile,
        autoFitSpeed: true,
        sourceDurationSeconds,
        trimStartSeconds: 0,
        kenBurns: config.kenBurnsEffect,
        transition: assignedTransition,
        transitionDurationFrames: 24,
      });
    }

    await addBackgroundClips(newClipItems);
  };

  const handleSelectPreset = async (preset: (typeof BACKGROUND_PRESETS)[0]) => {
    const currentClips = config.backgroundClips || [];

    // If there is only 1 virgin default preset, replace it cleanly
    if (currentClips.length === 1 && currentClips[0].id === 'clip-preset-1') {
      updateConfig({
        backgroundType: 'preset',
        backgroundPath: preset.url,
        backgroundClips: [
          {
            id: `preset_${preset.id}`,
            type: 'preset',
            source: preset.url,
            name: preset.name,
            percentage: 100,
            durationRatio: 1.0,
            speed: 1.0,
            autoFitSpeed: true,
            trimStartSeconds: 0,
            kenBurns: config.kenBurnsEffect,
            transition: config.defaultTransition || 'zoom-fade',
            transitionDurationFrames: 24,
          },
        ],
      });
      return;
    }

    // Otherwise, append to the end of the background timeline
    const assignedTransition =
      currentClips.length > 0
        ? TRANSITION_CYCLE[(currentClips.length - 1) % TRANSITION_CYCLE.length]
        : config.defaultTransition || 'zoom-fade';

    await addBackgroundClip({
      type: 'preset',
      source: preset.url,
      name: preset.name,
      durationRatio: 1.0,
      speed: 1.0,
      autoFitSpeed: true,
      trimStartSeconds: 0,
      kenBurns: config.kenBurnsEffect,
      transition: assignedTransition,
      transitionDurationFrames: 24,
    });
  };

  const hasEffectsActive = Boolean(
    (config.ambientEffect && config.ambientEffect !== 'none') ||
      (config.backgroundColorGrade && config.backgroundColorGrade !== 'natural') ||
      config.bgBreathPulse ||
      (config.readingProgressBar && config.readingProgressBar !== 'none')
  );
  const showAllSections = searchFilterQuery.trim().length >= 2;

  return (
    <div className="space-y-4 animate-fade-in pb-10">
      {/* Sticky Sub-View Navigation Segmented Control */}
      <div className="sticky top-0 z-20 -mx-1 px-1 py-1 bg-gray-900/95 backdrop-blur-md">
        <div className="flex p-1 bg-gray-950/90 border border-gray-800 rounded-xl gap-1">
          {[
            { id: 'media' as const, label: 'Media', icon: Image, activeDot: false },
            { id: 'effects' as const, label: 'Look & Motion', icon: Sparkles, activeDot: hasEffectsActive },
          ].map((sub) => {
            const Icon = sub.icon;
            const isActive = visualsSubView === sub.id;
            return (
              <button
                key={sub.id}
                type="button"
                onClick={() => setVisualsSubView(sub.id)}
                className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-amber-500 text-black shadow-md shadow-amber-500/20 font-bold'
                    : 'text-gray-400 hover:text-gray-200 hover:bg-gray-900/60'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{sub.label}</span>
                {sub.activeDot && (
                  <span
                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                      isActive ? 'bg-black/60' : 'bg-amber-400'
                    }`}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {(visualsSubView === 'media' || showAllSections) && (
        <div className="space-y-4">
      {/* 1. Canvas Aspect Ratio & Background Media */}
      <AccordionSection
        id="visuals-background-clips"
        title="Canvas Ratio & Background Media"
        subtitle="16:9 / 9:16 format, stock presets, and uploaded video/image clips"
        keywords="aspect ratio 16:9 9:16 1:1 shorts reels youtube background video image preset clips reset timeline"
        icon={Image}
        searchQuery={searchFilterQuery}
        defaultOpen={true}
        badge={
          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
            {config.aspectRatio}
          </span>
        }
      >
        {/* Aspect Ratio Selector */}
        <div className="space-y-2">
          <label className="text-xs font-semibold text-gray-300 uppercase tracking-wider block">
            Aspect Ratio & Format
          </label>
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: '16:9', label: '16:9', desc: 'YouTube', icon: Monitor },
              { id: '9:16', label: '9:16', desc: 'Shorts / Reels', icon: Smartphone },
              { id: '1:1', label: '1:1', desc: 'Square', icon: Square },
            ].map((item) => {
              const isSelected = config.aspectRatio === item.id;
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    const updates: any = { aspectRatio: item.id };
                    if (
                      item.id === '9:16' &&
                      (!config.textScaleMultiplier || config.textScaleMultiplier === 1.0)
                    ) {
                      updates.textScaleMultiplier = 1.45;
                    } else if (item.id === '16:9' && config.textScaleMultiplier === 1.45) {
                      updates.textScaleMultiplier = 1.0;
                    }
                    updateConfig(updates);
                  }}
                  className={`flex flex-col items-center justify-center p-2.5 rounded-xl border transition-all ${
                    isSelected
                      ? 'bg-amber-500/15 border-amber-500/80 text-amber-300 shadow-md ring-1 ring-amber-500/30'
                      : 'bg-gray-950 border-gray-800 text-gray-400 hover:text-gray-200 hover:border-gray-700'
                  }`}
                >
                  <Icon className="w-4 h-4 mb-1" />
                  <span className="text-xs font-bold">{item.label}</span>
                  <span className="text-[10px] text-gray-400/80">{item.desc}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Bypass / Audio-only Notice when Recitation Video is active */}
        {config.useRecitationVideoAsBackground && config.recitationVideoPath && (
          <div className="p-3 rounded-xl bg-emerald-950/30 border border-emerald-500/30 flex items-center gap-2.5 text-xs text-emerald-300">
            <Film className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>
              Recitation video is active as background. Stock clips below are bypassed.
            </span>
          </div>
        )}
        {!config.useRecitationVideoAsBackground &&
          config.useRecitationVideoAudio &&
          config.recitationVideoPath && (
            <div className="p-3 rounded-xl bg-amber-950/25 border border-amber-500/30 flex items-center gap-2.5 text-xs text-amber-200">
              <Volume2 className="w-4 h-4 text-amber-400 shrink-0" />
              <span>
                Audio-only mode: clips below are shown with audio from Recitation Video Footage.
              </span>
            </div>
          )}

        {/* Upload Buttons & Presets */}
        <div className="space-y-2.5 pt-1">
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs font-semibold text-gray-300 uppercase tracking-wider">
              Background Clips
            </label>
            <div className="flex gap-1.5">
              {config.backgroundClips && config.backgroundClips.length > 1 && (
                <button
                  type="button"
                  onClick={() => resetBackgroundClips()}
                  className="flex items-center gap-1 text-[11px] px-2 py-1 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 transition"
                  title="Reset all clips on timeline back to default"
                >
                  <RotateCcw className="w-3 h-3 text-rose-400" />
                  <span>Reset</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => handleSelectMedia('video')}
                className="flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-200 transition"
                title="Upload custom MP4/WebM video"
              >
                <Video className="w-3.5 h-3.5 text-amber-400" />
                <span>+ Video</span>
              </button>
              <button
                type="button"
                onClick={() => handleSelectMedia('image')}
                className="flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-200 transition"
                title="Upload custom PNG/JPG image"
              >
                <Image className="w-3.5 h-3.5 text-amber-400" />
                <span>+ Image</span>
              </button>
            </div>
          </div>

          {/* Presets Grid */}
          <div className="grid grid-cols-2 gap-2">
            {BACKGROUND_PRESETS.map((preset) => {
              const countInTimeline =
                config.backgroundClips?.filter((c) => c.source === preset.url).length || 0;
              const isInTimeline = countInTimeline > 0;
              return (
                <div
                  key={preset.id}
                  onClick={() => handleSelectPreset(preset)}
                  className={`relative group rounded-xl overflow-hidden cursor-pointer border h-20 transition-all ${
                    isInTimeline
                      ? 'border-amber-400 ring-1 ring-amber-400/40 shadow-sm'
                      : 'border-gray-800 hover:border-gray-700'
                  }`}
                  title={`Click to add "${preset.name}" to the timeline`}
                >
                  <img
                    src={preset.url}
                    alt={preset.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent p-2 flex flex-col justify-end">
                    <span className="text-xs font-semibold text-white drop-shadow">{preset.name}</span>
                  </div>

                  {isInTimeline && (
                    <div className="absolute top-1.5 right-1.5 bg-amber-500 text-black rounded-full px-1.5 py-0.5 text-[9px] font-bold flex items-center gap-0.5 shadow-md">
                      <Check className="w-2.5 h-2.5 stroke-[3]" />
                      {countInTimeline > 1 && <span>×{countInTimeline}</span>}
                    </div>
                  )}

                  <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity backdrop-blur-[1px]">
                    <span className="bg-amber-500 hover:bg-amber-400 text-black text-[10px] font-bold px-2 py-1 rounded-lg flex items-center gap-1 shadow-lg">
                      <Plus className="w-3 h-3 stroke-[3]" />
                      <span>Add to Timeline</span>
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Active Clips Quick List */}
          {config.backgroundClips && config.backgroundClips.length > 0 && (() => {
            const sourceCounts = new Map<string, number>();
            for (const c of config.backgroundClips) {
              if (c.type === 'video' || /\.(mp4|webm|mov|mkv|m4v)(\?.*)?$/i.test(c.source)) {
                sourceCounts.set(c.source, (sourceCounts.get(c.source) || 0) + 1);
              }
            }
            return (
            <div className="space-y-1.5 pt-2 border-t border-gray-800/60">
              <div className="flex items-center justify-between text-[11px] text-gray-400">
                <span>Active Timeline Clips ({config.backgroundClips.length})</span>
                <span className="text-[10px] text-gray-500">Resize in bottom Timeline</span>
              </div>
              <div className="space-y-1 max-h-40 overflow-y-auto pr-1 scrollbar-thin">
                {config.backgroundClips.map((clip, idx) => {
                  const isVideoClip =
                    clip.type === 'video' || /\.(mp4|webm|mov|mkv|m4v)(\?.*)?$/i.test(clip.source);
                  const reuseCount = sourceCounts.get(clip.source) || 1;
                  const isLoop = Boolean(isVideoClip && clip.loopVideo !== false);

                  return (
                  <div
                    key={clip.id}
                    className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-gray-950/80 border border-gray-800/80 text-[11px]"
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="text-[10px] font-mono text-gray-500">#{idx + 1}</span>
                      {isVideoClip ? (
                        <Video className="w-3 h-3 text-amber-400 shrink-0" />
                      ) : (
                        <Image className="w-3 h-3 text-emerald-400 shrink-0" />
                      )}
                      <span className="text-gray-200 truncate">{clip.name}</span>
                      {isLoop && (
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-medium shrink-0">
                          Loop • Fast GPU
                        </span>
                      )}
                      {isVideoClip && reuseCount > 1 && (
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 font-medium shrink-0">
                          Reused ×{reuseCount} • Cached once
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {isVideoClip && (
                        <button
                          type="button"
                          onClick={() =>
                            updateBackgroundClip(clip.id, {
                              loopVideo: !isLoop,
                              autoFitSpeed: isLoop,
                            })
                          }
                          className={`flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium border transition ${
                            isLoop
                              ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                              : 'bg-gray-900 text-gray-400 border-gray-800 hover:text-white hover:border-gray-700'
                          }`}
                          title={
                            isLoop
                              ? 'Looping enabled (repeats seamlessly using GPU fast-path)'
                              : 'Enable seamless looping for this video clip'
                          }
                        >
                          <Repeat className="w-2.5 h-2.5" />
                          <span>Loop</span>
                        </button>
                      )}
                      <span className="font-mono text-[10px] text-amber-300">
                        {Math.round(clip.percentage ?? 100 / config.backgroundClips.length)}%
                      </span>
                      {config.backgroundClips.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeBackgroundClip(clip.id)}
                          className="p-0.5 text-gray-500 hover:text-rose-400 transition"
                          title="Remove clip"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>
                  );
                })}
              </div>
            </div>
            );
          })()}

          {config.backgroundPath && !BACKGROUND_PRESETS.some((p) => p.url === config.backgroundPath) && (
            <div className="flex items-center justify-between p-2.5 rounded-xl bg-gray-950 border border-gray-800 text-xs">
              <div className="flex items-center gap-2.5 min-w-0">
                {config.backgroundType === 'image' && (
                  <img
                    src={getMediaUrl(config.backgroundPath)}
                    alt="Background preview"
                    className="w-8 h-8 rounded-lg object-cover ring-1 ring-white/20 shrink-0"
                  />
                )}
                <span className="text-gray-300 truncate">
                  Lead Media: {config.backgroundPath.split(/[/\\]/).pop()}
                </span>
              </div>
              <span className="text-amber-400 font-medium capitalize text-[11px] shrink-0">
                {config.backgroundType}
              </span>
            </div>
          )}
        </div>
      </AccordionSection>

      {/* 2. Recitation Video Footage (Optional) */}
      <AccordionSection
        id="visuals-recitation-video"
        title="Recitation Video Footage"
        subtitle="Optional: use a full Qari/prayer MP4 video as the backdrop"
        keywords="recitation video footage prayer background audio salat interstitial cards"
        icon={Film}
        searchQuery={searchFilterQuery}
        defaultOpen={Boolean(config.recitationVideoPath)}
        badge={
          config.recitationVideoPath ? (
            <span
              className={`flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full font-medium border ${
                config.useRecitationVideoAsBackground
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                  : config.useRecitationVideoAudio
                  ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                  : 'bg-gray-800 text-gray-400 border-gray-700'
              }`}
            >
              {config.useRecitationVideoAsBackground && config.useRecitationVideoAudio
                ? 'Active'
                : config.useRecitationVideoAsBackground
                ? 'Bg Only'
                : config.useRecitationVideoAudio
                ? 'Audio Only'
                : 'Standby'}
            </span>
          ) : (
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-gray-800 text-gray-400 font-medium">
              Optional
            </span>
          )
        }
      >
        <input
          type="file"
          ref={recitationFileInputRef}
          accept="video/*,.mp4,.mov,.webm,.mkv,.m4v"
          onChange={handleRecitationFileInputChange}
          className="hidden"
        />

        {config.recitationVideoPath ? (
          <div className="p-4 rounded-xl bg-gradient-to-br from-emerald-950/25 to-gray-950 border border-emerald-500/40 space-y-3.5 shadow-lg shadow-emerald-950/20">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 shadow-inner shrink-0">
                  <Film className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="font-semibold text-white text-xs flex items-center gap-2">
                    <span
                      className="truncate max-w-[180px]"
                      title={config.recitationVideoFileName || config.recitationVideoPath}
                    >
                      {config.recitationVideoFileName || config.recitationVideoPath.split(/[/\\]/).pop()}
                    </span>
                  </div>
                  <div className="text-[11px] text-gray-400 mt-0.5">
                    Duration:{' '}
                    <strong className="text-gray-200 font-mono">
                      {config.recitationVideoDurationSeconds
                        ? formatDurationMs(config.recitationVideoDurationSeconds * 1000)
                        : 'Probing...'}
                    </strong>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={clearRecitationVideo}
                className="flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-lg bg-red-950/40 hover:bg-red-900/60 text-red-300 border border-red-800/40 transition shrink-0"
              >
                <Trash2 className="w-3 h-3 text-red-400" />
                <span>Remove</span>
              </button>
            </div>

            {customTimestamp && (
              <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-gray-950/80 border border-emerald-500/30 text-[11px]">
                <span className="flex items-center gap-1.5 text-emerald-300 font-medium truncate">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  {isSalatJammatManifest(customTimestamp)
                    ? `Synced with Salat Jama'ah (${customTimestamp.segments.length} segments)`
                    : `Synced with Surah ${customTimestamp.surah_name_en}`}
                </span>
              </div>
            )}

            {customTimestamp && isSalatJammatManifest(customTimestamp) && (
              <div className="flex items-center justify-between p-2.5 rounded-lg bg-gray-950/80 border border-indigo-900/40 text-xs">
                <div className="space-y-0.5">
                  <span className="text-white font-medium block">Prayer Segment Title Cards</span>
                  <span className="text-[10px] text-gray-400">
                    {config.showSalatInterstitialCards !== false
                      ? 'Showing pause transition cards'
                      : 'Hidden (unobstructed video)'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    updateConfig({
                      showSalatInterstitialCards: config.showSalatInterstitialCards === false ? true : false,
                    })
                  }
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border transition cursor-pointer ${
                    config.showSalatInterstitialCards !== false
                      ? 'bg-indigo-600/30 text-indigo-300 border-indigo-500/50'
                      : 'bg-gray-800 text-gray-400 border-gray-700'
                  }`}
                >
                  {config.showSalatInterstitialCards !== false ? 'Cards: ON' : 'Cards: OFF'}
                </button>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
              <label
                title="Show this video as the visual background (independent from audio)"
                className={`flex items-center justify-between p-2.5 rounded-lg border cursor-pointer transition select-none ${
                  config.useRecitationVideoAsBackground
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
                    : 'bg-gray-950/60 border-gray-800 text-gray-400 hover:border-gray-700'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Layers className="w-3.5 h-3.5" />
                  <span className="font-medium">Use as Bg</span>
                </div>
                <input
                  type="checkbox"
                  checked={config.useRecitationVideoAsBackground ?? false}
                  onChange={(e) => toggleRecitationVideoBackground(e.target.checked)}
                  className="w-4 h-4 accent-emerald-500 rounded cursor-pointer"
                />
              </label>

              <label
                title="Use this video's audio track (works with or without Use as Bg)"
                className={`flex items-center justify-between p-2.5 rounded-lg border cursor-pointer transition select-none ${
                  config.useRecitationVideoAudio
                    ? 'bg-amber-500/15 border-amber-500/40 text-amber-200'
                    : 'bg-gray-950/60 border-gray-800 text-gray-400 hover:border-gray-700'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Volume2 className="w-3.5 h-3.5" />
                  <span className="font-medium">Use Audio</span>
                </div>
                <input
                  type="checkbox"
                  checked={config.useRecitationVideoAudio ?? false}
                  onChange={(e) => toggleRecitationVideoAudio(e.target.checked)}
                  className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
                />
              </label>
            </div>

            <div className="text-[11px] px-2.5 py-1.5 rounded-lg bg-gray-950/70 border border-gray-800/80 text-gray-400">
              {config.useRecitationVideoAsBackground && config.useRecitationVideoAudio
                ? 'Video backdrop + recitation audio are both active.'
                : config.useRecitationVideoAsBackground
                ? 'Video backdrop active; audio comes from your Audio tab source.'
                : config.useRecitationVideoAudio
                ? 'Audio-only mode: recitation audio plays over your Background Clips.'
                : 'Both video backdrop and audio track are turned off.'}
            </div>
          </div>
        ) : (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDraggingVideo(true);
            }}
            onDragLeave={() => setIsDraggingVideo(false)}
            onDrop={handleVideoDrop}
            className={`p-4 rounded-xl border-2 border-dashed transition-all flex flex-col items-center justify-center text-center gap-2.5 ${
              isDraggingVideo
                ? 'border-emerald-500 bg-emerald-500/10 scale-[0.99]'
                : 'border-gray-800 hover:border-gray-700 bg-gray-950/50'
            }`}
          >
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
              <Film className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-semibold text-white">Upload Recitation Video</div>
              <p className="text-[11px] text-gray-400 max-w-sm mt-0.5 leading-relaxed">
                Drag & drop or browse .mp4/.mov recitation footage while keeping typography, karaoke & waveforms on top.
              </p>
            </div>
            <button
              type="button"
              onClick={handleSelectRecitationVideo}
              className="flex items-center gap-2 text-xs px-4 py-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-gray-950 font-semibold shadow-md shadow-emerald-500/20 transition active:scale-95"
            >
              <Upload className="w-3.5 h-3.5 text-gray-950" />
              <span>Browse Video</span>
            </button>
          </div>
        )}
      </AccordionSection>
        </div>
      )}

      {(visualsSubView === 'effects' || showAllSections) && (
        <div className="space-y-4">
      {/* 3. Transitions & Cinematic Grading */}
      <AccordionSection
        id="visuals-transitions"
        title="Transitions & Cinematic Grading"
        subtitle="Color mood LUTs, depth blur, film grain, letterbox & clip transitions"
        keywords="transition zoom crossfade blur dip black slide cut dark overlay vignette ken burns grading color mood tahajjud madinah fajr parchment noir depth grain film letterbox scrim geometric lattice"
        icon={Sliders}
        searchQuery={searchFilterQuery}
        defaultOpen={true}
      >
        {/* Default Transition */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-gray-300 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>Default Transition</span>
            </label>
            <span className="text-[10px] text-amber-400 font-mono capitalize">
              {config.defaultTransition || 'zoom-fade'}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: 'zoom-fade' as TransitionType, label: 'Zoom Fade', desc: 'Scale zoom' },
              { id: 'crossfade' as TransitionType, label: 'Crossfade', desc: 'Dissolve' },
              { id: 'blur-fade' as TransitionType, label: 'Blur Melt', desc: 'Defocus' },
              { id: 'dip-black' as TransitionType, label: 'Dip Black', desc: 'Fade black' },
              { id: 'slide-left' as TransitionType, label: 'Slide Push', desc: 'Lateral' },
              { id: 'cut' as TransitionType, label: 'Hard Cut', desc: 'Instant' },
            ].map((item) => {
              const isSelected = (config.defaultTransition || 'zoom-fade') === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => updateConfig({ defaultTransition: item.id })}
                  className={`p-2 rounded-xl border text-left transition-all ${
                    isSelected
                      ? 'bg-amber-500/15 border-amber-500/80 text-amber-300 ring-1 ring-amber-500/30'
                      : 'bg-gray-950 border-gray-800 text-gray-400 hover:text-gray-200 hover:border-gray-700'
                  }`}
                >
                  <div className="text-xs font-bold truncate">{item.label}</div>
                  <div className="text-[10px] text-gray-500 truncate">{item.desc}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Overlay & Ken Burns (Simple Mode) + Vignette (Pro Mode) */}
        <div className="space-y-3 pt-2 border-t border-gray-800/60">
          <div className={`grid ${isProMode ? 'grid-cols-2' : 'grid-cols-1'} gap-4`}>
            <div className="space-y-1">
              <div className="flex justify-between text-xs text-gray-400">
                <span>Dark Overlay</span>
                <span className="text-amber-400 font-mono">
                  {Math.round(config.overlayOpacity * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0.15}
                max={0.85}
                step={0.05}
                value={config.overlayOpacity}
                onChange={(e) => updateConfig({ overlayOpacity: Number(e.target.value) })}
                className="w-full accent-amber-500 cursor-pointer h-1.5 bg-gray-800 rounded-lg"
              />
            </div>

            {isProMode && (
              <div className="space-y-1">
                <div className="flex justify-between text-xs text-gray-400">
                  <span>Edge Vignette</span>
                  <span className="text-amber-400 font-mono">
                    {Math.round(config.vignetteIntensity * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.0}
                  max={1.0}
                  step={0.05}
                  value={config.vignetteIntensity}
                  onChange={(e) => updateConfig({ vignetteIntensity: Number(e.target.value) })}
                  className="w-full accent-amber-500 cursor-pointer h-1.5 bg-gray-800 rounded-lg"
                />
              </div>
            )}
          </div>

          <div className="flex items-center justify-between p-2.5 rounded-xl bg-gray-950/80 border border-gray-800/80">
            <div>
              <span className="text-xs text-gray-200 font-medium block">Ken Burns Sub-Pixel Motion</span>
              <span className="text-[10px] text-gray-500">Gentle cinematic zoom on background images</span>
            </div>
            <input
              type="checkbox"
              checked={config.kenBurnsEffect}
              onChange={(e) => updateConfig({ kenBurnsEffect: e.target.checked })}
              className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
            />
          </div>

          {/* Cinematic Color Grade Mood Presets */}
          <div className="space-y-2 pt-2 border-t border-gray-800/60">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-gray-300">
                Atmosphere Color Grade
              </label>
              <span className="text-[10px] text-amber-400 font-mono">
                {COLOR_GRADE_PRESETS.find((p) => p.id === (config.backgroundColorGrade || 'natural'))?.name || 'Natural'}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {COLOR_GRADE_PRESETS.map((preset) => {
                const isSelected = (config.backgroundColorGrade || 'natural') === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => updateConfig({ backgroundColorGrade: preset.id as ColorGradePresetId })}
                    title={preset.description}
                    className={`flex items-center gap-2 px-2.5 py-2 rounded-xl border text-left transition ${
                      isSelected
                        ? 'bg-amber-500/15 border-amber-500/70 text-amber-200'
                        : 'bg-gray-950 border-gray-800 text-gray-300 hover:border-gray-700 hover:text-white'
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/25"
                      style={{ backgroundColor: preset.swatch }}
                    />
                    <span className="text-[11px] font-medium truncate">{preset.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Depth-of-Field Blur & Subtle Film Grain */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <div className="flex justify-between text-xs text-gray-400">
                <span>Depth-of-Field Blur</span>
                <span className="text-amber-400 font-mono">
                  {config.backgroundBlur ?? 0}px
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={14}
                step={1}
                value={config.backgroundBlur ?? 0}
                onChange={(e) => updateConfig({ backgroundBlur: Number(e.target.value) })}
                className="w-full accent-amber-500 cursor-pointer h-1.5 bg-gray-800 rounded-lg"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-xs text-gray-400">
                <span>Subtle Film Grain</span>
                <span className="text-amber-400 font-mono">
                  {config.backgroundFilmGrain ?? 0}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={10}
                step={1}
                value={config.backgroundFilmGrain ?? 0}
                onChange={(e) => updateConfig({ backgroundFilmGrain: Number(e.target.value) })}
                className="w-full accent-amber-500 cursor-pointer h-1.5 bg-gray-800 rounded-lg"
              />
            </div>
          </div>

          {/* Directional Gradient Scrim */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-gray-300 block">
              Gradient Readability Scrim
            </label>
            <div className="grid grid-cols-4 gap-1.5">
              {(
                [
                  { id: 'none', label: 'None' },
                  { id: 'center-band', label: 'Center Fog' },
                  { id: 'bottom-fade', label: 'Bottom Fade' },
                  { id: 'top-bottom', label: 'Top & Bottom' },
                ] as Array<{ id: BackgroundGradientScrim; label: string }>
              ).map((item) => {
                const active = (config.backgroundGradientScrim || 'none') === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => updateConfig({ backgroundGradientScrim: item.id })}
                    className={`py-1.5 px-1.5 rounded-xl border text-[10px] font-semibold transition ${
                      active
                        ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                        : 'bg-gray-950 border-gray-800 text-gray-400 hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Cinematic Letterbox & Sacred Geometric Lattice */}
          <div className="space-y-2.5">
            <label className="flex items-center justify-between p-2.5 rounded-xl bg-gray-950/80 border border-gray-800/80 cursor-pointer">
              <div>
                <span className="text-xs text-gray-200 font-medium block">Cinematic Letterbox Bars</span>
                <span className="text-[10px] text-gray-500">Matte black cinema bars with subtle antique gold edge</span>
              </div>
              <input
                type="checkbox"
                checked={Boolean(config.enableLetterbox)}
                onChange={(e) => updateConfig({ enableLetterbox: e.target.checked })}
                className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
              />
            </label>

            <div className="space-y-1">
              <div className="flex justify-between text-xs text-gray-400">
                <span>Sacred Geometric Lattice</span>
                <span className="text-amber-400 font-mono">
                  {Math.round((config.geometricWatermarkOpacity ?? 0) * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={0.15}
                step={0.01}
                value={config.geometricWatermarkOpacity ?? 0}
                onChange={(e) => updateConfig({ geometricWatermarkOpacity: Number(e.target.value) })}
                className="w-full accent-amber-500 cursor-pointer h-1.5 bg-gray-800 rounded-lg"
              />
            </div>
          </div>
        </div>

        {/* Per-Clip Transitions Manager (Pro Mode when multiple clips exist) */}
        {isProMode && config.backgroundClips && config.backgroundClips.length > 1 && (
          <div className="p-3 rounded-xl bg-gray-950/80 border border-gray-800 space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold text-gray-300">
              <span className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                Individual Clip Transitions
              </span>
              <button
                type="button"
                onClick={() => {
                  const currentDefault = config.defaultTransition || 'zoom-fade';
                  const updated = config.backgroundClips?.map((c) => ({
                    ...c,
                    transition: currentDefault,
                  }));
                  if (updated) updateConfig({ backgroundClips: updated });
                }}
                className="text-[10px] text-amber-400 hover:underline cursor-pointer"
              >
                Apply "{config.defaultTransition || 'zoom-fade'}" to all
              </button>
            </div>
            <div className="space-y-1.5 pt-1 max-h-60 overflow-y-auto pr-1 scrollbar-thin">
              {config.backgroundClips.slice(1).map((clip, idx) => (
                <div
                  key={clip.id}
                  className="flex items-center justify-between bg-gray-900 px-2.5 py-1.5 rounded-lg border border-gray-800/80 text-xs"
                >
                  <div className="flex items-center gap-1.5 truncate max-w-[180px]">
                    <span className="text-gray-500 text-[10px] font-mono">Clip #{idx + 2}:</span>
                    <span className="text-gray-300 truncate font-medium">{clip.name}</span>
                  </div>
                  <select
                    value={clip.transition || 'crossfade'}
                    onChange={(e) => {
                      const newTransition = e.target.value as TransitionType;
                      const updated = config.backgroundClips?.map((c) =>
                        c.id === clip.id ? { ...c, transition: newTransition } : c
                      );
                      if (updated) updateConfig({ backgroundClips: updated });
                    }}
                    className="bg-gray-950 border border-gray-700 text-amber-400 rounded px-2 py-1 text-xs font-medium cursor-pointer"
                  >
                    <option value="zoom-fade">Zoom Fade</option>
                    <option value="crossfade">Crossfade</option>
                    <option value="blur-fade">Blur Melt</option>
                    <option value="dip-black">Dip to Black</option>
                    <option value="slide-left">Slide Push</option>
                    <option value="cut">Hard Cut</option>
                  </select>
                </div>
              ))}
            </div>
          </div>
        )}

        <ProFeatureNotice label="Edge vignette & per-clip transitions are in Pro Mode" />
      </AccordionSection>

      {/* 4. Single-Photo Living Motion & Atmosphere */}
      <AccordionSection
        id="visuals-single-photo-effects"
        title="Single-Photo Effects & Atmosphere"
        subtitle="Make a single image look cinematic with camera drift, light rays, dust, bokeh & pacing"
        keywords="single photo image motion breathing orbital pan drift zoom ken burns intensity ambient golden dust light rays aurora petals twilight stars rain bokeh lantern glow progress bar ayah dots"
        icon={Sparkles}
        searchQuery={searchFilterQuery}
        defaultOpen={true}
        badge={
          config.ambientEffect && config.ambientEffect !== 'none' ? (
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 capitalize">
              {config.ambientEffect.replace(/-/g, ' ')}
            </span>
          ) : undefined
        }
      >
        {/* Scoped Single-Photo Looks */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs font-semibold text-gray-300">
              Single-Photo Looks
            </label>
            <div className="flex items-center bg-gray-900 p-0.5 rounded-md border border-gray-800 text-[9px]">
              {(
                [
                  { id: 'colors', label: 'Colors' },
                  { id: 'atmosphere', label: '+ Scene' },
                  { id: 'full', label: 'Full' },
                ] as Array<{ id: VideoPresetScope; label: string }>
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSinglePhotoScope(opt.id)}
                  className={`px-1.5 py-0.5 rounded font-semibold transition ${
                    singlePhotoScope === opt.id
                      ? 'bg-amber-500 text-black'
                      : 'text-gray-400 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
          <p className="text-[10px] text-gray-500 leading-tight">
            {singlePhotoScope === 'colors'
              ? 'Updates accent & text colors only — keeps motion, lighting, fonts & layout.'
              : singlePhotoScope === 'atmosphere'
              ? 'Updates lighting, motion, grade & colors — keeps fonts, script, translation & waveform.'
              : 'Applies the entire look including fonts, plates, frame & waveform.'}
          </p>
          <div className="grid grid-cols-2 gap-1.5">
            {VIDEO_STYLE_PRESETS.filter((p) => p.id.startsWith('single-photo-')).map((preset) => {
              const isSelected = activeVideoPresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyVideoStylePreset(preset.id, { scope: singlePhotoScope })}
                  title={preset.tagline}
                  className={`flex items-center gap-2 px-2.5 py-2 rounded-xl border text-left transition ${
                    isSelected
                      ? 'bg-amber-500/20 border-amber-500/80 text-amber-200 ring-1 ring-amber-500/30'
                      : 'bg-gray-950 border-gray-800 text-gray-300 hover:border-gray-700 hover:text-white'
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/30"
                    style={{ backgroundColor: preset.color }}
                  />
                  <span className="text-[11px] font-semibold truncate">{preset.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Camera Motion Style & Intensity (for static photos) */}
        <div className="space-y-2.5 pt-2 border-t border-gray-800/60">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-gray-300">Photo Camera Motion</label>
            <span className="text-[10px] text-amber-400 font-mono">
              {config.kenBurnsEffect
                ? KEN_BURNS_MOTION_OPTIONS.find(
                    (m) => m.id === (config.kenBurnsMotion || 'zoom-in')
                  )?.name || 'Slow Zoom In'
                : 'Off (Static)'}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {KEN_BURNS_MOTION_OPTIONS.map((opt) => {
              const isSelected =
                config.kenBurnsEffect && (config.kenBurnsMotion || 'zoom-in') === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() =>
                    updateConfig({
                      kenBurnsEffect: true,
                      kenBurnsMotion: opt.id as KenBurnsMotionType,
                    })
                  }
                  title={opt.description}
                  className={`px-2.5 py-1.5 rounded-xl border text-left transition ${
                    isSelected
                      ? 'bg-amber-500/15 border-amber-500/70 text-amber-200'
                      : 'bg-gray-950 border-gray-800 text-gray-400 hover:border-gray-700 hover:text-white'
                  }`}
                >
                  <div className="text-[11px] font-semibold truncate">{opt.name}</div>
                </button>
              );
            })}
          </div>

          {config.kenBurnsEffect && (
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'subtle', label: 'Subtle' },
                  { id: 'medium', label: 'Medium' },
                  { id: 'dramatic', label: 'Dramatic' },
                ] as Array<{ id: KenBurnsIntensity; label: string }>
              ).map((lvl) => {
                const active = (config.kenBurnsIntensity || 'medium') === lvl.id;
                return (
                  <button
                    key={lvl.id}
                    type="button"
                    onClick={() => updateConfig({ kenBurnsIntensity: lvl.id })}
                    className={`py-1 rounded-lg border text-[10px] font-semibold transition ${
                      active
                        ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                        : 'bg-gray-950 border-gray-800 text-gray-400 hover:text-white'
                    }`}
                  >
                    {lvl.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Ambient Atmosphere Overlays */}
        <div className="space-y-2.5 pt-2 border-t border-gray-800/60">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-gray-300">Ambient Atmosphere Overlay</label>
            <span className="text-[10px] text-amber-400 font-mono">
              {AMBIENT_EFFECT_OPTIONS.find((e) => e.id === (config.ambientEffect || 'none'))?.name ||
                'None'}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {AMBIENT_EFFECT_OPTIONS.map((opt) => {
              const isSelected = (config.ambientEffect || 'none') === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => updateConfig({ ambientEffect: opt.id as AmbientEffectType })}
                  title={opt.description}
                  className={`px-2.5 py-2 rounded-xl border text-left transition ${
                    isSelected
                      ? 'bg-amber-500/15 border-amber-500/70 text-amber-200'
                      : 'bg-gray-950 border-gray-800 text-gray-400 hover:border-gray-700 hover:text-white'
                  }`}
                >
                  <div className="text-[11px] font-semibold truncate">{opt.name}</div>
                </button>
              );
            })}
          </div>

          {config.ambientEffect && config.ambientEffect !== 'none' && (
            <div className="p-3 rounded-xl bg-gray-950/75 border border-gray-800/80 space-y-2.5">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] text-gray-400">
                    <span>Intensity</span>
                    <span className="text-amber-400 font-mono">
                      {Math.round((config.ambientEffectIntensity ?? 0.55) * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.15}
                    max={1.0}
                    step={0.05}
                    value={config.ambientEffectIntensity ?? 0.55}
                    onChange={(e) =>
                      updateConfig({ ambientEffectIntensity: Number(e.target.value) })
                    }
                    className="w-full accent-amber-500 cursor-pointer h-1.5 bg-gray-800 rounded-lg"
                  />
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] text-gray-400">
                    <span>Tempo</span>
                    <span className="text-amber-400 font-mono">
                      {(config.ambientEffectSpeed ?? 1.0).toFixed(2)}x
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.4}
                    max={1.8}
                    step={0.1}
                    value={config.ambientEffectSpeed ?? 1.0}
                    onChange={(e) => updateConfig({ ambientEffectSpeed: Number(e.target.value) })}
                    className="w-full accent-amber-500 cursor-pointer h-1.5 bg-gray-800 rounded-lg"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-0.5">
                <span className="text-[11px] text-gray-400">Atmosphere Tint</span>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={config.ambientEffectColor || config.arabicActiveColor || '#F59E0B'}
                    onChange={(e) => updateConfig({ ambientEffectColor: e.target.value })}
                    className="w-7 h-6 rounded border border-gray-700 bg-transparent cursor-pointer"
                  />
                  {config.ambientEffectColor && (
                    <button
                      type="button"
                      onClick={() => updateConfig({ ambientEffectColor: undefined })}
                      className="text-[10px] text-gray-400 hover:text-amber-300 transition"
                    >
                      Match Accent
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Breathing Vignette Pulse & Reading Progress Indicator */}
        <div className="space-y-2.5 pt-2 border-t border-gray-800/60">
          <label className="flex items-center justify-between p-2.5 rounded-xl bg-gray-950/80 border border-gray-800/80 cursor-pointer">
            <div>
              <span className="text-xs text-gray-200 font-medium block">
                Breathing Light Pulse
              </span>
              <span className="text-[10px] text-gray-500">
                Subtle slow vignette luminance swell to keep still photos alive
              </span>
            </div>
            <input
              type="checkbox"
              checked={Boolean(config.bgBreathPulse)}
              onChange={(e) => updateConfig({ bgBreathPulse: e.target.checked })}
              className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
            />
          </label>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-gray-300 block">
              Recitation Progress Bar
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {READING_PROGRESS_BAR_OPTIONS.map((opt) => {
                const active = (config.readingProgressBar || 'none') === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      updateConfig({ readingProgressBar: opt.id as ReadingProgressBarStyle })
                    }
                    title={opt.description}
                    className={`py-1.5 px-2 rounded-xl border text-[11px] font-semibold transition ${
                      active
                        ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                        : 'bg-gray-950 border-gray-800 text-gray-400 hover:text-white'
                    }`}
                  >
                    {opt.name}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </AccordionSection>
        </div>
      )}

      {/* Thumbnail Studio Shortcut */}
      {!searchFilterQuery.trim() && (
        <div className="p-3 rounded-xl bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent border border-amber-500/25 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0">
              <Sparkles className="w-3.5 h-3.5" />
            </div>
            <div className="min-w-0">
              <span className="text-xs font-bold text-white block">YouTube Thumbnail Studio</span>
              <span className="text-[10px] text-gray-400 truncate block">
                Design matching 1280×720 cover image
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab('thumbnail')}
            className="px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-xs font-semibold border border-amber-500/40 transition shrink-0"
          >
            Open Studio
          </button>
        </div>
      )}
    </div>
  );
};
