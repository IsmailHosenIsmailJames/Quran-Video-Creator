import React, { useState, useMemo, useEffect } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useStudioStore } from '../../store/studio-store';
import {
  calculateYouTubeTimestamps,
  formatTimestampsForYouTube,
  validateYouTubeChapters,
  generateYouTubeTitles,
  generateYouTubeDescription,
  generateYouTubeTags,
  generateYouTubeHashtags,
  formatTagAsHashtag,
  formatTagsAsHashtags,
  evaluateYouTubeSeoHealth,
  generatePinnedComment,
  generateLocalizedSeoPack,
  formatFullYouTubeKitText,
  extractSalatMetadata,
  resolveVideoFormat,
  DESCRIPTION_TEMPLATE_TOKENS,
  SeoLanguage,
  VideoFormatMode,
  ChapterGroupingMode,
  SalatPrayerType,
  SalatChapterMode,
  SalatImamTitle,
} from '../../../shared/youtube-seo-generator';
import {
  detectFamousPassage,
  getPhoneticSearchVariants,
} from '../../../shared/quran-seo-knowledge';
import {
  ISLAMIC_PRACTICE_PRESETS,
  AUTHENTICITY_GRADE_META,
  getIslamicPracticeById,
} from '../../../shared/islamic-practices';
import {
  generateSubtitlesFromTimeline,
  SubtitleFormat,
  SubtitleTrackMode,
} from '../../../shared/subtitle-exporter';
import { getSurahByNumber } from '../../../shared/surahs';
import {
  resolveActiveReciterInfo,
  getResolvedReciterDisplayName,
} from '../../../shared/reciter-utils';
import { getSurahNameLocalized } from '../../../shared/surah-localization';
import { isSalatJammatManifest } from '../../../shared/types';
import {
  Youtube,
  Copy,
  Check,
  Download,
  Clock,
  Type,
  FileText,
  Tag,
  Play,
  Sparkles,
  Languages,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Subtitles,
  Globe,
  UserCheck,
  RotateCcw,
  Plus,
  X,
  FolderOpen,
  Edit3,
  ChevronDown,
  ChevronUp,
  MessageSquareQuote,
} from 'lucide-react';

type SeoSubTab = 'description' | 'timestamps' | 'titles' | 'tags' | 'captions' | 'profile';

export const YouTubeSeoTab: React.FC = () => {
  const {
    config,
    ayahs,
    reciters,
    totalDurationInFrames,
    setCurrentFrame,
    seoTitle,
    seoTitleManuallyEdited,
    seoAltTitles,
    seoCustomDescription,
    seoCustomTags,
    seoChapterLabelOverrides,
    seoOptions,
    channelSeoProfile,
    setSeoTitle,
    updateSeoOptions,
    updateChannelSeoProfile,
    setSeoAltTitles,
    setSeoCustomDescription,
    setSeoCustomTags,
    setSeoChapterLabelOverride,
    resetSeoManualEdits,
    applyIslamicPractice,
    customTimestamp,
  } = useStudioStore(
    useShallow((s) => ({
      config: s.config,
      ayahs: s.ayahs,
      reciters: s.reciters,
      totalDurationInFrames: s.totalDurationInFrames,
      setCurrentFrame: s.setCurrentFrame,
      seoTitle: s.seoTitle,
      seoTitleManuallyEdited: s.seoTitleManuallyEdited,
      seoAltTitles: s.seoAltTitles,
      seoCustomDescription: s.seoCustomDescription,
      seoCustomTags: s.seoCustomTags,
      seoChapterLabelOverrides: s.seoChapterLabelOverrides,
      seoOptions: s.seoOptions,
      channelSeoProfile: s.channelSeoProfile,
      setSeoTitle: s.setSeoTitle,
      updateSeoOptions: s.updateSeoOptions,
      updateChannelSeoProfile: s.updateChannelSeoProfile,
      setSeoAltTitles: s.setSeoAltTitles,
      setSeoCustomDescription: s.setSeoCustomDescription,
      setSeoCustomTags: s.setSeoCustomTags,
      setSeoChapterLabelOverride: s.setSeoChapterLabelOverride,
      resetSeoManualEdits: s.resetSeoManualEdits,
      applyIslamicPractice: s.applyIslamicPractice,
      customTimestamp: s.customTimestamp,
    }))
  );

  const isSalat = isSalatJammatManifest(customTimestamp);
  const [activeSubTab, setActiveSubTab] = useState<SeoSubTab>('description');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [healthExpanded, setHealthExpanded] = useState(false);
  const [tagInput, setTagInput] = useState('');
  const [editingChapterIdx, setEditingChapterIdx] = useState<number | null>(null);
  const [editingChapterValue, setEditingChapterValue] = useState('');
  const [subFormat, setSubFormat] = useState<SubtitleFormat>('srt');
  const [subTrack, setSubTrack] = useState<SubtitleTrackMode>('bilingual-arabic-primary');
  const [subIncludeAyahNum, setSubIncludeAyahNum] = useState(true);
  const [subIncludePreamble, setSubIncludePreamble] = useState(true);
  const [activeLocalizeTab, setActiveLocalizeTab] = useState<SeoLanguage>('en');
  const [bundleBanner, setBundleBanner] = useState<{ message: string; folderPath?: string } | null>(null);
  const [tagFormatMode, setTagFormatMode] = useState<'hashtag' | 'plain'>('hashtag');

  const reciterInfo = useMemo(
    () => resolveActiveReciterInfo(config, reciters),
    [config, reciters]
  );
  const surahMeta = getSurahByNumber(config.surahNumber);
  const lang: SeoLanguage = seoOptions.language || 'bn';
  const isBn = lang === 'bn';
  const isAr = lang === 'ar';

  const resolvedFormat = useMemo(
    () => resolveVideoFormat(config, ayahs, seoOptions.videoFormatMode),
    [config, ayahs, seoOptions.videoFormatMode]
  );

  const totalDurationSeconds = useMemo(() => {
    const fps = config.fps || 30;
    return totalDurationInFrames > 0 ? totalDurationInFrames / fps : undefined;
  }, [totalDurationInFrames, config.fps]);

  const passageMeta = useMemo(
    () => (!isSalat ? detectFamousPassage(config.surahNumber, config.fromAyah, config.toAyah) : null),
    [isSalat, config.surahNumber, config.fromAyah, config.toAyah]
  );

  const salatMeta = useMemo(
    () => (isSalat ? extractSalatMetadata(customTimestamp, seoOptions) : null),
    [isSalat, customTimestamp, seoOptions.salatPrayerType, seoOptions.salatImamTitle]
  );

  const effectiveOptions = useMemo(
    () => ({
      ...seoOptions,
      channelProfile: channelSeoProfile,
      chapterLabelOverrides: seoChapterLabelOverrides,
    }),
    [seoOptions, channelSeoProfile, seoChapterLabelOverrides]
  );

  // 1. Titles
  const titleOptions = useMemo(
    () =>
      generateYouTubeTitles(
        config,
        reciterInfo,
        {
          language: lang,
          digitFormat: seoOptions.digitFormat,
          videoFormatMode: seoOptions.videoFormatMode,
          salatPrayerType: seoOptions.salatPrayerType,
          salatImamTitle: seoOptions.salatImamTitle,
        },
        customTimestamp
      ),
    [
      config,
      reciterInfo,
      lang,
      seoOptions.digitFormat,
      seoOptions.videoFormatMode,
      seoOptions.salatPrayerType,
      seoOptions.salatImamTitle,
      customTimestamp,
    ]
  );

  const autoPrimaryTitle = titleOptions[0]?.text || '';
  const activeTitle = seoTitleManuallyEdited && seoTitle ? seoTitle : seoTitle || autoPrimaryTitle;

  // Keep store's seoTitle populated automatically ONLY if user hasn't manually edited it
  useEffect(() => {
    if (!seoTitleManuallyEdited && autoPrimaryTitle && seoTitle !== autoPrimaryTitle) {
      setSeoTitle(autoPrimaryTitle, false);
    }
  }, [autoPrimaryTitle, seoTitleManuallyEdited, seoTitle, setSeoTitle]);

  // Keep A/B/C pack initialized with up to 3 distinct titles when empty
  useEffect(() => {
    if (seoAltTitles.length === 0 && titleOptions.length > 0) {
      setSeoAltTitles(titleOptions.slice(0, 3).map((t) => t.text));
    }
  }, [titleOptions, seoAltTitles.length, setSeoAltTitles]);

  // 2. Chapters / Timestamps + Validator
  const timestamps = useMemo(
    () =>
      calculateYouTubeTimestamps(
        config,
        ayahs,
        {
          language: lang,
          digitFormat: seoOptions.digitFormat,
          chapterGroupingMode: seoOptions.chapterGroupingMode,
          chapterLabelOverrides: seoChapterLabelOverrides,
          salatPrayerType: seoOptions.salatPrayerType,
          salatChapterMode: seoOptions.salatChapterMode,
        },
        customTimestamp
      ),
    [
      config,
      ayahs,
      lang,
      seoOptions.digitFormat,
      seoOptions.chapterGroupingMode,
      seoChapterLabelOverrides,
      seoOptions.salatPrayerType,
      seoOptions.salatChapterMode,
      customTimestamp,
    ]
  );

  const timestampsFormatted = useMemo(
    () => formatTimestampsForYouTube(timestamps, seoOptions.timestampFormat),
    [timestamps, seoOptions.timestampFormat]
  );

  const chapterCompliance = useMemo(
    () => validateYouTubeChapters(timestamps, totalDurationSeconds),
    [timestamps, totalDurationSeconds]
  );

  // 3. Description (Non-destructive: preserves seoCustomDescription when set)
  const autoDescription = useMemo(
    () => generateYouTubeDescription(config, ayahs, reciterInfo, effectiveOptions, customTimestamp),
    [config, ayahs, reciterInfo, effectiveOptions, customTimestamp]
  );
  const displayedDescription = seoCustomDescription !== null ? seoCustomDescription : autoDescription;

  // 4. Tags & Phonetic Variants & Hashtags
  const autoTags = useMemo(
    () =>
      generateYouTubeTags(
        config,
        reciterInfo,
        {
          language: lang,
          videoFormatMode: seoOptions.videoFormatMode,
          includePhoneticVariants: seoOptions.includePhoneticVariants,
          salatPrayerType: seoOptions.salatPrayerType,
          salatImamTitle: seoOptions.salatImamTitle,
        },
        customTimestamp
      ),
    [
      config,
      reciterInfo,
      lang,
      seoOptions.videoFormatMode,
      seoOptions.includePhoneticVariants,
      seoOptions.salatPrayerType,
      seoOptions.salatImamTitle,
      customTimestamp,
    ]
  );
  const activeTags = seoCustomTags !== null ? seoCustomTags : autoTags;
  const tagsFormatted = useMemo(() => activeTags.join(', '), [activeTags]);
  const hashedTagsFormatted = useMemo(
    () => formatTagsAsHashtags(activeTags, resolvedFormat === 'shorts'),
    [activeTags, resolvedFormat]
  );
  const activeTagCopyText = tagFormatMode === 'hashtag' ? hashedTagsFormatted : tagsFormatted;

  const phoneticVariants = useMemo(
    () => getPhoneticSearchVariants(config.surahNumber, reciterInfo?.name, lang),
    [config.surahNumber, reciterInfo?.name, lang]
  );

  const hashtagsList = useMemo(
    () =>
      generateYouTubeHashtags(
        config,
        reciterInfo,
        {
          language: lang,
          videoFormatMode: seoOptions.videoFormatMode,
          salatPrayerType: seoOptions.salatPrayerType,
          salatImamTitle: seoOptions.salatImamTitle,
        },
        customTimestamp
      ),
    [config, reciterInfo, lang, seoOptions.videoFormatMode, seoOptions.salatPrayerType, seoOptions.salatImamTitle, customTimestamp]
  );

  // 5. Health Score, Pinned Comment, Subtitles, Localized Pack
  const healthReport = useMemo(
    () =>
      evaluateYouTubeSeoHealth({
        title: activeTitle,
        description: displayedDescription,
        timestamps,
        tags: activeTags,
        hashtags: hashtagsList,
        formatMode: resolvedFormat,
        language: lang,
        surahNumber: config.surahNumber,
        reciterName: reciterInfo?.name,
        passageMeta,
        totalDurationSeconds,
      }),
    [
      activeTitle,
      displayedDescription,
      timestamps,
      activeTags,
      hashtagsList,
      resolvedFormat,
      lang,
      config.surahNumber,
      reciterInfo?.name,
      passageMeta,
      totalDurationSeconds,
    ]
  );

  const pinnedComment = useMemo(
    () =>
      generatePinnedComment(
        config,
        ayahs,
        reciterInfo,
        {
          language: lang,
          digitFormat: seoOptions.digitFormat,
          videoFormatMode: seoOptions.videoFormatMode,
          channelProfile: channelSeoProfile,
        },
        customTimestamp
      ),
    [config, ayahs, reciterInfo, lang, seoOptions.digitFormat, seoOptions.videoFormatMode, channelSeoProfile, customTimestamp]
  );

  const subtitleExport = useMemo(
    () =>
      generateSubtitlesFromTimeline(config, ayahs, {
        format: subFormat,
        track: subTrack,
        includeAyahNumber: subIncludeAyahNum,
        includePreamble: subIncludePreamble,
      }),
    [config, ayahs, subFormat, subTrack, subIncludeAyahNum, subIncludePreamble]
  );

  const localizedPack = useMemo(
    () => generateLocalizedSeoPack(config, ayahs, reciterInfo, effectiveOptions, customTimestamp),
    [config, ayahs, reciterInfo, effectiveOptions, customTimestamp]
  );

  // Clipboard helper
  const handleCopy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2200);
    } catch (err) {
      console.error('Failed to copy text:', err);
    }
  };

  // Save single text file (Electron dialog or browser download fallback)
  const saveTextDocument = async (
    content: string,
    fileName: string,
    filters: Array<{ name: string; extensions: string[] }>
  ) => {
    const api = window.electronAPI;
    if (api?.saveTextFile) {
      const savedPath = await api.saveTextFile(content, fileName, filters);
      if (savedPath) {
        setBundleBanner({ message: `Saved ${fileName}`, folderPath: savedPath });
        setTimeout(() => setBundleBanner(null), 5000);
      }
      return;
    }
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const objUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = objUrl;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(objUrl), 1500);
  };

  const handleDownloadTxt = () => {
    const fullText = formatFullYouTubeKitText(
      config,
      ayahs,
      reciterInfo,
      activeTitle,
      effectiveOptions,
      customTimestamp,
      {
        customDescription: seoCustomDescription,
        customTags: seoCustomTags,
        altTitles: seoAltTitles,
        pinnedComment,
        includeLocalizedPack: true,
      }
    );
    const surahSuffix =
      isSalat && salatMeta
        ? `Salat_${salatMeta.prayerType}`
        : `Surah_${config.surahNumber}_${(surahMeta?.nameTransliterated || 'Quran').replace(/[^a-zA-Z0-9_-]/g, '_')}`;
    saveTextDocument(fullText, `YouTube_Kit_${surahSuffix}.txt`, [{ name: 'Text Files', extensions: ['txt'] }]);
  };

  const handleExportBundle = async () => {
    try {
      const store = useStudioStore.getState();
      const { exportUnifiedPublishBundle } = await import('../../utils/export-publish-bundle');
      const res = await exportUnifiedPublishBundle({
        activeSlot: store.activeThumbnailVariantSlot,
        activeConfig: store.thumbnailConfig,
        variants: store.thumbnailVariants,
        videoConfig: config,
        reciterInfo,
        customTimestamp,
        ayahs,
        resolution: store.thumbnailExportResolution || '1080p',
        seoTitle: activeTitle,
        seoAltTitles,
        seoCustomDescription,
        seoCustomTags,
        seoChapterLabelOverrides,
        seoOptions,
        channelSeoProfile,
      });
      if (res) {
        setBundleBanner({
          message: `Exported ${res.filesWritten.length} files (${res.variantCount} thumbnail variant${res.variantCount === 1 ? '' : 's'} + SEO + SRT)`,
          folderPath: res.folderPath,
        });
        setTimeout(() => setBundleBanner(null), 6000);
      }
    } catch (err: any) {
      console.error('Failed to export unified publish bundle:', err);
      setBundleBanner({
        message: `Bundle export failed: ${err?.message || 'Unknown error'}`,
      });
      setTimeout(() => setBundleBanner(null), 6000);
    }
  };

  // Interactive Tags helpers
  const handleAddTag = (raw: string) => {
    const clean = raw.trim();
    if (!clean) return;
    if (activeTags.some((t) => t.toLowerCase() === clean.toLowerCase())) {
      setTagInput('');
      return;
    }
    const next = [...activeTags, clean];
    setSeoCustomTags(next);
    setTagInput('');
  };

  const handleRemoveTag = (idx: number) => {
    setSeoCustomTags(activeTags.filter((_, i) => i !== idx));
  };

  const toggleVariantTag = (variant: string) => {
    const exists = activeTags.some((t) => t.toLowerCase() === variant.toLowerCase());
    if (exists) {
      setSeoCustomTags(activeTags.filter((t) => t.toLowerCase() !== variant.toLowerCase()));
    } else {
      setSeoCustomTags([...activeTags, variant]);
    }
  };

  // A/B/C title helpers
  const toggleAbTitle = (candidate: string) => {
    if (seoAltTitles.includes(candidate)) {
      setSeoAltTitles(seoAltTitles.filter((t) => t !== candidate));
    } else if (seoAltTitles.length < 3) {
      setSeoAltTitles([...seoAltTitles, candidate]);
    } else {
      setSeoAltTitles([...seoAltTitles.slice(0, 2), candidate]);
    }
  };

  // Localized display summary
  const surahDisplayName =
    isSalat && salatMeta
      ? isBn
        ? `${salatMeta.prayerNameBn} (${salatMeta.combinedSurahsBn})`
        : isAr
        ? `${salatMeta.prayerNameAr} (${salatMeta.combinedSurahsAr})`
        : `${salatMeta.prayerNameEn} (${salatMeta.combinedSurahsEn})`
      : isBn
      ? `সূরা ${getSurahNameLocalized(config.surahNumber, 'bn')}`
      : isAr
      ? `سورة ${surahMeta?.nameArabic || config.surahNumber}`
      : `Surah ${surahMeta?.nameTransliterated || config.surahNumber}`;

  const reciterDisplayName = getResolvedReciterDisplayName(reciterInfo, lang);
  const titleCutoff = resolvedFormat === 'shorts' ? 48 : 65;
  const activeTitleLen = activeTitle.trim().length;

  return (
    <div className="space-y-3.5 pb-8 select-none">
      {/* 1. Top Command Banner */}
      <div className="p-3.5 rounded-2xl bg-gradient-to-r from-red-600/15 via-red-500/5 to-transparent border border-red-500/30">
        <div className="flex items-start justify-between gap-2 mb-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-red-600 flex items-center justify-center text-white shadow-sm shadow-red-500/30 flex-shrink-0">
              <Youtube className="w-4 h-4 fill-white stroke-none" />
            </div>
            <div className="min-w-0">
              <h3 className="text-xs font-bold text-white uppercase tracking-wider truncate">
                {isBn ? 'ইউটিউব এসইও ও পাবলিশিং স্টুডিও' : isAr ? 'استوديو السيو والنشر على يوتيوب' : 'YouTube SEO & Publish Studio'}
              </h3>
              <p className="text-[10px] text-gray-400 truncate">
                {resolvedFormat === 'shorts'
                  ? 'Shorts Mode (9:16) • Offline Quranic SEO Engine'
                  : 'Long-Form Mode (16:9) • Chapters, Captions & Trilingual Pack'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 flex-shrink-0">
            <button
              type="button"
              onClick={() =>
                handleCopy(
                  `${activeTitle}\n\n${displayedDescription}\n\n${hashedTagsFormatted}`,
                  'quick-full-copy'
                )
              }
              className={`flex items-center gap-1 px-2 py-1 rounded-lg border text-[10px] font-semibold transition active:scale-95 ${
                copiedKey === 'quick-full-copy'
                  ? 'bg-emerald-500 text-black border-emerald-400 font-bold'
                  : 'bg-gray-900 hover:bg-gray-800 border-gray-750 text-gray-200'
              }`}
              title="Copy Title + Description + #Hashtags together (great for Shorts & mobile upload)"
            >
              {copiedKey === 'quick-full-copy' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3 text-emerald-400" />}
              <span>{copiedKey === 'quick-full-copy' ? 'Copied' : 'All'}</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadTxt}
              className="flex items-center gap-1 px-2 py-1 rounded-lg bg-gray-900 hover:bg-gray-800 border border-gray-750 text-gray-200 text-[10px] font-semibold transition active:scale-95"
              title="Download complete SEO Kit as .txt"
            >
              <Download className="w-3 h-3 text-amber-400" />
              <span>.txt</span>
            </button>
            <button
              type="button"
              onClick={handleExportBundle}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-600 hover:bg-red-500 text-white text-[10px] font-bold shadow-sm transition active:scale-95"
              title="Export full folder bundle (SEO Kit + JSON + Arabic & Translation .srt captions)"
            >
              <FolderOpen className="w-3 h-3" />
              <span>Bundle</span>
            </button>
          </div>
        </div>

        {/* Context & Passage Badges */}
        <div className="flex items-center gap-1.5 text-[10px] text-gray-300 pt-2 border-t border-red-500/20 flex-wrap">
          <span className="text-red-300 font-bold">{surahDisplayName}</span>
          <span className="text-gray-600">•</span>
          <span className="truncate max-w-[160px]">{reciterDisplayName}</span>
          <span className="text-gray-600">•</span>
          <span className="font-mono text-gray-400">{timestamps.length} ch</span>
          <span className="text-gray-600">•</span>
          <span className={`font-mono ${tagsFormatted.length > 500 ? 'text-rose-400' : 'text-gray-400'}`}>
            {tagsFormatted.length}/500
          </span>
          {passageMeta && (
            <span className="px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-500/40 text-amber-300 font-semibold">
              ✨ {passageMeta.name[lang]}
            </span>
          )}
        </div>

        {bundleBanner && (
          <div className="mt-2 px-2.5 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-[11px] flex items-center justify-between gap-2">
            <span className="truncate">{bundleBanner.message}</span>
            {bundleBanner.folderPath && (
              <button
                type="button"
                onClick={() => window.electronAPI?.showInFolder?.(bundleBanner.folderPath!)}
                className="underline font-semibold flex-shrink-0 hover:text-emerald-200"
              >
                Open
              </button>
            )}
          </div>
        )}
      </div>

      {/* 2. Salat Jama'ah Config Card (when manifest active) */}
      {isSalat && salatMeta && (
        <div className="p-3 rounded-2xl bg-gradient-to-r from-indigo-950/80 via-indigo-900/40 to-transparent border border-indigo-500/40 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-white uppercase tracking-wider">
              🕌 {isBn ? 'জামাত সালাত এসইও সক্রিয়' : "Salat Jama'ah Prayer SEO"}
            </span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/40">
              {salatMeta.surahs.length} Segments • {salatMeta.rakahsTextEn}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <select
              value={seoOptions.salatPrayerType || 'taraweeh'}
              onChange={(e) => updateSeoOptions({ salatPrayerType: e.target.value as SalatPrayerType })}
              className="bg-gray-900 border border-indigo-700/60 rounded-lg px-2 py-1 text-[11px] text-white"
            >
              <option value="taraweeh">🌙 Taraweeh</option>
              <option value="tahajjud">⭐ Tahajjud</option>
              <option value="salat-jamaah">🕌 Jama'ah</option>
              <option value="jumuah">🤲 Jumu'ah</option>
              <option value="general-salat">🕋 General</option>
            </select>
            <select
              value={seoOptions.salatChapterMode || 'segments'}
              onChange={(e) => updateSeoOptions({ salatChapterMode: e.target.value as SalatChapterMode })}
              className="bg-gray-900 border border-indigo-700/60 rounded-lg px-2 py-1 text-[11px] text-white"
            >
              <option value="segments">Clean Segments</option>
              <option value="verses">Per Verse</option>
            </select>
            <select
              value={seoOptions.salatImamTitle || 'imam-qari'}
              onChange={(e) => updateSeoOptions({ salatImamTitle: e.target.value as SalatImamTitle })}
              className="bg-gray-900 border border-indigo-700/60 rounded-lg px-2 py-1 text-[11px] text-white"
            >
              <option value="imam-qari">Imam & Qari</option>
              <option value="imam">Imam</option>
              <option value="qari">Qari</option>
            </select>
          </div>
        </div>
      )}

      {/* 3. Language, Format & Style Controls */}
      <div className="p-3 rounded-2xl bg-gray-950 border border-gray-800 space-y-2.5">
        {/* Target Islamic Practice / Occasion Quick Switcher */}
        {!isSalat && (() => {
          const activePractice = getIslamicPracticeById(config.islamicPracticeId);
          return (
            <div className="pb-2.5 border-b border-gray-800/80 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-gray-200 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  Target Islamic Practice
                </span>
                {activePractice && (
                  <span
                    className={`text-[9px] px-1.5 py-0.5 rounded-full border font-semibold ${
                      AUTHENTICITY_GRADE_META[activePractice.authenticity].className
                    }`}
                  >
                    {AUTHENTICITY_GRADE_META[activePractice.authenticity].shortLabel}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5">
                <select
                  value={config.islamicPracticeId || ''}
                  onChange={(e) => {
                    const val = e.target.value;
                    applyIslamicPractice(val || undefined, {
                      loadSurah: false,
                      applyLook: false,
                      syncThumbnail: false,
                    });
                  }}
                  className="flex-1 min-w-0 bg-gray-900 border border-gray-800 rounded-lg px-2.5 py-1.5 text-[11px] text-gray-100 focus:outline-none focus:border-amber-500/60 cursor-pointer"
                >
                  <option value="">None (Standard Surah SEO)</option>
                  {ISLAMIC_PRACTICE_PRESETS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name[lang]} [{AUTHENTICITY_GRADE_META[p.authenticity].shortLabel}]
                    </option>
                  ))}
                </select>
                {activePractice && (
                  <button
                    type="button"
                    onClick={() => applyIslamicPractice(undefined)}
                    className="px-2 py-1.5 rounded-lg bg-gray-900 hover:bg-gray-800 border border-gray-800 text-[10px] text-gray-300 shrink-0"
                  >
                    Clear
                  </button>
                )}
              </div>
              {activePractice && activePractice.surah !== config.surahNumber && (
                <div className="flex items-center justify-between gap-2 px-2 py-1 rounded-lg bg-amber-500/10 border border-amber-500/25 text-[10px] text-amber-200">
                  <span className="truncate">
                    Current video is Surah {config.surahNumber}. Switch only if you want S{activePractice.surah}:{activePractice.fromAyah}–{activePractice.toAyah}.
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      applyIslamicPractice(activePractice.id, {
                        loadSurah: true,
                        applyLook: false,
                        syncThumbnail: false,
                      })
                    }
                    className="px-1.5 py-0.5 rounded bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 font-semibold shrink-0"
                  >
                    Load S{activePractice.surah}
                  </button>
                </div>
              )}
              {activePractice && (
                <p className="text-[10px] text-gray-400 leading-snug">
                  {activePractice.authenticity === 'popular-no-specific-hadith'
                    ? activePractice.authenticityNote[lang]
                    : `${activePractice.timing[lang]}${
                        activePractice.hadithRef?.[lang] ? ` • ${activePractice.hadithRef[lang]}` : ''
                      }`}
                </p>
              )}
            </div>
          );
        })()}

        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Languages className="w-3.5 h-3.5 text-amber-400" />
            <span className="text-[11px] font-bold text-gray-200">Language</span>
          </div>
          <div className="flex items-center bg-gray-900 p-0.5 rounded-lg border border-gray-800 text-[11px]">
            {[
              { id: 'bn' as SeoLanguage, label: 'বাংলা', defaultDigits: 'bengali' as const },
              { id: 'en' as SeoLanguage, label: 'English', defaultDigits: 'english' as const },
              { id: 'ar' as SeoLanguage, label: 'العربية', defaultDigits: 'arabic' as const },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => updateSeoOptions({ language: item.id, digitFormat: item.defaultDigits })}
                className={`px-2.5 py-1 rounded-md font-semibold transition ${
                  lang === item.id ? 'bg-amber-500 text-gray-950 shadow-sm' : 'text-gray-400 hover:text-gray-200'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 pt-2 border-t border-gray-800/80 flex-wrap text-[11px]">
          <div className="flex items-center bg-gray-900 rounded-lg p-0.5 border border-gray-800">
            {[
              { id: 'clean' as const, label: isBn ? 'সাধারণ' : isAr ? 'مختصر' : 'Clean' },
              { id: 'detailed' as const, label: isBn ? 'বিস্তারিত' : isAr ? 'مفصّل' : 'Detailed' },
              { id: 'template' as const, label: isBn ? 'টেমপ্লেট' : isAr ? 'قالب' : 'Template' },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  if (m.id === 'clean') {
                    updateSeoOptions({
                      mode: 'clean',
                      includeHook: false,
                      includeVirtues: false,
                      includeCallToAction: false,
                    });
                  } else if (m.id === 'detailed') {
                    updateSeoOptions({
                      mode: 'detailed',
                      includeHook: true,
                      includeVirtues: true,
                      includeCallToAction: true,
                    });
                  } else {
                    updateSeoOptions({ mode: 'template' });
                  }
                }}
                className={`px-2.5 py-1 rounded font-semibold transition ${
                  seoOptions.mode === m.id
                    ? m.id === 'clean'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-red-600 text-white'
                    : 'text-gray-400 hover:text-gray-200'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <select
              value={seoOptions.videoFormatMode || 'auto'}
              onChange={(e) => updateSeoOptions({ videoFormatMode: e.target.value as VideoFormatMode })}
              className="bg-gray-900 border border-gray-800 rounded-md px-2 py-1 text-[10px] text-gray-200 font-medium"
              title="Video Format Mode"
            >
              <option value="auto">
                Auto ({config.aspectRatio === '9:16' ? 'Shorts 9:16' : 'Long 16:9'})
              </option>
              <option value="long-form">Force Long-Form</option>
              <option value="shorts">Force Shorts</option>
            </select>

            {lang !== 'en' && (
              <button
                type="button"
                onClick={() =>
                  updateSeoOptions({
                    digitFormat:
                      seoOptions.digitFormat === 'english'
                        ? lang === 'ar'
                          ? 'arabic'
                          : 'bengali'
                        : 'english',
                  })
                }
                className="px-2 py-1 rounded bg-gray-900 border border-gray-800 text-amber-300 font-mono text-[10px]"
                title="Toggle localized vs Western digits"
              >
                {seoOptions.digitFormat === 'english' ? '1,2,3' : lang === 'ar' ? '١,٢,٣' : '১,২,৩'}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 4. Collapsible Live SEO Health Score Bar */}
      <div className="rounded-xl bg-gray-950 border border-gray-800 overflow-hidden">
        <button
          type="button"
          onClick={() => setHealthExpanded((v) => !v)}
          className="w-full px-3 py-2 flex items-center justify-between text-left hover:bg-gray-900/50 transition"
        >
          <div className="flex items-center gap-2">
            <span
              className={`px-2 py-0.5 rounded-md text-[11px] font-extrabold font-mono border ${
                healthReport.score >= 85
                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                  : healthReport.score >= 65
                  ? 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                  : 'bg-rose-500/15 text-rose-300 border-rose-500/40'
              }`}
            >
              SEO {healthReport.score}/100
            </span>
            <span className="text-[11px] font-semibold text-gray-200">{healthReport.grade}</span>
            {!chapterCompliance.isCompliant && resolvedFormat === 'long-form' && (
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
                {chapterCompliance.shortChapters.length > 0 ? 'Chapters <10s' : 'Fix Chapters'}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5 text-[10px] text-gray-400">
            <span>Details</span>
            {healthExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </div>
        </button>

        {healthExpanded && (
          <div className="px-3 pb-3 pt-1 border-t border-gray-800/80 space-y-2 text-[11px]">
            <div className="grid grid-cols-1 gap-1.5">
              {healthReport.checks.map((chk) => (
                <div key={chk.id} className="flex items-start gap-2">
                  {chk.status === 'pass' ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 mt-0.5 flex-shrink-0" />
                  ) : chk.status === 'warn' ? (
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-400 mt-0.5 flex-shrink-0" />
                  ) : (
                    <XCircle className="w-3.5 h-3.5 text-rose-400 mt-0.5 flex-shrink-0" />
                  )}
                  <div>
                    <span className="font-semibold text-gray-200">{chk.label}: </span>
                    <span className="text-gray-400">{chk.detail}</span>
                  </div>
                </div>
              ))}
            </div>
            {(seoTitleManuallyEdited ||
              seoCustomDescription !== null ||
              seoCustomTags !== null ||
              Object.keys(seoChapterLabelOverrides).length > 0) && (
              <button
                type="button"
                onClick={resetSeoManualEdits}
                className="flex items-center gap-1 text-[10px] text-amber-400 hover:underline pt-1"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset all manual SEO overrides back to Auto</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* 5. Sub-Section Navigation (3x2 grid for clean zero-squish layout) */}
      <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-gray-950 border border-gray-800 text-[11px] font-medium">
        {[
          { id: 'description' as SeoSubTab, label: isBn ? 'ডেসক্রিপশন' : isAr ? 'الوصف' : 'Description', icon: FileText },
          { id: 'timestamps' as SeoSubTab, label: isBn ? 'টাইমলাইন' : isAr ? 'الفصول' : 'Chapters', icon: Clock },
          { id: 'titles' as SeoSubTab, label: isBn ? 'টাইটেল A/B' : isAr ? 'العناوين' : 'Titles (A/B)', icon: Type },
          { id: 'tags' as SeoSubTab, label: isBn ? 'ট্যাগ ও #' : isAr ? 'الوسوم' : 'Tags & #', icon: Tag },
          { id: 'captions' as SeoSubTab, label: isBn ? 'সাবটাইটেল/অনুবাদ' : isAr ? 'الترجمة' : 'SRT & Localize', icon: Subtitles },
          { id: 'profile' as SeoSubTab, label: isBn ? 'চ্যানেল প্রোফাইল' : isAr ? 'القناة' : 'Channel Profile', icon: UserCheck },
        ].map((item) => {
          const Icon = item.icon;
          const isActive = activeSubTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveSubTab(item.id)}
              className={`flex items-center justify-center gap-1.5 py-1.5 px-1 rounded-lg transition ${
                isActive ? 'bg-red-600 text-white font-bold shadow-sm' : 'text-gray-400 hover:text-white hover:bg-gray-900'
              }`}
            >
              <Icon className="w-3 h-3 flex-shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* ========================================================= */}
      {/* 1. DESCRIPTION + PINNED COMMENT                           */}
      {/* ========================================================= */}
      {activeSubTab === 'description' && (
        <div className="space-y-3">
          {seoOptions.mode === 'detailed' && (
            <div className="p-3 rounded-xl bg-gray-950/80 border border-gray-800 space-y-2">
              <span className="text-[11px] font-semibold text-gray-300 block">
                {isBn ? 'ডেসক্রিপশন সেকশন:' : isAr ? 'أقسام الوصف:' : 'Modular Sections:'}
              </span>
              <div className="grid grid-cols-2 gap-1.5 text-[11px] text-gray-300">
                {[
                  { key: 'includeHook', label: isBn ? 'সূচনা / ইন্ট্রো' : isAr ? 'مقدمة موجزة' : 'Intro Summary' },
                  { key: 'includeVirtues', label: isBn ? 'ফজিলত / বিষয়বস্তু' : isAr ? 'الفضائل والمحاور' : 'Virtue / Surah Theme' },
                  { key: 'includeTimestamps', label: isBn ? 'ভিডিও টাইমলাইন' : isAr ? 'فصول الفيديو' : 'Video Chapters' },
                  { key: 'includeSurahMeta', label: isBn ? 'সূরার পরিচিতি' : isAr ? 'بطاقة السورة' : 'Surah Facts' },
                  { key: 'includeReciterCredits', label: isBn ? 'ক্বারী ও অনুবাদক' : isAr ? 'القارئ والترجمة' : 'Reciter & Credits' },
                  { key: 'includeCallToAction', label: isBn ? 'শেয়ার বার্তা' : isAr ? 'تذكير بالنشر' : 'Sharing Reminder' },
                  { key: 'includeHashtags', label: isBn ? 'হ্যাশট্যাগ' : isAr ? 'الوسوم (#)' : 'Hashtags' },
                  { key: 'includeChannelFooter', label: isBn ? 'চ্যানেল ফুটার' : isAr ? 'تذييل القناة' : 'Channel Footer' },
                ].map((opt) => (
                  <label key={opt.key} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean((seoOptions as any)[opt.key])}
                      onChange={(e) => updateSeoOptions({ [opt.key]: e.target.checked })}
                      className="w-3.5 h-3.5 accent-red-600 rounded"
                    />
                    <span className="truncate">{opt.label}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {seoOptions.mode === 'template' && (
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-[11px] space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-amber-300">Custom Template Mode Active</span>
                <button
                  type="button"
                  onClick={() => setActiveSubTab('profile')}
                  className="text-amber-200 underline text-[10px]"
                >
                  Edit Template
                </button>
              </div>
              <p className="text-gray-300 text-[10px]">
                Rendering from your saved Channel Profile template with dynamic Surah/Reciter tokens.
              </p>
            </div>
          )}

          {/* Above-the-fold Search Snippet Preview */}
          <div className="p-2.5 rounded-xl bg-gray-900/60 border border-gray-800 space-y-1">
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">
              Search Snippet Preview (First ~150 Chars Before "...more")
            </span>
            <p className="text-[11px] text-gray-200 leading-relaxed" dir={isAr ? 'rtl' : 'ltr'}>
              {healthReport.aboveTheFoldPreview || '—'}
            </p>
          </div>

          {/* Description Editor */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-gray-200">
                  {isBn ? 'ইউটিউব ডেসক্রিপশন:' : isAr ? 'وصف الفيديو:' : 'Description:'}
                </span>
                <span className="text-[10px] font-mono text-gray-400">
                  {displayedDescription.length}/5000
                </span>
                {seoCustomDescription !== null && (
                  <button
                    type="button"
                    onClick={() => setSeoCustomDescription(null)}
                    className="flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 hover:bg-amber-500/25"
                    title="Discard manual edits and return to auto-generated description"
                  >
                    <RotateCcw className="w-2.5 h-2.5" />
                    <span>Reset Auto</span>
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => handleCopy(displayedDescription, 'desc')}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition active:scale-95 ${
                  copiedKey === 'desc' ? 'bg-emerald-500 text-black font-bold' : 'bg-red-600 hover:bg-red-500 text-white'
                }`}
              >
                {copiedKey === 'desc' ? <Check className="w-3 h-3 stroke-[3]" /> : <Copy className="w-3 h-3" />}
                <span>{copiedKey === 'desc' ? 'Copied' : 'Copy'}</span>
              </button>
            </div>

            <textarea
              dir={isAr ? 'rtl' : 'ltr'}
              value={displayedDescription}
              onChange={(e) => setSeoCustomDescription(e.target.value)}
              rows={12}
              className="w-full bg-gray-950 border border-gray-800 rounded-xl p-3 text-xs text-gray-200 font-mono leading-relaxed focus:ring-1 focus:ring-red-500 focus:outline-none resize-y"
            />
          </div>

          {/* Pinned Comment Box */}
          <div className="p-3 rounded-xl bg-gray-950 border border-gray-800 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-300">
                <MessageSquareQuote className="w-3.5 h-3.5" />
                <span>{isBn ? 'পিন্ড কমেন্ট (Pinned Comment)' : isAr ? 'التعليق المثبت المقترح' : 'Suggested Pinned Comment'}</span>
              </div>
              <button
                type="button"
                onClick={() => handleCopy(pinnedComment, 'pinned-comment')}
                className={`flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold transition ${
                  copiedKey === 'pinned-comment'
                    ? 'bg-emerald-500 text-black font-bold'
                    : 'bg-gray-900 hover:bg-gray-800 text-gray-300 border border-gray-750'
                }`}
              >
                {copiedKey === 'pinned-comment' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                <span>{copiedKey === 'pinned-comment' ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <p
              dir={isAr ? 'rtl' : 'ltr'}
              className="text-[11px] text-gray-300 whitespace-pre-line leading-relaxed bg-gray-900/50 p-2.5 rounded-lg border border-gray-800/80"
            >
              {pinnedComment}
            </p>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 2. SMART CHAPTERS & COMPLIANCE VALIDATOR                  */}
      {/* ========================================================= */}
      {activeSubTab === 'timestamps' && (
        <div className="space-y-3">
          {/* Compliance Status Banner */}
          <div
            className={`p-2.5 rounded-xl border text-[11px] flex items-center justify-between gap-2 ${
              chapterCompliance.isCompliant
                ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200'
                : 'bg-amber-950/40 border-amber-500/40 text-amber-200'
            }`}
          >
            <div className="flex items-start gap-2 min-w-0">
              {chapterCompliance.isCompliant ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
              )}
              <div>
                <div className="font-bold">
                  {chapterCompliance.isCompliant
                    ? 'YouTube Chapters Compliant'
                    : 'YouTube Chapter Warning'}
                </div>
                <div className="text-[10px] opacity-85">
                  {chapterCompliance.isCompliant
                    ? `${timestamps.length} chapters starting at 00:00, all ≥ 10s.`
                    : chapterCompliance.issues[0]}
                </div>
              </div>
            </div>
            {!chapterCompliance.isCompliant && (seoOptions.chapterGroupingMode || 'every-ayah') !== 'auto-safe' && (
              <button
                type="button"
                onClick={() => updateSeoOptions({ chapterGroupingMode: 'auto-safe' })}
                className="px-2 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-bold text-[10px] flex-shrink-0 transition"
              >
                Auto-Group ≥10s
              </button>
            )}
          </div>

          {/* Grouping Mode & Format Controls */}
          <div className="space-y-2">
            <div className="flex flex-wrap gap-1 bg-gray-950 p-1 rounded-lg border border-gray-800 text-[10px]">
              {[
                { id: 'auto-safe' as ChapterGroupingMode, label: 'Auto-Safe (≥10s)' },
                { id: 'every-ayah' as ChapterGroupingMode, label: 'Every Ayah' },
                { id: 'every-5' as ChapterGroupingMode, label: 'Every 5' },
                { id: 'every-10' as ChapterGroupingMode, label: 'Every 10' },
                ...(isSalat ? [{ id: 'salat-segments' as ChapterGroupingMode, label: 'Salat Segments' }] : []),
              ].map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => updateSeoOptions({ chapterGroupingMode: g.id })}
                  className={`px-2 py-1 rounded transition font-semibold ${
                    (seoOptions.chapterGroupingMode || (isSalat ? 'salat-segments' : 'every-ayah')) === g.id
                      ? 'bg-red-600 text-white'
                      : 'text-gray-400 hover:text-white'
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1 bg-gray-950 p-1 rounded-lg border border-gray-800 text-[10px]">
                {[
                  { id: 'compact', label: 'Compact' },
                  { id: 'with-arabic', label: '+ Arabic' },
                  { id: 'with-translation', label: '+ Translation' },
                ].map((fmt) => (
                  <button
                    key={fmt.id}
                    type="button"
                    onClick={() => updateSeoOptions({ timestampFormat: fmt.id as any })}
                    className={`px-2 py-0.5 rounded transition ${
                      seoOptions.timestampFormat === fmt.id
                        ? 'bg-amber-500 text-black font-bold'
                        : 'text-gray-400 hover:text-white'
                    }`}
                  >
                    {fmt.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => handleCopy(timestampsFormatted, 'timestamps')}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition ${
                  copiedKey === 'timestamps' ? 'bg-emerald-500 text-black font-bold' : 'bg-red-600 hover:bg-red-500 text-white'
                }`}
              >
                {copiedKey === 'timestamps' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                <span>{copiedKey === 'timestamps' ? 'Copied' : 'Copy Chapters'}</span>
              </button>
            </div>
          </div>

          <div className="max-h-[380px] overflow-y-auto space-y-1.5 pr-1">
            {timestamps.map((item, idx) => {
              const isShort = chapterCompliance.shortChapters.some((s) => s.index === idx);
              const isEditing = editingChapterIdx === idx;
              return (
                <div
                  key={idx}
                  className={`flex items-center justify-between p-2 rounded-xl bg-gray-950 border transition ${
                    isShort ? 'border-amber-500/50' : 'border-gray-800 hover:border-gray-700'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => setCurrentFrame(item.frame)}
                      className="font-mono font-bold text-[11px] px-2 py-0.5 rounded bg-red-600/20 hover:bg-red-600 text-red-300 hover:text-white border border-red-500/30 flex-shrink-0 flex items-center gap-1 transition"
                      title="Jump video player to this timestamp"
                    >
                      <Play className="w-2.5 h-2.5 fill-current" />
                      <span>{item.timeFormatted}</span>
                    </button>

                    <div className="min-w-0 flex-1">
                      {isEditing ? (
                        <input
                          autoFocus
                          value={editingChapterValue}
                          onChange={(e) => setEditingChapterValue(e.target.value)}
                          onBlur={() => {
                            setSeoChapterLabelOverride(idx, editingChapterValue);
                            setEditingChapterIdx(null);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              setSeoChapterLabelOverride(idx, editingChapterValue);
                              setEditingChapterIdx(null);
                            } else if (e.key === 'Escape') {
                              setEditingChapterIdx(null);
                            }
                          }}
                          className="w-full bg-gray-900 border border-amber-500 rounded px-2 py-0.5 text-xs text-white focus:outline-none"
                        />
                      ) : (
                        <div className="flex items-center gap-1.5">
                          <span
                            dir={isAr ? 'rtl' : 'ltr'}
                            onClick={() => {
                              setEditingChapterIdx(idx);
                              setEditingChapterValue(item.label);
                            }}
                            className="text-xs font-semibold text-white truncate cursor-text hover:text-amber-300"
                            title="Click to rename this chapter"
                          >
                            {item.label}
                          </span>
                          {isShort && (
                            <span className="text-[9px] font-mono px-1 rounded bg-amber-500/20 text-amber-300">
                              &lt;10s
                            </span>
                          )}
                        </div>
                      )}
                      {item.arabicSnippet && (
                        <span className="text-[10px] text-gray-400 font-amiri block truncate">
                          {item.arabicSnippet}
                        </span>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setEditingChapterIdx(idx);
                      setEditingChapterValue(item.label);
                    }}
                    className="p-1 text-gray-500 hover:text-amber-300 flex-shrink-0"
                    title="Rename chapter"
                  >
                    <Edit3 className="w-3 h-3" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 3. TITLES & A/B/C TEST PACK                               */}
      {/* ========================================================= */}
      {activeSubTab === 'titles' && (
        <div className="space-y-3.5">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <label className="text-xs font-semibold text-gray-200">
                  {isBn ? 'সক্রিয় টাইটেল:' : isAr ? 'العنوان النشط:' : 'Active Video Title:'}
                </label>
                <span
                  className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded ${
                    activeTitleLen <= titleCutoff
                      ? 'bg-emerald-500/15 text-emerald-300'
                      : activeTitleLen <= 100
                      ? 'bg-amber-500/15 text-amber-300'
                      : 'bg-rose-500/15 text-rose-300'
                  }`}
                >
                  {activeTitleLen}/100
                </span>
                {seoTitleManuallyEdited && (
                  <button
                    type="button"
                    onClick={() => {
                      setSeoTitle(autoPrimaryTitle, false);
                      resetSeoManualEdits();
                    }}
                    className="text-[10px] text-amber-400 hover:underline flex items-center gap-0.5"
                  >
                    <RotateCcw className="w-2.5 h-2.5" />
                    <span>Auto</span>
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => handleCopy(activeTitle, 'active-title')}
                className={`flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded ${
                  copiedKey === 'active-title' ? 'text-emerald-400' : 'text-red-400 hover:text-red-300'
                }`}
              >
                {copiedKey === 'active-title' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                <span>{copiedKey === 'active-title' ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <textarea
              dir={isAr ? 'rtl' : 'ltr'}
              value={activeTitle}
              onChange={(e) => setSeoTitle(e.target.value, true)}
              rows={2}
              className="w-full bg-gray-950 border border-gray-800 rounded-xl p-2.5 text-xs text-white font-bold focus:ring-1 focus:ring-red-500 focus:outline-none"
            />
            <div className="p-2 rounded-lg bg-gray-900/60 border border-gray-800/80 text-[10px]">
              <span className="text-gray-400 uppercase font-bold">Mobile Feed Cutoff ({titleCutoff} chars): </span>
              <span className="text-gray-200 font-semibold" dir={isAr ? 'rtl' : 'ltr'}>
                {healthReport.mobileTitlePreview}
              </span>
            </div>
          </div>

          {/* A/B/C Test Pack */}
          <div className="p-3 rounded-xl bg-gray-950 border border-gray-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>YouTube Test & Compare (A/B/C Title Pack)</span>
              </span>
              <button
                type="button"
                onClick={() =>
                  handleCopy(
                    seoAltTitles.map((t, i) => `${String.fromCharCode(65 + i)}) ${t}`).join('\n'),
                    'ab-pack'
                  )
                }
                className="text-[10px] px-2 py-0.5 rounded bg-gray-900 border border-gray-750 text-gray-200 hover:text-white"
              >
                {copiedKey === 'ab-pack' ? '✓ Copied All' : 'Copy A/B/C'}
              </button>
            </div>
            <div className="space-y-1.5">
              {seoAltTitles.map((t, idx) => (
                <div key={idx} className="flex items-center gap-2 bg-gray-900/70 px-2.5 py-1.5 rounded-lg border border-gray-800">
                  <span className="font-mono font-bold text-[10px] text-amber-400">
                    {String.fromCharCode(65 + idx)}
                  </span>
                  <span dir={isAr ? 'rtl' : 'ltr'} className="text-[11px] text-gray-200 flex-1 truncate">
                    {t}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSeoTitle(t, true)}
                    className="text-[10px] text-emerald-400 hover:underline flex-shrink-0"
                  >
                    Use
                  </button>
                  <button
                    type="button"
                    onClick={() => setSeoAltTitles(seoAltTitles.filter((_, i) => i !== idx))}
                    className="text-gray-500 hover:text-rose-400"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Curated Formulas */}
          <div className="space-y-2">
            <span className="text-xs font-semibold text-gray-300 block">
              {isBn ? 'প্রস্তাবিত মানসম্মত টাইটেল:' : isAr ? 'صيغ العناوين المقترحة:' : 'Curated Title Formulas:'}
            </span>
            <div className="space-y-2">
              {titleOptions.map((opt) => {
                const inAb = seoAltTitles.includes(opt.text);
                return (
                  <div
                    key={opt.id}
                    onClick={() => setSeoTitle(opt.text, false)}
                    className={`p-2.5 rounded-xl border transition cursor-pointer ${
                      activeTitle === opt.text
                        ? 'bg-red-600/15 border-red-500/70 ring-1 ring-red-500/40'
                        : 'bg-gray-950/70 border-gray-800 hover:border-gray-700'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1 gap-2">
                      <span className="text-[10px] font-bold text-red-400 font-mono truncate">{opt.label}</span>
                      <div className="flex items-center gap-1 flex-shrink-0">
                        <span className="text-[9px] font-mono text-gray-500">{opt.text.length}ch</span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleAbTitle(opt.text);
                          }}
                          className={`text-[9px] px-1.5 py-0.5 rounded border ${
                            inAb
                              ? 'bg-amber-500/20 border-amber-500/50 text-amber-300 font-bold'
                              : 'bg-gray-900 border-gray-750 text-gray-400 hover:text-white'
                          }`}
                        >
                          {inAb ? 'In A/B' : '+ A/B'}
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleCopy(opt.text, opt.id);
                          }}
                          className="p-1 rounded hover:bg-gray-800 text-gray-400 hover:text-white"
                        >
                          {copiedKey === opt.id ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                        </button>
                      </div>
                    </div>
                    <p dir={isAr ? 'rtl' : 'ltr'} className="text-xs text-white font-semibold leading-relaxed">
                      {opt.text}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 4. INTERACTIVE TAGS, PHONETIC VARIANTS & HASHTAGS         */}
      {/* ========================================================= */}
      {activeSubTab === 'tags' && (
        <div className="space-y-3.5">
          {/* Format Mode Switcher: #Hashtags (Default) vs Plain Studio Tags */}
          <div className="p-2 rounded-xl bg-gray-950 border border-gray-800 space-y-2">
            <div className="grid grid-cols-2 gap-1 p-0.5 rounded-lg bg-gray-900 border border-gray-800 text-[10px]">
              <button
                type="button"
                onClick={() => setTagFormatMode('hashtag')}
                className={`py-1.5 px-2 rounded-md font-bold transition ${
                  tagFormatMode === 'hashtag'
                    ? 'bg-red-600 text-white shadow-sm'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                # Hashtags (Shorts / Desc)
              </button>
              <button
                type="button"
                onClick={() => setTagFormatMode('plain')}
                className={`py-1.5 px-2 rounded-md font-bold transition ${
                  tagFormatMode === 'plain'
                    ? 'bg-amber-500 text-black shadow-sm'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                Plain Keywords (Studio Box)
              </button>
            </div>
            <p className="text-[10px] text-gray-400 leading-snug px-1">
              {tagFormatMode === 'hashtag'
                ? isBn
                  ? 'প্রতিটি ট্যাগের সামনে # যুক্ত করা হয়েছে — YouTube Shorts বা ভিডিও Description-এ সরাসরি পেস্ট করুন।'
                  : 'Every tag includes # prefix — paste directly into YouTube Shorts or Video Description.'
                : isBn
                ? 'কমা-সেপারেটেড কীওয়ার্ড — ডেস্কটপ YouTube Studio-এর "Tags" বক্সে পেস্ট করার জন্য।'
                : 'Comma-separated keywords for the desktop YouTube Studio "Tags" input box (500-char cap).'}
            </p>
          </div>

          {/* Tags Budget & Copy Bar */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="text-xs font-semibold text-white block">
                  {tagFormatMode === 'hashtag'
                    ? isBn
                      ? 'হ্যাশট্যাগসমূহ (# সহ)'
                      : isAr
                      ? 'الوسوم (#Hashtags)'
                      : 'Hashtags (# Prefix)'
                    : isBn
                    ? 'ইন্টারেক্টিভ ইউটিউব ট্যাগ'
                    : isAr
                    ? 'الكلمات المفتاحية (Tags)'
                    : 'Interactive Video Tags'}
                </span>
                <span
                  className={`text-[10px] font-mono ${
                    tagFormatMode === 'plain' && tagsFormatted.length > 500
                      ? 'text-rose-400 font-bold'
                      : 'text-gray-400'
                  }`}
                >
                  {tagFormatMode === 'hashtag'
                    ? `${activeTags.length + (resolvedFormat === 'shorts' ? 1 : 0)} #tags • ${hashedTagsFormatted.length} chars`
                    : `${tagsFormatted.length} / 500 characters • ${activeTags.length} tags`}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                {seoCustomTags !== null && (
                  <button
                    type="button"
                    onClick={() => setSeoCustomTags(null)}
                    className="text-[10px] px-2 py-1 rounded bg-gray-900 border border-gray-750 text-amber-300"
                  >
                    Reset
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleCopy(activeTagCopyText, 'tags')}
                  className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
                    copiedKey === 'tags' ? 'bg-emerald-500 text-black font-bold' : 'bg-red-600 hover:bg-red-500 text-white'
                  }`}
                >
                  {copiedKey === 'tags' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  <span>
                    {copiedKey === 'tags'
                      ? 'Copied'
                      : tagFormatMode === 'hashtag'
                      ? 'Copy #Tags'
                      : 'Copy Tags'}
                  </span>
                </button>
              </div>
            </div>

            <div className="w-full h-1.5 rounded-full bg-gray-900 overflow-hidden">
              <div
                className={`h-full transition-all ${
                  tagsFormatted.length > 500 ? 'bg-rose-500' : tagsFormatted.length > 420 ? 'bg-amber-400' : 'bg-emerald-500'
                }`}
                style={{ width: `${Math.min(100, (tagsFormatted.length / 500) * 100)}%` }}
              />
            </div>

            {tagFormatMode === 'hashtag' && (
              <div className="p-2 rounded-xl bg-gray-950/90 border border-gray-800 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-gray-400 font-semibold">
                    {isBn ? 'কপি করার জন্য প্রস্তুত (# সহ):' : 'Ready to paste (#hashtags):'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const base = displayedDescription.trim();
                      setSeoCustomDescription(base ? `${base}\n\n${hashedTagsFormatted}` : hashedTagsFormatted);
                      setActiveSubTab('description');
                    }}
                    className="text-[10px] text-amber-300 hover:text-amber-200 font-semibold hover:underline"
                  >
                    + Add to Description
                  </button>
                </div>
                <p
                  dir={isAr ? 'rtl' : 'ltr'}
                  className="text-[11px] font-mono text-sky-300 leading-relaxed break-words select-all bg-gray-900/70 p-2 rounded-lg border border-gray-800/80"
                >
                  {hashedTagsFormatted}
                </p>
              </div>
            )}
          </div>

          {/* Add Custom Tag */}
          <div className="flex gap-1.5">
            <input
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddTag(tagInput.replace(/^#+/, ''));
                }
              }}
              placeholder={tagFormatMode === 'hashtag' ? 'Add tag (e.g. QuranTilawat) & Enter...' : 'Add custom tag & press Enter...'}
              className="flex-1 bg-gray-950 border border-gray-800 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-red-500"
            />
            <button
              type="button"
              onClick={() => handleAddTag(tagInput.replace(/^#+/, ''))}
              className="px-2.5 py-1.5 rounded-lg bg-gray-900 hover:bg-gray-800 border border-gray-750 text-xs text-gray-200 flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add</span>
            </button>
          </div>

          {/* Editable Tag Chips */}
          <div className="flex flex-wrap gap-1.5 p-2.5 rounded-xl bg-gray-950 border border-gray-800 max-h-44 overflow-y-auto">
            {tagFormatMode === 'hashtag' && resolvedFormat === 'shorts' && (
              <span className="inline-flex items-center text-[11px] px-2 py-0.5 rounded-lg bg-red-600/20 border border-red-500/40 text-red-300 font-mono font-semibold">
                #Shorts
              </span>
            )}
            {activeTags.map((tag, idx) => (
              <span
                key={`${tag}-${idx}`}
                className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-lg bg-gray-900 border border-gray-750 text-gray-200"
              >
                <span className={tagFormatMode === 'hashtag' ? 'font-mono text-sky-300' : ''}>
                  {tagFormatMode === 'hashtag' ? formatTagAsHashtag(tag) : tag}
                </span>
                <button
                  type="button"
                  onClick={() => handleRemoveTag(idx)}
                  className="text-gray-500 hover:text-rose-400"
                  title="Remove tag"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>

          {/* Phonetic Spelling Variants */}
          {phoneticVariants.length > 0 && (
            <div className="p-2.5 rounded-xl bg-gray-950 border border-gray-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-gray-300">
                  Phonetic & Spelling Search Variants (Click to Toggle)
                </span>
                <label className="flex items-center gap-1.5 text-[10px] text-gray-400 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={seoOptions.includePhoneticVariants !== false}
                    onChange={(e) => updateSeoOptions({ includePhoneticVariants: e.target.checked })}
                    className="accent-red-600"
                  />
                  <span>Auto-Include</span>
                </label>
              </div>
              <div className="flex flex-wrap gap-1">
                {phoneticVariants.map((variant) => {
                  const active = activeTags.some((t) => t.toLowerCase() === variant.toLowerCase());
                  return (
                    <button
                      key={variant}
                      type="button"
                      onClick={() => toggleVariantTag(variant)}
                      className={`text-[10px] px-2 py-0.5 rounded-md border transition ${
                        active
                          ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                          : 'bg-gray-900 border-gray-800 text-gray-400 hover:text-white'
                      }`}
                    >
                      {active ? '✓ ' : '+ '}
                      {variant}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Hashtags Preview & Guardrail */}
          <div className="p-3 rounded-xl bg-gray-950 border border-gray-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-white">
                Hashtags ({hashtagsList.length} • Top 3 appear above title)
              </span>
              <button
                type="button"
                onClick={() => handleCopy(hashtagsList.join(' '), 'hashtags')}
                className="text-[10px] px-2 py-0.5 rounded bg-gray-900 border border-gray-750 text-gray-200 hover:text-white"
              >
                {copiedKey === 'hashtags' ? '✓ Copied' : 'Copy #'}
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {hashtagsList.map((h, i) => (
                <span
                  key={h}
                  className={`text-[11px] px-2 py-0.5 rounded-md font-mono border ${
                    i < 3
                      ? 'bg-sky-500/15 border-sky-500/40 text-sky-300 font-semibold'
                      : 'bg-gray-900 border-gray-800 text-gray-300'
                  }`}
                  title={i < 3 ? 'Featured above YouTube video title' : undefined}
                >
                  {h}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 5. CLOSED CAPTIONS (.SRT/.VTT) & TRILINGUAL LOCALIZATION  */}
      {/* ========================================================= */}
      {activeSubTab === 'captions' && (
        <div className="space-y-4">
          {/* Closed Captions Exporter */}
          <div className="p-3 rounded-2xl bg-gray-950 border border-gray-800 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Subtitles className="w-4 h-4 text-amber-400" />
                <div>
                  <span className="text-xs font-bold text-white block">
                    YouTube Closed Captions (.SRT / .VTT)
                  </span>
                  <span className="text-[10px] text-gray-400">
                    Boosts search indexing & enables native CC toggle ({subtitleExport.cueCount} cues)
                  </span>
                </div>
              </div>
              <div className="flex bg-gray-900 p-0.5 rounded-lg border border-gray-800 text-[10px] font-mono">
                {(['srt', 'vtt'] as SubtitleFormat[]).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => setSubFormat(fmt)}
                    className={`px-2 py-0.5 rounded uppercase font-bold ${
                      subFormat === fmt ? 'bg-amber-500 text-black' : 'text-gray-400'
                    }`}
                  >
                    .{fmt}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1.5 text-[10px]">
              {[
                { id: 'bilingual-arabic-primary' as SubtitleTrackMode, label: 'Arabic + Primary Translation' },
                { id: 'primary' as SubtitleTrackMode, label: 'Primary Translation Only' },
                { id: 'arabic' as SubtitleTrackMode, label: 'Arabic Script Only' },
                { id: 'secondary' as SubtitleTrackMode, label: 'Secondary Translation Only' },
              ].map((tr) => (
                <button
                  key={tr.id}
                  type="button"
                  onClick={() => setSubTrack(tr.id)}
                  className={`py-1.5 px-2 rounded-lg border text-left font-medium transition ${
                    subTrack === tr.id
                      ? 'bg-red-600/20 border-red-500 text-white font-semibold'
                      : 'bg-gray-900 border-gray-800 text-gray-400 hover:text-white'
                  }`}
                >
                  {tr.label}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between text-[11px] text-gray-300 pt-1">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={subIncludeAyahNum}
                  onChange={(e) => setSubIncludeAyahNum(e.target.checked)}
                  className="accent-red-600"
                />
                <span>Append (Surah:Ayah)</span>
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={subIncludePreamble}
                  onChange={(e) => setSubIncludePreamble(e.target.checked)}
                  className="accent-red-600"
                />
                <span>Include Bismillah/Ta'awwudh</span>
              </label>
            </div>

            <pre className="p-2.5 rounded-xl bg-gray-900/80 border border-gray-800 text-[10px] font-mono text-gray-300 max-h-36 overflow-y-auto whitespace-pre-wrap">
              {subtitleExport.content.split('\n\n').slice(0, 4).join('\n\n') || 'No cues available for this track.'}
            </pre>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleCopy(subtitleExport.content, 'subtitles-copy')}
                disabled={subtitleExport.cueCount === 0}
                className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg bg-gray-900 hover:bg-gray-800 border border-gray-750 text-xs text-gray-200 font-semibold disabled:opacity-50"
              >
                {copiedKey === 'subtitles-copy' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedKey === 'subtitles-copy' ? 'Copied' : `Copy .${subFormat.toUpperCase()}`}</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  saveTextDocument(subtitleExport.content, subtitleExport.suggestedFileName, [
                    { name: subFormat === 'vtt' ? 'WebVTT Subtitles' : 'SubRip Subtitles', extensions: [subFormat] },
                  ])
                }
                disabled={subtitleExport.cueCount === 0}
                className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-black text-xs font-bold disabled:opacity-50"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Save {subFormat.toUpperCase()}</span>
              </button>
            </div>
          </div>

          {/* Trilingual YouTube Localization Pack */}
          <div className="p-3 rounded-2xl bg-gray-950 border border-gray-800 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Globe className="w-4 h-4 text-sky-400" />
                <div>
                  <span className="text-xs font-bold text-white block">
                    Trilingual YouTube Localization Pack
                  </span>
                  <span className="text-[10px] text-gray-400">
                    Paste into YouTube Studio → Subtitles → Add Language
                  </span>
                </div>
              </div>
              <div className="flex bg-gray-900 p-0.5 rounded-lg border border-gray-800 text-[10px]">
                {(['bn', 'en', 'ar'] as SeoLanguage[]).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setActiveLocalizeTab(code)}
                    className={`px-2 py-0.5 rounded font-semibold ${
                      activeLocalizeTab === code ? 'bg-sky-500 text-black' : 'text-gray-400'
                    }`}
                  >
                    {code === 'bn' ? 'বাংলা' : code === 'en' ? 'EN' : 'عربي'}
                  </button>
                ))}
              </div>
            </div>

            {(() => {
              const loc = localizedPack[activeLocalizeTab];
              const isRtl = activeLocalizeTab === 'ar';
              return (
                <div className="space-y-2">
                  <div className="p-2 rounded-lg bg-gray-900/70 border border-gray-800 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] text-gray-400 font-bold">
                        {loc.languageLabel} Title
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy(loc.title, `loc-title-${loc.language}`)}
                        className="text-[10px] text-amber-300 hover:underline"
                      >
                        {copiedKey === `loc-title-${loc.language}` ? '✓ Copied' : 'Copy Title'}
                      </button>
                    </div>
                    <p dir={isRtl ? 'rtl' : 'ltr'} className="text-xs text-white font-semibold">
                      {loc.title}
                    </p>
                  </div>

                  <div className="p-2 rounded-lg bg-gray-900/70 border border-gray-800 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] text-gray-400 font-bold">
                        {loc.languageLabel} Description
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy(loc.description, `loc-desc-${loc.language}`)}
                        className="text-[10px] text-amber-300 hover:underline"
                      >
                        {copiedKey === `loc-desc-${loc.language}` ? '✓ Copied' : 'Copy Description'}
                      </button>
                    </div>
                    <textarea
                      readOnly
                      dir={isRtl ? 'rtl' : 'ltr'}
                      value={loc.description}
                      rows={6}
                      className="w-full bg-gray-950 border border-gray-800 rounded-lg p-2 text-[11px] font-mono text-gray-300 focus:outline-none"
                    />
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 6. PERSISTENT CHANNEL SEO PROFILE & CUSTOM TEMPLATE       */}
      {/* ========================================================= */}
      {activeSubTab === 'profile' && (
        <div className="space-y-3">
          <div className="p-3 rounded-2xl bg-gray-950 border border-gray-800 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-white">Channel SEO Profile (Auto-Saved)</span>
              {config.channelHandle && (
                <button
                  type="button"
                  onClick={() => updateChannelSeoProfile({ channelHandle: config.channelHandle })}
                  className="text-[10px] text-amber-300 hover:underline"
                >
                  Sync @Handle from Branding
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] text-gray-400 block mb-1">Channel Name</label>
                <input
                  value={channelSeoProfile.channelName}
                  onChange={(e) => updateChannelSeoProfile({ channelName: e.target.value })}
                  placeholder="e.g. Noor Al-Quran Studio"
                  className="w-full bg-gray-900 border border-gray-800 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-red-500"
                />
              </div>
              <div>
                <label className="text-[10px] text-gray-400 block mb-1">@Handle</label>
                <input
                  value={channelSeoProfile.channelHandle}
                  onChange={(e) => updateChannelSeoProfile({ channelHandle: e.target.value })}
                  placeholder="@YourChannel"
                  className="w-full bg-gray-900 border border-gray-800 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-red-500"
                />
              </div>
            </div>

            <div>
              <label className="text-[10px] text-gray-400 block mb-1">Default Playlists / Series Block</label>
              <textarea
                rows={2}
                value={channelSeoProfile.defaultPlaylistsText}
                onChange={(e) => updateChannelSeoProfile({ defaultPlaylistsText: e.target.value })}
                placeholder="Full Surahs Playlist: https://..."
                className="w-full bg-gray-900 border border-gray-800 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-red-500"
              />
            </div>

            <div>
              <label className="text-[10px] text-gray-400 block mb-1">Social / Website Links</label>
              <textarea
                rows={2}
                value={channelSeoProfile.socialLinksText}
                onChange={(e) => updateChannelSeoProfile({ socialLinksText: e.target.value })}
                placeholder="Facebook / Telegram / Website..."
                className="w-full bg-gray-900 border border-gray-800 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-red-500"
              />
            </div>

            <div>
              <label className="text-[10px] text-gray-400 block mb-1">Audio / Visual Credits & Reuse Policy</label>
              <textarea
                rows={2}
                value={channelSeoProfile.reusePolicyText}
                onChange={(e) => updateChannelSeoProfile({ reusePolicyText: e.target.value })}
                placeholder="You are welcome to share these recitations for Dawah with proper attribution..."
                className="w-full bg-gray-900 border border-gray-800 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-red-500"
              />
            </div>

            <div>
              <label className="text-[10px] text-gray-400 block mb-1">Default Pinned Comment Footer</label>
              <input
                value={channelSeoProfile.defaultPinnedCommentFooter}
                onChange={(e) => updateChannelSeoProfile({ defaultPinnedCommentFooter: e.target.value })}
                placeholder="e.g. Subscribe for weekly full Surah recitations."
                className="w-full bg-gray-900 border border-gray-800 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-red-500"
              />
            </div>
          </div>

          {/* Custom {{token}} Description Template Builder */}
          <div className="p-3 rounded-2xl bg-gray-950 border border-gray-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-white">Custom Description Template</span>
              <button
                type="button"
                onClick={() => {
                  updateSeoOptions({ mode: 'template' });
                  setActiveSubTab('description');
                }}
                className="text-[10px] px-2 py-0.5 rounded bg-red-600 text-white font-semibold"
              >
                Use Template Mode
              </button>
            </div>
            <div className="flex flex-wrap gap-1">
              {DESCRIPTION_TEMPLATE_TOKENS.map((t) => (
                <button
                  key={t.token}
                  type="button"
                  onClick={() =>
                    updateChannelSeoProfile({
                      customDescriptionTemplate:
                        (channelSeoProfile.customDescriptionTemplate || '') +
                        (channelSeoProfile.customDescriptionTemplate?.endsWith('\n') || !channelSeoProfile.customDescriptionTemplate
                          ? ''
                          : ' ') +
                        t.token,
                    })
                  }
                  className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-gray-900 hover:bg-gray-800 border border-gray-750 text-amber-300"
                  title={`Insert ${t.label}`}
                >
                  {t.token}
                </button>
              ))}
            </div>
            <textarea
              rows={6}
              value={channelSeoProfile.customDescriptionTemplate}
              onChange={(e) => updateChannelSeoProfile({ customDescriptionTemplate: e.target.value })}
              className="w-full bg-gray-900 border border-gray-800 rounded-xl p-2.5 text-[11px] font-mono text-gray-200 focus:outline-none focus:border-red-500"
            />
          </div>
        </div>
      )}
    </div>
  );
};
