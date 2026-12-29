import React, { useRef, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useStudioStore } from '../../store/studio-store';
import { AccordionSection } from '../common/AccordionSection';
import { ProFeatureNotice } from '../common/ProFeatureNotice';
import {
  Music,
  Upload,
  Activity,
  Sparkles,
  Palette,
  Layers,
  CircleDot,
  Zap,
  FileJson,
  CheckCircle2,
  AlertCircle,
  Clock,
  Cpu,
  Trash2,
  Loader2,
  FileAudio,
  Volume2,
  Radio,
  Film,
  Eye,
  EyeOff,
  Gauge,
  FolderOpen,
  HardDrive,
} from 'lucide-react';
import { AudioReverbPreset, WaveformType, isSalatJammatManifest } from '../../../shared/types';
import { formatDurationMs, inspectManifestPreamble } from '../../../shared/custom-timestamp-utils';
import { getMediaUrl } from '../../../shared/media-url';
import { PreambleOpeningSection } from '../PreambleOpeningSection';
import { ReciterIdentityCard } from '../ReciterIdentityCard';

interface WaveformStyleOption {
  id: WaveformType;
  label: string;
  tag: string;
  description: string;
}

const WAVEFORM_STYLES: WaveformStyleOption[] = [
  {
    id: 'smooth-wave',
    label: 'Fluid Ribbon',
    tag: 'Flowing',
    description: 'Silky smooth continuous bezier acoustic wave',
  },
  {
    id: 'mirrored-bars',
    label: 'Mirrored Bars',
    tag: 'Classic',
    description: 'Symmetrical rounded bars expanding top and bottom',
  },
  {
    id: 'gradient-bars',
    label: 'Grounded Spectrum',
    tag: 'Punchy',
    description: 'Frequency bars rising up from an acoustic baseline',
  },
  {
    id: 'circular-halo',
    label: 'Circular Halo',
    tag: '360° Aura',
    description: 'Radial audio-reactive sunburst framing central medallion',
  },
  {
    id: 'dual-symmetrical-wave',
    label: 'Dual Waves',
    tag: 'Harmonic',
    description: 'Mirrored twin fluid waves with glowing center valley',
  },
  {
    id: 'dotted-matrix',
    label: 'Dotted Matrix',
    tag: 'Digital',
    description: 'Vertical matrix bead columns with LED neon glow',
  },
  {
    id: 'minimal-line-pulse',
    label: 'Minimal Line',
    tag: 'Luxury',
    description: 'Ultra-clean baseline accent line pulsing into acoustic ripples',
  },
];

const COLOR_PRESETS = [
  {
    name: '24K Gold',
    primary: '#F59E0B',
    secondary: '#FDE047',
    badgeClass: 'from-amber-500 to-yellow-300',
  },
  {
    name: 'Sacred Emerald',
    primary: '#10B981',
    secondary: '#6EE7B7',
    badgeClass: 'from-emerald-500 to-teal-300',
  },
  {
    name: 'Midnight Sapphire',
    primary: '#3B82F6',
    secondary: '#93C5FD',
    badgeClass: 'from-blue-500 to-sky-300',
  },
  {
    name: 'Neon Amethyst',
    primary: '#A855F7',
    secondary: '#EC4899',
    badgeClass: 'from-purple-500 to-pink-400',
  },
  {
    name: 'Sunset Bronze',
    primary: '#F97316',
    secondary: '#FBBF24',
    badgeClass: 'from-orange-500 to-amber-300',
  },
  {
    name: 'Minimal Platinum',
    primary: '#E2E8F0',
    secondary: '#94A3B8',
    badgeClass: 'from-slate-200 to-slate-400',
  },
  {
    name: 'Cyber Cyan',
    primary: '#06B6D4',
    secondary: '#3B82F6',
    badgeClass: 'from-cyan-400 to-blue-500',
  },
];

export const AudioTab: React.FC = () => {
  const {
    config,
    updateConfig,
    reciters,
    changeReciter,
    setRecitationSpeed,
    customTimestamp,
    customTimestampPath,
    customTimestampError,
    loadCustomTimestamp,
    clearCustomTimestamp,
    selectFullRecitationAudio,
    clearFullRecitationAudio,
    localLibraryStatus,
    setRecitationSourceMode,
    selectLocalLibraryDirectory,
    resetLocalLibraryDirectory,
    toggleRecitationVideoAudio,
    searchFilterQuery,
    isProMode,
    audioSubView,
    setAudioSubView,
  } = useStudioStore(
    useShallow((s) => ({
      config: s.config,
      updateConfig: s.updateConfig,
      reciters: s.reciters,
      changeReciter: s.changeReciter,
      setRecitationSpeed: s.setRecitationSpeed,
      customTimestamp: s.customTimestamp,
      customTimestampPath: s.customTimestampPath,
      customTimestampError: s.customTimestampError,
      loadCustomTimestamp: s.loadCustomTimestamp,
      clearCustomTimestamp: s.clearCustomTimestamp,
      selectFullRecitationAudio: s.selectFullRecitationAudio,
      clearFullRecitationAudio: s.clearFullRecitationAudio,
      localLibraryStatus: s.localLibraryStatus,
      setRecitationSourceMode: s.setRecitationSourceMode,
      selectLocalLibraryDirectory: s.selectLocalLibraryDirectory,
      resetLocalLibraryDirectory: s.resetLocalLibraryDirectory,
      toggleRecitationVideoAudio: s.toggleRecitationVideoAudio,
      searchFilterQuery: s.searchFilterQuery,
      isProMode: s.isProMode,
      audioSubView: s.audioSubView,
      setAudioSubView: s.setAudioSubView,
    }))
  );

  const fileInputRef = useRef<HTMLInputElement>(null);
  const audioFileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isAudioDragging, setIsAudioDragging] = useState(false);
  const [isProcessingJson, setIsProcessingJson] = useState(false);
  const [isProcessingAudio, setIsProcessingAudio] = useState(false);

  const handleSelectCustomAudio = async () => {
    setIsProcessingAudio(true);
    try {
      const api = window.electronAPI;
      if (api?.selectMediaFile) {
        const filePath = await api.selectMediaFile('audio');
        if (filePath) {
          await selectFullRecitationAudio(filePath);
        }
      } else if (audioFileInputRef.current) {
        audioFileInputRef.current.click();
      }
    } catch (e) {
      console.error('Failed to select custom audio:', e);
    } finally {
      setIsProcessingAudio(false);
    }
  };

  const handleAudioFileInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsProcessingAudio(true);
    try {
      const filePath = (file as any).path || URL.createObjectURL(file);
      await selectFullRecitationAudio(filePath);
    } catch (err) {
      console.error('Failed to handle audio file:', err);
    } finally {
      setIsProcessingAudio(false);
      if (audioFileInputRef.current) audioFileInputRef.current.value = '';
    }
  };

  const handleAudioDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsAudioDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    setIsProcessingAudio(true);
    try {
      const filePath = (file as any).path || URL.createObjectURL(file);
      await selectFullRecitationAudio(filePath);
    } catch (err) {
      console.error('Failed to process dropped audio file:', err);
    } finally {
      setIsProcessingAudio(false);
    }
  };

  const handleSelectJsonDialog = async () => {
    setIsProcessingJson(true);
    try {
      const api = window.electronAPI;
      if (api?.selectTimestampJsonFile) {
        const file = await api.selectTimestampJsonFile();
        if (file) {
          await loadCustomTimestamp(file.content, file.filePath);
        }
      } else if (fileInputRef.current) {
        fileInputRef.current.click();
      }
    } catch (e) {
      console.error('Failed to select JSON file:', e);
    } finally {
      setIsProcessingJson(false);
    }
  };

  const handleFileInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsProcessingJson(true);
    try {
      const text = await file.text();
      const filePath = (file as any).path || file.name;
      await loadCustomTimestamp(text, filePath);
    } catch (err) {
      console.error('Failed to read uploaded JSON file:', err);
    } finally {
      setIsProcessingJson(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    setIsProcessingJson(true);
    try {
      const text = await file.text();
      const filePath = (file as any).path || file.name;
      await loadCustomTimestamp(text, filePath);
    } catch (err) {
      console.error('Failed to process dropped JSON file:', err);
    } finally {
      setIsProcessingJson(false);
    }
  };

  const isBarOrMatrix =
    config.waveformType === 'mirrored-bars' ||
    config.waveformType === 'gradient-bars' ||
    config.waveformType === 'dotted-matrix';

  const currentReciter = reciters[config.reciterIndex];
  const isCustomFileAudioActive = Boolean(
    config.customAudioPath && config.recitationSourceMode === 'custom-file'
  );
  const isLocalLibraryAudioActive = Boolean(
    config.customAudioPath &&
      config.recitationSourceMode !== 'custom-file' &&
      config.recitationSourceMode !== 'cdn-per-ayah'
  );
  const libraryReciterEntries = reciters
    .map((reciter, idx) => ({ reciter, idx }))
    .filter(({ reciter }) => Boolean(reciter.hasLocalLibrary));
  const onlineReciterEntries = reciters
    .map((reciter, idx) => ({ reciter, idx }))
    .filter(({ reciter }) => !reciter.hasLocalLibrary);

  const isMasteringActive = Boolean(
    config.audioLoudnessNorm ||
      config.audioVoiceWarmth ||
      (config.audioReverbPreset && config.audioReverbPreset !== 'none') ||
      (config.audioFadeOutSeconds || 0) > 0
  );
  const showAllSections = searchFilterQuery.trim().length >= 2;

  return (
    <div className="space-y-4 animate-fade-in pb-10">
      {/* Sticky Sub-View Navigation Segmented Control */}
      <div className="sticky top-0 z-20 -mx-1 px-1 py-1 bg-gray-900/95 backdrop-blur-md">
        <div className="flex p-1 bg-gray-950/90 border border-gray-800 rounded-xl gap-1">
          {[
            { id: 'source' as const, label: 'Voice & Sync', icon: Music, activeDot: Boolean(customTimestamp) },
            { id: 'waveform' as const, label: 'Waveform', icon: Activity, activeDot: Boolean(config.showWaveform) },
            { id: 'mastering' as const, label: 'Mastering', icon: Volume2, activeDot: isMasteringActive },
          ].map((sub) => {
            const Icon = sub.icon;
            const isActive = audioSubView === sub.id;
            return (
              <button
                key={sub.id}
                type="button"
                onClick={() => setAudioSubView(sub.id)}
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
                      isActive ? 'bg-black/60' : 'bg-emerald-400'
                    }`}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {(audioSubView === 'source' || showAllSections) && (
        <div className="space-y-4">
      {/* 1. Reciter & Recitation Audio Source */}
      <AccordionSection
        id="audio-source"
        title="Recitation Voice & Audio Source"
        subtitle="Instant Studio Library Qaris, online streaming, or custom MP3/M4A/WAV"
        keywords="reciter qari studio library offline m4a cdn custom audio mp3 wav speed 0.75 1.25 recitation video audio audition"
        icon={Music}
        searchQuery={searchFilterQuery}
        defaultOpen={true}
        badge={
          <span className="text-[10px] px-2 py-0.5 rounded-full font-medium bg-amber-500/15 text-amber-300 border border-amber-500/30">
            {config.useRecitationVideoAudio && config.recitationVideoPath
              ? 'Video Audio'
              : isCustomFileAudioActive
              ? 'Custom Audio'
              : isLocalLibraryAudioActive
              ? '⚡ Studio Library'
              : 'Online Qari'}
          </span>
        }
      >
        <input
          type="file"
          ref={audioFileInputRef}
          accept="audio/*,.mp3,.wav,.ogg,.m4a,.flac,.aac"
          onChange={handleAudioFileInputChange}
          className="hidden"
        />

        {/* Recitation Video Audio Track Option (when recitation video is loaded) */}
        {config.recitationVideoPath && (
          <div className="p-3.5 rounded-xl bg-gradient-to-r from-emerald-950/40 via-gray-950 to-gray-950 border border-emerald-500/40 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-500/30">
                <Film className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-white">Recitation Video Audio Track</span>
                </div>
                <div className="text-[11px] text-gray-400 truncate">
                  {config.useRecitationVideoAudio
                    ? config.useRecitationVideoAsBackground
                      ? '✓ Using native audio track from uploaded video'
                      : '✓ Audio-only mode (using your Background Clips)'
                    : 'Video audio muted; using recitation source below'}
                </div>
              </div>
            </div>
            <label className="flex items-center gap-2 text-xs text-emerald-300 font-medium cursor-pointer shrink-0">
              <span>{config.useRecitationVideoAudio ? 'Active' : 'Muted'}</span>
              <input
                type="checkbox"
                checked={config.useRecitationVideoAudio ?? false}
                onChange={(e) => toggleRecitationVideoAudio(e.target.checked)}
                className="w-4 h-4 accent-emerald-500 rounded cursor-pointer"
              />
            </label>
          </div>
        )}

        {isCustomFileAudioActive ? (
          /* Full Recitation Audio File Active Card (Manual Upload) */
          <div className="p-4 rounded-xl bg-gradient-to-br from-amber-950/30 to-gray-950 border border-amber-500/40 space-y-3.5 shadow-lg shadow-amber-950/20">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 shadow-inner shrink-0">
                  <FileAudio className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="font-semibold text-white text-xs flex items-center gap-2">
                    <span
                      className="truncate max-w-[190px]"
                      title={config.customAudioFileName || config.customAudioPath}
                    >
                      {config.customAudioFileName || config.customAudioPath?.split(/[/\\]/).pop()}
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-300 font-mono flex-shrink-0">
                      Full Audio
                    </span>
                  </div>
                  <div className="text-[11px] text-gray-400 mt-0.5 flex items-center gap-2">
                    <span>
                      Duration:{' '}
                      <strong className="text-gray-200 font-mono">
                        {config.customAudioDurationSeconds
                          ? formatDurationMs(config.customAudioDurationSeconds * 1000)
                          : 'Probing...'}
                      </strong>
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={clearFullRecitationAudio}
                className="flex items-center gap-1.5 text-[11px] px-2.5 py-1 rounded-lg bg-gray-800/80 hover:bg-gray-700 text-gray-300 transition hover:text-white shrink-0"
                title="Remove custom audio and revert to Studio / Built-in Qaris"
              >
                <Radio className="w-3 h-3 text-amber-400" />
                <span>Use Studio Qari</span>
              </button>
            </div>

            {/* Sync Validation with Timestamp JSON */}
            {customTimestamp && (
              <div className="p-2.5 rounded-lg bg-gray-950/80 border border-gray-800 text-[11px] space-y-1">
                {(() => {
                  const audioMs = (config.customAudioDurationSeconds || 0) * 1000;
                  const jsonMs = customTimestamp.total_duration_ms;
                  if (audioMs <= 0) {
                    return (
                      <div className="flex items-center gap-1.5 text-gray-400">
                        <Clock className="w-3.5 h-3.5 text-amber-400" />
                        <span>Checking alignment against JSON ({formatDurationMs(jsonMs)})...</span>
                      </div>
                    );
                  }
                  const diffSec = Math.abs(audioMs - jsonMs) / 1000;
                  const isMatch = diffSec <= 2.5;

                  return (
                    <div className="flex items-center gap-2">
                      {isMatch ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                      ) : (
                        <AlertCircle className="w-4 h-4 text-amber-400 flex-shrink-0" />
                      )}
                      <div className="flex-1 min-w-0">
                        <span className={isMatch ? 'text-emerald-300 font-medium' : 'text-amber-300 font-medium'}>
                          {isMatch
                            ? 'Perfect Sync with Timestamp JSON'
                            : `Duration Difference: ${diffSec.toFixed(1)}s`}
                        </span>
                        <div className="text-[10px] text-gray-400">
                          Audio: {formatDurationMs(audioMs)} • JSON: {formatDurationMs(jsonMs)}
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}

            {/* Audio Preview Scrubber Player */}
            <div className="space-y-1 pt-1">
              <div className="flex items-center justify-between text-[10px] text-gray-400">
                <span className="flex items-center gap-1">
                  <Volume2 className="w-3 h-3 text-amber-400" />
                  Audition Audio Track
                </span>
                <span className="font-mono text-gray-500">Continuous Pipeline</span>
              </div>
              <audio
                controls
                src={getMediaUrl(config.customAudioPath)}
                className="w-full h-8 rounded-lg bg-gray-950 focus:outline-none"
              />
            </div>
          </div>
        ) : (
          /* Built-in Pick & Go Qari Selection + Optional Custom Audio Dropzone */
          <div className="space-y-3">
            <div className="space-y-1.5">
              <label className="text-xs text-gray-300 font-medium flex items-center justify-between">
                <span>Qari Selection (Pick &amp; Go)</span>
                <span className={`text-[10px] font-mono ${isLocalLibraryAudioActive || currentReciter?.hasLocalLibrary ? 'text-emerald-400' : currentReciter?.segments_url ? 'text-amber-300' : 'text-gray-400'}`}>
                  {isLocalLibraryAudioActive
                    ? '⚡ Local Studio Audio + AI Word Sync'
                    : currentReciter?.hasLocalLibrary && config.recitationSourceMode === 'cdn-per-ayah'
                    ? '☁️ Online Stream (Local Available)'
                    : currentReciter?.segments_url
                    ? '⚡ Online Word Karaoke'
                    : '• Online Verse Audio'}
                </span>
              </label>

              <div className="relative">
                <select
                  value={config.reciterIndex}
                  onChange={(e) => changeReciter(Number(e.target.value))}
                  className="w-full bg-gray-950 border border-gray-800 rounded-xl px-4 py-2.5 text-white appearance-none cursor-pointer focus:outline-none focus:ring-2 focus:ring-amber-500/50 text-xs"
                >
                  {libraryReciterEntries.length > 0 && (
                    <optgroup
                      label={`⚡ Studio Library — Ready Locally (${libraryReciterEntries.length})`}
                      className="bg-gray-900 text-emerald-300 font-semibold"
                    >
                      {libraryReciterEntries.map(({ reciter, idx }) => (
                        <option key={idx} value={idx} className="bg-gray-900 text-white">
                          ⚡ {reciter.name} ({reciter.style}) — {reciter.localSurahCount || 114} Surahs Ready
                        </option>
                      ))}
                    </optgroup>
                  )}
                  <optgroup
                    label={
                      libraryReciterEntries.length > 0
                        ? `☁️ Online Streaming Only (${onlineReciterEntries.length})`
                        : 'All Built-in Qaris'
                    }
                    className="bg-gray-900 text-gray-300 font-semibold"
                  >
                    {onlineReciterEntries.map(({ reciter, idx }) => {
                      const hasSegments = Boolean(reciter.segments_url);
                      return (
                        <option key={idx} value={idx} className="bg-gray-900 text-white">
                          {reciter.name} ({reciter.style}) {hasSegments ? '• [Word Sync]' : ''}
                        </option>
                      );
                    })}
                  </optgroup>
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3.5 text-gray-400">
                  <Music className="w-4 h-4 text-amber-400" />
                </div>
              </div>
            </div>

            {currentReciter && (
              <div className="p-3 rounded-xl bg-gray-950/70 border border-gray-800 space-y-2.5 text-xs text-gray-400">
                <div className="flex items-center gap-3">
                  {currentReciter.local_img || currentReciter.img ? (
                    <img
                      src={
                        currentReciter.local_img
                          ? `./${currentReciter.local_img.replace(/^\/+/, '')}`
                          : currentReciter.img
                      }
                      alt={currentReciter.name}
                      className="w-11 h-11 rounded-full object-cover border border-amber-500/40 shadow-sm shadow-amber-500/10 flex-shrink-0 bg-gray-900"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        if (currentReciter.img && target.src !== currentReciter.img) {
                          target.src = currentReciter.img;
                        } else {
                          target.style.display = 'none';
                        }
                      }}
                    />
                  ) : null}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-white truncate text-xs">{currentReciter.name}</span>
                      {currentReciter.hasLocalLibrary && (
                        <button
                          type="button"
                          onClick={() =>
                            setRecitationSourceMode(
                              config.recitationSourceMode === 'cdn-per-ayah'
                                ? 'auto-library'
                                : 'cdn-per-ayah'
                            )
                          }
                          className="text-[10px] px-2 py-0.5 rounded-md bg-gray-800 hover:bg-gray-700 text-amber-300 border border-gray-700 transition shrink-0"
                        >
                          {config.recitationSourceMode === 'cdn-per-ayah'
                            ? '⚡ Use Studio Library'
                            : '☁️ Stream CDN'}
                        </button>
                      )}
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-gray-400 mt-1">
                      <span>Style: {currentReciter.style}</span>
                      <span className={`flex items-center gap-1 font-medium ${isLocalLibraryAudioActive || currentReciter.segments_url ? 'text-emerald-400' : 'text-gray-400'}`}>
                        {isLocalLibraryAudioActive
                          ? `✓ Local M4A (${config.customAudioDurationSeconds ? formatDurationMs(config.customAudioDurationSeconds * 1000) : 'Ready'})`
                          : currentReciter.segments_url
                          ? '✓ Online Word Karaoke'
                          : '• Verse Audio Only'}
                      </span>
                    </div>
                  </div>
                </div>

                {isLocalLibraryAudioActive && config.customAudioPath && (
                  <div className="pt-2 border-t border-gray-800/80 space-y-1.5">
                    <div className="flex items-center justify-between text-[10px] text-gray-400">
                      <span className="flex items-center gap-1 text-emerald-300">
                        <Volume2 className="w-3 h-3 text-emerald-400" />
                        Studio Audio: {config.customAudioFileName}
                      </span>
                      {customTimestamp && !isSalatJammatManifest(customTimestamp) && (
                        <span className="font-mono text-gray-500">
                          {customTimestamp.ayahs?.length || 0} Ayahs Synced
                        </span>
                      )}
                    </div>
                    <audio
                      controls
                      src={getMediaUrl(config.customAudioPath)}
                      className="w-full h-8 rounded-lg bg-gray-900 focus:outline-none"
                    />
                  </div>
                )}
              </div>
            )}

            {/* Local Recitation Library Path Status & Folder Selector */}
            <div className="px-3 py-2 rounded-xl bg-gray-950/50 border border-gray-800/80 flex items-center justify-between gap-2 text-[11px]">
              <div className="flex items-center gap-2 min-w-0">
                <HardDrive className={`w-3.5 h-3.5 shrink-0 ${localLibraryStatus?.rootPath ? 'text-emerald-400' : 'text-gray-500'}`} />
                <div className="min-w-0">
                  <div className="text-gray-300 font-medium truncate">
                    {localLibraryStatus?.rootPath
                      ? `Studio Library (${localLibraryStatus.totalAvailableReciters} Qaris ready)`
                      : 'Studio Library folder not linked'}
                  </div>
                  {localLibraryStatus?.rootPath && (
                    <div className="text-[10px] text-gray-500 truncate" title={localLibraryStatus.rootPath}>
                      {localLibraryStatus.rootPath}
                    </div>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {config.localLibraryRoot && (
                  <button
                    type="button"
                    onClick={resetLocalLibraryDirectory}
                    className="px-2 py-1 rounded-lg bg-gray-900 hover:bg-gray-800 border border-gray-700 text-[10px] text-gray-300 transition"
                    title="Revert to auto-detected library folder"
                  >
                    Auto
                  </button>
                )}
                <button
                  type="button"
                  onClick={selectLocalLibraryDirectory}
                  className="flex items-center gap-1 px-2 py-1 rounded-lg bg-gray-800 hover:bg-gray-700 text-[10px] text-gray-200 font-medium transition"
                  title="Choose recitation library folder"
                >
                  <FolderOpen className="w-3 h-3 text-amber-400" />
                  <span>Folder</span>
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2 text-[10px] text-gray-500 pt-1">
              <div className="flex-1 h-px bg-gray-800" />
              <span>OR UPLOAD YOUR OWN AUDIO FILE</span>
              <div className="flex-1 h-px bg-gray-800" />
            </div>

            {/* Quick Dropzone for Full Audio File */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsAudioDragging(true);
              }}
              onDragLeave={() => setIsAudioDragging(false)}
              onDrop={handleAudioDrop}
              className={`p-3 rounded-xl border border-dashed transition-all flex items-center justify-between gap-3 ${
                isAudioDragging
                  ? 'border-amber-500 bg-amber-500/10'
                  : 'border-gray-800 hover:border-gray-700 bg-gray-950/40'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 flex-shrink-0">
                  <FileAudio className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-medium text-white">Custom Audio (MP3 / WAV)</div>
                  <div className="text-[11px] text-gray-400 truncate">
                    Drag & drop or select your own recitation file
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={handleSelectCustomAudio}
                disabled={isProcessingAudio}
                className="text-xs px-3 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-200 transition font-medium flex-shrink-0"
              >
                {isProcessingAudio ? 'Loading...' : 'Browse'}
              </button>
            </div>
          </div>
        )}

        {/* Custom / Local Reciter Name, Style, Localized Names & Saved Profiles */}
        <ReciterIdentityCard
          defaultExpanded={Boolean(
            isCustomFileAudioActive || (config.useRecitationVideoAudio && config.recitationVideoPath)
          )}
        />

        {/* Recitation Playback Speed */}
        <div className="p-3 rounded-xl bg-gray-950/70 border border-gray-800 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-gray-300 font-medium flex items-center gap-1.5">
              <Gauge className="w-3.5 h-3.5 text-amber-400" />
              Recitation Speed
            </span>
            <span className="font-mono text-amber-400 font-bold">{config.recitationSpeed || 1.0}×</span>
          </div>
          <div className="grid grid-cols-5 gap-1.5">
            {[0.75, 0.85, 1.0, 1.15, 1.25].map((spd) => {
              const active = (config.recitationSpeed || 1.0) === spd;
              return (
                <button
                  key={spd}
                  type="button"
                  onClick={() => setRecitationSpeed(spd)}
                  className={`py-1 rounded-lg text-[11px] font-mono transition border ${
                    active
                      ? 'bg-amber-500 text-black border-amber-400 font-bold'
                      : 'bg-gray-900 border-gray-800 text-gray-400 hover:text-white'
                  }`}
                >
                  {spd}×
                </button>
              );
            })}
          </div>
        </div>
      </AccordionSection>

      {/* 1b. Ta'awwudh & Bismillah Opening Audio */}
      <AccordionSection
        id="audio-preamble"
        title="Ta'awwudh & Bismillah Opening Audio"
        subtitle="Select Qari or custom audio for A'uzu Billah & Bismillah (auto-synced length)"
        keywords="bismillah taawwudh auzu billah istiadha basmala custom audio qari opening animation"
        icon={Sparkles}
        searchQuery={searchFilterQuery}
        defaultOpen={Boolean(config.customAudioPath || config.includeTaawwudh || config.bismillahAudioSource === 'custom-audio' || config.bismillahAudioSource === 'specific-qari')}
      >
        <PreambleOpeningSection mode="audio-only" />
      </AccordionSection>

      {/* 2. Optional AI Word Timestamps & Salat Jama'ah Alignment */}
      <AccordionSection
        id="audio-ai-alignment"
        title="AI Word Timestamps & Salat Mode"
        subtitle="Optional Whisper / Tarteel JSON or Salat Jama'ah prayer manifest"
        keywords="whisper tarteel json timestamp forced alignment salat jamaah prayer segments interstitial cards"
        icon={FileJson}
        searchQuery={searchFilterQuery}
        defaultOpen={Boolean(customTimestamp)}
        badge={
          customTimestamp ? (
            <span className="flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              {isLocalLibraryAudioActive ? 'Studio Sync' : 'Active'}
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
          ref={fileInputRef}
          accept=".json,application/json"
          onChange={handleFileInputChange}
          className="hidden"
        />

        {customTimestamp ? (
          isSalatJammatManifest(customTimestamp) ? (
            /* Salat Jama'ah Active Manifest State */
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`p-4 rounded-xl bg-gradient-to-br from-indigo-950/40 via-purple-950/20 to-gray-950 border space-y-3.5 shadow-lg shadow-indigo-950/20 transition ${
                isDragging ? 'border-amber-400 ring-1 ring-amber-400/50' : 'border-indigo-500/40'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-indigo-500/20 border border-indigo-500/40 flex items-center justify-center text-indigo-400 shadow-inner shrink-0">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-semibold text-white text-xs flex items-center gap-2 flex-wrap">
                      <span>Salat Jama'ah Prayer Recitation</span>
                      <span className="text-[10px] px-2 py-0.5 rounded-md bg-indigo-500/30 text-indigo-300 font-mono font-medium">
                        {customTimestamp.segments.length} Segments
                      </span>
                    </div>
                    <div className="text-[11px] text-gray-400 mt-0.5">
                      Multi-Surah prayer recording with synchronized pauses & transitions
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={handleSelectJsonDialog}
                    disabled={isProcessingJson}
                    className="flex items-center gap-1 text-[11px] px-2 py-1 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-200 border border-gray-700 transition"
                    title="Replace timestamp JSON file"
                  >
                    <Upload className="w-3 h-3 text-amber-400" />
                    <span>Replace</span>
                  </button>
                  <button
                    type="button"
                    onClick={clearCustomTimestamp}
                    className="flex items-center gap-1 text-[11px] px-2 py-1 rounded-lg bg-red-950/40 hover:bg-red-900/60 text-red-300 border border-red-800/40 transition hover:border-red-600 shrink-0"
                    title="Remove JSON alignment and revert to standard CDN timings"
                  >
                    <Trash2 className="w-3 h-3 text-red-400" />
                    <span>Remove</span>
                  </button>
                </div>
              </div>

              {/* Transition Cards (Interstitial Pause Cards) Toggle */}
              <div className="p-3 rounded-xl bg-gray-950/90 border border-indigo-900/50 flex items-center justify-between gap-3 shadow-sm">
                <div className="space-y-0.5 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-white">Prayer Segment Title Cards</span>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded font-mono font-medium ${
                        config.showSalatInterstitialCards !== false
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                          : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                      }`}
                    >
                      {config.showSalatInterstitialCards !== false ? 'Enabled' : 'Hidden'}
                    </span>
                  </div>
                  <p className="text-[11px] text-gray-400 leading-snug">
                    Shows the animated "Rak'ah 1: Second Surah" calligraphy card during pauses.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    updateConfig({
                      showSalatInterstitialCards: config.showSalatInterstitialCards === false ? true : false,
                    })
                  }
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition flex-shrink-0 border flex items-center gap-1.5 cursor-pointer ${
                    config.showSalatInterstitialCards !== false
                      ? 'bg-indigo-600 hover:bg-indigo-500 text-white border-indigo-400/40 shadow-md shadow-indigo-600/20'
                      : 'bg-gray-800 hover:bg-gray-700 text-gray-300 border-gray-700'
                  }`}
                >
                  {config.showSalatInterstitialCards !== false ? (
                    <>
                      <Eye className="w-3.5 h-3.5" />
                      <span>ON</span>
                    </>
                  ) : (
                    <>
                      <EyeOff className="w-3.5 h-3.5 text-rose-400" />
                      <span>OFF</span>
                    </>
                  )}
                </button>
              </div>

              {/* Segments Breakdown */}
              <div className="space-y-1.5">
                <div className="text-[10px] font-medium text-gray-400 uppercase tracking-wider px-0.5">
                  Prayer Segments ({customTimestamp.segments.reduce((acc, s) => acc + s.ayahs.length, 0)} verses)
                </div>
                <div className="space-y-1 max-h-36 overflow-y-auto pr-1 scrollbar-thin">
                  {customTimestamp.segments.map((seg, idx) => (
                    <div
                      key={seg.segment_id || idx}
                      className="p-2 rounded-lg bg-gray-950/80 border border-indigo-900/30 flex items-center justify-between text-[11px]"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-indigo-950/80 border border-indigo-800/40 text-indigo-300 flex-shrink-0">
                          {seg.label || `Seg ${idx + 1}`}
                        </span>
                        <div className="truncate">
                          <span className="text-white font-medium">Surah {seg.surah_name_en}</span>
                          <span className="text-gray-400 ml-1.5">
                            (v.{seg.start_ayah}–{seg.end_ayah})
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0 ml-2">
                        <span className="text-[10px] font-mono text-gray-400">
                          {formatDurationMs(seg.end_ms - seg.start_ms)}
                        </span>
                        {config.showSalatInterstitialCards !== false && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              const segId = seg.segment_id ?? idx;
                              const currentHidden: Array<number | string> = config.hiddenSalatSegmentCards || [];
                              const isHidden = currentHidden.includes(segId);
                              const updated = isHidden
                                ? currentHidden.filter((id) => id !== segId)
                                : [...currentHidden, segId];
                              updateConfig({ hiddenSalatSegmentCards: updated });
                            }}
                            className={`p-1 rounded transition hover:bg-gray-800 cursor-pointer ${
                              (config.hiddenSalatSegmentCards || []).includes(seg.segment_id ?? idx)
                                ? 'text-gray-600 hover:text-gray-400'
                                : 'text-indigo-400 hover:text-indigo-300'
                            }`}
                            title={
                              (config.hiddenSalatSegmentCards || []).includes(seg.segment_id ?? idx)
                                ? 'Card hidden for this segment. Click to show.'
                                : 'Card visible for this segment. Click to hide.'
                            }
                          >
                            {(config.hiddenSalatSegmentCards || []).includes(seg.segment_id ?? idx) ? (
                              <EyeOff className="w-3.5 h-3.5 text-rose-400/80" />
                            ) : (
                              <Eye className="w-3.5 h-3.5" />
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Metadata Stats Grid */}
              <div className="grid grid-cols-2 gap-2 pt-1 text-[11px]">
                <div className="p-2.5 rounded-lg bg-gray-950/80 border border-gray-800 flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
                  <div className="min-w-0">
                    <div className="text-gray-400 text-[10px]">Total Audio Timeline</div>
                    <div className="text-white font-mono font-medium truncate">
                      {formatDurationMs(customTimestamp.total_duration_ms)}
                    </div>
                  </div>
                </div>

                <div className="p-2.5 rounded-lg bg-gray-950/80 border border-gray-800 flex items-center gap-2">
                  <Cpu className="w-3.5 h-3.5 text-purple-400 flex-shrink-0" />
                  <div className="min-w-0">
                    <div className="text-gray-400 text-[10px]">Alignment Model</div>
                    <div className="text-white font-medium truncate">
                      {customTimestamp.model_choice || customTimestamp.model_used || "Salat Jama'ah"}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* Active Custom Timestamp State (Single Surah) */
            (() => {
              const preambleInfo = inspectManifestPreamble(customTimestamp);
              const effectiveAudioName =
                config.useRecitationVideoAudio && config.recitationVideoPath
                  ? config.recitationVideoFileName || config.recitationVideoPath.split(/[/\\]/).pop()
                  : config.customAudioFileName || config.customAudioPath?.split(/[/\\]/).pop();
              const hasAudioSource = Boolean(
                (config.useRecitationVideoAudio && config.recitationVideoPath) ||
                  config.customAudioPath
              );
              const hasFilenameMismatch = Boolean(
                customTimestamp.filename &&
                  effectiveAudioName &&
                  customTimestamp.filename.trim().toLowerCase() !== effectiveAudioName.trim().toLowerCase()
              );

              return (
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  className={`p-4 rounded-xl bg-gradient-to-br from-emerald-950/30 to-gray-950 border space-y-3.5 shadow-lg shadow-emerald-950/20 transition ${
                    isDragging ? 'border-amber-400 ring-1 ring-amber-400/50' : 'border-emerald-500/40'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 shadow-inner shrink-0">
                        <CheckCircle2 className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="font-semibold text-white text-xs flex items-center gap-2 flex-wrap">
                          <span>Surah {customTimestamp.surah_name_en}</span>
                          <span className="text-[10px] px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 font-mono">
                            #{customTimestamp.surah_number}
                          </span>
                          {isLocalLibraryAudioActive && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-medium">
                              Auto-Loaded
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-gray-400 mt-0.5">
                          Verses: <span className="text-gray-200 font-medium">{customTimestamp.start_ayah}–{customTimestamp.end_ayah}</span> ({customTimestamp.ayahs.length} ayahs synced)
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={handleSelectJsonDialog}
                        disabled={isProcessingJson}
                        className="flex items-center gap-1 text-[11px] px-2 py-1 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-200 border border-gray-700 transition"
                        title="Import a different timestamp JSON file"
                      >
                        <Upload className="w-3 h-3 text-amber-400" />
                        <span>Replace</span>
                      </button>
                      {!isLocalLibraryAudioActive && (
                        <button
                          type="button"
                          onClick={clearCustomTimestamp}
                          className="flex items-center gap-1 text-[11px] px-2 py-1 rounded-lg bg-red-950/40 hover:bg-red-900/60 text-red-300 border border-red-800/40 transition hover:border-red-600 shrink-0"
                        >
                          <Trash2 className="w-3 h-3 text-red-400" />
                          <span>Remove</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {!hasAudioSource && (
                    <div className="flex items-start gap-2 p-2.5 rounded-lg bg-amber-950/40 border border-amber-500/40 text-[11px] text-amber-200">
                      <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                      <span>
                        Upload the matching audio file
                        {customTimestamp.filename ? (
                          <>
                            {' '}(<strong className="font-mono">{customTimestamp.filename}</strong>)
                          </>
                        ) : null}{' '}
                        above so playback stays synced with these timestamps.
                      </span>
                    </div>
                  )}

                  {hasFilenameMismatch && (
                    <div className="flex items-start gap-2 p-2.5 rounded-lg bg-amber-950/35 border border-amber-500/35 text-[11px] text-amber-200">
                      <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                      <span>
                        JSON references <strong className="font-mono">{customTimestamp.filename}</strong>, but{' '}
                        <strong className="font-mono">{effectiveAudioName}</strong> is loaded. Verify they belong to the same recording.
                      </span>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2 pt-1 text-[11px]">
                    <div className="p-2.5 rounded-lg bg-gray-950/80 border border-gray-800 flex items-center gap-2">
                      <Clock className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
                      <div className="min-w-0">
                        <div className="text-gray-400 text-[10px]">Total Timeline</div>
                        <div className="text-white font-mono font-medium truncate">
                          {formatDurationMs(customTimestamp.total_duration_ms)}
                        </div>
                      </div>
                    </div>

                    <div className="p-2.5 rounded-lg bg-gray-950/80 border border-gray-800 flex items-center gap-2">
                      <Cpu className="w-3.5 h-3.5 text-purple-400 flex-shrink-0" />
                      <div className="min-w-0">
                        <div className="text-gray-400 text-[10px]">Alignment Model</div>
                        <div className="text-white font-medium truncate">
                          {customTimestamp.model_choice || customTimestamp.model_used || 'Whisper SOTA'}
                          {customTimestamp.fallback_used ? ' (Fallback)' : ''}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="p-3 rounded-lg bg-gray-950/60 border border-gray-800 text-[11px] text-gray-400 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 font-medium text-gray-300">
                        <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                        <span>Detected Opening Preambles</span>
                      </span>
                      {customTimestampPath && (
                        <span className="text-[10px] text-gray-500 font-mono truncate max-w-[130px]" title={customTimestampPath}>
                          {customTimestampPath.split(/[/\\]/).pop()}
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[10px]">
                      <div className="px-2.5 py-1.5 rounded-md bg-gray-900/80 border border-gray-800/80 flex items-center justify-between gap-1.5">
                        <span className="text-gray-400">Ta&apos;awwudh:</span>
                        <span className={preambleInfo.hasIstiadha ? 'text-emerald-400 font-medium' : 'text-gray-500'}>
                          {preambleInfo.hasIstiadha && preambleInfo.istiadha
                            ? `${((preambleInfo.istiadha.duration_ms || 0) / 1000).toFixed(2)}s${
                                preambleInfo.istiadha.words?.length
                                  ? ` • ${preambleInfo.istiadha.words.length}w sync`
                                  : ''
                              }`
                            : 'Not in audio'}
                        </span>
                      </div>
                      <div className="px-2.5 py-1.5 rounded-md bg-gray-900/80 border border-gray-800/80 flex items-center justify-between gap-1.5">
                        <span className="text-gray-400">Bismillah:</span>
                        <span
                          className={
                            preambleInfo.bismillahLocation === 'preamble'
                              ? 'text-emerald-400 font-medium'
                              : preambleInfo.bismillahLocation === 'ayah-1'
                              ? 'text-sky-300 font-medium'
                              : 'text-gray-500'
                          }
                        >
                          {preambleInfo.bismillahLocation === 'preamble' && preambleInfo.bismillah
                            ? `${((preambleInfo.bismillah.duration_ms || 0) / 1000).toFixed(2)}s${
                                preambleInfo.bismillah.words?.length
                                  ? ` • ${preambleInfo.bismillah.words.length}w sync`
                                  : ''
                              }`
                            : preambleInfo.bismillahLocation === 'ayah-1' && preambleInfo.bismillahAyah1
                            ? `In Ayah 1 • ${((preambleInfo.bismillahAyah1.duration_ms || 0) / 1000).toFixed(2)}s${
                                preambleInfo.bismillahAyah1.words?.length
                                  ? ` • ${preambleInfo.bismillahAyah1.words.length}w`
                                  : ''
                              }`
                            : 'Not in audio'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()
          )
        ) : (
          /* Empty / Upload Dropzone State */
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`p-4 rounded-xl border-2 border-dashed transition-all flex flex-col items-center justify-center text-center gap-2.5 ${
              isDragging
                ? 'border-amber-500 bg-amber-500/10 scale-[0.99]'
                : 'border-gray-800 hover:border-gray-700 bg-gray-950/50'
            }`}
          >
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
              {isProcessingJson ? (
                <Loader2 className="w-5 h-5 animate-spin text-amber-400" />
              ) : (
                <Upload className="w-5 h-5 text-amber-400" />
              )}
            </div>

            <div>
              <div className="text-xs font-semibold text-white">
                Import Whisper / Salat Jama'ah JSON
              </div>
              <p className="text-[11px] text-gray-400 max-w-sm mt-0.5 leading-relaxed">
                Optional for custom recordings: imports exact word-by-word timestamps or multi-Surah prayer segments.
              </p>
            </div>

            <button
              type="button"
              onClick={handleSelectJsonDialog}
              disabled={isProcessingJson}
              className="flex items-center gap-2 text-xs font-semibold px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-gray-950 shadow-md shadow-amber-500/20 transition active:scale-95 disabled:opacity-50"
            >
              <FileJson className="w-3.5 h-3.5 text-gray-950" />
              <span>{isProcessingJson ? 'Processing JSON...' : 'Browse JSON File'}</span>
            </button>
          </div>
        )}

        {customTimestampError && (
          <div className="flex items-center gap-2 p-2.5 rounded-xl bg-red-950/50 border border-red-800/60 text-xs text-red-300">
            <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0" />
            <span className="flex-1">{customTimestampError}</span>
          </div>
        )}
      </AccordionSection>
        </div>
      )}

      {(audioSubView === 'waveform' || showAllSections) && (
      /* 3. Audio-Reactive Waveform Motion Graphics */
      <AccordionSection
        id="audio-waveform"
        title="Audio-Reactive Waveform"
        subtitle="Real-time animated soundwave visualizer & color presets"
        keywords="waveform visualizer smooth wave mirrored bars circular halo matrix glow color opacity height width amplitude density"
        icon={Activity}
        searchQuery={searchFilterQuery}
        defaultOpen={true}
        headerAction={
          <label className="flex items-center gap-1.5 cursor-pointer text-[11px]">
            <span className={config.showWaveform ? 'text-amber-300 font-semibold' : 'text-gray-500'}>
              {config.showWaveform ? 'ON' : 'OFF'}
            </span>
            <input
              type="checkbox"
              checked={config.showWaveform}
              onChange={(e) => updateConfig({ showWaveform: e.target.checked })}
              className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
            />
          </label>
        }
      >
        {!config.showWaveform ? (
          <p className="text-[11px] text-gray-400 leading-relaxed">
            Waveform visualizer is currently turned off. Toggle ON above to add a dynamic acoustic wave.
          </p>
        ) : (
          <div className="space-y-4">
            {/* 3.1 Waveform Visual Styles Gallery */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-gray-300">Visualizer Aesthetic Style</span>
                <span className="text-[10px] text-gray-400">7 styles</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {WAVEFORM_STYLES.map((style) => {
                  const isSelected = config.waveformType === style.id;
                  return (
                    <button
                      key={style.id}
                      type="button"
                      onClick={() => updateConfig({ waveformType: style.id })}
                      className={`p-2.5 rounded-xl border text-left transition flex flex-col justify-between ${
                        isSelected
                          ? 'bg-amber-500/15 border-amber-500 text-amber-200 shadow-md shadow-amber-500/10'
                          : 'bg-gray-950/70 border-gray-800/80 hover:border-gray-700 text-gray-400 hover:text-gray-200'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className={`text-xs font-semibold ${isSelected ? 'text-amber-300' : 'text-gray-200'}`}>
                          {style.label}
                        </span>
                        <span
                          className={`text-[9px] px-1.5 py-0.5 rounded font-mono uppercase ${
                            isSelected
                              ? 'bg-amber-500/30 text-amber-300 font-semibold'
                              : 'bg-gray-800/80 text-gray-400'
                          }`}
                        >
                          {style.tag}
                        </span>
                      </div>
                      <p className="text-[10px] text-gray-400 leading-snug">{style.description}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3.2 Color Theme Presets */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-medium text-gray-300">
                  <Palette className="w-3.5 h-3.5 text-amber-400" />
                  <span>Color Gradient Themes</span>
                </div>
                <span className="text-[10px] text-gray-400">1-click presets</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {COLOR_PRESETS.map((p) => {
                  const isActive =
                    config.waveformColor?.toLowerCase() === p.primary.toLowerCase() &&
                    (config.waveformColorSecondary?.toLowerCase() || '') === p.secondary.toLowerCase();
                  return (
                    <button
                      key={p.name}
                      type="button"
                      onClick={() =>
                        updateConfig({
                          waveformColor: p.primary,
                          waveformColorSecondary: p.secondary,
                        })
                      }
                      className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition ${
                        isActive
                          ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                          : 'bg-gray-950/80 border-gray-800 text-gray-300 hover:border-gray-700'
                      }`}
                    >
                      <span className={`w-2.5 h-2.5 rounded-full bg-gradient-to-r ${p.badgeClass}`} />
                      <span>{p.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Basic Size & Vertical Position */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <div className="flex justify-between text-xs text-gray-400">
                  <span>Wave Height</span>
                  <span className="text-amber-400 font-mono">{config.waveformHeight}px</span>
                </div>
                <input
                  type="range"
                  min={30}
                  max={280}
                  step={5}
                  value={config.waveformHeight}
                  onChange={(e) => updateConfig({ waveformHeight: Number(e.target.value) })}
                  className="w-full accent-amber-500 cursor-pointer h-1.5 bg-gray-800 rounded-lg"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs text-gray-400">
                  <span>Y-Position</span>
                  <span className="text-amber-400 font-mono">{config.waveformPositionY}%</span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={92}
                  value={config.waveformPositionY}
                  onChange={(e) => updateConfig({ waveformPositionY: Number(e.target.value) })}
                  className="w-full accent-amber-500 cursor-pointer h-1.5 bg-gray-800 rounded-lg"
                />
              </div>
            </div>

            {/* Pro Mode Deep Acoustic & Lighting Controls */}
            {isProMode ? (
              <div className="space-y-4 pt-2 border-t border-gray-800/70">
                {/* Dual Gradient Color Stops */}
                <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-gray-950/70 border border-gray-800/80">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-gray-400">Primary Color</span>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={config.waveformColor || '#F59E0B'}
                        onChange={(e) => updateConfig({ waveformColor: e.target.value })}
                        className="w-6 h-6 rounded border border-gray-700 bg-transparent cursor-pointer"
                      />
                      <span className="text-[11px] font-mono text-gray-300 uppercase">
                        {config.waveformColor || '#F59E0B'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-xs text-gray-400">Gradient Stop 2</span>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={config.waveformColorSecondary || config.waveformColor || '#FBBF24'}
                        onChange={(e) => updateConfig({ waveformColorSecondary: e.target.value })}
                        className="w-6 h-6 rounded border border-gray-700 bg-transparent cursor-pointer"
                      />
                      <span className="text-[11px] font-mono text-gray-300 uppercase">
                        {config.waveformColorSecondary || config.waveformColor || '#FBBF24'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Lighting, Glow & Fill Effects */}
                <div className="p-3 rounded-xl bg-gray-950/70 border border-gray-800/80 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                      <span className="text-xs text-gray-300 font-medium">Volumetric Neon Glow</span>
                    </div>
                    <input
                      type="checkbox"
                      checked={config.waveformGlow ?? true}
                      onChange={(e) => updateConfig({ waveformGlow: e.target.checked })}
                      className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
                    />
                  </div>

                  {(config.waveformGlow ?? true) && (
                    <div className="space-y-1 pt-2 border-t border-gray-800/60">
                      <div className="flex justify-between text-xs text-gray-400">
                        <span>Glow Radiance Intensity</span>
                        <span className="text-amber-400 font-mono">
                          {(config.waveformGlowIntensity ?? 1.5).toFixed(1)}x
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.5}
                        max={3.0}
                        step={0.1}
                        value={config.waveformGlowIntensity ?? 1.5}
                        onChange={(e) => updateConfig({ waveformGlowIntensity: Number(e.target.value) })}
                        className="w-full accent-amber-500 cursor-pointer h-1.5 bg-gray-800 rounded-lg"
                      />
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-2 border-t border-gray-800/60">
                    <div className="flex items-center gap-2">
                      <Layers className="w-3.5 h-3.5 text-amber-400" />
                      <span className="text-xs text-gray-300 font-medium">Translucent Area Gradient Fill</span>
                    </div>
                    <input
                      type="checkbox"
                      checked={config.waveformFillArea ?? false}
                      onChange={(e) => updateConfig({ waveformFillArea: e.target.checked })}
                      className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
                    />
                  </div>

                  <div className="space-y-1 pt-2 border-t border-gray-800/60">
                    <div className="flex justify-between text-xs text-gray-400">
                      <span>Waveform Layer Opacity</span>
                      <span className="text-amber-400 font-mono">
                        {Math.round((config.waveformOpacity ?? 0.9) * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.2}
                      max={1.0}
                      step={0.05}
                      value={config.waveformOpacity ?? 0.9}
                      onChange={(e) => updateConfig({ waveformOpacity: Number(e.target.value) })}
                      className="w-full accent-amber-500 cursor-pointer h-1.5 bg-gray-800 rounded-lg"
                    />
                  </div>
                </div>

                {/* Width & Amplitude */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs text-gray-400">
                      <span>Canvas Width</span>
                      <span className="text-amber-400 font-mono">{config.waveformWidth ?? 92}%</span>
                    </div>
                    <input
                      type="range"
                      min={40}
                      max={100}
                      step={2}
                      value={config.waveformWidth ?? 92}
                      onChange={(e) => updateConfig({ waveformWidth: Number(e.target.value) })}
                      className="w-full accent-amber-500 cursor-pointer h-1.5 bg-gray-800 rounded-lg"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-xs text-gray-400">
                      <span>Acoustic Amplitude</span>
                      <span className="text-amber-400 font-mono">
                        {(config.waveformAmplitude ?? 2.2).toFixed(1)}x
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.8}
                      max={3.5}
                      step={0.1}
                      value={config.waveformAmplitude ?? 2.2}
                      onChange={(e) => updateConfig({ waveformAmplitude: Number(e.target.value) })}
                      className="w-full accent-amber-500 cursor-pointer h-1.5 bg-gray-800 rounded-lg"
                    />
                  </div>
                </div>

                {/* Style-Specific Fine-Tuning */}
                <div className="p-3 rounded-xl bg-gray-950/70 border border-gray-800/80 space-y-3">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-gray-300">
                    <Zap className="w-3.5 h-3.5 text-amber-400" />
                    <span>Style Fine-Tuning</span>
                  </div>

                  {config.waveformType === 'circular-halo' && (
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs text-gray-400">
                        <span className="flex items-center gap-1">
                          <CircleDot className="w-3 h-3 text-amber-400" />
                          Circular Halo Radius
                        </span>
                        <span className="text-amber-400 font-mono">
                          {config.waveformCircularRadius ?? 130}px
                        </span>
                      </div>
                      <input
                        type="range"
                        min={50}
                        max={250}
                        step={5}
                        value={config.waveformCircularRadius ?? 130}
                        onChange={(e) => updateConfig({ waveformCircularRadius: Number(e.target.value) })}
                        className="w-full accent-amber-500 cursor-pointer h-1.5 bg-gray-800 rounded-lg"
                      />
                    </div>
                  )}

                  {isBarOrMatrix && (
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs text-gray-400">
                        <span>Bar / Matrix Bead Width</span>
                        <span className="text-amber-400 font-mono">{config.waveformBarWidth ?? 6}px</span>
                      </div>
                      <input
                        type="range"
                        min={2}
                        max={14}
                        step={1}
                        value={config.waveformBarWidth ?? 6}
                        onChange={(e) => updateConfig({ waveformBarWidth: Number(e.target.value) })}
                        className="w-full accent-amber-500 cursor-pointer h-1.5 bg-gray-800 rounded-lg"
                      />
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs text-gray-400">
                      <span>Frequency Band Density</span>
                      <span className="text-amber-400 font-mono">
                        {config.waveformSampleCount ?? 64} bands
                      </span>
                    </div>
                    <div className="grid grid-cols-5 gap-1.5">
                      {[
                        { count: 32, label: '32 (Airy)' },
                        { count: 48, label: '48 (Clean)' },
                        { count: 64, label: '64 (Crisp)' },
                        { count: 96, label: '96 (Dense)' },
                        { count: 128, label: '128 (HD)' },
                      ].map((item) => {
                        const isDensityActive = (config.waveformSampleCount ?? 64) === item.count;
                        return (
                          <button
                            key={item.count}
                            type="button"
                            onClick={() => updateConfig({ waveformSampleCount: item.count })}
                            className={`py-1.5 px-1 rounded-lg text-[10px] font-mono font-medium border text-center transition ${
                              isDensityActive
                                ? 'bg-amber-500/25 border-amber-500 text-amber-200 font-bold'
                                : 'bg-gray-900 border-gray-800 text-gray-400 hover:text-white'
                            }`}
                          >
                            {item.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <ProFeatureNotice label="Glow intensity, gradient stops, opacity & band density are in Pro Mode" />
            )}
          </div>
        )}
      </AccordionSection>
      )}

      {(audioSubView === 'mastering' || showAllSections) && (
      /* 5. Studio Recitation Audio Mastering (Pure Voice, Applied at Export) */
      <AccordionSection
        id="audio-mastering"
        title="Studio Recitation Mastering"
        subtitle="Loudness normalization (-14 LUFS), voice warmth EQ, gentle reverb & fade-out"
        keywords="mastering loudness lufs normalize voice eq warmth reverb masjid studio fade out audio"
        icon={Volume2}
        searchQuery={searchFilterQuery}
        defaultOpen={false}
        badge={
          config.audioLoudnessNorm ||
          config.audioVoiceWarmth ||
          (config.audioReverbPreset && config.audioReverbPreset !== 'none') ||
          (config.audioFadeOutSeconds || 0) > 0 ? (
            <span className="text-[10px] px-2 py-0.5 rounded-full font-medium bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
              Active
            </span>
          ) : (
            <span className="text-[10px] px-2 py-0.5 rounded-full font-medium bg-gray-800 text-gray-400 border border-gray-700">
              Clean Voice
            </span>
          )
        }
      >
        <div className="space-y-3">
          <div className="px-3 py-2 rounded-lg bg-emerald-950/20 border border-emerald-500/25 text-[11px] text-emerald-300/90">
            Applied cleanly during export — pure recitation voice mastering, zero music.
          </div>

          <label className="flex items-center justify-between p-2.5 rounded-xl bg-gray-950/80 border border-gray-800 cursor-pointer">
            <div>
              <span className="text-xs text-gray-200 font-medium block">
                YouTube Loudness Normalization (-14 LUFS)
              </span>
              <span className="text-[10px] text-gray-500">
                Balances recitation volume so quiet recordings sound rich without clipping
              </span>
            </div>
            <input
              type="checkbox"
              checked={Boolean(config.audioLoudnessNorm)}
              onChange={(e) => updateConfig({ audioLoudnessNorm: e.target.checked })}
              className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
            />
          </label>

          <label className="flex items-center justify-between p-2.5 rounded-xl bg-gray-950/80 border border-gray-800 cursor-pointer">
            <div>
              <span className="text-xs text-gray-200 font-medium block">
                Warm Studio Voice EQ
              </span>
              <span className="text-[10px] text-gray-500">
                Removes low rumble (75 Hz), adds natural vocal warmth & clarity with soft limiter
              </span>
            </div>
            <input
              type="checkbox"
              checked={Boolean(config.audioVoiceWarmth)}
              onChange={(e) => updateConfig({ audioVoiceWarmth: e.target.checked })}
              className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
            />
          </label>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-gray-300 block">
              Acoustic Space Reverb
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'none', label: 'Dry (Off)', desc: 'Original' },
                  { id: 'studio-soft', label: 'Soft Studio', desc: 'Intimate' },
                  { id: 'masjid-gentle', label: 'Gentle Masjid', desc: 'Spacious' },
                ] as Array<{ id: AudioReverbPreset; label: string; desc: string }>
              ).map((item) => {
                const active = (config.audioReverbPreset || 'none') === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => updateConfig({ audioReverbPreset: item.id })}
                    className={`p-2 rounded-xl border text-left transition ${
                      active
                        ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                        : 'bg-gray-950 border-gray-800 text-gray-400 hover:text-white'
                    }`}
                  >
                    <div className="text-[11px] font-bold">{item.label}</div>
                    <div className="text-[10px] text-gray-500">{item.desc}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-xs text-gray-400">
              <span>Graceful End Fade-Out</span>
              <span className="text-amber-400 font-mono">
                {(config.audioFadeOutSeconds ?? 0) <= 0.1
                  ? 'Off'
                  : `${(config.audioFadeOutSeconds ?? 0).toFixed(1)}s`}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={4}
              step={0.5}
              value={config.audioFadeOutSeconds ?? 0}
              onChange={(e) => updateConfig({ audioFadeOutSeconds: Number(e.target.value) })}
              className="w-full accent-amber-500 cursor-pointer h-1.5 bg-gray-800 rounded-lg"
            />
          </div>
        </div>
      </AccordionSection>
      )}
    </div>
  );
};
