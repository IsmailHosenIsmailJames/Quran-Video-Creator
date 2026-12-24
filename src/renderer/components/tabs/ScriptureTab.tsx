import React from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useStudioStore } from '../../store/studio-store';
import { VerseSelector } from '../VerseSelector';
import { AccordionSection } from '../common/AccordionSection';
import { isSalatJammatManifest } from '../../../shared/types';
import { resolveActiveReciterInfo } from '../../../shared/reciter-utils';
import { getMediaUrl } from '../../../shared/media-url';
import {
  BookOpen,
  Music,
  Film,
  FileAudio,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  SlidersHorizontal,
  UserCheck,
  Monitor,
  Smartphone,
  Camera,
  FileJson,
  Image,
  Youtube,
} from 'lucide-react';

export const ScriptureTab: React.FC = () => {
  const {
    config,
    updateConfig,
    reciters,
    changeReciter,
    customTimestamp,
    customTimestampPath,
    searchFilterQuery,
    setActiveTab,
    setWorkspaceMode,
    applyVideoStylePreset,
    activeVideoPresetId,
    navigateToTabSection,
  } = useStudioStore(
    useShallow((s) => ({
      config: s.config,
      updateConfig: s.updateConfig,
      reciters: s.reciters,
      changeReciter: s.changeReciter,
      customTimestamp: s.customTimestamp,
      customTimestampPath: s.customTimestampPath,
      searchFilterQuery: s.searchFilterQuery,
      setActiveTab: s.setActiveTab,
      setWorkspaceMode: s.setWorkspaceMode,
      applyVideoStylePreset: s.applyVideoStylePreset,
      activeVideoPresetId: s.activeVideoPresetId,
      navigateToTabSection: s.navigateToTabSection,
    }))
  );

  const currentReciter = resolveActiveReciterInfo(config, reciters);
  const isSalat = isSalatJammatManifest(customTimestamp);
  const isCustomFileAudio = Boolean(config.customAudioPath && config.recitationSourceMode === 'custom-file');
  const isLocalLibraryAudio = Boolean(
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

  const bgClips = config.backgroundClips || [];
  const hasRecitationVideoBg = Boolean(
    config.useRecitationVideoAsBackground && config.recitationVideoPath
  );
  const videoClipCount = bgClips.filter(
    (c) => c.type === 'video' || /\.(mp4|webm|mov|mkv|m4v)(\?.*)?$/i.test(c.source)
  ).length;
  const visualsStatus = hasRecitationVideoBg
    ? 'Video BG'
    : bgClips.length === 1 && videoClipCount === 1
    ? bgClips[0].loopVideo
      ? 'Loop BG'
      : '1 Clip'
    : bgClips.length === 1
    ? '1 Photo'
    : bgClips.length > 1
    ? `${bgClips.length} Clips`
    : config.backgroundType === 'image'
    ? '1 Photo'
    : 'Preset';
  const audioIsSynced = Boolean(customTimestamp || isLocalLibraryAudio);
  const audioStatus = isLocalLibraryAudio
    ? 'AI Sync'
    : customTimestamp
    ? isSalat
      ? 'Salat'
      : 'Whisper'
    : config.useRecitationVideoAudio && config.recitationVideoPath
    ? 'Video'
    : isCustomFileAudio
    ? 'Custom'
    : 'Qari';
  const hasSinglePhotoLook = Boolean(activeVideoPresetId?.startsWith('single-photo-'));

  return (
    <div className="space-y-4 animate-fade-in pb-10">
      {/* Guided Readiness Strip & Quick-Start Use-Case Launcher */}
      {!searchFilterQuery.trim() && (
        <div className="space-y-3">
          {/* 4-Step Readiness Strip */}
          <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-gray-950/90 border border-gray-800/90">
            <button
              type="button"
              onClick={() => navigateToTabSection('scripture', 'scripture-selection')}
              className="flex flex-col items-start px-2 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/25 hover:border-emerald-400/50 transition text-left min-w-0"
              title="Jump to Surah & Verse selection"
            >
              <span className="flex items-center gap-1 text-[9px] font-bold text-emerald-300 uppercase tracking-wide">
                <CheckCircle2 className="w-2.5 h-2.5 shrink-0" />
                1. Verses
              </span>
              <span className="text-[10px] font-mono text-gray-200 truncate w-full">
                S{config.surahNumber}:{config.fromAyah}-{config.toAyah}
              </span>
            </button>

            <button
              type="button"
              onClick={() => navigateToTabSection('audio', 'audio-source')}
              className={`flex flex-col items-start px-2 py-1.5 rounded-lg border transition text-left min-w-0 ${
                audioIsSynced
                  ? 'bg-emerald-500/10 border-emerald-500/25 hover:border-emerald-400/50'
                  : 'bg-gray-900/70 border-gray-800 hover:border-amber-500/40'
              }`}
              title="Jump to Audio & Sync settings"
            >
              <span
                className={`flex items-center gap-1 text-[9px] font-bold uppercase tracking-wide ${
                  audioIsSynced ? 'text-emerald-300' : 'text-amber-300'
                }`}
              >
                <Music className="w-2.5 h-2.5 shrink-0" />
                2. Audio
              </span>
              <span className="text-[10px] font-mono text-gray-200 truncate w-full">
                {audioStatus}
              </span>
            </button>

            <button
              type="button"
              onClick={() => navigateToTabSection('visuals', 'visuals-background-clips')}
              className="flex flex-col items-start px-2 py-1.5 rounded-lg bg-gray-900/70 border border-gray-800 hover:border-amber-500/40 transition text-left min-w-0"
              title="Jump to Background Media & Effects"
            >
              <span className="flex items-center gap-1 text-[9px] font-bold text-sky-300 uppercase tracking-wide">
                <Image className="w-2.5 h-2.5 shrink-0" />
                3. Visuals
              </span>
              <span className="text-[10px] font-mono text-gray-200 truncate w-full">
                {visualsStatus}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setWorkspaceMode('publish')}
              className="flex flex-col items-start px-2 py-1.5 rounded-lg bg-gray-900/70 border border-gray-800 hover:border-amber-500/40 transition text-left min-w-0"
              title="Open Publish & SEO workspace"
            >
              <span className="flex items-center gap-1 text-[9px] font-bold text-amber-300 uppercase tracking-wide">
                <Youtube className="w-2.5 h-2.5 shrink-0" />
                4. Publish
              </span>
              <span className="text-[10px] font-mono text-gray-200 truncate w-full">
                {config.aspectRatio} SEO
              </span>
            </button>
          </div>

          {/* 2x2 Quick-Start Use-Case Launcher */}
          <div className="p-3 rounded-2xl bg-gray-950/75 border border-gray-800/90 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-white flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                What are you creating?
              </span>
              <span className="text-[10px] text-gray-500">1-click setup</span>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => {
                  applyVideoStylePreset('royal-gold');
                  updateConfig({
                    aspectRatio: '16:9',
                    textScaleMultiplier: 1.0,
                    shortsSafePadding: false,
                    enableSurahTitleCard: true,
                  });
                }}
                className={`p-2 rounded-xl border text-left transition ${
                  config.aspectRatio === '16:9' && !hasSinglePhotoLook && !isSalat
                    ? 'bg-amber-500/15 border-amber-500/50 text-amber-200'
                    : 'bg-gray-900/80 border-gray-800 text-gray-200 hover:border-amber-500/40'
                }`}
              >
                <div className="flex items-center gap-1.5 text-[11px] font-bold">
                  <Monitor className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span className="truncate">YouTube Surah</span>
                </div>
                <div className="text-[10px] text-gray-400 mt-0.5 truncate">
                  16:9 • Title card & gold
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  applyVideoStylePreset('viral-shorts-neon');
                  updateConfig({
                    skipIntroForShorts: true,
                    skipTitleCardForShorts: true,
                    skipOutroForShorts: true,
                  });
                }}
                className={`p-2 rounded-xl border text-left transition ${
                  config.aspectRatio === '9:16'
                    ? 'bg-orange-500/15 border-orange-500/50 text-orange-200'
                    : 'bg-gray-900/80 border-gray-800 text-gray-200 hover:border-orange-500/40'
                }`}
              >
                <div className="flex items-center gap-1.5 text-[11px] font-bold">
                  <Smartphone className="w-3.5 h-3.5 text-orange-400 shrink-0" />
                  <span className="truncate">Shorts / Reels</span>
                </div>
                <div className="text-[10px] text-gray-400 mt-0.5 truncate">
                  9:16 • Instant 0s hook
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  applyVideoStylePreset('single-photo-golden-rays');
                  navigateToTabSection('visuals', 'visuals-single-photo-effects');
                }}
                className={`p-2 rounded-xl border text-left transition ${
                  hasSinglePhotoLook
                    ? 'bg-amber-500/15 border-amber-500/50 text-amber-200'
                    : 'bg-gray-900/80 border-gray-800 text-gray-200 hover:border-amber-500/40'
                }`}
              >
                <div className="flex items-center gap-1.5 text-[11px] font-bold">
                  <Camera className="w-3.5 h-3.5 text-yellow-300 shrink-0" />
                  <span className="truncate">Single-Photo Cinema</span>
                </div>
                <div className="text-[10px] text-gray-400 mt-0.5 truncate">
                  Sunbeams & gilded text
                </div>
              </button>

              <button
                type="button"
                onClick={() => navigateToTabSection('audio', 'audio-ai-alignment')}
                className={`p-2 rounded-xl border text-left transition ${
                  isSalat || isCustomFileAudio
                    ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-200'
                    : 'bg-gray-900/80 border-gray-800 text-gray-200 hover:border-emerald-500/40'
                }`}
              >
                <div className="flex items-center gap-1.5 text-[11px] font-bold">
                  <FileJson className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span className="truncate">Salat / Custom Audio</span>
                </div>
                <div className="text-[10px] text-gray-400 mt-0.5 truncate">
                  Whisper JSON & prayer
                </div>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 1. Surah, Verse Range, Bismillah & Script Orthography */}
      <AccordionSection
        id="scripture-selection"
        title="Surah, Ayah Range & Quran Script"
        subtitle="Chapter selection, verse range, Bismillah & calligraphy script"
        keywords="surah chapter ayah verse range bismillah hafs indopak imlaei script sqlite salat"
        icon={BookOpen}
        searchQuery={searchFilterQuery}
        defaultOpen={true}
      >
        <VerseSelector />
      </AccordionSection>

      {/* 2. Active Voice & Timing Summary (Managed in Audio Tab) */}
      <AccordionSection
        id="scripture-audio-summary"
        title="Active Recitation & Sync Summary"
        subtitle="Current audio source and word synchronization status"
        keywords="reciter qari audio voice active sync timing"
        icon={Music}
        searchQuery={searchFilterQuery}
        defaultOpen={true}
        badge={
          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
            {isLocalLibraryAudio
              ? '⚡ Studio Audio + AI Sync'
              : customTimestamp
              ? isSalat
                ? "Salat Jama'ah"
                : 'Whisper Sync'
              : currentReciter?.segments_url
              ? 'Karaoke Ready'
              : 'Verse Audio'}
          </span>
        }
      >
        {config.useRecitationVideoAudio && config.recitationVideoPath ? (
          <div className="p-3 rounded-xl bg-emerald-950/30 border border-emerald-500/30 space-y-2.5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 shrink-0">
                  <Film className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-white truncate">
                    {config.recitationVideoFileName || config.recitationVideoPath.split(/[/\\]/).pop()}
                  </div>
                  <div className="text-[11px] text-emerald-300/80">
                    Using audio directly from uploaded recitation video
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => navigateToTabSection('audio', 'audio-reciter-identity')}
                className="px-2.5 py-1.5 rounded-lg bg-gray-900 hover:bg-gray-800 border border-gray-750 text-[11px] text-amber-300 font-medium shrink-0 transition"
              >
                {currentReciter?.isCustom ? 'Edit Reciter' : 'Set Reciter'}
              </button>
            </div>
            {currentReciter?.isCustom && (
              <div className="pt-2 border-t border-emerald-500/20 flex items-center gap-2 text-[11px] text-amber-200">
                <UserCheck className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span className="truncate font-medium">
                  Reciter: {currentReciter.name}
                  {currentReciter.style ? ` • ${currentReciter.style}` : ''}
                </span>
              </div>
            )}
          </div>
        ) : isCustomFileAudio ? (
          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-2.5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 shrink-0">
                  <FileAudio className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-white truncate">
                    {config.customAudioFileName || 'Custom Recitation Audio'}
                  </div>
                  <div className="text-[11px] text-gray-400">
                    {config.customAudioDurationSeconds
                      ? `${config.customAudioDurationSeconds.toFixed(1)}s master track`
                      : 'Custom audio file active'}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => navigateToTabSection('audio', 'audio-reciter-identity')}
                className="px-2.5 py-1.5 rounded-lg bg-gray-900 hover:bg-gray-800 border border-gray-750 text-[11px] text-amber-300 font-medium shrink-0 transition"
              >
                {currentReciter?.isCustom ? 'Edit Reciter' : 'Set Reciter'}
              </button>
            </div>
            {currentReciter?.isCustom && (
              <div className="pt-2 border-t border-amber-500/20 flex items-center gap-2 text-[11px] text-amber-200">
                <UserCheck className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span className="truncate font-medium">
                  Reciter: {currentReciter.name}
                  {currentReciter.style ? ` • ${currentReciter.style}` : ''}
                </span>
              </div>
            )}
          </div>
        ) : currentReciter ? (
          <div className="p-3 rounded-xl bg-gray-950/70 border border-gray-800 space-y-2.5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                {currentReciter.local_img || currentReciter.img ? (
                  <img
                    src={
                      currentReciter.local_img
                        ? `./${currentReciter.local_img.replace(/^\/+/, '')}`
                        : getMediaUrl(currentReciter.img)
                    }
                    alt={currentReciter.name}
                    className="w-10 h-10 rounded-full object-cover border border-amber-500/40 shrink-0 bg-gray-900"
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
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-white truncate flex items-center gap-1.5">
                    <span className="truncate">{currentReciter.name}</span>
                    {currentReciter.isCustom && (
                      <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 shrink-0">
                        Custom
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-gray-400 flex items-center gap-1.5">
                    {currentReciter.style && (
                      <>
                        <span>{currentReciter.style}</span>
                        <span>•</span>
                      </>
                    )}
                    <span className="text-emerald-400 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" />
                      {isLocalLibraryAudio
                        ? 'Local M4A + AI Sync'
                        : currentReciter.segments_url
                        ? 'Word Karaoke Sync'
                        : 'Verse Timing'}
                    </span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => navigateToTabSection('audio', 'audio-reciter-identity')}
                className="px-2.5 py-1.5 rounded-lg bg-gray-900 hover:bg-gray-800 border border-gray-750 text-[11px] text-amber-300 font-medium shrink-0 transition"
              >
                {currentReciter.isCustom ? 'Edit Reciter' : 'Audio / Name'}
              </button>
            </div>

            {reciters.length > 0 && !isSalat && (
              <div className="pt-2 border-t border-gray-800/70">
                <select
                  value={config.reciterIndex}
                  onChange={(e) => changeReciter(Number(e.target.value))}
                  aria-label="Quick Pick Qari"
                  className="w-full bg-gray-900 border border-gray-800 hover:border-gray-700 rounded-lg px-3 py-2 text-white cursor-pointer focus:outline-none focus:ring-2 focus:ring-amber-500/40 text-xs"
                >
                  {libraryReciterEntries.length > 0 && (
                    <optgroup
                      label={`⚡ Pick & Go — Studio Ready (${libraryReciterEntries.length})`}
                      className="bg-gray-900 text-emerald-300"
                    >
                      {libraryReciterEntries.map(({ reciter, idx }) => (
                        <option key={idx} value={idx} className="bg-gray-900 text-white">
                          ⚡ {reciter.name} ({reciter.style})
                        </option>
                      ))}
                    </optgroup>
                  )}
                  <optgroup label="☁️ Online Stream Qaris" className="bg-gray-900 text-gray-300">
                    {onlineReciterEntries.map(({ reciter, idx }) => (
                      <option key={idx} value={idx} className="bg-gray-900 text-white">
                        {reciter.name} ({reciter.style})
                      </option>
                    ))}
                  </optgroup>
                </select>
              </div>
            )}
          </div>
        ) : null}

        {customTimestamp && (
          <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-emerald-950/30 border border-emerald-500/30 text-[11px]">
            <span className="text-emerald-300 truncate">
              Manifest: {customTimestampPath?.split(/[/\\]/).pop() || 'Loaded JSON'}
            </span>
            <button
              type="button"
              onClick={() => setActiveTab('audio')}
              className="text-emerald-400 hover:text-emerald-200 underline shrink-0 ml-2"
            >
              Edit in Audio
            </button>
          </div>
        )}
      </AccordionSection>

      {/* 3. Guided Next Step Actions */}
      {!searchFilterQuery.trim() && (
        <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-500/10 via-gray-900 to-gray-950 border border-amber-500/30 space-y-3">
          <div>
            <div className="text-xs font-bold text-white flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              Next Step: Voice, Audio & Typography
            </div>
            <div className="text-[11px] text-gray-400 mt-0.5">
              Pick a Qari / upload custom audio in Audio, or customize Quran fonts & translations in Typography.
            </div>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('audio')}
              className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-gray-900 hover:bg-gray-800 border border-gray-750 text-gray-200 font-semibold text-xs transition"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-amber-400" />
              <span>Voice & Audio</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('typography')}
              className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs shadow-md shadow-amber-500/20 transition active:scale-95"
            >
              <span>Style Text</span>
              <ArrowRight className="w-3.5 h-3.5 stroke-[2.5]" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
