import React, { useRef, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import {
  Sparkles,
  FileAudio,
  Upload,
  Trash2,
  Music,
  Clock,
  Check,
  Volume2,
  Wand2,
} from 'lucide-react';
import { useStudioStore } from '../store/studio-store';
import { PREAMBLE_ANIMATION_OPTIONS } from '../../shared/constants';
import { CALLIGRAPHY_ASSETS } from '../../remotion/assets/calligraphy-paths';
import {
  BismillahAudioSource,
  PreambleAnimationStyle,
  TaawwudhAudioSource,
  isSalatJammatManifest,
} from '../../shared/types';
import { getMediaUrl } from '../../shared/media-url';
import { inspectManifestPreamble } from '../../shared/custom-timestamp-utils';

interface PreambleOpeningSectionProps {
  /** 'full' shows audio sources + animation picker; 'audio-only' shows audio controls + quick link to animation */
  mode?: 'full' | 'audio-only';
}

const PREAMBLE_SWATCHES = [
  { color: '#F59E0B', label: 'Royal Gold' },
  { color: '#10B981', label: 'Emerald' },
  { color: '#38BDF8', label: 'Celestial' },
  { color: '#E2E8F0', label: 'Pearl' },
];

export const PreambleOpeningSection: React.FC<PreambleOpeningSectionProps> = ({
  mode = 'full',
}) => {
  const {
    config,
    ayahs,
    reciters,
    customTimestamp,
    updateConfig,
    selectBismillahAudio,
    clearBismillahAudio,
    selectTaawwudhAudio,
    clearTaawwudhAudio,
    changeAyahRange,
    navigateToTabSection,
  } = useStudioStore(
    useShallow((s) => ({
      config: s.config,
      ayahs: s.ayahs,
      reciters: s.reciters,
      customTimestamp: s.customTimestamp,
      updateConfig: s.updateConfig,
      selectBismillahAudio: s.selectBismillahAudio,
      clearBismillahAudio: s.clearBismillahAudio,
      selectTaawwudhAudio: s.selectTaawwudhAudio,
      clearTaawwudhAudio: s.clearTaawwudhAudio,
      changeAyahRange: s.changeAyahRange,
      navigateToTabSection: s.navigateToTabSection,
    }))
  );

  const bismillahInputRef = useRef<HTMLInputElement>(null);
  const taawwudhInputRef = useRef<HTMLInputElement>(null);
  const [isLoadingBismillah, setIsLoadingBismillah] = useState(false);
  const [isLoadingTaawwudh, setIsLoadingTaawwudh] = useState(false);

  const isSalat = isSalatJammatManifest(customTimestamp);
  const singleManifest =
    customTimestamp && !isSalat ? (customTimestamp as any) : null;
  const isCustomTimingActive = Boolean(
    singleManifest && singleManifest.surah_number === config.surahNumber
  );

  const isFullAudioMode = Boolean(
    (config.useRecitationVideoAudio && config.recitationVideoPath) ||
      (config.customAudioPath &&
        (config.recitationAudioMode === 'full-surah-file' || config.hasCustomTimestamp)) ||
      Boolean(config.customAudioPath)
  );

  const manifestPreambleInfo =
    isCustomTimingActive && singleManifest ? inspectManifestPreamble(singleManifest) : null;
  const hasEmbeddedBasmala = Boolean(
    manifestPreambleInfo?.bismillahLocation === 'preamble' && manifestPreambleInfo.bismillah
  );
  const isFatihahAyah1Bismillah = Boolean(
    manifestPreambleInfo?.bismillahLocation === 'ayah-1' && manifestPreambleInfo.bismillahAyah1
  );
  const hasFatihahAyah1Option = isFatihahAyah1Bismillah && config.fromAyah === 2;
  const hasEmbeddedIstiadha = Boolean(
    manifestPreambleInfo?.hasIstiadha && manifestPreambleInfo.istiadha
  );
  const isAtRecordingStart =
    !isCustomTimingActive || config.fromAyah === (singleManifest?.start_ayah || 1);
  const canUseEmbeddedBismillah = isAtRecordingStart || hasFatihahAyah1Option;
  const canUseEmbeddedIstiadha =
    isAtRecordingStart ||
    (hasFatihahAyah1Option &&
      config.includeBismillah !== false &&
      (config.bismillahAudioSource === 'embedded' || !config.bismillahAudioSource));

  const hasSalatPreambles = Boolean(
    isSalat &&
      (customTimestamp as any)?.segments?.some(
        (s: any) => s.preamble?.has_basmala || s.preamble?.has_istiadha
      )
  );

  const isSurah9 = config.surahNumber === 9;
  const isFatihahStart = config.surahNumber === 1 && config.fromAyah === 1;
  const canHaveBismillah = !isSurah9 && !isFatihahStart && !isSalat;

  const taawwudhEnabled = Boolean(config.includeTaawwudh) && !isSalat;
  const bismillahEnabled = canHaveBismillah && config.includeBismillah !== false;

  const fps = config.fps || 30;
  const taawwudhSeq = ayahs.find((a) => !a.isInterstitial && a.ayah === -1);
  const bismillahSeq = ayahs.find((a) => !a.isInterstitial && a.ayah === 0);

  const taawwudhDurationSec = taawwudhSeq ? taawwudhSeq.durationInFrames / fps : null;
  const bismillahDurationSec = bismillahSeq ? bismillahSeq.durationInFrames / fps : null;

  const handleBrowseBismillah = async () => {
    setIsLoadingBismillah(true);
    try {
      const api = window.electronAPI;
      if (api?.selectMediaFile) {
        const filePath = await api.selectMediaFile('audio');
        if (filePath) {
          await selectBismillahAudio(filePath);
        }
      } else {
        bismillahInputRef.current?.click();
      }
    } catch (e) {
      console.error('Failed to select Bismillah audio:', e);
    } finally {
      setIsLoadingBismillah(false);
    }
  };

  const handleBrowseTaawwudh = async () => {
    setIsLoadingTaawwudh(true);
    try {
      const api = window.electronAPI;
      if (api?.selectMediaFile) {
        const filePath = await api.selectMediaFile('audio');
        if (filePath) {
          await selectTaawwudhAudio(filePath);
        }
      } else {
        taawwudhInputRef.current?.click();
      }
    } catch (e) {
      console.error("Failed to select Ta'awwudh audio:", e);
    } finally {
      setIsLoadingTaawwudh(false);
    }
  };

  const handleFallbackFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>,
    kind: 'bismillah' | 'taawwudh'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const filePath = (file as any).path || URL.createObjectURL(file);
    if (kind === 'bismillah') {
      await selectBismillahAudio(filePath);
    } else {
      await selectTaawwudhAudio(filePath);
    }
    e.target.value = '';
  };

  const activeTaawwudhSource: TaawwudhAudioSource =
    config.taawwudhAudioSource || (hasEmbeddedIstiadha ? 'embedded' : 'qari');
  const activeBismillahSource: BismillahAudioSource =
    config.bismillahAudioSource || (hasEmbeddedBasmala ? 'embedded' : 'main-qari');

  const selectedStyle: PreambleAnimationStyle =
    config.preambleAnimationStyle || 'calligraphy-reveal';
  const themeColor = config.preambleThemeColor || '#F59E0B';

  const renderAnimationControls = () => (
    mode === 'full' ? (
      <div className="p-3.5 rounded-xl bg-gray-900/60 border border-gray-800 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Wand2 className="w-3.5 h-3.5 text-amber-400" />
            <span className="text-xs font-semibold text-white">
              Opening Calligraphy Animation
            </span>
          </div>
          <span className="text-[10px] text-emerald-400 font-mono">
            Auto-fits audio length
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {PREAMBLE_ANIMATION_OPTIONS.map((opt) => {
            const isSelected = selectedStyle === opt.id;
            const previewAsset = opt.previewKey ? CALLIGRAPHY_ASSETS[opt.previewKey] : null;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() =>
                  updateConfig({
                    preambleAnimationStyle: opt.id,
                    preambleThemeColor:
                      opt.id === 'classic-verse'
                        ? config.preambleThemeColor
                        : opt.accentColor,
                  })
                }
                className={`p-2.5 rounded-xl border text-left transition flex flex-col justify-between gap-1.5 ${
                  isSelected
                    ? 'bg-amber-500/15 border-amber-500/70 ring-1 ring-amber-500/30'
                    : 'bg-gray-950/70 border-gray-800 hover:border-gray-700'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-[11px] font-bold text-white flex items-center gap-1.5">
                    <Sparkles
                      className="w-3 h-3 shrink-0"
                      style={{ color: opt.accentColor }}
                    />
                    {opt.name}
                  </span>
                  {isSelected && (
                    <span className="p-0.5 rounded-full bg-amber-500/30 text-amber-300">
                      <Check className="w-2.5 h-2.5" />
                    </span>
                  )}
                </div>

                {/* Miniature Vector Calligraphy Preview */}
                <div className="h-9 w-full rounded-lg bg-black/50 border border-white/5 flex items-center justify-center px-2 py-1 overflow-hidden">
                  {previewAsset ? (
                    <svg
                      viewBox={previewAsset.viewBox}
                      className="h-full max-w-full"
                      style={{ filter: `drop-shadow(0 0 6px ${opt.accentColor}55)` }}
                      preserveAspectRatio="xMidYMid meet"
                    >
                      <g transform={previewAsset.transform} fill={opt.accentColor}>
                        {previewAsset.paths.map((stroke, idx) => (
                          <path key={idx} d={stroke.d} />
                        ))}
                      </g>
                    </svg>
                  ) : (
                    <span
                      className="text-sm font-serif"
                      style={{ color: opt.accentColor, fontFamily: "'Amiri', serif" }}
                    >
                      بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
                    </span>
                  )}
                </div>

                <p className="text-[10px] text-gray-400 leading-snug">
                  {opt.description}
                </p>
              </button>
            );
          })}
        </div>

        {selectedStyle !== 'classic-verse' && (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-gray-800/70">
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-gray-400">Accent:</span>
              <input
                type="color"
                value={themeColor}
                onChange={(e) =>
                  updateConfig({ preambleThemeColor: e.target.value })
                }
                className="w-6 h-6 rounded border border-gray-700 bg-transparent cursor-pointer"
              />
              <div className="flex items-center gap-1">
                {PREAMBLE_SWATCHES.map((s) => (
                  <button
                    key={s.color}
                    type="button"
                    onClick={() =>
                      updateConfig({ preambleThemeColor: s.color })
                    }
                    style={{ backgroundColor: s.color }}
                    className={`w-4 h-4 rounded-full border transition ${
                      themeColor.toLowerCase() === s.color.toLowerCase()
                        ? 'ring-2 ring-white scale-110'
                        : 'border-gray-700'
                    }`}
                    title={s.label}
                  />
                ))}
              </div>
            </div>

            <div className="flex items-center gap-3 text-[11px] text-gray-300">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.preambleShowTranslation !== false}
                  onChange={(e) =>
                    updateConfig({
                      preambleShowTranslation: e.target.checked,
                    })
                  }
                  className="w-3.5 h-3.5 accent-amber-500 rounded cursor-pointer"
                />
                <span>Translation</span>
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.preambleShowKaraoke !== false}
                  onChange={(e) =>
                    updateConfig({ preambleShowKaraoke: e.target.checked })
                  }
                  className="w-3.5 h-3.5 accent-amber-500 rounded cursor-pointer"
                />
                <span>Word Glow</span>
              </label>
            </div>
          </div>
        )}
      </div>
    ) : (
      <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-gray-950/70 border border-gray-800 text-[11px]">
        <span className="text-gray-400">
          Animation:{' '}
          <strong className="text-amber-300">
            {PREAMBLE_ANIMATION_OPTIONS.find((o) => o.id === selectedStyle)
              ?.name || 'Golden Calligraphy Reveal'}
          </strong>
        </span>
        <button
          type="button"
          onClick={() =>
            navigateToTabSection('scripture', 'scripture-bismillah-opening')
          }
          className="text-amber-400 hover:text-amber-300 underline font-medium"
        >
          Customize Animation
        </button>
      </div>
    )
  );

  if (isSalat) {
    return (
      <div id="scripture-bismillah-opening" className="space-y-3">
        <div className="p-3 rounded-xl bg-gray-900/60 border border-gray-800 text-[11px] text-gray-400">
          Salat Jama'ah mode uses the prayer recording's native multi-surah timeline
          {hasSalatPreambles
            ? ' — detected Isti’adha & Basmala preambles animate with word-by-word highlighting.'
            : '.'}
        </div>
        {hasSalatPreambles && renderAnimationControls()}
      </div>
    );
  }

  return (
    <div id="scripture-bismillah-opening" className="space-y-3">
      <input
        type="file"
        ref={bismillahInputRef}
        accept="audio/*,.mp3,.wav,.ogg,.m4a,.flac,.aac"
        onChange={(e) => handleFallbackFileChange(e, 'bismillah')}
        className="hidden"
      />
      <input
        type="file"
        ref={taawwudhInputRef}
        accept="audio/*,.mp3,.wav,.ogg,.m4a,.flac,.aac"
        onChange={(e) => handleFallbackFileChange(e, 'taawwudh')}
        className="hidden"
      />

      {/* ─── 1. Ta'awwudh (A'uzu billah) Card ─── */}
      <div className="p-3.5 rounded-xl bg-gray-900/60 border border-gray-800 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-amber-400 font-semibold text-xs tracking-wide">
                Ta'awwudh (A'uzu Billah)
              </span>
              {taawwudhEnabled && taawwudhDurationSec !== null && (
                <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-mono">
                  <Clock className="w-2.5 h-2.5" />
                  {taawwudhDurationSec.toFixed(2)}s
                </span>
              )}
            </div>
            <p className="text-[11px] text-gray-400 mt-0.5">
              أَعُوذُ بِاللَّهِ مِنَ الشَّيْطَانِ الرَّجِيمِ — synced to audio length
            </p>
          </div>

          <label className="relative inline-flex items-center cursor-pointer shrink-0">
            <input
              type="checkbox"
              checked={taawwudhEnabled}
              onChange={(e) => updateConfig({ includeTaawwudh: e.target.checked })}
              className="sr-only peer"
            />
            <div className="w-9 h-5 bg-gray-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-amber-500" />
          </label>
        </div>

        {taawwudhEnabled && (
          <div className="space-y-2.5 pt-2 border-t border-gray-800/80">
            <div className="flex flex-wrap gap-1.5">
              {(hasEmbeddedIstiadha || (!isCustomTimingActive && isFullAudioMode)) && (
                <button
                  type="button"
                  onClick={() => updateConfig({ taawwudhAudioSource: 'embedded' })}
                  className={`flex-1 min-w-[90px] py-1.5 px-2.5 rounded-lg text-[11px] font-medium border transition ${
                    activeTaawwudhSource === 'embedded'
                      ? 'bg-emerald-500/20 border-emerald-500/60 text-emerald-300'
                      : 'bg-gray-950 border-gray-800 text-gray-400 hover:text-gray-200'
                  }`}
                >
                  {hasEmbeddedIstiadha ? 'In Recording' : 'In Uploaded Audio'}
                </button>
              )}
              <button
                type="button"
                onClick={() => updateConfig({ taawwudhAudioSource: 'qari' })}
                className={`flex-1 min-w-[90px] py-1.5 px-2.5 rounded-lg text-[11px] font-medium border transition ${
                  activeTaawwudhSource === 'qari'
                    ? 'bg-amber-500/20 border-amber-500/60 text-amber-300'
                    : 'bg-gray-950 border-gray-800 text-gray-400 hover:text-gray-200'
                }`}
              >
                Built-in Qari
              </button>
              <button
                type="button"
                onClick={() => updateConfig({ taawwudhAudioSource: 'custom-audio' })}
                className={`flex-1 min-w-[90px] py-1.5 px-2.5 rounded-lg text-[11px] font-medium border transition ${
                  activeTaawwudhSource === 'custom-audio'
                    ? 'bg-amber-500/20 border-amber-500/60 text-amber-300'
                    : 'bg-gray-950 border-gray-800 text-gray-400 hover:text-gray-200'
                }`}
              >
                Custom Audio
              </button>
            </div>

            {activeTaawwudhSource === 'embedded' && (
              <div className="p-2.5 rounded-xl bg-emerald-950/30 border border-emerald-500/30 space-y-2 text-[11px]">
                {hasEmbeddedIstiadha && canUseEmbeddedIstiadha ? (
                  <div className="flex items-center justify-between text-emerald-300">
                    <span>
                      ✓ Using Ta&apos;awwudh directly from uploaded audio (
                      {((manifestPreambleInfo?.istiadha?.duration_ms || 0) / 1000).toFixed(2)}s)
                    </span>
                    {taawwudhSeq?.segments?.length ? (
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/30">
                        {taawwudhSeq.segments.length}w Sync
                      </span>
                    ) : null}
                  </div>
                ) : hasEmbeddedIstiadha && !canUseEmbeddedIstiadha ? (
                  <div className="flex items-center justify-between gap-2 text-amber-200">
                    <span className="leading-snug">
                      Embedded Ta&apos;awwudh is at the start of the recording (Ayah{' '}
                      {singleManifest?.start_ayah || 1}). Start from Ayah{' '}
                      {singleManifest?.start_ayah || 1} to include it, or switch to Built-in Qari.
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        changeAyahRange(singleManifest?.start_ayah || 1, config.toAyah)
                      }
                      className="text-[10px] px-2 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-200 shrink-0 transition"
                    >
                      From Ayah {singleManifest?.start_ayah || 1}
                    </button>
                  </div>
                ) : isCustomTimingActive ? (
                  <p className="text-[10px] text-amber-200 leading-snug">
                    No Ta&apos;awwudh was detected in this JSON alignment. Switch to Built-in Qari or Custom Audio to add one.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-emerald-200">
                      <span>Ta&apos;awwudh length inside uploaded audio:</span>
                      <span className="font-mono font-semibold">
                        {(config.taawwudhEmbeddedDurationSeconds || 4.5).toFixed(1)}s
                      </span>
                    </div>
                    <input
                      type="range"
                      min={1.0}
                      max={15.0}
                      step={0.1}
                      value={config.taawwudhEmbeddedDurationSeconds || 4.5}
                      onChange={(e) =>
                        updateConfig({
                          taawwudhEmbeddedDurationSeconds: Number(e.target.value),
                        })
                      }
                      className="w-full accent-emerald-500 cursor-pointer h-1.5 bg-gray-800 rounded-lg"
                    />
                    <p className="text-[10px] text-gray-400">
                      Animates Ta&apos;awwudh at the start of your uploaded audio without adding extra audio.
                    </p>
                  </div>
                )}
              </div>
            )}

            {activeTaawwudhSource === 'qari' && (
              <div className="space-y-1.5">
                <select
                  value={
                    config.taawwudhReciterIndex !== undefined
                      ? config.taawwudhReciterIndex
                      : -1
                  }
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    updateConfig({
                      taawwudhReciterIndex: val === -1 ? undefined : val,
                    });
                  }}
                  className="w-full bg-gray-950 border border-gray-800 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:ring-1 focus:ring-amber-500"
                >
                  <option value={-1}>
                    Auto-match Qari (Alafasy fallback if unavailable)
                  </option>
                  {reciters.map((r, idx) => (
                    <option key={idx} value={idx}>
                      {r.name} ({r.style})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {activeTaawwudhSource === 'custom-audio' && (
              <div className="space-y-2">
                {config.taawwudhCustomAudioPath ? (
                  <div className="p-2.5 rounded-xl bg-gray-950 border border-amber-500/30 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <FileAudio className="w-4 h-4 text-amber-400 shrink-0" />
                        <div className="min-w-0">
                          <div className="text-xs font-medium text-white truncate">
                            {config.taawwudhCustomAudioFileName ||
                              config.taawwudhCustomAudioPath.split(/[/\\]/).pop()}
                          </div>
                          <div className="text-[10px] text-emerald-400 font-mono">
                            {config.taawwudhCustomAudioDurationSeconds
                              ? `Audio length: ${config.taawwudhCustomAudioDurationSeconds.toFixed(2)}s (Animation synced)`
                              : 'Synced to audio length'}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={handleBrowseTaawwudh}
                          className="text-[10px] px-2 py-1 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-200 transition"
                        >
                          Replace
                        </button>
                        <button
                          type="button"
                          onClick={clearTaawwudhAudio}
                          className="p-1 rounded-lg bg-rose-950/50 hover:bg-rose-900/70 text-rose-300 transition"
                          title="Remove custom Ta'awwudh audio"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <audio
                      controls
                      src={getMediaUrl(config.taawwudhCustomAudioPath)}
                      className="w-full h-7 rounded bg-gray-900"
                    />
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handleBrowseTaawwudh}
                    disabled={isLoadingTaawwudh}
                    className="w-full py-2.5 px-3 rounded-xl border border-dashed border-gray-700 hover:border-amber-500/60 bg-gray-950/60 text-xs text-gray-300 hover:text-amber-300 flex items-center justify-center gap-2 transition"
                  >
                    <Upload className="w-3.5 h-3.5 text-amber-400" />
                    <span>
                      {isLoadingTaawwudh
                        ? 'Probing audio...'
                        : "Select Custom Ta'awwudh Audio (MP3 / WAV)"}
                    </span>
                  </button>
                )}
              </div>
            )}

            {taawwudhSeq?.audioUrl && activeTaawwudhSource === 'qari' && (
              <div className="flex items-center gap-2 text-[10px] text-gray-400">
                <Volume2 className="w-3 h-3 text-amber-400 shrink-0" />
                <audio
                  controls
                  src={getMediaUrl(taawwudhSeq.audioUrl)}
                  className="w-full h-7 rounded bg-gray-950"
                />
              </div>
            )}
          </div>
        )}
      </div>

      {/* ─── 2. Bismillah Opening Card ─── */}
      <div className="p-3.5 rounded-xl bg-gray-900/60 border border-gray-800 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-amber-400 font-semibold text-xs tracking-wide">
                Bismillah Opening
              </span>
              {bismillahEnabled && bismillahDurationSec !== null && (
                <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-mono">
                  <Clock className="w-2.5 h-2.5" />
                  {bismillahDurationSec.toFixed(2)}s
                </span>
              )}
            </div>
            <p className="text-[11px] text-gray-400 mt-0.5">
              {isSurah9
                ? 'Surah At-Tawbah does not begin with Bismillah.'
                : isFatihahStart
                ? 'Surah Al-Fatihah already begins with Bismillah as Ayah 1.'
                : 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ — floats to Bismillah audio length'}
            </p>
          </div>

          {isSurah9 ? (
            <span className="text-[10px] bg-red-500/20 text-red-300 border border-red-500/30 px-2 py-0.5 rounded-full font-medium shrink-0">
              Omitted (Surah 9)
            </span>
          ) : isFatihahStart ? (
            <span className="text-[10px] bg-sky-500/20 text-sky-300 border border-sky-500/30 px-2 py-0.5 rounded-full font-medium shrink-0">
              {isFatihahAyah1Bismillah && manifestPreambleInfo?.bismillahAyah1
                ? `In Ayah 1 • ${((manifestPreambleInfo.bismillahAyah1.duration_ms || 0) / 1000).toFixed(2)}s`
                : 'Ayah 1 is Bismillah'}
            </span>
          ) : (
            <label className="relative inline-flex items-center cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={bismillahEnabled}
                onChange={(e) => updateConfig({ includeBismillah: e.target.checked })}
                className="sr-only peer"
              />
              <div className="w-9 h-5 bg-gray-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-amber-500" />
            </label>
          )}
        </div>

        {bismillahEnabled && (
          <div className="space-y-2.5 pt-2 border-t border-gray-800/80">
            <div className="flex flex-wrap gap-1.5">
              {(hasEmbeddedBasmala || hasFatihahAyah1Option || (!isCustomTimingActive && isFullAudioMode)) && (
                <button
                  type="button"
                  onClick={() => updateConfig({ bismillahAudioSource: 'embedded' })}
                  className={`flex-1 min-w-[90px] py-1.5 px-2.5 rounded-lg text-[11px] font-medium border transition ${
                    activeBismillahSource === 'embedded'
                      ? 'bg-emerald-500/20 border-emerald-500/60 text-emerald-300'
                      : 'bg-gray-950 border-gray-800 text-gray-400 hover:text-gray-200'
                  }`}
                >
                  {hasFatihahAyah1Option
                    ? 'In Recording (Ayah 1)'
                    : hasEmbeddedBasmala
                    ? 'In Recording'
                    : 'In Uploaded Audio'}
                </button>
              )}
              <button
                type="button"
                onClick={() => updateConfig({ bismillahAudioSource: 'main-qari' })}
                className={`flex-1 min-w-[90px] py-1.5 px-2.5 rounded-lg text-[11px] font-medium border transition ${
                  activeBismillahSource === 'main-qari'
                    ? 'bg-amber-500/20 border-amber-500/60 text-amber-300'
                    : 'bg-gray-950 border-gray-800 text-gray-400 hover:text-gray-200'
                }`}
              >
                Main Qari
              </button>
              <button
                type="button"
                onClick={() =>
                  updateConfig({
                    bismillahAudioSource: 'specific-qari',
                    bismillahReciterIndex:
                      config.bismillahReciterIndex ?? config.reciterIndex ?? 0,
                  })
                }
                className={`flex-1 min-w-[90px] py-1.5 px-2.5 rounded-lg text-[11px] font-medium border transition ${
                  activeBismillahSource === 'specific-qari'
                    ? 'bg-amber-500/20 border-amber-500/60 text-amber-300'
                    : 'bg-gray-950 border-gray-800 text-gray-400 hover:text-gray-200'
                }`}
              >
                Select Qari
              </button>
              <button
                type="button"
                onClick={() => updateConfig({ bismillahAudioSource: 'custom-audio' })}
                className={`flex-1 min-w-[90px] py-1.5 px-2.5 rounded-lg text-[11px] font-medium border transition ${
                  activeBismillahSource === 'custom-audio'
                    ? 'bg-amber-500/20 border-amber-500/60 text-amber-300'
                    : 'bg-gray-950 border-gray-800 text-gray-400 hover:text-gray-200'
                }`}
              >
                Custom Audio
              </button>
            </div>

            {activeBismillahSource === 'embedded' && (
              <div className="p-2.5 rounded-xl bg-emerald-950/30 border border-emerald-500/30 space-y-2 text-[11px]">
                {hasEmbeddedBasmala && canUseEmbeddedBismillah ? (
                  <div className="flex items-center justify-between text-emerald-300">
                    <span>
                      ✓ Using Bismillah from uploaded audio (
                      {((manifestPreambleInfo?.bismillah?.duration_ms || 0) / 1000).toFixed(2)}s)
                    </span>
                    {bismillahSeq?.segments?.length ? (
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/30">
                        {bismillahSeq.segments.length}w Sync
                      </span>
                    ) : null}
                  </div>
                ) : hasFatihahAyah1Option && manifestPreambleInfo?.bismillahAyah1 ? (
                  <div className="flex items-center justify-between text-emerald-300">
                    <span>
                      ✓ Reusing Al-Fatihah Ayah 1 as Bismillah opening (
                      {((manifestPreambleInfo.bismillahAyah1.duration_ms || 0) / 1000).toFixed(2)}s)
                    </span>
                    {bismillahSeq?.segments?.length ? (
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/30">
                        {bismillahSeq.segments.length}w Sync
                      </span>
                    ) : null}
                  </div>
                ) : (hasEmbeddedBasmala || isFatihahAyah1Bismillah) && !canUseEmbeddedBismillah ? (
                  <p className="text-[10px] text-amber-200 leading-snug">
                    Embedded Bismillah only plays from the recording start. Switch to Main Qari, Select Qari, or Custom Audio for mid-Surah clips.
                  </p>
                ) : isCustomTimingActive ? (
                  <p className="text-[10px] text-amber-200 leading-snug">
                    No separate Bismillah preamble was detected in this JSON alignment. Switch to Main Qari, Select Qari, or Custom Audio to add one.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-emerald-200">
                      <span>Bismillah length inside uploaded audio:</span>
                      <span className="font-mono font-semibold">
                        {(config.bismillahEmbeddedDurationSeconds || 5.0).toFixed(1)}s
                      </span>
                    </div>
                    <input
                      type="range"
                      min={1.0}
                      max={15.0}
                      step={0.1}
                      value={config.bismillahEmbeddedDurationSeconds || 5.0}
                      onChange={(e) =>
                        updateConfig({
                          bismillahEmbeddedDurationSeconds: Number(e.target.value),
                        })
                      }
                      className="w-full accent-emerald-500 cursor-pointer h-1.5 bg-gray-800 rounded-lg"
                    />
                    <p className="text-[10px] text-gray-400">
                      Animates Bismillah during the opening of your uploaded audio without adding separate audio.
                    </p>
                  </div>
                )}
              </div>
            )}

            {activeBismillahSource === 'specific-qari' && (
              <div className="relative">
                <select
                  value={config.bismillahReciterIndex ?? 0}
                  onChange={(e) =>
                    updateConfig({ bismillahReciterIndex: Number(e.target.value) })
                  }
                  className="w-full bg-gray-950 border border-gray-800 rounded-xl px-3 py-2 text-white text-xs appearance-none cursor-pointer focus:outline-none focus:ring-1 focus:ring-amber-500"
                >
                  {reciters.map((r, idx) => (
                    <option key={idx} value={idx}>
                      {r.name} ({r.style})
                    </option>
                  ))}
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-amber-400">
                  <Music className="w-3.5 h-3.5" />
                </div>
              </div>
            )}

            {activeBismillahSource === 'custom-audio' && (
              <div className="space-y-2">
                {config.bismillahCustomAudioPath ? (
                  <div className="p-2.5 rounded-xl bg-gray-950 border border-amber-500/30 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <FileAudio className="w-4 h-4 text-amber-400 shrink-0" />
                        <div className="min-w-0">
                          <div className="text-xs font-medium text-white truncate">
                            {config.bismillahCustomAudioFileName ||
                              config.bismillahCustomAudioPath.split(/[/\\]/).pop()}
                          </div>
                          <div className="text-[10px] text-emerald-400 font-mono">
                            {config.bismillahCustomAudioDurationSeconds
                              ? `Audio length: ${config.bismillahCustomAudioDurationSeconds.toFixed(2)}s (Animation synced)`
                              : 'Synced to audio length'}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={handleBrowseBismillah}
                          className="text-[10px] px-2 py-1 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-200 transition"
                        >
                          Replace
                        </button>
                        <button
                          type="button"
                          onClick={clearBismillahAudio}
                          className="p-1 rounded-lg bg-rose-950/50 hover:bg-rose-900/70 text-rose-300 transition"
                          title="Remove custom Bismillah audio"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <audio
                      controls
                      src={getMediaUrl(config.bismillahCustomAudioPath)}
                      className="w-full h-7 rounded bg-gray-900"
                    />
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handleBrowseBismillah}
                    disabled={isLoadingBismillah}
                    className="w-full py-2.5 px-3 rounded-xl border border-dashed border-gray-700 hover:border-amber-500/60 bg-gray-950/60 text-xs text-gray-300 hover:text-amber-300 flex items-center justify-center gap-2 transition"
                  >
                    <Upload className="w-3.5 h-3.5 text-amber-400" />
                    <span>
                      {isLoadingBismillah
                        ? 'Probing audio...'
                        : 'Select Custom Bismillah Audio (MP3 / WAV)'}
                    </span>
                  </button>
                )}
              </div>
            )}

            {bismillahSeq?.audioUrl &&
              (activeBismillahSource === 'main-qari' ||
                activeBismillahSource === 'specific-qari') && (
                <div className="flex items-center gap-2 text-[10px] text-gray-400">
                  <Volume2 className="w-3 h-3 text-amber-400 shrink-0" />
                  <audio
                    controls
                    src={getMediaUrl(bismillahSeq.audioUrl)}
                    className="w-full h-7 rounded bg-gray-950"
                  />
                </div>
              )}
          </div>
        )}
      </div>

      {/* ─── 3. Bismillah & Ta'awwudh Animation Style ─── */}
      {(taawwudhEnabled || bismillahEnabled) && renderAnimationControls()}
    </div>
  );
};
