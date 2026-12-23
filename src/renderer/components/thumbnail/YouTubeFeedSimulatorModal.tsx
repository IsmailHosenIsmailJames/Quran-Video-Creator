import React, { useState, useMemo } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useStudioStore } from '../../store/studio-store';
import { ThumbnailCanvas } from './ThumbnailCanvas';
import { ThumbnailVariantSlot } from '../../../shared/thumbnail-types';
import {
  generateYouTubeDescription,
  generateYouTubeHashtags,
} from '../../../shared/youtube-seo-generator';
import { getSurahByNumber } from '../../../shared/surahs';
import { formatTimeCode } from '../../../shared/custom-timestamp-utils';
import { resolveActiveReciterInfo } from '../../../shared/reciter-utils';
import {
  exportThumbnailVariantsBatch,
  resolveEffectiveVariants,
} from '../../utils/export-publish-bundle';
import {
  X,
  Sun,
  Moon,
  Monitor,
  Smartphone,
  Shuffle,
  Columns,
  LayoutGrid,
  Search,
  Copy,
  Check,
  Sparkles,
  Download,
} from 'lucide-react';

interface YouTubeFeedSimulatorModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface BenchmarkFeedCard {
  id: string;
  surahArabic: string;
  title: string;
  channel: string;
  views: string;
  age: string;
  duration: string;
  gradient: string;
  accent: string;
}

const OFFLINE_BENCHMARK_CARDS: BenchmarkFeedCard[] = [
  {
    id: 'bench-kahf',
    surahArabic: 'سورة الكهف',
    title: 'Surah Al-Kahf Full — Peaceful Friday Recitation with Translation',
    channel: 'Noor Recitations',
    views: '412K views',
    age: '2 weeks ago',
    duration: '28:14',
    gradient: 'from-[#061812] via-[#0a291f] to-[#03070a]',
    accent: '#34D399',
  },
  {
    id: 'bench-baqarah',
    surahArabic: 'سورة البقرة',
    title: 'سورة البقرة كاملة تلاوة خاشعة ومطمئنة | القارئ ماهر المعيقلي',
    channel: 'Al-Haramain Archive',
    views: '1.2M views',
    age: '1 month ago',
    duration: '2:14:05',
    gradient: 'from-[#0f172a] via-[#172554] to-[#020617]',
    accent: '#93C5FD',
  },
  {
    id: 'bench-rahman',
    surahArabic: 'سورة الرحمن',
    title: 'সূরা আর-রহমান সম্পূর্ণ বাংলা অনুবাদসহ | মন জুড়ানো তিলাওয়াত',
    channel: 'Quranic Light BD',
    views: '285K views',
    age: '6 days ago',
    duration: '12:42',
    gradient: 'from-[#1a0f05] via-[#2b1707] to-[#050302]',
    accent: '#FBBF24',
  },
  {
    id: 'bench-taraweeh',
    surahArabic: 'صلاة التراويح',
    title: 'Heart Soothing Taraweeh Prayer — Surah Maryam & Al-Fatihah',
    channel: 'Masjid An-Nabawi Stream',
    views: '640K views',
    age: '3 months ago',
    duration: '18:35',
    gradient: 'from-[#11081f] via-[#1f1038] to-[#06030d]',
    accent: '#C084FC',
  },
  {
    id: 'bench-mulk',
    surahArabic: 'سورة الملك',
    title: 'Surah Al-Mulk (Tabarak) Night Recitation Before Sleeping | 4K UHD',
    channel: 'Tadabbur Daily',
    views: '198K views',
    age: '5 days ago',
    duration: '08:50',
    gradient: 'from-[#07111a] via-[#0d2236] to-[#03070c]',
    accent: '#38BDF8',
  },
];

export const YouTubeFeedSimulatorModal: React.FC<YouTubeFeedSimulatorModalProps> = ({
  isOpen,
  onClose,
}) => {
  const {
    config,
    ayahs,
    reciters,
    totalDurationInFrames,
    customTimestamp,
    thumbnailConfig,
    activeThumbnailVariantSlot,
    thumbnailVariants,
    switchThumbnailVariant,
    duplicateThumbnailToVariant,
    seoTitle,
    seoAltTitles,
    seoOptions,
    channelSeoProfile,
    seoCustomDescription,
  } = useStudioStore(
    useShallow((s) => ({
      config: s.config,
      ayahs: s.ayahs,
      reciters: s.reciters,
      totalDurationInFrames: s.totalDurationInFrames,
      customTimestamp: s.customTimestamp,
      thumbnailConfig: s.thumbnailConfig,
      activeThumbnailVariantSlot: s.activeThumbnailVariantSlot,
      thumbnailVariants: s.thumbnailVariants,
      switchThumbnailVariant: s.switchThumbnailVariant,
      duplicateThumbnailToVariant: s.duplicateThumbnailToVariant,
      seoTitle: s.seoTitle,
      seoAltTitles: s.seoAltTitles,
      seoOptions: s.seoOptions,
      channelSeoProfile: s.channelSeoProfile,
      seoCustomDescription: s.seoCustomDescription,
    }))
  );

  const [viewMode, setViewMode] = useState<'home' | 'ab-compare' | 'search' | 'watch-next'>('home');
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [viewport, setViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [heroIndex, setHeroIndex] = useState<number>(1);
  const [selectedSlotForFeed, setSelectedSlotForFeed] = useState<ThumbnailVariantSlot>(
    activeThumbnailVariantSlot
  );
  const [isExportingBatch, setIsExportingBatch] = useState(false);
  const [batchMessage, setBatchMessage] = useState<string | null>(null);

  React.useEffect(() => {
    setSelectedSlotForFeed(activeThumbnailVariantSlot);
  }, [activeThumbnailVariantSlot]);

  React.useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const durationSeconds = totalDurationInFrames > 0 ? totalDurationInFrames / (config.fps || 30) : 268;
  const durationBadge = formatTimeCode(durationSeconds);
  const surah = getSurahByNumber(config.surahNumber);
  const reciterInfo = useMemo(
    () => resolveActiveReciterInfo(config, reciters),
    [config, reciters]
  );

  const effectiveVariantsMap = useMemo(() => {
    const list = resolveEffectiveVariants(
      activeThumbnailVariantSlot,
      thumbnailConfig,
      thumbnailVariants
    );
    const map: Partial<Record<ThumbnailVariantSlot, typeof thumbnailConfig>> = {};
    for (const item of list) map[item.slot] = item.config;
    return map;
  }, [activeThumbnailVariantSlot, thumbnailConfig, thumbnailVariants]);

  const activeFeedConfig =
    effectiveVariantsMap[selectedSlotForFeed] || effectiveVariantsMap[activeThumbnailVariantSlot] || thumbnailConfig;

  const activeDisplayTitle =
    seoTitle?.trim() ||
    `Surah ${surah?.nameTransliterated || config.surahNumber} (${config.fromAyah}-${config.toAyah}) | Peaceful Quran Recitation`;

  const searchPreviewData = useMemo(() => {
    const desc =
      seoCustomDescription !== null
        ? seoCustomDescription
        : generateYouTubeDescription(
            config,
            ayahs,
            reciterInfo,
            { ...seoOptions, channelProfile: channelSeoProfile },
            customTimestamp
          );
    const singleLine = desc.replace(/\s+/g, ' ').trim();
    const snippet = singleLine.length > 155 ? singleLine.slice(0, 155).trimEnd() + '…' : singleLine;
    const hashtags = generateYouTubeHashtags(config, reciterInfo, seoOptions, customTimestamp).slice(0, 3);
    return { snippet, hashtags };
  }, [config, ayahs, reciterInfo, seoOptions, channelSeoProfile, seoCustomDescription, customTimestamp]);

  if (!isOpen) return null;

  const isLight = theme === 'light';
  const channelLabel =
    channelSeoProfile.channelName ||
    channelSeoProfile.channelHandle ||
    config.channelHandle ||
    'Quran Video Studio';
  const avatarInitial = channelLabel.replace('@', '').slice(0, 2).toUpperCase() || 'QS';

  const handleBatchExport = async () => {
    setIsExportingBatch(true);
    try {
      const res = await exportThumbnailVariantsBatch({
        activeSlot: activeThumbnailVariantSlot,
        activeConfig: thumbnailConfig,
        variants: thumbnailVariants,
        videoConfig: config,
        reciterInfo,
        customTimestamp,
        ayahs,
        resolution: useStudioStore.getState().thumbnailExportResolution || '1080p',
      });
      if (res) {
        setBatchMessage(`Exported ${res.filesWritten.length} variant(s) < 2 MB`);
        setTimeout(() => setBatchMessage(null), 5000);
      }
    } catch (err: any) {
      console.error('Batch export failed in simulator:', err);
      setBatchMessage(`Export failed: ${err?.message || 'Unknown error'}`);
      setTimeout(() => setBatchMessage(null), 6000);
    } finally {
      setIsExportingBatch(false);
    }
  };

  const feedAspectClass =
    activeFeedConfig.aspectRatio === '9:16'
      ? 'aspect-[9/16] max-h-[340px] mx-auto'
      : activeFeedConfig.aspectRatio === '1:1'
      ? 'aspect-square max-h-[280px] mx-auto'
      : 'aspect-video';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-6xl h-[90vh] rounded-2xl bg-gray-950/95 backdrop-blur-xl border border-white/10 shadow-2xl flex flex-col overflow-hidden">
        {/* Top Controls Bar */}
        <div className="px-4 py-3 border-b border-gray-800 bg-gray-950 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2.5">
            <span className="px-2 py-0.5 rounded bg-red-600 text-white text-[10px] font-black tracking-wider">
              YOUTUBE SIMULATOR
            </span>
            <div className="flex bg-gray-900 p-0.5 rounded-lg border border-gray-800 text-xs">
              {[
                { id: 'home' as const, label: 'Home Feed Grid', icon: LayoutGrid },
                { id: 'watch-next' as const, label: 'Watch Next Rail', icon: Smartphone },
                { id: 'ab-compare' as const, label: 'A/B/C Test & Compare', icon: Columns },
                { id: 'search' as const, label: 'Search Results', icon: Search },
              ].map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setViewMode(t.id)}
                    className={`flex items-center gap-1.5 px-3 py-1 rounded-md font-semibold transition ${
                      viewMode === t.id ? 'bg-amber-500 text-black' : 'text-gray-400 hover:text-white'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {viewMode === 'home' && (
              <>
                <div className="flex bg-gray-900 p-0.5 rounded-lg border border-gray-800 text-[11px]">
                  {(['A', 'B', 'C'] as ThumbnailVariantSlot[])
                    .filter((s) => Boolean(effectiveVariantsMap[s]))
                    .map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setSelectedSlotForFeed(s)}
                        className={`px-2 py-0.5 rounded font-bold ${
                          selectedSlotForFeed === s ? 'bg-red-600 text-white' : 'text-gray-400'
                        }`}
                      >
                        Var {s}
                      </button>
                    ))}
                </div>
                <button
                  type="button"
                  onClick={() => setHeroIndex((prev) => (prev + 1) % 6)}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-gray-900 border border-gray-800 text-xs text-gray-300 hover:text-white"
                  title="Shuffle your video position in the feed to test visual visibility"
                >
                  <Shuffle className="w-3.5 h-3.5 text-amber-400" />
                  <span>Shuffle Spot</span>
                </button>
              </>
            )}

            <div className="flex bg-gray-900 p-0.5 rounded-lg border border-gray-800 text-[11px]">
              <button
                type="button"
                onClick={() => setViewport('desktop')}
                className={`flex items-center gap-1 px-2 py-1 rounded ${
                  viewport === 'desktop' ? 'bg-gray-800 text-white font-semibold' : 'text-gray-400'
                }`}
              >
                <Monitor className="w-3 h-3" />
                <span>Desktop</span>
              </button>
              <button
                type="button"
                onClick={() => setViewport('mobile')}
                className={`flex items-center gap-1 px-2 py-1 rounded ${
                  viewport === 'mobile' ? 'bg-gray-800 text-amber-300 font-semibold' : 'text-gray-400'
                }`}
              >
                <Smartphone className="w-3 h-3" />
                <span>Mobile</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              className="p-1.5 rounded-lg bg-gray-900 border border-gray-800 text-gray-300 hover:text-white"
              title="Switch YouTube Dark / Light Mode"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-indigo-400" />}
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg bg-gray-900 hover:bg-gray-800 border border-gray-800 text-gray-300 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Simulator Stage Body */}
        <div
          className={`flex-1 overflow-y-auto p-6 transition-colors ${
            isLight ? 'bg-[#ffffff] text-[#0f0f0f]' : 'bg-[#0f0f0f] text-[#f1f1f1]'
          }`}
        >
          {/* VIEW 1: HOME FEED GRID */}
          {viewMode === 'home' && (
            <div
              className={`mx-auto ${
                viewport === 'mobile'
                  ? 'max-w-[380px] grid grid-cols-1 gap-5'
                  : 'max-w-5xl grid grid-cols-3 gap-5'
              }`}
            >
              {(() => {
                const items: Array<{ kind: 'hero' | 'bench'; card?: BenchmarkFeedCard }> = OFFLINE_BENCHMARK_CARDS.map(
                  (c) => ({ kind: 'bench', card: c })
                );
                items.splice(Math.min(heroIndex, items.length), 0, { kind: 'hero' });

                return items.map((entry, idx) => {
                  if (entry.kind === 'hero') {
                    const shownTitle =
                      viewport === 'mobile' && activeDisplayTitle.length > 60
                        ? activeDisplayTitle.slice(0, 60).trimEnd() + '…'
                        : activeDisplayTitle;
                    return (
                      <div key="hero-video" className="space-y-2.5">
                        <div className={`relative ${feedAspectClass} rounded-xl overflow-hidden bg-black ring-2 ring-amber-500/70 shadow-lg`}>
                          <ThumbnailCanvas
                            config={activeFeedConfig}
                            videoConfig={config}
                            reciterInfo={reciterInfo}
                            customTimestamp={customTimestamp}
                            ayahs={ayahs}
                            durationSeconds={durationSeconds}
                            className="w-full h-full"
                          />
                          <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-black/85 text-white text-[11px] font-mono font-bold">
                            {durationBadge}
                          </span>
                          <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-amber-500 text-black text-[9px] font-black uppercase">
                            Your Video (Var {selectedSlotForFeed})
                          </span>
                        </div>
                        <div className="flex gap-2.5 px-0.5">
                          <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-amber-500 to-amber-300 flex items-center justify-center text-black font-bold text-xs flex-shrink-0">
                            {avatarInitial}
                          </div>
                          <div className="min-w-0">
                            <h4
                              dir={seoOptions.language === 'ar' ? 'rtl' : 'ltr'}
                              className="text-sm font-semibold leading-snug line-clamp-2"
                            >
                              {shownTitle}
                            </h4>
                            <p className={`text-xs mt-1 ${isLight ? 'text-gray-600' : 'text-gray-400'}`}>
                              {channelLabel} • Just now
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  }

                  const b = entry.card!;
                  return (
                    <div key={`${b.id}-${idx}`} className="space-y-2.5 opacity-90">
                      <div
                        className={`relative aspect-video rounded-xl overflow-hidden bg-gradient-to-br ${b.gradient} border ${
                          isLight ? 'border-gray-200' : 'border-white/10'
                        } flex flex-col items-center justify-center p-4 text-center`}
                      >
                        <div className="font-amiri text-2xl font-bold" style={{ color: b.accent }}>
                          {b.surahArabic}
                        </div>
                        <div className="text-[11px] text-white/80 font-medium mt-1 line-clamp-1">
                          {b.channel}
                        </div>
                        <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-black/85 text-white text-[11px] font-mono font-bold">
                          {b.duration}
                        </span>
                      </div>
                      <div className="flex gap-2.5 px-0.5">
                        <div
                          className="w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs flex-shrink-0 text-black"
                          style={{ backgroundColor: b.accent }}
                        >
                          {b.channel.slice(0, 2).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <h4 className="text-sm font-semibold leading-snug line-clamp-2">{b.title}</h4>
                          <p className={`text-xs mt-1 ${isLight ? 'text-gray-600' : 'text-gray-400'}`}>
                            {b.channel} • {b.views} • {b.age}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                });
              })()}
            </div>
          )}

          {/* VIEW 2: A/B/C TEST & COMPARE SIDE-BY-SIDE */}
          {viewMode === 'ab-compare' && (
            <div className="max-w-5xl mx-auto space-y-5">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <h3 className="text-base font-bold">YouTube Studio "Test & Compare" Variants</h3>
                  <p className={`text-xs ${isLight ? 'text-gray-600' : 'text-gray-400'}`}>
                    Compare up to 3 dignified Thumbnail + Title pairings at both full size and 160px mobile size.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {batchMessage && (
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 text-xs font-semibold flex items-center gap-1">
                      <Check className="w-3.5 h-3.5" />
                      {batchMessage}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={handleBatchExport}
                    disabled={isExportingBatch}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs shadow transition disabled:opacity-60"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{isExportingBatch ? 'Rendering...' : 'Export A/B/C JPEGs (<2MB)'}</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {(['A', 'B', 'C'] as ThumbnailVariantSlot[]).map((slot, idx) => {
                  const slotConfig = effectiveVariantsMap[slot];
                  const isCurrent = activeThumbnailVariantSlot === slot;
                  const pairedTitle = slot === 'A' ? activeDisplayTitle : seoAltTitles[idx - 1] || activeDisplayTitle;
                  return (
                    <div
                      key={slot}
                      className={`p-3.5 rounded-2xl border space-y-3 ${
                        isCurrent
                          ? 'border-amber-500 ring-1 ring-amber-500/40 bg-amber-500/5'
                          : isLight
                          ? 'border-gray-300 bg-gray-50'
                          : 'border-gray-800 bg-gray-900/60'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-black uppercase tracking-wider flex items-center gap-1.5">
                          <span className="px-2 py-0.5 rounded bg-amber-500 text-black">Variant {slot}</span>
                          {isCurrent && <span className="text-emerald-400 text-[10px]">Active</span>}
                        </span>
                        {slotConfig ? (
                          !isCurrent && (
                            <button
                              type="button"
                              onClick={() => {
                                switchThumbnailVariant(slot);
                                onClose();
                              }}
                              className="text-[11px] font-semibold text-amber-400 hover:underline"
                            >
                              Edit Variant {slot}
                            </button>
                          )
                        ) : (
                          <button
                            type="button"
                            onClick={() => duplicateThumbnailToVariant(slot)}
                            className="flex items-center gap-1 text-[11px] px-2 py-1 rounded-lg bg-gray-800 text-amber-300 hover:bg-gray-700"
                          >
                            <Copy className="w-3 h-3" />
                            <span>Clone Active to {slot}</span>
                          </button>
                        )}
                      </div>

                      {slotConfig ? (
                        <>
                          <div className={`relative ${slotConfig.aspectRatio === '9:16' ? 'aspect-[9/16] max-h-[280px] mx-auto' : slotConfig.aspectRatio === '1:1' ? 'aspect-square max-h-[240px] mx-auto' : 'aspect-video'} rounded-xl overflow-hidden bg-black`}>
                            <ThumbnailCanvas
                              config={slotConfig}
                              videoConfig={config}
                              reciterInfo={reciterInfo}
                              customTimestamp={customTimestamp}
                              ayahs={ayahs}
                              durationSeconds={durationSeconds}
                              className="w-full h-full"
                            />
                            <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-black/85 text-white text-[10px] font-mono font-bold">
                              {durationBadge}
                            </span>
                          </div>

                          <p
                            dir={seoOptions.language === 'ar' ? 'rtl' : 'ltr'}
                            className="text-xs font-semibold leading-snug line-clamp-2 min-h-[2.4em]"
                          >
                            {pairedTitle}
                          </p>

                          {/* Tiny 160px Mobile Test */}
                          <div className="pt-2 border-t border-gray-800/40">
                            <span className={`text-[10px] block mb-1.5 ${isLight ? 'text-gray-600' : 'text-gray-400'}`}>
                              160px Phone Feed Test:
                            </span>
                            <div className="w-[160px] rounded-md overflow-hidden border border-gray-700/60 bg-black">
                              <ThumbnailCanvas
                                config={slotConfig}
                                videoConfig={config}
                                reciterInfo={reciterInfo}
                                customTimestamp={customTimestamp}
                                ayahs={ayahs}
                                durationSeconds={durationSeconds}
                                className="w-full"
                              />
                            </div>
                          </div>
                        </>
                      ) : (
                        <div className="aspect-video rounded-xl border border-dashed border-gray-700 flex flex-col items-center justify-center text-center p-4 text-xs text-gray-500 gap-2">
                          <Sparkles className="w-5 h-5 text-gray-600" />
                          <span>Create Variant {slot} to test another layout, portrait, or color grade.</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* VIEW 4: WATCH-NEXT COMPACT SIDEBAR RAIL (168×94px CTR Legibility Test) */}
          {viewMode === 'watch-next' && (
            <div className="max-w-md mx-auto space-y-2.5">
              <p className={`text-[11px] text-center mb-3 ${isLight ? 'text-gray-600' : 'text-gray-400'}`}>
                Actual desktop suggested sidebar scale (168×94px). Verify title clarity at a glance.
              </p>
              {OFFLINE_BENCHMARK_CARDS.slice(0, 4).map((b, idx) => (
                <React.Fragment key={b.id}>
                  {idx === 1 && (
                    <div
                      className={`flex gap-2.5 p-2 rounded-xl border-2 border-amber-500/70 ${
                        isLight ? 'bg-amber-50' : 'bg-amber-500/10'
                      }`}
                    >
                      <div className="relative w-[168px] h-[94px] rounded-lg overflow-hidden bg-black flex-shrink-0">
                        <ThumbnailCanvas
                          config={activeFeedConfig}
                          videoConfig={config}
                          reciterInfo={reciterInfo}
                          customTimestamp={customTimestamp}
                          ayahs={ayahs}
                          durationSeconds={durationSeconds}
                          className="w-full h-full"
                        />
                        <span className="absolute bottom-1 right-1 px-1 py-0.5 rounded bg-black/85 text-white text-[9px] font-mono font-bold">
                          {durationBadge}
                        </span>
                      </div>
                      <div className="min-w-0 flex-1 space-y-1 py-0.5">
                        <h5
                          dir={['ar', 'ur', 'fa', 'ps', 'ku'].includes(seoOptions.language) ? 'rtl' : 'ltr'}
                          className="text-xs font-semibold leading-snug line-clamp-2"
                        >
                          {activeDisplayTitle}
                        </h5>
                        <p className={`text-[10px] truncate ${isLight ? 'text-gray-600' : 'text-gray-400'}`}>
                          {channelLabel}
                        </p>
                        <p className={`text-[10px] ${isLight ? 'text-gray-500' : 'text-gray-500'}`}>
                          Your Video • Var {selectedSlotForFeed}
                        </p>
                      </div>
                    </div>
                  )}
                  <div className={`flex gap-2.5 p-1.5 rounded-xl ${isLight ? 'bg-white' : 'bg-[#181818]/60'} opacity-85`}>
                    <div
                      className={`relative w-[168px] h-[94px] rounded-lg overflow-hidden flex-shrink-0 flex flex-col items-center justify-center text-center px-2 bg-gradient-to-br ${b.gradient}`}
                    >
                      <span
                        className="font-amiri text-base font-bold leading-tight line-clamp-2"
                        style={{ color: b.accent }}
                      >
                        {b.surahArabic}
                      </span>
                      <span className="absolute bottom-1 right-1 px-1 py-0.5 rounded bg-black/85 text-white text-[9px] font-mono">
                        {b.duration}
                      </span>
                    </div>
                    <div className="min-w-0 flex-1 space-y-1 py-0.5">
                      <h5 className="text-xs font-medium leading-snug line-clamp-2">{b.title}</h5>
                      <p className={`text-[10px] truncate ${isLight ? 'text-gray-600' : 'text-gray-400'}`}>{b.channel}</p>
                      <p className={`text-[10px] ${isLight ? 'text-gray-500' : 'text-gray-500'}`}>
                        {b.views} • {b.age}
                      </p>
                    </div>
                  </div>
                </React.Fragment>
              ))}
            </div>
          )}

          {/* VIEW 3: YOUTUBE SEARCH RESULTS */}
          {viewMode === 'search' && (
            <div className="max-w-4xl mx-auto space-y-4">
              <div
                className={`p-3 rounded-2xl border flex ${
                  viewport === 'mobile' ? 'flex-col max-w-[360px] mx-auto' : 'flex-row'
                } gap-4 ${
                  isLight ? 'bg-white border-gray-300' : 'bg-[#181818] border-gray-800'
                }`}
              >
                <div
                  className={`relative aspect-video rounded-xl overflow-hidden bg-black flex-shrink-0 ${
                    viewport === 'mobile' ? 'w-full' : 'w-[340px]'
                  }`}
                >
                  <ThumbnailCanvas
                    config={activeFeedConfig}
                    videoConfig={config}
                    reciterInfo={reciterInfo}
                    customTimestamp={customTimestamp}
                    ayahs={ayahs}
                    durationSeconds={durationSeconds}
                    className="w-full h-full"
                  />
                  <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-black/85 text-white text-[11px] font-mono font-bold">
                    {durationBadge}
                  </span>
                </div>

                <div className="flex-1 min-w-0 space-y-1.5">
                  {searchPreviewData.hashtags.length > 0 && (
                    <div className="flex gap-1.5 text-[11px] text-sky-400 font-mono">
                      {searchPreviewData.hashtags.map((h) => (
                        <span key={h}>{h}</span>
                      ))}
                    </div>
                  )}
                  <h4
                    dir={seoOptions.language === 'ar' ? 'rtl' : 'ltr'}
                    className="text-base font-semibold leading-snug line-clamp-2"
                  >
                    {activeDisplayTitle}
                  </h4>
                  <div className={`flex items-center gap-2 text-xs ${isLight ? 'text-gray-600' : 'text-gray-400'}`}>
                    <div className="w-5 h-5 rounded-full bg-amber-500 text-black font-bold text-[9px] flex items-center justify-center">
                      {avatarInitial}
                    </div>
                    <span>{channelLabel}</span>
                    <span>•</span>
                    <span>{durationBadge}</span>
                  </div>
                  <p
                    dir={seoOptions.language === 'ar' ? 'rtl' : 'ltr'}
                    className={`text-xs leading-relaxed pt-1 ${isLight ? 'text-gray-600' : 'text-gray-400'}`}
                  >
                    {searchPreviewData.snippet}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
