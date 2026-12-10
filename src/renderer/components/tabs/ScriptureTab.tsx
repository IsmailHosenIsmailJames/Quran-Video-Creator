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
} from 'lucide-react';

export const ScriptureTab: React.FC = () => {
  const {
    config,
    reciters,
    changeReciter,
    customTimestamp,
    customTimestampPath,
    searchFilterQuery,
    setActiveTab,
    navigateToTabSection,
  } = useStudioStore(
    useShallow((s) => ({
      config: s.config,
      reciters: s.reciters,
      changeReciter: s.changeReciter,
      customTimestamp: s.customTimestamp,
      customTimestampPath: s.customTimestampPath,
      searchFilterQuery: s.searchFilterQuery,
      setActiveTab: s.setActiveTab,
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

  return (
    <div className="space-y-4 animate-fade-in pb-10">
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
