import {
  VideoTemplateConfig,
  ReciterInfo,
  AyahSequenceData,
  isSalatJammatManifest,
} from './types';
import { getSurahByNumber } from './surahs';
import { formatTimeCode } from './custom-timestamp-utils';
export { formatTimeCode };
import {
  getTranslationBookName,
  getSurahNameLocalized,
  getSurahMeaningLocalized,
  getTranslationBookNameLocalized,
  getRevelationTypeLocalized,
  toBengaliDigits,
  toArabicIndicDigits,
} from './surah-localization';
import {
  SeoLanguage,
  FamousPassageMeta,
  detectFamousPassage,
  SURAH_THEMES_114,
  AUTHENTIC_SURAH_VIRTUES,
  getPhoneticSearchVariants,
} from './quran-seo-knowledge';
import { getResolvedReciterDisplayName } from './reciter-utils';
import { getIslamicPracticeById } from './islamic-practices';

function resolveSeoReciterStrings(reciterInfo: ReciterInfo | undefined, fallbackEn: string) {
  const reciterBn = getResolvedReciterDisplayName(reciterInfo, 'bn');
  const reciterEn = reciterInfo?.name?.trim() || fallbackEn;
  const reciterAr = getResolvedReciterDisplayName(reciterInfo, 'ar');
  const reciterStyle = reciterInfo?.style?.trim() ? ` (${reciterInfo.style.trim()})` : '';
  return { reciterBn, reciterEn, reciterAr, reciterStyle };
}

export type { SeoLanguage, FamousPassageMeta };
export type SalatPrayerType = 'taraweeh' | 'tahajjud' | 'salat-jamaah' | 'jumuah' | 'general-salat';
export type SalatChapterMode = 'segments' | 'verses';
export type SalatImamTitle = 'imam' | 'qari' | 'imam-qari';
export type VideoFormatMode = 'auto' | 'long-form' | 'shorts';
export type ChapterGroupingMode = 'every-ayah' | 'auto-safe' | 'every-5' | 'every-10' | 'salat-segments';

export interface YouTubeTimestampItem {
  frame: number;
  seconds: number;
  timeFormatted: string; // "MM:SS" or "HH:MM:SS"
  label: string;
  surah: number;
  ayah?: number;
  endAyah?: number;
  arabicSnippet?: string;
  translationSnippet?: string;
}

export interface ChapterComplianceResult {
  isCompliant: boolean;
  startsAtZero: boolean;
  hasMinThreeChapters: boolean;
  shortChapters: Array<{
    index: number;
    label: string;
    timeFormatted: string;
    durationSeconds: number;
  }>;
  issues: string[];
}

export interface ChannelSeoProfile {
  channelName: string;
  channelHandle: string;
  defaultPlaylistsText: string;
  socialLinksText: string;
  audioVisualCreditsText: string;
  reusePolicyText: string;
  defaultPinnedCommentFooter: string;
  customDescriptionTemplate: string;
  useCustomTemplate: boolean;
}

export const DESCRIPTION_TEMPLATE_TOKENS: Array<{ token: string; label: string }> = [
  { token: '{{surah_bn}}', label: 'Surah (BN)' },
  { token: '{{surah_en}}', label: 'Surah (EN)' },
  { token: '{{surah_ar}}', label: 'Surah (AR)' },
  { token: '{{surah_number}}', label: 'Surah #' },
  { token: '{{surah_meaning}}', label: 'Meaning' },
  { token: '{{passage_name}}', label: 'Famous Passage' },
  { token: '{{practice_name}}', label: 'Practice / Occasion' },
  { token: '{{practice_timing}}', label: 'Practice Timing' },
  { token: '{{ayah_range}}', label: 'Ayah Range' },
  { token: '{{reciter}}', label: 'Reciter' },
  { token: '{{translation}}', label: 'Translation' },
  { token: '{{chapters}}', label: 'Chapters' },
  { token: '{{virtue}}', label: 'Virtue / Hadith' },
  { token: '{{theme}}', label: 'Surah Theme' },
  { token: '{{hashtags}}', label: 'Hashtags' },
  { token: '{{channel_name}}', label: 'Channel Name' },
  { token: '{{channel_handle}}', label: 'Channel @Handle' },
  { token: '{{playlists}}', label: 'Playlists' },
  { token: '{{social_links}}', label: 'Social Links' },
  { token: '{{credits}}', label: 'Credits' },
  { token: '{{reuse_policy}}', label: 'Reuse Policy' },
];

export const DEFAULT_CHANNEL_SEO_PROFILE: ChannelSeoProfile = {
  channelName: '',
  channelHandle: '',
  defaultPlaylistsText: '',
  socialLinksText: '',
  audioVisualCreditsText: '',
  reusePolicyText: '',
  defaultPinnedCommentFooter: '',
  customDescriptionTemplate:
    '{{surah_bn}} ({{surah_ar}}) — {{ayah_range}}\nক্বারী: {{reciter}}\nঅনুবাদ: {{translation}}\n\n{{theme}}\n\nসময়সূচী / টাইমলাইন:\n{{chapters}}\n\n{{playlists}}\n{{social_links}}\n{{hashtags}}',
  useCustomTemplate: false,
};

export interface YouTubeSeoKit {
  titles: {
    id: string;
    label: string;
    text: string;
    angle?: 'search' | 'reflective' | 'bilingual' | 'shorts';
  }[];
  selectedTitle: string;
  timestamps: YouTubeTimestampItem[];
  timestampsFormatted: string;
  description: string;
  tags: string[];
  tagsFormatted: string;
  hashtags: string[];
  hashtagsFormatted: string;
}

export interface YouTubeDescriptionOptions {
  language: SeoLanguage;
  mode: 'clean' | 'detailed' | 'template';
  digitFormat: 'bengali' | 'english' | 'arabic';
  videoFormatMode?: VideoFormatMode;
  chapterGroupingMode?: ChapterGroupingMode;
  includeHook: boolean;
  includeVirtues: boolean;
  includeThemeSummary?: boolean;
  includeTimestamps: boolean;
  includeSurahMeta: boolean;
  includeReciterCredits: boolean;
  includeTranslationCredits: boolean;
  includeCallToAction: boolean;
  includeHashtags: boolean;
  includeChannelFooter?: boolean;
  includePhoneticVariants?: boolean;
  timestampFormat: 'compact' | 'with-arabic' | 'with-translation';
  customChannelName?: string;
  channelProfile?: Partial<ChannelSeoProfile>;
  chapterLabelOverrides?: Record<number, string>;
  // Salat Jama'ah prayer specific options
  salatPrayerType?: SalatPrayerType;
  salatChapterMode?: SalatChapterMode;
  salatImamTitle?: SalatImamTitle;
}

export const DEFAULT_DESCRIPTION_OPTIONS: YouTubeDescriptionOptions = {
  language: 'bn',
  mode: 'clean',
  digitFormat: 'bengali',
  videoFormatMode: 'auto',
  chapterGroupingMode: 'every-ayah',
  includeHook: false,
  includeVirtues: false,
  includeThemeSummary: true,
  includeTimestamps: true,
  includeSurahMeta: true,
  includeReciterCredits: true,
  includeTranslationCredits: true,
  includeCallToAction: false,
  includeHashtags: true,
  includeChannelFooter: true,
  includePhoneticVariants: true,
  timestampFormat: 'compact',
  customChannelName: undefined,
  salatPrayerType: 'taraweeh',
  salatChapterMode: 'segments',
  salatImamTitle: 'imam-qari',
};

export interface SeoHealthCheckItem {
  id: string;
  label: string;
  status: 'pass' | 'warn' | 'fail';
  detail: string;
}

export interface SeoHealthReport {
  score: number;
  grade: 'Excellent' | 'Good' | 'Needs Work';
  mobileTitlePreview: string;
  aboveTheFoldPreview: string;
  featuredHashtags: string[];
  checks: SeoHealthCheckItem[];
}

export interface LocalizedSeoVariant {
  language: SeoLanguage;
  languageLabel: string;
  title: string;
  altTitles: string[];
  description: string;
  hashtags: string[];
  pinnedComment: string;
}

export type TrilingualSeoPack = Record<SeoLanguage, LocalizedSeoVariant>;

/**
 * Formats numbers in Bengali, Arabic-Indic, or Western digits cleanly.
 */
function createDigitFormatter(language: SeoLanguage, digitFormat?: 'bengali' | 'english' | 'arabic') {
  if (digitFormat === 'arabic' || (language === 'ar' && digitFormat !== 'english' && digitFormat !== 'bengali')) {
    return (n: number | string) => toArabicIndicDigits(n);
  }
  if (digitFormat === 'bengali' && language === 'bn') {
    return (n: number | string) => toBengaliDigits(n);
  }
  if (digitFormat === 'bengali' && language !== 'en' && language !== 'ar') {
    return (n: number | string) => toBengaliDigits(n);
  }
  return (n: number | string) => String(n);
}

/**
 * Resolves effective YouTube format: Shorts (9:16 vertical) vs Long-Form (16:9 / 1:1).
 */
export function resolveVideoFormat(
  config: VideoTemplateConfig,
  _ayahs: AyahSequenceData[] = [],
  mode: VideoFormatMode = 'auto'
): 'long-form' | 'shorts' {
  if (mode === 'shorts') return 'shorts';
  if (mode === 'long-form') return 'long-form';
  return config.aspectRatio === '9:16' ? 'shorts' : 'long-form';
}

/**
 * Authentic Hadith virtues for congregational and night prayers
 */
export const SALAT_PRAYER_HADITH_MAP: Record<
  SalatPrayerType,
  {
    virtueBn: string;
    virtueEn: string;
    virtueAr: string;
    hadithRef: string;
    hadithRefAr: string;
    benefitBn: string;
    benefitEn: string;
    benefitAr: string;
  }
> = {
  taraweeh: {
    virtueBn:
      'যে ব্যক্তি ঈমানের সাথে ও সওয়াবের আশায় রমজানের রাতে কিয়াম (তারাবীহ সালাত) আদায় করবে, তার অতীতের সমস্ত গুনাহ ক্ষমা করে দেওয়া হবে।',
    virtueEn:
      'Whoever stands in prayer during Ramadan with faith and seeking reward, all his previous sins will be forgiven.',
    virtueAr: 'من قام رمضان إيماناً واحتساباً غُفر له ما تقدم من ذنبه.',
    hadithRef: 'সহীহ বুখারী ২০০৯ / Sahih al-Bukhari 2009',
    hadithRefAr: 'صحيح البخاري ٢٠٠٩',
    benefitBn: 'রমজানের পবিত্র বরকত, আত্মশুদ্ধি এবং আল্লাহর রহমত লাভ।',
    benefitEn: 'Blessings of Ramadan, spiritual purification, and divine mercy.',
    benefitAr: 'بركات شهر رمضان المبارك وتزكية النفس ونيل رحمة الله.',
  },
  tahajjud: {
    virtueBn:
      'ফরজ সালাতের পর সবচেয়ে উত্তম সালাত হলো রাতের সালাত (তাহাজ্জুদ)। রাতের শেষ তৃতীয়াংশে মহান আল্লাহ প্রথম আসমানে অবতরণ করে বান্দাদের দুআ কবুল করেন।',
    virtueEn:
      'The best prayer after the obligatory prayers is the night prayer (Tahajjud). In the final third of the night, Allah descends to the lowest heaven and answers supplications.',
    virtueAr: 'أفضل الصلاة بعد الفريضة صلاة الليل.',
    hadithRef: 'সহীহ মুসলিম ১১৬৩ / Sahih Muslim 1163',
    hadithRefAr: 'صحيح مسلم ١١٦٣',
    benefitBn: 'আত্মিক প্রশান্তি, আল্লাহর পরম নৈকট্য লাভ এবং দুআ কবুলের শ্রেষ্ঠ সুযোগ।',
    benefitEn: 'Inner tranquility, intimate closeness to Allah, and answered prayers.',
    benefitAr: 'السكينة الروحية والقرب من الله تعالى واستجابة الدعاء.',
  },
  'salat-jamaah': {
    virtueBn: 'জামাতের সাথে সালাত একাকী সালাত আদায় করার চেয়ে সাতাশ গুণ বেশি মর্যাদাপূর্ণ ও সওয়াবপূর্ণ।',
    virtueEn: 'Prayer in congregation is twenty-seven times more rewarding than prayer offered alone.',
    virtueAr: 'صلاة الجماعة تفضل صلاة الفذ بسبع وعشرين درجة.',
    hadithRef: 'সহীহ বুখারী ৬৪৫ / Sahih al-Bukhari 645',
    hadithRefAr: 'صحيح البخاري ٦٤٥',
    benefitBn: 'ভ্রাতৃত্ববোধ, ঐক্য এবং জামাতে সালাতের অপরিসীম মর্যাদা লাভ।',
    benefitEn: 'Unity, discipline, brotherhood, and a 27-fold spiritual multiplication.',
    benefitAr: 'الأخوة والوحدة ومضاعفة الأجر في صلاة الجماعة.',
  },
  jumuah: {
    virtueBn:
      'সূর্য উদিত হওয়া দিনগুলোর মধ্যে শ্রেষ্ঠ দিন হলো জুমার দিন। এই দিনে আদম (আ.)-কে সৃষ্টি করা হয়েছে এবং এই দিনেই কিয়ামত সংঘটিত হবে।',
    virtueEn:
      "The best day on which the sun rises is Friday (Jumu'ah). On it Adam was created, and on it the Day of Resurrection will occur.",
    virtueAr: 'خير يوم طلعت عليه الشمس يوم الجمعة.',
    hadithRef: 'সহীহ মুসলিম ৮৫৪ / Sahih Muslim 854',
    hadithRefAr: 'صحيح مسلم ٨٥٤',
    benefitBn: 'সাপ্তাহিক শ্রেষ্ঠ ইবাদত, পাপ মার্জনা এবং অন্তরের নূর লাভ।',
    benefitEn: 'Weekly pinnacle of worship, forgiveness, and illumination of heart.',
    benefitAr: 'فضل يوم الجمعة ومغفرة الذنوب ونور القلب.',
  },
  'general-salat': {
    virtueBn:
      'যে ব্যক্তি ইমামের সাথে সালাত সমাপ্ত হওয়া পর্যন্ত দাঁড়িয়ে সালাত আদায় করে, তার জন্য সারা রাত নফল সালাত আদায়ের সওয়াব লিপিবদ্ধ করা হয়।',
    virtueEn:
      'Whoever stands in prayer with the Imam until he finishes, it will be recorded for him as having prayed the entire night.',
    virtueAr: 'من قام مع الإمام حتى ينصرف كُتب له قيام ليلة.',
    hadithRef: 'জামে তিরমিযী ৮০৬ / Jami` at-Tirmidhi 806',
    hadithRefAr: 'جامع الترمذي ٨٠٦',
    benefitBn: 'আল্লাহর প্রতি পরম আত্মসমর্পণ, একাগ্রতা এবং অনন্ত শান্তি।',
    benefitEn: 'Sublime surrender to Allah, devotion, and lasting spiritual peace.',
    benefitAr: 'الخشوع بين يدي الله والطمأنينة الدائمة.',
  },
};

export interface SalatParsedMetadata {
  isSalat: boolean;
  prayerType: SalatPrayerType;
  prayerNameBn: string;
  prayerNameEn: string;
  prayerNameAr: string;
  imamTitleBn: string;
  imamTitleEn: string;
  imamTitleAr: string;
  surahs: Array<{
    surahNumber: number;
    nameEn: string;
    nameBn: string;
    nameAr: string;
    fromAyah: number;
    toAyah: number;
    rakah: number;
    segmentLabel: string;
  }>;
  combinedSurahsBn: string;
  combinedSurahsEn: string;
  combinedSurahsAr: string;
  rakahsTextBn: string;
  rakahsTextEn: string;
  rakahsTextAr: string;
}

/**
 * Extracts normalized metadata from a Salat Jama'ah prayer manifest
 */
export function extractSalatMetadata(
  manifest: any,
  options?: {
    salatPrayerType?: SalatPrayerType;
    salatImamTitle?: SalatImamTitle;
  }
): SalatParsedMetadata | null {
  if (!isSalatJammatManifest(manifest)) return null;

  const prayerType = options?.salatPrayerType || 'taraweeh';
  const imamTitle = options?.salatImamTitle || 'imam-qari';

  const prayerNames: Record<SalatPrayerType, { bn: string; en: string; ar: string }> = {
    taraweeh: { bn: 'তারাবীহ সালাত', en: 'Taraweeh Prayer', ar: 'صلاة التراويح' },
    tahajjud: { bn: 'তাহাজ্জুদ সালাত', en: 'Tahajjud Prayer', ar: 'صلاة التهجد' },
    'salat-jamaah': { bn: 'জামাত সালাত', en: "Salat Jama'ah", ar: 'صلاة الجماعة' },
    jumuah: { bn: 'জুমুআ সালাত', en: "Jumu'ah Prayer", ar: 'صلاة الجمعة' },
    'general-salat': { bn: 'সালাত তিলাওয়াত', en: 'Salat Recitation', ar: 'تلاوة من الصلاة' },
  };

  const imamTitles: Record<SalatImamTitle, { bn: string; en: string; ar: string }> = {
    imam: { bn: 'ইমাম', en: 'Imam', ar: 'الإمام' },
    qari: { bn: 'ক্বারী', en: 'Qari', ar: 'القارئ' },
    'imam-qari': { bn: 'ইমাম ও ক্বারী', en: 'Imam & Reciter', ar: 'الإمام والقارئ' },
  };

  const segments = manifest.segments || [];
  const surahs = segments.map((seg, idx) => {
    const sMeta = getSurahByNumber(seg.surah_number);
    const nameBn = getSurahNameLocalized(seg.surah_number, 'bn');
    const nameEn = sMeta?.nameTransliterated || seg.surah_name_en || `Surah ${seg.surah_number}`;
    const nameAr = sMeta?.nameArabic || seg.surah_name_ar || '';

    const rakahMatch = (seg.label || '').match(/rak['a]*h\s*(\d+)/i);
    const rakah = rakahMatch ? parseInt(rakahMatch[1], 10) : 1;

    return {
      surahNumber: seg.surah_number,
      nameEn,
      nameBn,
      nameAr,
      fromAyah: seg.start_ayah,
      toAyah: seg.end_ayah,
      rakah,
      segmentLabel: seg.label || `Segment ${idx + 1}`,
    };
  });

  const uniqueSurahNumbers = Array.from(new Set(surahs.map((s) => s.surahNumber)));
  const uniqueSurahsBn = uniqueSurahNumbers.map((num) => `সূরা ${getSurahNameLocalized(num, 'bn')}`);
  const uniqueSurahsEn = uniqueSurahNumbers.map((num) => {
    const m = getSurahByNumber(num);
    return `Surah ${m?.nameTransliterated || num}`;
  });
  const uniqueSurahsAr = uniqueSurahNumbers.map((num) => {
    const m = getSurahByNumber(num);
    return `سورة ${m?.nameArabic || num}`;
  });

  const combinedSurahsBn =
    uniqueSurahsBn.length === 1
      ? uniqueSurahsBn[0]
      : uniqueSurahsBn.slice(0, -1).join(', ') + ' ও ' + uniqueSurahsBn[uniqueSurahsBn.length - 1];

  const combinedSurahsEn =
    uniqueSurahsEn.length === 1
      ? uniqueSurahsEn[0]
      : uniqueSurahsEn.slice(0, -1).join(', ') + ' & ' + uniqueSurahsEn[uniqueSurahsEn.length - 1];

  const combinedSurahsAr =
    uniqueSurahsAr.length === 1
      ? uniqueSurahsAr[0]
      : uniqueSurahsAr.join(' و');

  const uniqueRakahs = Array.from(new Set(surahs.map((s) => s.rakah)));
  let rakahsTextBn = 'রাকআত ১';
  let rakahsTextEn = "Rak'ah 1";
  let rakahsTextAr = 'الركعة ١';
  if (uniqueRakahs.length > 1) {
    rakahsTextBn = `রাকআত ${uniqueRakahs.map((r) => toBengaliDigits(r)).join(' ও ')}`;
    rakahsTextEn = `Rak'ah ${uniqueRakahs.join(' & ')}`;
    rakahsTextAr = `الركعات ${uniqueRakahs.map((r) => toArabicIndicDigits(r)).join(' و')}`;
  } else if (uniqueRakahs[0]) {
    rakahsTextBn = `রাকআত ${toBengaliDigits(uniqueRakahs[0])}`;
    rakahsTextEn = `Rak'ah ${uniqueRakahs[0]}`;
    rakahsTextAr = `الركعة ${toArabicIndicDigits(uniqueRakahs[0])}`;
  }

  return {
    isSalat: true,
    prayerType,
    prayerNameBn: prayerNames[prayerType]?.bn || 'তারাবীহ সালাত',
    prayerNameEn: prayerNames[prayerType]?.en || 'Taraweeh Prayer',
    prayerNameAr: prayerNames[prayerType]?.ar || 'صلاة التراويح',
    imamTitleBn: imamTitles[imamTitle]?.bn || 'ইমাম ও ক্বারী',
    imamTitleEn: imamTitles[imamTitle]?.en || 'Imam & Reciter',
    imamTitleAr: imamTitles[imamTitle]?.ar || 'الإمام والقارئ',
    surahs,
    combinedSurahsBn,
    combinedSurahsEn,
    combinedSurahsAr,
    rakahsTextBn,
    rakahsTextEn,
    rakahsTextAr,
  };
}

/**
 * Legacy compatibility export backed by trilingual AUTHENTIC_SURAH_VIRTUES.
 */
export const SURAH_VIRTUES_MAP: Record<number, { virtue: string; hadithRef?: string; benefit: string }> =
  Object.fromEntries(
    Object.entries(AUTHENTIC_SURAH_VIRTUES).map(([num, item]) => [
      Number(num),
      {
        virtue: item.virtue.en,
        hadithRef: item.hadithRef.en,
        benefit: item.benefit.en,
      },
    ])
  );

function formatAyahRangeChapterLabel(
  surahNumber: number,
  startAyah: number,
  endAyah: number,
  lang: SeoLanguage,
  formatNum: (n: number | string) => string,
  includeSurahPrefix: boolean
): string {
  const surahMeta = getSurahByNumber(surahNumber);
  const surahBn = getSurahNameLocalized(surahNumber, 'bn');
  const surahEn = surahMeta?.nameTransliterated || `Surah ${surahNumber}`;
  const surahAr = surahMeta?.nameArabic || `${surahNumber}`;

  if (startAyah === -1) {
    if (lang === 'bn') return 'তাআউয (আউযুবিল্লাহ)';
    if (lang === 'ar') return 'الاستعاذة (أعوذ بالله من الشيطان الرجيم)';
    return "Ta'awwudh (A'uzu Billah)";
  }
  if (startAyah === 0 && endAyah <= 0) {
    if (lang === 'bn') return includeSurahPrefix ? `সূরা ${surahBn} - বিসমিল্লাহ` : 'বিসমিল্লাহ';
    if (lang === 'ar') return includeSurahPrefix ? `سورة ${surahAr} - البسملة` : 'البسملة';
    return includeSurahPrefix ? `Surah ${surahEn} - Bismillah` : 'Bismillah';
  }

  const s = Math.max(1, startAyah);
  const e = Math.max(s, endAyah);
  if (lang === 'bn') {
    const range = s === e ? `আয়াত ${formatNum(s)}` : `আয়াত ${formatNum(s)}-${formatNum(e)}`;
    return includeSurahPrefix ? `সূরা ${surahBn} - ${range}` : range;
  }
  if (lang === 'ar') {
    const range = s === e ? `الآية ${formatNum(s)}` : `الآيات ${formatNum(s)}-${formatNum(e)}`;
    return includeSurahPrefix ? `سورة ${surahAr} - ${range}` : range;
  }
  const range = s === e ? `Ayah ${s}` : `Ayah ${s}–${e}`;
  return includeSurahPrefix ? `Surah ${surahEn} - ${range}` : range;
}

function getArabicSnippet(ayah: AyahSequenceData): string | undefined {
  const arabicWords = (ayah.words || []).map((w) => w.text).join(' ').trim();
  if (!arabicWords) return undefined;
  return arabicWords.length > 35 ? arabicWords.slice(0, 35) + '…' : arabicWords;
}

function getTranslationSnippet(ayah: AyahSequenceData): string | undefined {
  if (!ayah.primaryTranslation) return undefined;
  return ayah.primaryTranslation.length > 50
    ? ayah.primaryTranslation.slice(0, 50) + '…'
    : ayah.primaryTranslation;
}

/**
 * Computes exact YouTube chapters/timestamps from the Remotion timeline.
 * Backwards-compatible default ('every-ayah' / Salat segments), plus 'auto-safe' (>= 10s min chapter spacing),
 * 'every-5', 'every-10', full Arabic support, and inline label overrides.
 */
export function calculateYouTubeTimestamps(
  config: VideoTemplateConfig,
  ayahs: AyahSequenceData[],
  options?: {
    language?: SeoLanguage;
    digitFormat?: 'bengali' | 'english' | 'arabic';
    chapterGroupingMode?: ChapterGroupingMode;
    chapterLabelOverrides?: Record<number, string>;
    salatPrayerType?: SalatPrayerType;
    salatChapterMode?: SalatChapterMode;
  },
  customTimestamp?: any
): YouTubeTimestampItem[] {
  const fps = config.fps || 30;
  const lang: SeoLanguage = options?.language || 'bn';
  const formatNum = createDigitFormatter(lang, options?.digitFormat);
  const isSalat = isSalatJammatManifest(customTimestamp);
  const salatMeta = isSalat ? extractSalatMetadata(customTimestamp, options) : null;

  // Determine effective grouping mode while preserving exact legacy behavior by default
  const explicitGrouping = options?.chapterGroupingMode;
  const useSalatSegments =
    explicitGrouping === 'salat-segments' ||
    (!explicitGrouping && isSalat && (options?.salatChapterMode || 'segments') === 'segments');
  const groupingMode: ChapterGroupingMode = explicitGrouping || (useSalatSegments ? 'salat-segments' : 'every-ayah');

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

  const items: YouTubeTimestampItem[] = [];
  let currentFrame = 0;

  const introLabel = isSalat
    ? lang === 'bn'
      ? `${salatMeta?.prayerNameBn || 'সালাত'} ভূমিকা ও শিরোনাম`
      : lang === 'ar'
      ? `مقدمة ${salatMeta?.prayerNameAr || 'الصلاة'}`
      : `${salatMeta?.prayerNameEn || 'Salat'} Intro & Title`
    : lang === 'bn'
    ? 'ভূমিকা'
    : lang === 'ar'
    ? 'مقدمة التلاوة'
    : 'Introduction & Title';

  const outroLabel =
    lang === 'bn'
      ? 'সাদাকাল্লাহুল আজিম ও সমাপ্তি'
      : lang === 'ar'
      ? 'صدق الله العظيم والخاتمة'
      : 'Sadaqallahul Azeem & Outro';

  const preAyahFrames = introDurationInFrames + titleCardDurationInFrames;

  if (groupingMode === 'salat-segments' && isSalat) {
    if (preAyahFrames > 0) {
      items.push({
        frame: 0,
        seconds: 0,
        timeFormatted: '00:00',
        label: introLabel,
        surah: config.surahNumber,
      });
      currentFrame += preAyahFrames;
    }

    const seenSegments = new Set<number | string>();
    for (let i = 0; i < ayahs.length; i++) {
      const ayah = ayahs[i];
      const seconds = currentFrame / fps;
      const isStart = items.length === 0;
      const timeFormatted = isStart ? '00:00' : formatTimeCode(seconds);

      if (ayah.isInterstitial) {
        const isTail =
          ayah.segmentId === 'tail_ruku_sujood' ||
          (ayah.interstitialSubtitle && ayah.interstitialSubtitle.includes('رُكُوع'));
        if (isTail) {
          items.push({
            frame: currentFrame,
            seconds: isStart ? 0 : seconds,
            timeFormatted,
            label:
              lang === 'bn'
                ? 'রুকু ও সিজদা (Ruku & Sujood)'
                : lang === 'ar'
                ? 'الركوع والسجود'
                : 'Ruku & Sujood Pause',
            surah: ayah.surah,
            arabicSnippet: ayah.interstitialSubtitle,
          });
        } else if (isStart) {
          items.push({
            frame: 0,
            seconds: 0,
            timeFormatted: '00:00',
            label:
              lang === 'bn'
                ? `${salatMeta?.prayerNameBn || 'সালাত'} শুরু`
                : lang === 'ar'
                ? `بداية ${salatMeta?.prayerNameAr || 'الصلاة'}`
                : `${salatMeta?.prayerNameEn || 'Salat'} Begins`,
            surah: ayah.surah,
          });
        }
      } else {
        const segKey = ayah.segmentId !== undefined ? ayah.segmentId : `surah_${ayah.surah}`;
        if (!seenSegments.has(segKey)) {
          seenSegments.add(segKey);
          const segInfo = salatMeta?.surahs.find((s) => s.surahNumber === ayah.surah);
          const surahBn = getSurahNameLocalized(ayah.surah, 'bn');
          const surahMeta = getSurahByNumber(ayah.surah);
          const surahEn = surahMeta?.nameTransliterated || `Surah ${ayah.surah}`;
          const surahAr = surahMeta?.nameArabic || '';

          let chapterLabel: string;
          if (lang === 'bn') {
            const rangeStr = segInfo
              ? ` (আয়াত ${formatNum(segInfo.fromAyah)}-${formatNum(segInfo.toAyah)})`
              : '';
            chapterLabel = ayah.segmentLabel ? `${ayah.segmentLabel}${rangeStr}` : `সূরা ${surahBn}${rangeStr}`;
          } else if (lang === 'ar') {
            const rangeStr = segInfo
              ? ` (الآيات ${formatNum(segInfo.fromAyah)}-${formatNum(segInfo.toAyah)})`
              : '';
            chapterLabel = `سورة ${surahAr}${rangeStr}`;
          } else {
            const rangeStr = segInfo ? ` (Verses ${segInfo.fromAyah}-${segInfo.toAyah})` : '';
            chapterLabel = ayah.segmentLabel ? `${ayah.segmentLabel}${rangeStr}` : `Surah ${surahEn}${rangeStr}`;
          }

          items.push({
            frame: currentFrame,
            seconds: isStart ? 0 : seconds,
            timeFormatted,
            label: chapterLabel,
            surah: ayah.surah,
            ayah: ayah.ayah,
            endAyah: segInfo?.toAyah,
            arabicSnippet: getArabicSnippet(ayah),
            translationSnippet: getTranslationSnippet(ayah),
          });
        }
      }

      currentFrame += ayah.durationInFrames || Math.round(5 * fps);
    }

    if (isOutroActive) {
      const outroSeconds = currentFrame / fps;
      items.push({
        frame: currentFrame,
        seconds: outroSeconds,
        timeFormatted: formatTimeCode(outroSeconds),
        label: outroLabel,
        surah: config.surahNumber,
      });
    }
  } else if (groupingMode === 'auto-safe' || groupingMode === 'every-5' || groupingMode === 'every-10') {
    // Build raw linear events first
    interface RawVerseEvent {
      startFrame: number;
      endFrame: number;
      ayah: AyahSequenceData;
    }
    const verseEvents: RawVerseEvent[] = [];
    currentFrame = preAyahFrames;

    for (let i = 0; i < ayahs.length; i++) {
      const ayah = ayahs[i];
      const dur = ayah.durationInFrames || Math.round(5 * fps);
      const startF = currentFrame;
      const endF = currentFrame + dur;
      currentFrame = endF;

      if (ayah.isInterstitial) continue;
      verseEvents.push({ startFrame: startF, endFrame: endF, ayah });
    }

    const totalEndFrame = currentFrame + (isOutroActive ? Math.max(1, Math.round((config.outroVideoDurationSeconds || 4) * fps)) : 0);

    if (verseEvents.length === 0) {
      if (preAyahFrames > 0 || isOutroActive) {
        items.push({
          frame: 0,
          seconds: 0,
          timeFormatted: '00:00',
          label: introLabel,
          surah: config.surahNumber,
        });
      }
    } else if (groupingMode === 'auto-safe') {
      const includeIntroSeparately = preAyahFrames >= 10 * fps;
      if (includeIntroSeparately) {
        items.push({
          frame: 0,
          seconds: 0,
          timeFormatted: '00:00',
          label: introLabel,
          surah: config.surahNumber,
        });
      }

      const regularEvents = verseEvents;
      let batchStartIdx = 0;
      while (batchStartIdx < regularEvents.length) {
        const firstEvt = regularEvents[batchStartIdx];
        const isFirstCluster = items.length === 0;
        const clusterStartFrame = isFirstCluster ? 0 : firstEvt.startFrame;

        let batchEndIdx = batchStartIdx;
        // Advance until cluster duration >= 10 seconds (or Surah changes)
        while (batchEndIdx + 1 < regularEvents.length) {
          const curEvt = regularEvents[batchEndIdx];
          const nextEvt = regularEvents[batchEndIdx + 1];
          const elapsedSec = (nextEvt.startFrame - clusterStartFrame) / fps;
          if (curEvt.ayah.surah !== nextEvt.ayah.surah) {
            if (elapsedSec >= 10) break;
          }
          if (elapsedSec >= 10) {
            // Check remaining time after nextEvt to avoid creating a tiny final trailing chapter < 10s
            const endBoundary = isOutroActive && (totalEndFrame - currentFrame) / fps >= 10 ? currentFrame : totalEndFrame;
            const remainingSec = (endBoundary - nextEvt.startFrame) / fps;
            if (remainingSec >= 10) {
              break;
            }
          }
          batchEndIdx++;
        }

        const lastEvt = regularEvents[batchEndIdx];
        // Pick representative verse > 0 if preamble merged into first cluster
        const firstPositive = regularEvents.slice(batchStartIdx, batchEndIdx + 1).find((e) => e.ayah.ayah > 0);
        const startAyahNum = firstPositive ? firstPositive.ayah.ayah : firstEvt.ayah.ayah;
        const endAyahNum = Math.max(startAyahNum, lastEvt.ayah.ayah);

        items.push({
          frame: clusterStartFrame,
          seconds: clusterStartFrame / fps,
          timeFormatted: isFirstCluster ? '00:00' : formatTimeCode(clusterStartFrame / fps),
          label: formatAyahRangeChapterLabel(
            firstEvt.ayah.surah,
            startAyahNum,
            endAyahNum,
            lang,
            formatNum,
            isSalat
          ),
          surah: firstEvt.ayah.surah,
          ayah: startAyahNum,
          endAyah: endAyahNum,
          arabicSnippet: getArabicSnippet((firstPositive || firstEvt).ayah),
          translationSnippet: getTranslationSnippet((firstPositive || firstEvt).ayah),
        });

        batchStartIdx = batchEndIdx + 1;
      }

      if (isOutroActive && (totalEndFrame - currentFrame) / fps >= 10 && (currentFrame - (items[items.length - 1]?.frame || 0)) / fps >= 10) {
        const outroSec = currentFrame / fps;
        items.push({
          frame: currentFrame,
          seconds: outroSec,
          timeFormatted: formatTimeCode(outroSec),
          label: outroLabel,
          surah: config.surahNumber,
        });
      }
    } else {
      // 'every-5' or 'every-10'
      const step = groupingMode === 'every-10' ? 10 : 5;
      if (preAyahFrames > 0) {
        items.push({
          frame: 0,
          seconds: 0,
          timeFormatted: '00:00',
          label: introLabel,
          surah: config.surahNumber,
        });
      }

      let idx = 0;
      while (idx < verseEvents.length) {
        const firstEvt = verseEvents[idx];
        const isFirst = items.length === 0;
        const startFrame = isFirst ? 0 : firstEvt.startFrame;

        if (firstEvt.ayah.ayah <= 0) {
          items.push({
            frame: startFrame,
            seconds: startFrame / fps,
            timeFormatted: isFirst ? '00:00' : formatTimeCode(startFrame / fps),
            label: formatAyahRangeChapterLabel(firstEvt.ayah.surah, firstEvt.ayah.ayah, firstEvt.ayah.ayah, lang, formatNum, isSalat),
            surah: firstEvt.ayah.surah,
            ayah: firstEvt.ayah.ayah,
            arabicSnippet: getArabicSnippet(firstEvt.ayah),
            translationSnippet: getTranslationSnippet(firstEvt.ayah),
          });
          idx++;
          continue;
        }

        let endIdx = idx;
        while (
          endIdx + 1 < verseEvents.length &&
          endIdx - idx + 1 < step &&
          verseEvents[endIdx + 1].ayah.surah === firstEvt.ayah.surah
        ) {
          endIdx++;
        }
        const lastEvt = verseEvents[endIdx];
        items.push({
          frame: startFrame,
          seconds: startFrame / fps,
          timeFormatted: isFirst ? '00:00' : formatTimeCode(startFrame / fps),
          label: formatAyahRangeChapterLabel(
            firstEvt.ayah.surah,
            firstEvt.ayah.ayah,
            lastEvt.ayah.ayah,
            lang,
            formatNum,
            isSalat
          ),
          surah: firstEvt.ayah.surah,
          ayah: firstEvt.ayah.ayah,
          endAyah: lastEvt.ayah.ayah,
          arabicSnippet: getArabicSnippet(firstEvt.ayah),
          translationSnippet: getTranslationSnippet(firstEvt.ayah),
        });
        idx = endIdx + 1;
      }

      if (isOutroActive) {
        const outroSec = currentFrame / fps;
        items.push({
          frame: currentFrame,
          seconds: outroSec,
          timeFormatted: formatTimeCode(outroSec),
          label: outroLabel,
          surah: config.surahNumber,
        });
      }
    }
  } else {
    // -------------------------------------------------------------
    // STANDARD / EVERY-AYAH CHAPTERS (Backwards-compatible default)
    // -------------------------------------------------------------
    if (preAyahFrames > 0) {
      items.push({
        frame: 0,
        seconds: 0,
        timeFormatted: '00:00',
        label: introLabel,
        surah: config.surahNumber,
      });
      currentFrame += preAyahFrames;
    }

    for (let i = 0; i < ayahs.length; i++) {
      const ayah = ayahs[i];
      const seconds = currentFrame / fps;

      if (ayah.isInterstitial) {
        if (items.length === 0) {
          items.push({
            frame: 0,
            seconds: 0,
            timeFormatted: '00:00',
            label: lang === 'bn' ? 'সালাত শুরু' : lang === 'ar' ? 'بداية الصلاة' : 'Prayer Begins',
            surah: ayah.surah,
          });
        } else if (ayah.segmentId === 'tail_ruku_sujood') {
          items.push({
            frame: currentFrame,
            seconds,
            timeFormatted: formatTimeCode(seconds),
            label: lang === 'bn' ? 'রুকু ও সিজদা' : lang === 'ar' ? 'الركوع والسجود' : 'Ruku & Sujood',
            surah: ayah.surah,
          });
        }
        currentFrame += ayah.durationInFrames || Math.round(5 * fps);
        continue;
      }

      const timeFormatted = items.length === 0 ? '00:00' : formatTimeCode(seconds);
      const label = formatAyahRangeChapterLabel(ayah.surah, ayah.ayah, ayah.ayah, lang, formatNum, isSalat);

      items.push({
        frame: currentFrame,
        seconds: items.length === 0 ? 0 : seconds,
        timeFormatted,
        label,
        surah: ayah.surah,
        ayah: ayah.ayah,
        arabicSnippet: getArabicSnippet(ayah),
        translationSnippet: getTranslationSnippet(ayah),
      });

      currentFrame += ayah.durationInFrames || Math.round(5 * fps);
    }

    if (isOutroActive) {
      const outroSeconds = currentFrame / fps;
      items.push({
        frame: currentFrame,
        seconds: outroSeconds,
        timeFormatted: formatTimeCode(outroSeconds),
        label: outroLabel,
        surah: config.surahNumber,
      });
    }
  }

  // YouTube rule: First chapter MUST be 00:00
  if (items.length > 0 && items[0].timeFormatted !== '00:00') {
    items[0].timeFormatted = '00:00';
    items[0].seconds = 0;
    items[0].frame = 0;
  }

  // Apply custom inline chapter label overrides (if provided)
  if (options?.chapterLabelOverrides) {
    for (let i = 0; i < items.length; i++) {
      const override = options.chapterLabelOverrides[i];
      if (typeof override === 'string' && override.trim().length > 0) {
        items[i].label = override.trim();
      }
    }
  }

  return items;
}

/**
 * Validates YouTube's official Video Chapters rules:
 * 1) First chapter starts at 00:00
 * 2) At least 3 chapters
 * 3) Every chapter lasts at least 10 seconds
 */
export function validateYouTubeChapters(
  timestamps: YouTubeTimestampItem[],
  totalDurationSeconds?: number
): ChapterComplianceResult {
  const issues: string[] = [];
  const startsAtZero = timestamps.length > 0 && timestamps[0].timeFormatted === '00:00';
  const hasMinThreeChapters = timestamps.length >= 3;
  const shortChapters: ChapterComplianceResult['shortChapters'] = [];

  if (timestamps.length === 0) {
    return {
      isCompliant: false,
      startsAtZero: false,
      hasMinThreeChapters: false,
      shortChapters: [],
      issues: ['No chapters generated.'],
    };
  }

  if (!startsAtZero) {
    issues.push('First chapter must start at 00:00.');
  }
  if (!hasMinThreeChapters) {
    issues.push(`At least 3 chapters required by YouTube (currently ${timestamps.length}).`);
  }

  for (let i = 0; i < timestamps.length; i++) {
    const cur = timestamps[i];
    const nextSec =
      i + 1 < timestamps.length
        ? timestamps[i + 1].seconds
        : typeof totalDurationSeconds === 'number' && totalDurationSeconds > cur.seconds
        ? totalDurationSeconds
        : cur.seconds + 10; // Assume >=10s if caller didn't pass total duration
    const dur = Math.max(0, nextSec - cur.seconds);
    if (dur < 10) {
      shortChapters.push({
        index: i,
        label: cur.label,
        timeFormatted: cur.timeFormatted,
        durationSeconds: Math.round(dur * 10) / 10,
      });
    }
  }

  if (shortChapters.length > 0) {
    issues.push(
      `${shortChapters.length} chapter(s) are shorter than YouTube’s 10-second minimum (YouTube disables chapters if any chapter is < 10s).`
    );
  }

  return {
    isCompliant: startsAtZero && hasMinThreeChapters && shortChapters.length === 0,
    startsAtZero,
    hasMinThreeChapters,
    shortChapters,
    issues,
  };
}

/**
 * Formats timestamps into YouTube-ready chapter block
 */
export function formatTimestampsForYouTube(
  timestamps: YouTubeTimestampItem[],
  format: 'compact' | 'with-arabic' | 'with-translation' = 'compact'
): string {
  return timestamps
    .map((item) => {
      let line = `${item.timeFormatted} - ${item.label}`;
      if (format === 'with-arabic' && item.arabicSnippet) {
        line += ` (${item.arabicSnippet})`;
      } else if (format === 'with-translation' && item.translationSnippet) {
        line += ` • "${item.translationSnippet}"`;
      }
      return line;
    })
    .join('\n');
}

/**
 * Generates dignified, SEO-optimized title options in Bengali, English, or Arabic.
 * Supports Shorts mode, Salat Jama'ah multi-Surah, and Famous Passage auto-detection.
 */
export function generateYouTubeTitles(
  config: VideoTemplateConfig,
  reciterInfo?: ReciterInfo,
  options?: {
    language?: SeoLanguage;
    digitFormat?: 'bengali' | 'english' | 'arabic';
    videoFormatMode?: VideoFormatMode;
    salatPrayerType?: SalatPrayerType;
    salatImamTitle?: SalatImamTitle;
  },
  customTimestamp?: any
): { id: string; label: string; text: string; angle?: 'search' | 'reflective' | 'bilingual' | 'shorts' }[] {
  const lang: SeoLanguage = options?.language || 'bn';
  const formatNum = createDigitFormatter(lang, options?.digitFormat);
  const resolvedFormat = resolveVideoFormat(config, [], options?.videoFormatMode);
  const isSalat = isSalatJammatManifest(customTimestamp);
  const salatMeta = isSalat ? extractSalatMetadata(customTimestamp, options) : null;

  if (isSalat && salatMeta) {
    const { reciterBn, reciterEn, reciterAr, reciterStyle } = resolveSeoReciterStrings(
      reciterInfo,
      'Congregational Prayer'
    );

    if (lang === 'ar') {
      if (resolvedFormat === 'shorts') {
        return [
          {
            id: 'ar-salat-shorts-1',
            label: '📱 تلاوة قصيرة (#Shorts)',
            angle: 'shorts',
            text: `${salatMeta.prayerNameAr}: ${salatMeta.combinedSurahsAr} | ${reciterAr} #Shorts`,
          },
          {
            id: 'ar-salat-shorts-2',
            label: '🕌 خاشعة ومؤثرة (#Shorts)',
            angle: 'reflective',
            text: `تلاوة خاشعة من ${salatMeta.prayerNameAr} • ${salatMeta.combinedSurahsAr} | ${reciterAr}`,
          },
        ];
      }
      return [
        {
          id: 'ar-salat-standard',
          label: '🕌 تلاوة صلاة رسمية (Search-First)',
          angle: 'search',
          text: `${salatMeta.prayerNameAr} | ${salatMeta.combinedSurahsAr} (${salatMeta.rakahsTextAr}) | ${salatMeta.imamTitleAr}: ${reciterAr}`,
        },
        {
          id: 'ar-salat-reflective',
          label: '✨ تلاوة خاشعة ومطمئنة (Reflective)',
          angle: 'reflective',
          text: `تلاوة خاشعة تلامس القلوب من ${salatMeta.prayerNameAr} | ${salatMeta.combinedSurahsAr} | ${reciterAr}`,
        },
        {
          id: 'ar-salat-complete',
          label: '📖 مع الترجمة وجودة عالية (Full HD/4K)',
          angle: 'search',
          text: `${salatMeta.combinedSurahsAr} كاملة من ${salatMeta.prayerNameAr} بصوت ${reciterAr}`,
        },
        {
          id: 'ar-salat-bilingual',
          label: '🌙 ثنائي اللغة عربي + إنجليزي (Bilingual)',
          angle: 'bilingual',
          text: `${salatMeta.prayerNameAr} - ${salatMeta.combinedSurahsAr} | ${reciterAr} (${salatMeta.prayerNameEn})`,
        },
      ];
    }

    if (lang === 'bn') {
      if (resolvedFormat === 'shorts') {
        return [
          {
            id: 'bn-salat-shorts-1',
            label: '📱 শর্টস ফরম্যাট (#Shorts)',
            angle: 'shorts',
            text: `${salatMeta.prayerNameBn}: ${salatMeta.combinedSurahsBn} | ${reciterBn} #Shorts`,
          },
          {
            id: 'bn-salat-shorts-2',
            label: '🕌 হৃদয়গ্রাহী শর্টস তিলাওয়াত',
            angle: 'reflective',
            text: `মন জুড়ানো ${salatMeta.prayerNameBn} | ${salatMeta.combinedSurahsBn} | ${reciterBn}`,
          },
        ];
      }

      return [
        {
          id: 'bn-salat-standard',
          label: '🕌 সালাত ও ইমাম তিলাওয়াত (Search-First)',
          angle: 'search',
          text: `[${salatMeta.prayerNameBn}] ${salatMeta.combinedSurahsBn} (${salatMeta.rakahsTextBn}) | ${salatMeta.imamTitleBn} ${reciterBn}`,
        },
        {
          id: 'bn-salat-soothing',
          label: '🎧 মন জুড়ানো সালাত তিলাওয়াত (Reflective)',
          angle: 'reflective',
          text: `মন জুড়ানো ${salatMeta.prayerNameBn} তিলাওয়াত | ${salatMeta.combinedSurahsBn} | ${reciterBn}`,
        },
        {
          id: 'bn-salat-pure-prayer',
          label: '🌙 পবিত্র নামাজ তিলাওয়াত (Standard Prayer)',
          angle: 'search',
          text: `পবিত্র ${salatMeta.prayerNameBn} তিলাওয়াত - ${salatMeta.combinedSurahsBn} | ক্বারী ${reciterBn}`,
        },
        {
          id: 'bn-salat-bilingual',
          label: '📖 আরবি ও বাংলা দ্বৈত টাইটেল (Bilingual)',
          angle: 'bilingual',
          text: `${salatMeta.combinedSurahsAr} | ${salatMeta.prayerNameBn} (${salatMeta.rakahsTextBn}) | ${reciterBn}`,
        },
        {
          id: 'bn-salat-emotional',
          label: '✨ ভাবগম্ভীর ও হৃদয় ছোঁয়া (Peaceful Prayer)',
          angle: 'reflective',
          text: `হৃদয় ছোঁয়া ভাবগম্ভীর সালাত তিলাওয়াত | ${salatMeta.combinedSurahsBn} | ${reciterBn}`,
        },
      ];
    }

    // English Salat
    if (resolvedFormat === 'shorts') {
      return [
        {
          id: 'en-salat-shorts-1',
          label: '📱 Shorts Concise (#Shorts)',
          angle: 'shorts',
          text: `${salatMeta.prayerNameEn}: ${salatMeta.combinedSurahsEn} | ${reciterEn} #Shorts`,
        },
        {
          id: 'en-salat-shorts-2',
          label: '🕌 Peaceful Prayer Clip',
          angle: 'reflective',
          text: `Peaceful ${salatMeta.prayerNameEn} (${salatMeta.combinedSurahsEn}) - ${reciterEn}`,
        },
      ];
    }

    return [
      {
        id: 'en-salat-standard',
        label: '🕌 Prayer & Imam Search-First',
        angle: 'search',
        text: `${salatMeta.prayerNameEn} Recitation | ${salatMeta.combinedSurahsEn} (${salatMeta.rakahsTextEn}) | ${salatMeta.imamTitleEn} ${reciterEn}`,
      },
      {
        id: 'en-salat-soothing',
        label: '✨ Heart Soothing & Peaceful',
        angle: 'reflective',
        text: `Heart Soothing ${salatMeta.prayerNameEn} - ${salatMeta.combinedSurahsEn} | ${reciterEn}${reciterStyle}`,
      },
      {
        id: 'en-salat-complete-4k',
        label: '⭐ Complete 4K Prayer Recording',
        angle: 'search',
        text: `${salatMeta.prayerNameEn} | ${salatMeta.combinedSurahsEn} (${salatMeta.rakahsTextEn}) | 4K Quran with Subtitles`,
      },
      {
        id: 'en-salat-bilingual',
        label: '🌙 Bilingual (Arabic + English)',
        angle: 'bilingual',
        text: `${salatMeta.combinedSurahsAr} - ${salatMeta.prayerNameEn} Recited by ${reciterEn}`,
      },
      {
        id: 'en-salat-subtitles',
        label: '📖 Prayer with Translation',
        angle: 'search',
        text: `Congregational Salat Recitation with Subtitles [${salatMeta.combinedSurahsEn}] - ${reciterEn}`,
      },
    ];
  }

  // Standard Surah / Passage Mode
  const surah = getSurahByNumber(config.surahNumber);
  const isFull = config.fromAyah === 1 && config.toAyah === surah.totalAyahs;
  const passage = detectFamousPassage(config.surahNumber, config.fromAyah, config.toAyah);
  const practiceRaw = getIslamicPracticeById(config.islamicPracticeId);
  const practice = practiceRaw && practiceRaw.surah === config.surahNumber ? practiceRaw : undefined;

  const { reciterBn, reciterEn, reciterAr, reciterStyle } = resolveSeoReciterStrings(
    reciterInfo,
    'Holy Quran Recitation'
  );

  if (lang === 'ar') {
    const rangeAr = isFull
      ? 'كاملة'
      : config.fromAyah === config.toAyah
      ? `الآية ${formatNum(config.fromAyah)}`
      : `الآيات ${formatNum(config.fromAyah)}-${formatNum(config.toAyah)}`;

    if (resolvedFormat === 'shorts') {
      return [
        ...(practice
          ? [
              {
                id: 'ar-practice-shorts',
                label: `✦ ${practice.occasionLabel.ar} (#Shorts)`,
                angle: 'shorts' as const,
                text: `${practice.occasionLabel.ar} • سورة ${surah.nameArabic} | ${reciterAr} #Shorts`,
              },
            ]
          : []),
        {
          id: 'ar-shorts-1',
          label: '📱 شورتس موجز (#Shorts)',
          angle: 'shorts',
          text: passage
            ? `${passage.name.ar} بصوت ${reciterAr} #Shorts`
            : `سورة ${surah.nameArabic} (${rangeAr}) | ${reciterAr} #Shorts`,
        },
        {
          id: 'ar-shorts-2',
          label: '✨ تدبر وخشوع (#Shorts)',
          angle: 'reflective',
          text: passage
            ? `${passage.shortHook.ar} • ${passage.name.ar} | ${reciterAr}`
            : `تلاوة هادئة من سورة ${surah.nameArabic} | ${reciterAr}`,
        },
      ];
    }

    const titlesAr: { id: string; label: string; text: string; angle: 'search' | 'reflective' | 'bilingual' }[] = [];
    if (practice) {
      titlesAr.push({
        id: 'ar-practice-primary',
        label: `✦ ${practice.occasionLabel.ar} (Practice Target)`,
        angle: 'search',
        text: `${practice.name.ar} | القارئ ${reciterAr}`,
      });
    }
    if (passage) {
      titlesAr.push({
        id: 'ar-passage-primary',
        label: '📖 عنوان المقطع المبارك (Passage Search)',
        angle: 'search',
        text: `${passage.name.ar} (سورة ${surah.nameArabic} ${rangeAr}) | القارئ ${reciterAr}`,
      });
    }
    titlesAr.push(
      {
        id: 'ar-clean-standard',
        label: '✨ قياسي واضح للبحث (Search-First)',
        angle: 'search',
        text: `سورة ${surah.nameArabic} ${rangeAr} | القارئ ${reciterAr}`,
      },
      {
        id: 'ar-tranquil',
        label: '🌙 تلاوة خاشعة ومطمئنة (Reflective)',
        angle: 'reflective',
        text: `تلاوة خاشعة تريح القلوب — سورة ${surah.nameArabic} (${rangeAr}) | ${reciterAr}`,
      },
      {
        id: 'ar-translated',
        label: '📜 مع النص القرآني والتدبر (Study)',
        angle: 'search',
        text: `سورة ${surah.nameArabic} ${isFull ? 'كاملة' : `(${rangeAr})`} — تلاوة مرتلة | ${reciterAr}`,
      },
      {
        id: 'ar-bilingual',
        label: '🕌 ثنائي اللغة عربي + إنجليزي (Bilingual)',
        angle: 'bilingual',
        text: `سورة ${surah.nameArabic} ${rangeAr} | Surah ${surah.nameTransliterated} | ${reciterAr}`,
      }
    );
    return titlesAr;
  }

  if (lang === 'bn') {
    const surahBn = getSurahNameLocalized(config.surahNumber, 'bn');
    const arabicName = surah.nameArabic;
    const rangeText = isFull
      ? 'সম্পূর্ণ'
      : config.fromAyah === config.toAyah
      ? `আয়াত ${formatNum(config.fromAyah)}`
      : `আয়াত ${formatNum(config.fromAyah)}-${formatNum(config.toAyah)}`;
    const fullSurahText = isFull ? 'সম্পূর্ণ তিলাওয়াত' : rangeText;

    if (resolvedFormat === 'shorts') {
      return [
        ...(practice
          ? [
              {
                id: 'bn-practice-shorts',
                label: `✦ ${practice.occasionLabel.bn} (#Shorts)`,
                angle: 'shorts' as const,
                text: `${practice.occasionLabel.bn}: সূরা ${surahBn} | ${reciterBn} #Shorts`,
              },
            ]
          : []),
        {
          id: 'bn-shorts-1',
          label: '📱 শর্টস ফরম্যাট (#Shorts)',
          angle: 'shorts',
          text: passage
            ? `${passage.name.bn} — ${reciterBn} #Shorts`
            : `সূরা ${surahBn} (${rangeText}) | ${reciterBn} #Shorts`,
        },
        {
          id: 'bn-shorts-2',
          label: '✨ হৃদয় প্রশান্তির তিলাওয়াত',
          angle: 'reflective',
          text: passage
            ? `${passage.shortHook.bn} • সূরা ${surahBn} | ${reciterBn}`
            : `প্রশান্তিময় কুরআন তিলাওয়াত: সূরা ${surahBn} | ${reciterBn}`,
        },
      ];
    }

    const titlesBn: { id: string; label: string; text: string; angle: 'search' | 'reflective' | 'bilingual' }[] = [];
    if (practice) {
      titlesBn.push({
        id: 'bn-practice-primary',
        label: `✦ ${practice.occasionLabel.bn} (Practice Target)`,
        angle: 'search',
        text: `${practice.name.bn} | ${reciterBn}`,
      });
    }
    if (passage) {
      titlesBn.push({
        id: 'bn-passage-featured',
        label: '📖 বিশেষ আয়াত শিরোনাম (Passage Search)',
        angle: 'search',
        text: `${passage.name.bn} (সূরা ${surahBn} ${rangeText}) বাংলা অর্থসহ | ${reciterBn}`,
      });
    }

    titlesBn.push(
      {
        id: 'bn-clean-standard',
        label: '✨ সাধারণ ও মার্জিত (Search-First)',
        angle: 'search',
        text: `সূরা ${surahBn} - ${fullSurahText} | ${reciterBn}`,
      },
      {
        id: 'bn-with-translation',
        label: '📖 বাংলা অনুবাদসহ (With Translation)',
        angle: 'search',
        text: `সূরা ${surahBn} (${rangeText}) বাংলা অনুবাদসহ | ${reciterBn}`,
      },
      {
        id: 'bn-pure-recitation',
        label: '🌙 পবিত্র কুরআন তিলাওয়াত (Tilawat)',
        angle: 'search',
        text: `পবিত্র কুরআন তিলাওয়াত - সূরা ${surahBn} | ক্বারী ${reciterBn}`,
      },
      {
        id: 'bn-bilingual',
        label: '🕌 আরবি ও বাংলা দ্বৈত টাইটেল (Bilingual)',
        angle: 'bilingual',
        text: `سورة ${arabicName} | সূরা ${surahBn} (${rangeText}) | ${reciterBn}`,
      },
      {
        id: 'bn-soothing',
        label: '🎧 প্রশান্তিময় ও স্পষ্ট তিলাওয়াত (Reflective)',
        angle: 'reflective',
        text: `সূরা ${surahBn} - মন জুড়ানো সুন্দর তিলাওয়াত | ${reciterBn}`,
      }
    );

    return titlesBn;
  }

  // English Mode
  const surahName = surah.nameTransliterated;
  const arabicName = surah.nameArabic;
  const rangeText = isFull
    ? 'Full Surah'
    : config.fromAyah === config.toAyah
    ? `Ayah ${config.fromAyah}`
    : `Ayah ${config.fromAyah}-${config.toAyah}`;
  const meaningText = surah.nameEnglish ? ` (${surah.nameEnglish})` : '';

  if (resolvedFormat === 'shorts') {
    return [
      ...(practice
        ? [
            {
              id: 'en-practice-shorts',
              label: `✦ ${practice.occasionLabel.en} (#Shorts)`,
              angle: 'shorts' as const,
              text: `${practice.occasionLabel.en}: Surah ${surahName} | ${reciterEn} #Shorts`,
            },
          ]
        : []),
      {
        id: 'en-shorts-1',
        label: '📱 Shorts Concise (#Shorts)',
        angle: 'shorts',
        text: passage
          ? `${passage.name.en} — ${reciterEn} #Shorts`
          : `Surah ${surahName} (${rangeText}) | ${reciterEn} #Shorts`,
      },
      {
        id: 'en-shorts-2',
        label: '✨ Peaceful Reflection Clip',
        angle: 'reflective',
        text: passage
          ? `${passage.shortHook.en} • ${passage.name.en} | ${reciterEn}`
          : `Tranquil Recitation of Surah ${surahName} | ${reciterEn}`,
      },
    ];
  }

  const titlesEn: { id: string; label: string; text: string; angle: 'search' | 'reflective' | 'bilingual' }[] = [];
  if (practice) {
    titlesEn.push({
      id: 'en-practice-primary',
      label: `✦ ${practice.occasionLabel.en} (Practice Target)`,
      angle: 'search',
      text: `${practice.name.en} (${rangeText}) | ${reciterEn}`,
    });
  }
  if (passage) {
    titlesEn.push({
      id: 'en-passage-featured',
      label: '📖 Famous Passage (Search-First)',
      angle: 'search',
      text: `${passage.name.en} — Surah ${surahName} (${config.surahNumber}:${config.fromAyah}${config.fromAyah !== config.toAyah ? `-${config.toAyah}` : ''}) | ${reciterEn}`,
    });
  }

  titlesEn.push(
    {
      id: 'seo-complete-4k',
      label: '⭐ Search-First (Complete & Clear)',
      angle: 'search',
      text: `Surah ${surahName} (${rangeText}) | ${reciterEn}${reciterStyle} | Quran Recitation`,
    },
    {
      id: 'heart-soothing',
      label: '✨ Reflective & Tranquil',
      angle: 'reflective',
      text: `Tranquil Recitation of Surah ${surahName}${meaningText} | ${reciterEn}`,
    },
    {
      id: 'bilingual-arabic',
      label: '🌙 Bilingual (Arabic + English)',
      angle: 'bilingual',
      text: `سورة ${arabicName} - Surah ${surahName} (${rangeText}) | Recited by ${reciterEn}`,
    },
    {
      id: 'study-reflection',
      label: '📖 Study & Subtitles Focused',
      angle: 'search',
      text: `Surah ${surahName} with Arabic & English Subtitles [${rangeText}] - ${reciterEn}`,
    },
    {
      id: 'night-reflection',
      label: '🌌 Night Listening & Tadabbur',
      angle: 'reflective',
      text: `Peaceful Night Recitation: Surah ${surahName} (${rangeText}) | ${reciterEn}`,
    }
  );

  return titlesEn;
}

/**
 * Generates clean, focused hashtags (respecting YouTube's 3-featured / <=5 optimal guideline).
 */
export function generateYouTubeHashtags(
  config: VideoTemplateConfig,
  reciterInfo?: ReciterInfo,
  options?: {
    language?: SeoLanguage;
    videoFormatMode?: VideoFormatMode;
    salatPrayerType?: SalatPrayerType;
    salatImamTitle?: SalatImamTitle;
  },
  customTimestamp?: any
): string[] {
  const lang: SeoLanguage = options?.language || 'bn';
  const resolvedFormat = resolveVideoFormat(config, [], options?.videoFormatMode);
  const isSalat = isSalatJammatManifest(customTimestamp);
  const salatMeta = isSalat ? extractSalatMetadata(customTimestamp, options) : null;
  const surah = getSurahByNumber(config.surahNumber);

  const tags: string[] = [];
  if (resolvedFormat === 'shorts') {
    tags.push('#Shorts');
  }

  if (isSalat && salatMeta) {
    if (lang === 'bn') {
      const cleanPrayer = salatMeta.prayerNameBn.replace(/[\s-]+/g, '_');
      const cleanReciter = getResolvedReciterDisplayName(reciterInfo, 'bn').replace(/[\s-]+/g, '_');
      const surahTags = Array.from(
        new Set(salatMeta.surahs.map((s) => `#সূরা_${s.nameBn.replace(/[\s-]+/g, '_')}`))
      ).slice(0, 2);
      tags.push(`#${cleanPrayer}`, ...surahTags, `#${cleanReciter}`, '#কুরআন_তিলাওয়াত', '#Quran');
    } else if (lang === 'ar') {
      const cleanPrayer = salatMeta.prayerNameAr.replace(/[\s-]+/g, '_');
      const cleanReciter = getResolvedReciterDisplayName(reciterInfo, 'ar').replace(/[\s-]+/g, '_');
      const surahTags = Array.from(
        new Set(salatMeta.surahs.map((s) => `#سورة_${s.nameAr.replace(/[\s-]+/g, '_')}`))
      ).slice(0, 2);
      tags.push(`#${cleanPrayer}`, ...surahTags, `#${cleanReciter}`, '#تلاوة_القرآن', '#القرآن_الكريم');
    } else {
      const cleanPrayer = salatMeta.prayerNameEn.replace(/[^a-zA-Z0-9]/g, '');
      const cleanReciter = (reciterInfo?.name || 'Quran').replace(/[^a-zA-Z0-9]/g, '');
      const surahTags = Array.from(
        new Set(salatMeta.surahs.map((s) => `#Surah${s.nameEn.replace(/[^a-zA-Z0-9]/g, '')}`))
      ).slice(0, 2);
      tags.push(`#${cleanPrayer}`, '#SalatRecitation', ...surahTags, `#${cleanReciter}`, '#Quran');
    }
  } else {
    const passage = detectFamousPassage(config.surahNumber, config.fromAyah, config.toAyah);
    const practiceRaw = getIslamicPracticeById(config.islamicPracticeId);
    const practice = practiceRaw && practiceRaw.surah === config.surahNumber ? practiceRaw : undefined;
    if (lang === 'bn') {
      const surahBn = getSurahNameLocalized(config.surahNumber, 'bn').replace(/[\s-]+/g, '_');
      const cleanReciter = getResolvedReciterDisplayName(reciterInfo, 'bn').replace(/[\s-]+/g, '_');
      if (practice) tags.push(...practice.hashtags.bn);
      tags.push(`#সূরা_${surahBn}`);
      if (passage) tags.push(`#${passage.name.bn.replace(/[\s-]+/g, '_')}`);
      tags.push(`#${cleanReciter}`, '#কুরআন_তিলাওয়াত', '#বাংলা_অনুবাদ', '#Quran');
    } else if (lang === 'ar') {
      const surahAr = surah.nameArabic.replace(/[\s-]+/g, '_');
      const reciterAr = getResolvedReciterDisplayName(reciterInfo, 'ar').replace(/[\s-]+/g, '_');
      if (practice) tags.push(...practice.hashtags.ar);
      tags.push(`#سورة_${surahAr}`);
      if (passage) tags.push(`#${passage.name.ar.replace(/[\s()-]+/g, '_')}`);
      tags.push(`#${reciterAr}`, '#القرآن_الكريم', '#تلاوة_خاشعة', '#Quran');
    } else {
      const cleanSurah = surah.nameTransliterated.replace(/[^a-zA-Z0-9]/g, '');
      const cleanReciter = (reciterInfo?.name || 'Quran').replace(/[^a-zA-Z0-9]/g, '');
      if (practice) tags.push(...practice.hashtags.en);
      tags.push(`#Surah${cleanSurah}`);
      if (passage) tags.push(`#${passage.name.en.replace(/[^a-zA-Z0-9]/g, '')}`);
      tags.push(`#${cleanReciter}`, '#QuranRecitation', '#HolyQuran', '#Islam');
    }
  }

  // Deduplicate and keep to 5 crisp hashtags (or 6 if #Shorts + Surah + core)
  const seen = new Set<string>();
  return tags
    .filter((t) => {
      const clean = t.trim();
      if (!clean || clean === '#' || seen.has(clean.toLowerCase())) return false;
      seen.add(clean.toLowerCase());
      return true;
    })
    .slice(0, resolvedFormat === 'shorts' ? 4 : 5);
}

/**
 * Formats optional persistent Channel SEO Profile blocks cleanly.
 */
function buildChannelProfileSection(
  profile: Partial<ChannelSeoProfile> | undefined,
  config: VideoTemplateConfig,
  lang: SeoLanguage
): string {
  if (!profile) return '';
  const lines: string[] = [];
  const channelLabel = profile.channelName?.trim() || profile.channelHandle?.trim() || config.channelHandle?.trim();

  if (channelLabel) {
    lines.push(
      lang === 'bn'
        ? `চ্যানেল: ${channelLabel}`
        : lang === 'ar'
        ? `القناة: ${channelLabel}`
        : `Channel: ${channelLabel}`
    );
  }
  if (profile.defaultPlaylistsText?.trim()) {
    lines.push(profile.defaultPlaylistsText.trim());
  }
  if (profile.socialLinksText?.trim()) {
    lines.push(profile.socialLinksText.trim());
  }
  if (profile.audioVisualCreditsText?.trim()) {
    lines.push(profile.audioVisualCreditsText.trim());
  }
  if (profile.reusePolicyText?.trim()) {
    lines.push(profile.reusePolicyText.trim());
  }

  return lines.join('\n\n').trim();
}

/**
 * Replaces {{token}} variables in a user-authored custom description template.
 */
export function renderCustomDescriptionTemplate(
  template: string,
  tokens: Record<string, string>
): string {
  let out = template || '';
  for (const [key, val] of Object.entries(tokens)) {
    out = out.split(`{{${key}}}`).join(val ?? '');
  }
  // Collapse 3+ consecutive newlines caused by optional empty blocks
  return out.replace(/\n{3,}/g, '\n\n').trim();
}

/**
 * Generates complete YouTube Video Description (Clean, Detailed, or Custom Template) in BN, EN, or AR.
 */
export function generateYouTubeDescription(
  config: VideoTemplateConfig,
  ayahs: AyahSequenceData[],
  reciterInfo?: ReciterInfo,
  options: YouTubeDescriptionOptions = DEFAULT_DESCRIPTION_OPTIONS,
  customTimestamp?: any
): string {
  const lang: SeoLanguage = options.language || 'bn';
  const formatNum = createDigitFormatter(lang, options.digitFormat);
  const resolvedFormat = resolveVideoFormat(config, ayahs, options.videoFormatMode);
  const isSalat = isSalatJammatManifest(customTimestamp);
  const salatMeta = isSalat ? extractSalatMetadata(customTimestamp, options) : null;
  const surah = getSurahByNumber(config.surahNumber);
  const isFull = config.fromAyah === 1 && config.toAyah === surah.totalAyahs;
  const passage = detectFamousPassage(config.surahNumber, config.fromAyah, config.toAyah);
  const practiceRaw = getIslamicPracticeById(config.islamicPracticeId);
  const practice = practiceRaw && practiceRaw.surah === config.surahNumber ? practiceRaw : undefined;

  const surahBn = getSurahNameLocalized(config.surahNumber, 'bn');
  const surahEn = surah.nameTransliterated;
  const surahAr = surah.nameArabic;
  const meaningBn = getSurahMeaningLocalized(config.surahNumber, 'bn');
  const meaningEn = surah.nameEnglish;
  const { reciterBn, reciterEn, reciterAr, reciterStyle } = resolveSeoReciterStrings(
    reciterInfo,
    'Noble Quran Recitation'
  );
  const translationBookBn = getTranslationBookNameLocalized(config, 'bn') || 'বাংলা অনুবাদ';
  const translationBookEn = getTranslationBookName(config);
  const hashtags = generateYouTubeHashtags(config, reciterInfo, options, customTimestamp);
  const hashtagsLine = hashtags.join(' ');
  const channelSection =
    options.includeChannelFooter !== false
      ? buildChannelProfileSection(
          {
            ...options.channelProfile,
            channelName: options.channelProfile?.channelName || options.customChannelName,
          },
          config,
          lang
        )
      : '';

  const timestamps = options.includeTimestamps
    ? calculateYouTubeTimestamps(
        config,
        ayahs,
        {
          language: lang,
          digitFormat: options.digitFormat,
          chapterGroupingMode: options.chapterGroupingMode,
          chapterLabelOverrides: options.chapterLabelOverrides,
          salatPrayerType: options.salatPrayerType,
          salatChapterMode: options.salatChapterMode,
        },
        customTimestamp
      )
    : [];
  const timestampsFormatted = formatTimestampsForYouTube(timestamps, options.timestampFormat);

  // Custom Template Mode (uses {{token}} replacement)
  if (options.mode === 'template' && options.channelProfile?.customDescriptionTemplate?.trim()) {
    const authVirtue = AUTHENTIC_SURAH_VIRTUES[config.surahNumber];
    const surahTheme = SURAH_THEMES_114[config.surahNumber]?.theme[lang] || '';
    const virtueText = passage?.virtue?.[lang]
      ? `${passage.virtue[lang]}${passage.hadithRef?.[lang] ? ` [${passage.hadithRef[lang]}]` : ''}`
      : authVirtue
      ? `${authVirtue.virtue[lang]} [${authVirtue.hadithRef[lang]}]`
      : '';

    const ayahRangeDisplay =
      lang === 'bn'
        ? isFull
          ? `সম্পূর্ণ সূরা (${formatNum(surah.totalAyahs)} আয়াত)`
          : `আয়াত ${formatNum(config.fromAyah)}-${formatNum(config.toAyah)}`
        : lang === 'ar'
        ? isFull
          ? `كاملة (${formatNum(surah.totalAyahs)} آية)`
          : `الآيات ${formatNum(config.fromAyah)}-${formatNum(config.toAyah)}`
        : isFull
        ? `Full Surah (${surah.totalAyahs} Verses)`
        : `Verses ${config.fromAyah}-${config.toAyah}`;

    const reciterForLang = lang === 'bn' ? reciterBn : lang === 'ar' ? reciterAr : `${reciterEn}${reciterStyle}`;
    const transForLang = lang === 'bn' ? translationBookBn : translationBookEn || '';

    return renderCustomDescriptionTemplate(options.channelProfile.customDescriptionTemplate, {
      surah_bn: `সূরা ${surahBn}`,
      surah_en: `Surah ${surahEn}`,
      surah_ar: `سورة ${surahAr}`,
      surah_number: formatNum(surah.number),
      surah_meaning: lang === 'bn' ? meaningBn || meaningEn : meaningEn,
      passage_name: passage ? passage.name[lang] : '',
      practice_name: practice ? practice.name[lang] : '',
      practice_timing: practice ? practice.timing[lang] : '',
      ayah_range: ayahRangeDisplay,
      reciter: reciterForLang,
      translation: transForLang,
      chapters: timestampsFormatted,
      virtue: virtueText,
      theme: surahTheme,
      hashtags: options.includeHashtags ? hashtagsLine : '',
      channel_name: options.channelProfile?.channelName || options.customChannelName || '',
      channel_handle: options.channelProfile?.channelHandle || config.channelHandle || '',
      playlists: options.channelProfile?.defaultPlaylistsText || '',
      social_links: options.channelProfile?.socialLinksText || '',
      credits: options.channelProfile?.audioVisualCreditsText || '',
      reuse_policy: options.channelProfile?.reusePolicyText || '',
    });
  }

  // Shorts Concise Mode (9:16 vertical)
  if (resolvedFormat === 'shorts') {
    const shortLines: string[] = [];
    if (isSalat && salatMeta) {
      if (lang === 'bn') {
        shortLines.push(`${salatMeta.prayerNameBn}: ${salatMeta.combinedSurahsBn} (${salatMeta.rakahsTextBn})`);
        shortLines.push(`${salatMeta.imamTitleBn}: ${reciterBn}`);
      } else if (lang === 'ar') {
        shortLines.push(`${salatMeta.prayerNameAr}: ${salatMeta.combinedSurahsAr} (${salatMeta.rakahsTextAr})`);
        shortLines.push(`${salatMeta.imamTitleAr}: ${reciterAr}`);
      } else {
        shortLines.push(`${salatMeta.prayerNameEn}: ${salatMeta.combinedSurahsEn} (${salatMeta.rakahsTextEn})`);
        shortLines.push(`${salatMeta.imamTitleEn}: ${reciterEn}`);
      }
    } else if (lang === 'bn') {
      const rangeStr = isFull ? `সম্পূর্ণ সূরা` : `আয়াত ${formatNum(config.fromAyah)}-${formatNum(config.toAyah)}`;
      shortLines.push(
        passage
          ? `${passage.name.bn} — সূরা ${surahBn} (${rangeStr})`
          : `সূরা ${surahBn} (${surahAr}) — ${rangeStr}`
      );
      shortLines.push(`ক্বারী: ${reciterBn}${config.showPrimaryTranslation && translationBookBn ? ` | অনুবাদ: ${translationBookBn}` : ''}`);
      if (practice) shortLines.push(`${practice.occasionLabel.bn} — ${practice.timing.bn}`);
      if (passage) shortLines.push(passage.summary.bn);
    } else if (lang === 'ar') {
      const rangeStr = isFull ? `كاملة` : `الآيات ${formatNum(config.fromAyah)}-${formatNum(config.toAyah)}`;
      shortLines.push(passage ? `${passage.name.ar} — سورة ${surahAr} (${rangeStr})` : `سورة ${surahAr} — ${rangeStr}`);
      shortLines.push(`القارئ: ${reciterAr}`);
      if (practice) shortLines.push(`${practice.occasionLabel.ar} — ${practice.timing.ar}`);
      if (passage) shortLines.push(passage.summary.ar);
    } else {
      const rangeStr = isFull ? `Full Surah` : `Ayah ${config.fromAyah}-${config.toAyah}`;
      shortLines.push(
        passage
          ? `${passage.name.en} — Surah ${surahEn} (${rangeStr})`
          : `Surah ${surahEn} (سورة ${surahAr}) — ${rangeStr}`
      );
      shortLines.push(`Reciter: ${reciterEn}${config.showPrimaryTranslation && translationBookEn ? ` | Translation: ${translationBookEn}` : ''}`);
      if (practice) shortLines.push(`${practice.occasionLabel.en} — ${practice.timing.en}`);
      if (passage) shortLines.push(passage.summary.en);
    }

    if (channelSection) shortLines.push(channelSection);
    if (options.includeHashtags) shortLines.push(hashtagsLine);
    return shortLines.join('\n\n');
  }

  // SALAT JAMAAH MULTI-SURAH MODE
  if (isSalat && salatMeta) {
    const sections: string[] = [];

    if (lang === 'bn') {
      if (options.mode === 'clean') {
        if (options.includeSurahMeta || options.includeReciterCredits || options.includeTranslationCredits) {
          let metaCard = `[${salatMeta.prayerNameBn} তিলাওয়াত]\n`;
          metaCard += `${salatMeta.imamTitleBn}: ${reciterBn}\n`;
          metaCard += `সালাতের ধরন: ${salatMeta.prayerNameBn} (${salatMeta.rakahsTextBn})\n`;
          metaCard += `পঠিত সূরাসমূহ:\n`;
          for (const s of salatMeta.surahs) {
            metaCard += `• ${s.segmentLabel}: সূরা ${s.nameBn} (আয়াত ${formatNum(s.fromAyah)}-${formatNum(s.toAyah)})\n`;
          }
          if (config.showPrimaryTranslation && translationBookBn) {
            metaCard += `অনুবাদ: ${translationBookBn}\n`;
          }
          sections.push(metaCard.trim());
        }

        if (options.includeTimestamps) {
          sections.push(`সালাতের সময়সূচী / টাইমলাইন:\n${timestampsFormatted}`);
        }
        if (channelSection) sections.push(channelSection);
        if (options.includeHashtags) sections.push(hashtagsLine);
        return sections.join('\n\n');
      }

      if (options.includeHook) {
        sections.push(
          `পবিত্র ${salatMeta.prayerNameBn}-এর মন জুড়ানো ও ভাবগম্ভীর তিলাওয়াত (${salatMeta.combinedSurahsBn})।\n` +
            `ঈমানের সাথে সালাত উপভোগ করুন, তিলাওয়াত নিয়ে চিন্তা করুন এবং আত্মার পরম শান্তি লাভ করুন।`
        );
      }

      if (options.includeVirtues) {
        const hadith = SALAT_PRAYER_HADITH_MAP[salatMeta.prayerType] || SALAT_PRAYER_HADITH_MAP.taraweeh;
        sections.push(
          `━━━━━━━━━━━━━━━━━━━━━━━━━\n✨ সালাত ও কিয়ামের ফজিলত ও মর্যাদা\n━━━━━━━━━━━━━━━━━━━━━━━━━\n` +
            `${hadith.virtueBn}\n` +
            `সূত্র: ${hadith.hadithRef}\n` +
            `উপলব্ধি: ${hadith.benefitBn}`
        );
      }

      if (options.includeTimestamps) {
        sections.push(`━━━━━━━━━━━━━━━━━━━━━━━━━\n⏱️ সালাতের ভিডিও টাইমলাইন ও সূচী\n━━━━━━━━━━━━━━━━━━━━━━━━━\n${timestampsFormatted}`);
      }

      if (options.includeSurahMeta) {
        let prayerInfo = `━━━━━━━━━━━━━━━━━━━━━━━━━\n🕌 সালাত ও পঠিত সূরার বিবরণ\n━━━━━━━━━━━━━━━━━━━━━━━━━\n`;
        prayerInfo += `• সালাতের ধরন: ${salatMeta.prayerNameBn}\n`;
        prayerInfo += `• রাকআত সংখ্যা: ${salatMeta.rakahsTextBn}\n`;
        prayerInfo += `• পঠিত সূরাসমূহ: ${salatMeta.combinedSurahsBn}\n`;
        for (const s of salatMeta.surahs) {
          prayerInfo += `  - ${s.segmentLabel}: সূরা ${s.nameBn} (আয়াত ${formatNum(s.fromAyah)} থেকে ${formatNum(s.toAyah)})\n`;
        }
        sections.push(prayerInfo.trim());
      }

      if (options.includeReciterCredits || options.includeTranslationCredits) {
        let credits = `━━━━━━━━━━━━━━━━━━━━━━━━━\n🎙️ ইমাম ও অনুবাদ ক্রেডিট\n━━━━━━━━━━━━━━━━━━━━━━━━━\n`;
        if (options.includeReciterCredits) credits += `• ${salatMeta.imamTitleBn}: ${reciterBn}\n`;
        if (options.includeTranslationCredits && translationBookBn) credits += `• বাংলা অনুবাদ: ${translationBookBn}\n`;
        sections.push(credits.trim());
      }

      if (options.includeCallToAction) {
        sections.push(
          `━━━━━━━━━━━━━━━━━━━━━━━━━\n🤲 সদকায়ে জারিয়াহ ও সাপোর্ট\n━━━━━━━━━━━━━━━━━━━━━━━━━\n` +
            `"তোমাদের মধ্যে সর্বোত্তম ব্যক্তি সে, যে কুরআন শিখে এবং অন্যকে শেখায়।" [সহীহ বুখারী ৫০২৭]\n\n` +
            `সালাতের এই নূর ও বরকতময় তিলাওয়াতটি অন্যদের সাথে শেয়ার করে সদকায়ে জারিয়াহর অংশীদার হোন।`
        );
      }

      if (channelSection) sections.push(channelSection);
      if (options.includeHashtags) sections.push(hashtagsLine);
      return sections.join('\n\n');
    }

    if (lang === 'ar') {
      if (options.mode === 'clean') {
        let header = `[تلاوة من ${salatMeta.prayerNameAr}]\n`;
        header += `${salatMeta.imamTitleAr}: ${reciterAr}\n`;
        header += `الصلاة: ${salatMeta.prayerNameAr} (${salatMeta.rakahsTextAr})\n`;
        header += `السور المقروءة:\n`;
        for (const s of salatMeta.surahs) {
          header += `• سورة ${s.nameAr} (الآيات ${formatNum(s.fromAyah)}-${formatNum(s.toAyah)})\n`;
        }
        sections.push(header.trim());
        if (options.includeTimestamps) sections.push(`فصول التلاوة:\n${timestampsFormatted}`);
        if (channelSection) sections.push(channelSection);
        if (options.includeHashtags) sections.push(hashtagsLine);
        return sections.join('\n\n');
      }

      if (options.includeHook) {
        sections.push(`تلاوة خاشعة ومؤثرة من ${salatMeta.prayerNameAr} (${salatMeta.combinedSurahsAr}) بصوت ${reciterAr}.`);
      }
      if (options.includeVirtues) {
        const hadith = SALAT_PRAYER_HADITH_MAP[salatMeta.prayerType] || SALAT_PRAYER_HADITH_MAP.taraweeh;
        sections.push(`✨ فضل الصلاة والقيام\n${hadith.virtueAr}\nالمصدر: ${hadith.hadithRefAr}\nالفائدة: ${hadith.benefitAr}`);
      }
      if (options.includeTimestamps) {
        sections.push(`⏱️ فصول الفيديو:\n${timestampsFormatted}`);
      }
      if (options.includeSurahMeta) {
        let info = `🕌 تفاصيل الصلاة والسور\n• الصلاة: ${salatMeta.prayerNameAr}\n• ${salatMeta.rakahsTextAr}\n`;
        for (const s of salatMeta.surahs) {
          info += `  - سورة ${s.nameAr} (الآيات ${formatNum(s.fromAyah)} إلى ${formatNum(s.toAyah)})\n`;
        }
        sections.push(info.trim());
      }
      if (options.includeReciterCredits) {
        sections.push(`🎙️ ${salatMeta.imamTitleAr}: ${reciterAr}`);
      }
      if (options.includeCallToAction) {
        sections.push(`"خيركم من تعلم القرآن وعلمه" [صحيح البخاري ٥٠٢٧]\nساهم في نشر التلاوة صدقة جارية.`);
      }
      if (channelSection) sections.push(channelSection);
      if (options.includeHashtags) sections.push(hashtagsLine);
      return sections.join('\n\n');
    }

    // English Salat
    if (options.mode === 'clean') {
      let cleanHeader = `[${salatMeta.prayerNameEn} Recitation]\n`;
      cleanHeader += `${salatMeta.imamTitleEn}: ${reciterEn}${reciterStyle}\n`;
      cleanHeader += `Prayer: ${salatMeta.prayerNameEn} (${salatMeta.rakahsTextEn})\n`;
      cleanHeader += `Recited Surahs:\n`;
      for (const s of salatMeta.surahs) {
        cleanHeader += `• ${s.segmentLabel}: Surah ${s.nameEn} (Verses ${s.fromAyah}-${s.toAyah})\n`;
      }
      if (translationBookEn) cleanHeader += `Translation: ${translationBookEn}\n`;
      sections.push(cleanHeader.trim());

      if (options.includeTimestamps) sections.push(`Prayer Chapters / Timestamps:\n${timestampsFormatted}`);
      if (channelSection) sections.push(channelSection);
      if (options.includeHashtags) sections.push(hashtagsLine);
      return sections.join('\n\n');
    }

    if (options.includeHook) {
      sections.push(
        `Peaceful and reflective congregational recitation from ${salatMeta.prayerNameEn} (${salatMeta.combinedSurahsEn}).\n` +
          `Listen with presence of heart and contemplate the words of Allah.`
      );
    }
    if (options.includeVirtues) {
      const hadith = SALAT_PRAYER_HADITH_MAP[salatMeta.prayerType] || SALAT_PRAYER_HADITH_MAP.taraweeh;
      sections.push(
        `━━━━━━━━━━━━━━━━━━━━━━━━━\n✨ VIRTUES OF PRAYER & NIGHT WORSHIP\n━━━━━━━━━━━━━━━━━━━━━━━━━\n` +
          `${hadith.virtueEn}\n` +
          `📚 Source: ${hadith.hadithRef}\n` +
          `💡 Reflection: ${hadith.benefitEn}`
      );
    }
    if (options.includeTimestamps) {
      sections.push(`━━━━━━━━━━━━━━━━━━━━━━━━━\n⏱️ PRAYER CHAPTERS / TIMESTAMPS\n━━━━━━━━━━━━━━━━━━━━━━━━━\n${timestampsFormatted}`);
    }
    if (options.includeSurahMeta) {
      let prayerInfo = `━━━━━━━━━━━━━━━━━━━━━━━━━\n📖 PRAYER & SURAH INFORMATION\n━━━━━━━━━━━━━━━━━━━━━━━━━\n`;
      prayerInfo += `• Prayer: ${salatMeta.prayerNameEn}\n• Rak'ah: ${salatMeta.rakahsTextEn}\n• Recited Surahs: ${salatMeta.combinedSurahsEn}\n`;
      for (const s of salatMeta.surahs) {
        prayerInfo += `  - ${s.segmentLabel}: Surah ${s.nameEn} (Verses ${s.fromAyah} to ${s.toAyah})\n`;
      }
      sections.push(prayerInfo.trim());
    }
    if (options.includeReciterCredits || options.includeTranslationCredits) {
      let credits = `━━━━━━━━━━━━━━━━━━━━━━━━━\n🎙️ IMAM & TRANSLATION CREDITS\n━━━━━━━━━━━━━━━━━━━━━━━━━\n`;
      if (options.includeReciterCredits) credits += `• ${salatMeta.imamTitleEn}: ${reciterEn}${reciterStyle}\n`;
      if (options.includeTranslationCredits && translationBookEn) {
        credits += `• Primary Translation: ${translationBookEn} (${config.primaryTranslationLang})\n`;
        if (config.showSecondaryTranslation) {
          credits += `• Secondary Translation: ${config.secondaryTranslationFile} (${config.secondaryTranslationLang})\n`;
        }
      }
      sections.push(credits.trim());
    }
    if (options.includeCallToAction) {
      sections.push(
        `━━━━━━━━━━━━━━━━━━━━━━━━━\n🤲 SADAQAH JARIYAH\n━━━━━━━━━━━━━━━━━━━━━━━━━\n` +
          `"The best of you are those who learn the Quran and teach it." [Sahih al-Bukhari 5027]\n\n` +
          `Share this recitation with family and friends as a continuous charity.`
      );
    }
    if (channelSection) sections.push(channelSection);
    if (options.includeHashtags) sections.push(hashtagsLine);
    return sections.join('\n\n');
  }

  // STANDARD SURAH / FAMOUS PASSAGE MODE
  const sections: string[] = [];
  const authVirtue = AUTHENTIC_SURAH_VIRTUES[config.surahNumber];
  const surahTheme = SURAH_THEMES_114[config.surahNumber]?.theme[lang];

  if (lang === 'bn') {
    const meaningText = meaningBn ? ` (${meaningBn})` : '';
    const revelationBn = getRevelationTypeLocalized(surah.revelationType, 'bn');
    const rangeText = isFull
      ? `সম্পূর্ণ সূরা (${formatNum(surah.totalAyahs)} আয়াত)`
      : `আয়াত ${formatNum(config.fromAyah)} থেকে ${formatNum(config.toAyah)}`;

    if (options.mode === 'clean') {
      if (options.includeSurahMeta || options.includeReciterCredits || options.includeTranslationCredits) {
        let metaCard = practice
          ? `${practice.name.bn}\nসময়: ${practice.timing.bn}\n`
          : passage
          ? `${passage.name.bn} — সূরা ${surahBn}${meaningText}\n`
          : `সূরা ${surahBn}${meaningText}\n`;
        metaCard += `ক্বারী: ${reciterBn}\n`;
        metaCard += `আয়াত সংখ্যা: ${formatNum(surah.totalAyahs)} | অবস্থান: ${revelationBn}\n`;
        if (config.showPrimaryTranslation && translationBookBn) {
          metaCard += `অনুবাদ: ${translationBookBn}\n`;
        }
        if (!isFull) {
          metaCard += `পঠিত অংশ: ${rangeText}\n`;
        }
        sections.push(metaCard.trim());
      }

      if (options.includeTimestamps) {
        sections.push(`সময়সূচী / টাইমলাইন:\n${timestampsFormatted}`);
      }
      if (channelSection) sections.push(channelSection);
      if (options.includeHashtags) sections.push(hashtagsLine);
      return sections.join('\n\n');
    }

    // Detailed Bengali Mode
    if (options.includeHook) {
      sections.push(
        practice
          ? `${practice.name.bn} (${practice.timing.bn})।\n${practice.summary.bn}`
          : passage
          ? `${passage.name.bn} — পবিত্র কুরআনের সূরা ${surahBn} (سورة ${surahAr}, ${rangeText})-এর প্রশান্তিময় তিলাওয়াত। ${passage.summary.bn}`
          : `পবিত্র কুরআনের সূরা ${surahBn} (سورة ${surahAr})${meaningText}-এর সুন্দর ও স্পষ্ট তিলাওয়াত (${rangeText})।`
      );
    }

    if (options.includeVirtues) {
      if (practice) {
        let pText = practice.virtue?.bn
          ? `${practice.occasionLabel.bn}-এর ফজিলত ও বিবরণ:\n${practice.virtue.bn}`
          : `${practice.occasionLabel.bn} সম্পর্কে তথ্য:\n${practice.summary.bn}`;
        if (practice.hadithRef?.bn) pText += `\nসূত্র: ${practice.hadithRef.bn}`;
        if (practice.authenticity === 'popular-no-specific-hadith') {
          pText += `\n${practice.authenticityNote.bn}`;
        }
        sections.push(pText);
      } else if (passage?.virtue?.bn) {
        let vText = `${passage.name.bn}-এর ফজিলত ও মর্যাদা:\n${passage.virtue.bn}`;
        if (passage.hadithRef?.bn) vText += `\nসূত্র: ${passage.hadithRef.bn}`;
        sections.push(vText);
      } else if (authVirtue) {
        sections.push(
          `সূরা ${surahBn}-এর ফজিলত ও গুরুত্ব:\n` +
            `${authVirtue.virtue.bn}\n` +
            `সূত্র: ${authVirtue.hadithRef.bn}\n` +
            `উপলব্ধি: ${authVirtue.benefit.bn}`
        );
      } else if (surahTheme) {
        sections.push(`সূরা ${surahBn}-এর মূল বিষয়বস্তু:\n${surahTheme}`);
      }
    } else if (options.includeThemeSummary && surahTheme) {
      sections.push(`মূল বিষয়বস্তু:\n${surahTheme}`);
    }

    if (options.includeTimestamps) {
      sections.push(`ভিডিও টাইমলাইন:\n${timestampsFormatted}`);
    }

    if (options.includeSurahMeta) {
      sections.push(
        `সূরার পরিচিতি:\n` +
          `• সূরা নম্বর: ${formatNum(surah.number)}\n` +
          `• নাম: সূরা ${surahBn} (سورة ${surahAr})\n` +
          `• অর্থ: "${meaningBn || surah.nameEnglish}"\n` +
          `• আয়াত সংখ্যা: ${formatNum(surah.totalAyahs)}\n` +
          `• অবতীর্ণ: ${revelationBn} সূরা\n` +
          `• তিলাওয়াতকৃত অংশ: ${rangeText}`
      );
    }

    if (options.includeReciterCredits || options.includeTranslationCredits) {
      let credits = `কৃতজ্ঞতা ও তথ্য:\n`;
      if (options.includeReciterCredits) credits += `• ক্বারী: ${reciterBn}\n`;
      if (options.includeTranslationCredits && translationBookBn) credits += `• বাংলা অনুবাদ: ${translationBookBn}\n`;
      sections.push(credits.trim());
    }

    if (options.includeCallToAction) {
      sections.push(
        `"তোমাদের মধ্যে সর্বোত্তম ব্যক্তি সে, যে কুরআন শিখে এবং অন্যকে শেখায়।" [সহীহ বুখারী ৫০২৭]\n` +
          `কুরআনের বাণী অন্যদের মাঝে ছড়িয়ে দিতে ভিডিওটি শেয়ার করুন।`
      );
    }

    if (channelSection) sections.push(channelSection);
    if (options.includeHashtags) sections.push(hashtagsLine);
    return sections.join('\n\n');
  }

  if (lang === 'ar') {
    const revelationAr = getRevelationTypeLocalized(surah.revelationType, 'ar');
    const rangeAr = isFull
      ? `كاملة (${formatNum(surah.totalAyahs)} آية)`
      : `الآيات ${formatNum(config.fromAyah)} إلى ${formatNum(config.toAyah)}`;

    if (options.mode === 'clean') {
      let meta = practice
        ? `${practice.name.ar}\nالوقت: ${practice.timing.ar}\n`
        : passage
        ? `${passage.name.ar} — سورة ${surahAr}\n`
        : `سورة ${surahAr}\n`;
      meta += `القارئ: ${reciterAr}\n`;
      meta += `عدد الآيات: ${formatNum(surah.totalAyahs)} | ${revelationAr}\n`;
      if (!isFull) meta += `المقطع: ${rangeAr}\n`;
      sections.push(meta.trim());
      if (options.includeTimestamps) sections.push(`فصول التلاوة:\n${timestampsFormatted}`);
      if (channelSection) sections.push(channelSection);
      if (options.includeHashtags) sections.push(hashtagsLine);
      return sections.join('\n\n');
    }

    if (options.includeHook) {
      sections.push(
        practice
          ? `${practice.name.ar} (${practice.timing.ar}).\n${practice.summary.ar}`
          : passage
          ? `${passage.name.ar} — تلاوة عطرة من سورة ${surahAr} (${rangeAr}) بصوت القارئ ${reciterAr}. ${passage.summary.ar}`
          : `تلاوة هادئة ومرتلة لسورة ${surahAr} (${rangeAr}) بصوت القارئ ${reciterAr}.`
      );
    }

    if (options.includeVirtues) {
      if (practice) {
        let pText = practice.virtue?.ar
          ? `فضل ${practice.occasionLabel.ar}:\n${practice.virtue.ar}`
          : `حول ${practice.occasionLabel.ar}:\n${practice.summary.ar}`;
        if (practice.hadithRef?.ar) pText += `\nالمصدر: ${practice.hadithRef.ar}`;
        if (practice.authenticity === 'popular-no-specific-hadith') {
          pText += `\n${practice.authenticityNote.ar}`;
        }
        sections.push(pText);
      } else if (passage?.virtue?.ar) {
        sections.push(
          `فضل ${passage.name.ar}:\n${passage.virtue.ar}${passage.hadithRef?.ar ? `\nالمصدر: ${passage.hadithRef.ar}` : ''}`
        );
      } else if (authVirtue) {
        sections.push(
          `فضل سورة ${surahAr}:\n${authVirtue.virtue.ar}\nالمصدر: ${authVirtue.hadithRef.ar}\nالتدبر: ${authVirtue.benefit.ar}`
        );
      } else if (surahTheme) {
        sections.push(`محاور سورة ${surahAr}:\n${surahTheme}`);
      }
    } else if (options.includeThemeSummary && surahTheme) {
      sections.push(`محاور السورة:\n${surahTheme}`);
    }

    if (options.includeTimestamps) {
      sections.push(`فصول الفيديو (التوقيت):\n${timestampsFormatted}`);
    }

    if (options.includeSurahMeta) {
      sections.push(
        `بطاقة السورة:\n` +
          `• رقم السورة: ${formatNum(surah.number)}\n` +
          `• الاسم: سورة ${surahAr}\n` +
          `• عدد الآيات: ${formatNum(surah.totalAyahs)}\n` +
          `• النزول: ${revelationAr}\n` +
          `• المقطع المتلو: ${rangeAr}`
      );
    }

    if (options.includeReciterCredits) {
      sections.push(`🎙️ القارئ: ${reciterAr}`);
    }

    if (options.includeCallToAction) {
      sections.push(`"خيركم من تعلم القرآن وعلمه" [صحيح البخاري ٥٠٢٧]\nنسأل الله أن يجعل هذه التلاوة في ميزان الحسنات.`);
    }

    if (channelSection) sections.push(channelSection);
    if (options.includeHashtags) sections.push(hashtagsLine);
    return sections.join('\n\n');
  }

  // ENGLISH MODE
  const rangeText = isFull
    ? `Full Surah (${surah.totalAyahs} Verses)`
    : `Verses ${config.fromAyah} to ${config.toAyah}`;

  if (options.mode === 'clean') {
    let cleanHeader = practice
      ? `${practice.name.en}\nRecommended Time: ${practice.timing.en}\n`
      : passage
      ? `${passage.name.en} — Surah ${surahEn} (سورة ${surahAr})\n`
      : `Surah ${surahEn} (سورة ${surahAr})\n`;
    cleanHeader += `Reciter: ${reciterEn}${reciterStyle}\n`;
    cleanHeader += `Verses: ${surah.totalAyahs} | Revelation: ${surah.revelationType}\n`;
    if (translationBookEn) cleanHeader += `Translation: ${translationBookEn}\n`;
    if (!isFull) cleanHeader += `Recited: ${rangeText}\n`;
    sections.push(cleanHeader.trim());

    if (options.includeTimestamps) {
      sections.push(`Video Chapters / Timestamps:\n${timestampsFormatted}`);
    }
    if (channelSection) sections.push(channelSection);
    if (options.includeHashtags) sections.push(hashtagsLine);
    return sections.join('\n\n');
  }

  // Detailed English Mode
  if (options.includeHook) {
    sections.push(
      practice
        ? `${practice.name.en} (${practice.timing.en}).\n${practice.summary.en}`
        : passage
        ? `${passage.name.en} — Tranquil recitation of Surah ${surahEn} (سورة ${surahAr}, ${rangeText}). ${passage.summary.en}`
        : `Tranquil and clear recitation of Surah ${surahEn} (سورة ${surahAr}) - ${rangeText}.\nListen with presence of heart and reflect upon the meanings of the Noble Quran.`
    );
  }

  if (options.includeVirtues) {
    if (practice) {
      let pText =
        `━━━━━━━━━━━━━━━━━━━━━━━━━\n✨ ${practice.occasionLabel.en.toUpperCase()}\n━━━━━━━━━━━━━━━━━━━━━━━━━\n` +
        `${practice.virtue?.en || practice.summary.en}` +
        `${practice.hadithRef?.en ? `\n📚 Source: ${practice.hadithRef.en}` : ''}`;
      if (practice.authenticity === 'popular-no-specific-hadith') {
        pText += `\nℹ️ ${practice.authenticityNote.en}`;
      }
      sections.push(pText);
    } else if (passage?.virtue?.en) {
      sections.push(
        `━━━━━━━━━━━━━━━━━━━━━━━━━\n✨ VIRTUES OF ${passage.name.en.toUpperCase()}\n━━━━━━━━━━━━━━━━━━━━━━━━━\n` +
          `${passage.virtue.en}` +
          `${passage.hadithRef?.en ? `\n📚 Source: ${passage.hadithRef.en}` : ''}`
      );
    } else if (authVirtue) {
      sections.push(
        `━━━━━━━━━━━━━━━━━━━━━━━━━\n✨ VIRTUES & REFLECTION OF SURAH ${surahEn.toUpperCase()}\n━━━━━━━━━━━━━━━━━━━━━━━━━\n` +
          `${authVirtue.virtue.en}\n` +
          `📚 Source: ${authVirtue.hadithRef.en}\n` +
          `💡 Reflection: ${authVirtue.benefit.en}`
      );
    } else if (surahTheme) {
      sections.push(
        `━━━━━━━━━━━━━━━━━━━━━━━━━\n📖 SURAH THEMES & OVERVIEW\n━━━━━━━━━━━━━━━━━━━━━━━━━\n${surahTheme}`
      );
    }
  } else if (options.includeThemeSummary && surahTheme) {
    sections.push(`📖 Surah Theme:\n${surahTheme}`);
  }

  if (options.includeTimestamps) {
    sections.push(`━━━━━━━━━━━━━━━━━━━━━━━━━\n⏱️ VIDEO CHAPTERS / TIMESTAMPS\n━━━━━━━━━━━━━━━━━━━━━━━━━\n${timestampsFormatted}`);
  }

  if (options.includeSurahMeta) {
    sections.push(
      `━━━━━━━━━━━━━━━━━━━━━━━━━\n📖 SURAH INFORMATION\n━━━━━━━━━━━━━━━━━━━━━━━━━\n` +
        `• Surah Number: ${surah.number}\n` +
        `• Arabic Name: سُورَةُ ${surahAr}\n` +
        `• Transliteration: Surah ${surahEn}\n` +
        `• English Meaning: "${meaningEn}"\n` +
        `• Total Verses: ${surah.totalAyahs}\n` +
        `• Revelation: ${surah.revelationType} Surah\n` +
        `• Recited Verses: ${rangeText}`
    );
  }

  if (options.includeReciterCredits || options.includeTranslationCredits) {
    let credits = `━━━━━━━━━━━━━━━━━━━━━━━━━\n🎙️ AUDIO & TRANSLATION CREDITS\n━━━━━━━━━━━━━━━━━━━━━━━━━\n`;
    if (options.includeReciterCredits) credits += `• Reciter: ${reciterEn}${reciterStyle}\n`;
    if (options.includeTranslationCredits && translationBookEn) {
      credits += `• Primary Translation: ${translationBookEn} (${config.primaryTranslationLang})\n`;
      if (config.showSecondaryTranslation) {
        credits += `• Secondary Translation: ${config.secondaryTranslationFile} (${config.secondaryTranslationLang})\n`;
      }
    }
    sections.push(credits.trim());
  }

  if (options.includeCallToAction) {
    sections.push(
      `━━━━━━━━━━━━━━━━━━━━━━━━━\n🤲 SADAQAH JARIYAH\n━━━━━━━━━━━━━━━━━━━━━━━━━\n` +
        `"The best of you are those who learn the Quran and teach it." [Sahih al-Bukhari 5027]\n\n` +
        `Please share this recitation with others as a beneficial reminder.`
    );
  }

  if (channelSection) sections.push(channelSection);
  if (options.includeHashtags) sections.push(hashtagsLine);

  return sections.join('\n\n');
}

/**
 * Generates comma-separated YouTube tags strictly under 500 characters (capped <= 485 chars).
 */
export function generateYouTubeTags(
  config: VideoTemplateConfig,
  reciterInfo?: ReciterInfo,
  options?: {
    language?: SeoLanguage;
    videoFormatMode?: VideoFormatMode;
    includePhoneticVariants?: boolean;
    salatPrayerType?: SalatPrayerType;
    salatImamTitle?: SalatImamTitle;
  },
  customTimestamp?: any
): string[] {
  const lang: SeoLanguage = options?.language || 'bn';
  const resolvedFormat = resolveVideoFormat(config, [], options?.videoFormatMode);
  const includePhonetic = options?.includePhoneticVariants !== false;
  const isSalat = isSalatJammatManifest(customTimestamp);
  const salatMeta = isSalat ? extractSalatMetadata(customTimestamp, options) : null;
  const surah = getSurahByNumber(config.surahNumber);
  const arabicName = surah.nameArabic;
  const surahName = surah.nameTransliterated;
  const passage = !isSalat ? detectFamousPassage(config.surahNumber, config.fromAyah, config.toAyah) : null;
  const practiceRaw = !isSalat ? getIslamicPracticeById(config.islamicPracticeId) : undefined;
  const practice = practiceRaw && practiceRaw.surah === config.surahNumber ? practiceRaw : undefined;

  let baseTags: string[];
  if (isSalat && salatMeta) {
    const { reciterBn, reciterEn, reciterAr } = resolveSeoReciterStrings(reciterInfo, 'Quran');

    if (lang === 'bn') {
      const prayerBn = salatMeta.prayerNameBn;
      const prayerEn = salatMeta.prayerNameEn;
      const surahTags: string[] = [];
      for (const s of salatMeta.surahs) {
        surahTags.push(`সূরা ${s.nameBn}`, `সূরা ${s.nameBn} তিলাওয়াত`, `Surah ${s.nameEn}`);
      }
      baseTags = [
        prayerBn,
        `${prayerBn} তিলাওয়াত`,
        'জামাত সালাত',
        'তারাবীহ সালাত',
        'তাহাজ্জুদ সালাত',
        'সালাত তিলাওয়াত',
        ...surahTags,
        reciterBn,
        `ইমাম ${reciterBn}`,
        `${reciterBn} ${prayerBn}`,
        `${reciterEn} ${prayerEn}`,
        'পবিত্র কুরআন তিলাওয়াত',
        'বাংলা অনুবাদসহ কুরআন',
        'Taraweeh Prayer',
        'Salat Recitation',
        'Quran',
      ];
    } else if (lang === 'ar') {
      const surahTags: string[] = [];
      for (const s of salatMeta.surahs) {
        surahTags.push(`سورة ${s.nameAr}`, `${s.nameAr} ${salatMeta.prayerNameAr}`, `Surah ${s.nameEn}`);
      }
      baseTags = [
        salatMeta.prayerNameAr,
        `تلاوة من ${salatMeta.prayerNameAr}`,
        'صلاة التراويح',
        'صلاة التهجد',
        'صلاة الجماعة',
        ...surahTags,
        reciterAr,
        `${reciterAr} ${salatMeta.prayerNameAr}`,
        reciterEn,
        'تلاوة خاشعة',
        'القرآن الكريم',
        salatMeta.prayerNameEn,
      ];
    } else {
      const prayerEn = salatMeta.prayerNameEn;
      const surahTags: string[] = [];
      for (const s of salatMeta.surahs) {
        surahTags.push(`Surah ${s.nameEn}`, `Surah ${s.nameEn} Recitation`);
      }
      baseTags = [
        prayerEn,
        `${prayerEn} Recitation`,
        'Salat Recitation',
        'Salat Jamaah',
        'Taraweeh Prayer',
        'Tahajjud Prayer',
        ...surahTags,
        reciterEn,
        `Imam ${reciterEn}`,
        `${reciterEn} ${prayerEn}`,
        'Holy Quran Recitation',
        'Peaceful Prayer',
        'Quran with Subtitles',
        'Islam',
      ];
    }
  } else if (lang === 'bn') {
    const surahBn = getSurahNameLocalized(config.surahNumber, 'bn');
    const { reciterBn, reciterEn } = resolveSeoReciterStrings(reciterInfo, 'Quran');
    const phonetic = includePhonetic ? getPhoneticSearchVariants(config.surahNumber, reciterInfo?.name, 'bn') : [];

    baseTags = [
      ...(practice ? practice.keywords.bn : []),
      ...(passage ? passage.keywords.bn : []),
      `সূরা ${surahBn}`,
      `সূরা ${surahBn} সম্পূর্ণ`,
      `সূরা ${surahBn} বাংলা অনুবাদ`,
      `সূরা ${surahBn} তিলাওয়াত`,
      `سورة ${arabicName}`,
      `Surah ${surahName}`,
      reciterBn,
      `${reciterBn} কুরআন তিলাওয়াত`,
      `${reciterBn} সূরা ${surahBn}`,
      `${reciterEn} Quran`,
      ...phonetic,
      'পবিত্র কুরআন তিলাওয়াত',
      'বাংলা অনুবাদসহ কুরআন',
      'Quran Tilawat',
      'Quran Recitation',
      ...(resolvedFormat === 'shorts' ? ['Quran Shorts', 'Islamic Shorts'] : []),
      'Quran',
    ];
  } else if (lang === 'ar') {
    const { reciterAr, reciterEn } = resolveSeoReciterStrings(reciterInfo, 'Quran');
    const phonetic = includePhonetic ? getPhoneticSearchVariants(config.surahNumber, reciterInfo?.name, 'ar') : [];

    baseTags = [
      ...(practice ? practice.keywords.ar : []),
      ...(passage ? passage.keywords.ar : []),
      `سورة ${arabicName}`,
      `سورة ${arabicName} كاملة`,
      `تلاوة سورة ${arabicName}`,
      `${reciterAr}`,
      `${reciterAr} سورة ${arabicName}`,
      `Surah ${surahName}`,
      reciterEn,
      ...phonetic,
      'القرآن الكريم',
      'تلاوة خاشعة',
      'تلاوة هادئة',
      'القرآن بصوت جميل',
      ...(resolvedFormat === 'shorts' ? ['مقاطع قرآنية', 'شورتس قرآني'] : []),
    ];
  } else {
    const reciterName = reciterInfo?.name || 'Quran';
    const phonetic = includePhonetic ? getPhoneticSearchVariants(config.surahNumber, reciterInfo?.name, 'en') : [];

    baseTags = [
      ...(practice ? practice.keywords.en : []),
      ...(passage ? passage.keywords.en : []),
      `Surah ${surahName}`,
      `Surah ${surahName} Full`,
      `Surah ${surahName} with subtitles`,
      `Surah ${surahName} English`,
      `سورة ${arabicName}`,
      reciterName,
      `${reciterName} Surah ${surahName}`,
      `${reciterName} Quran`,
      ...phonetic,
      'Quran Recitation',
      'Peaceful Quran Recitation',
      'Quran with English translation',
      ...(resolvedFormat === 'shorts' ? ['Quran Shorts', 'Islamic Shorts'] : []),
      'Islam',
    ];
  }

  // Deduplicate cleanly and respect YouTube's 500-char limit (cap <= 485)
  const finalTags: string[] = [];
  const seen = new Set<string>();
  let currentLength = 0;

  for (const tag of baseTags) {
    const clean = tag.trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    const addedLen = clean.length + (finalTags.length > 0 ? 2 : 0);
    if (currentLength + addedLen <= 485) {
      seen.add(key);
      finalTags.push(clean);
      currentLength += addedLen;
    }
  }

  return finalTags;
}

/**
 * Formats a single keyword/tag into a valid YouTube #hashtag (preserving Bengali, Arabic & English).
 */
export function formatTagAsHashtag(rawTag: string): string {
  const cleaned = (rawTag || '')
    .trim()
    .replace(/^#+/, '')
    .replace(/['’"`.,!?():;[\]{}/\\|<>]+/g, '')
    .replace(/[\s-]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '');
  return cleaned ? `#${cleaned}` : '';
}

/**
 * Formats an array of tags into space-separated #hashtags for YouTube Descriptions & Shorts.
 */
export function formatTagsAsHashtags(tags: string[], includeShorts: boolean = false): string {
  const seen = new Set<string>();
  const out: string[] = [];

  if (includeShorts) {
    seen.add('#shorts');
    out.push('#Shorts');
  }

  for (const tag of tags) {
    const hash = formatTagAsHashtag(tag);
    if (!hash) continue;
    const key = hash.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      out.push(hash);
    }
  }
  return out.join(' ');
}

/**
 * Evaluates current packaging & metadata against 2026 YouTube SEO & UX best practices.
 */
export function evaluateYouTubeSeoHealth(params: {
  title: string;
  description: string;
  timestamps: YouTubeTimestampItem[];
  tags: string[];
  hashtags: string[];
  formatMode: 'long-form' | 'shorts';
  language: SeoLanguage;
  surahNumber: number;
  reciterName?: string;
  passageMeta?: FamousPassageMeta | null;
  totalDurationSeconds?: number;
}): SeoHealthReport {
  const { title, description, timestamps, tags, hashtags, formatMode, language, surahNumber, reciterName, passageMeta, totalDurationSeconds } = params;
  const surah = getSurahByNumber(surahNumber);
  const cleanTitle = (title || '').trim();
  const titleLen = cleanTitle.length;
  const cutoff = formatMode === 'shorts' ? 48 : 65;
  const mobileTitlePreview = titleLen > cutoff ? cleanTitle.slice(0, cutoff).trimEnd() + '…' : cleanTitle;

  const cleanDesc = (description || '').trim();
  const singleLineDesc = cleanDesc.replace(/\s+/g, ' ');
  const aboveTheFoldPreview =
    singleLineDesc.length > 150 ? singleLineDesc.slice(0, 150).trimEnd() + '…' : singleLineDesc;

  const checks: SeoHealthCheckItem[] = [];
  let points = 0;

  // 1. Title length & mobile visibility (25 pts)
  const idealMax = formatMode === 'shorts' ? 55 : 70;
  if (titleLen === 0) {
    checks.push({ id: 'title-len', label: 'Title Length', status: 'fail', detail: 'Title is empty.' });
  } else if (titleLen <= idealMax) {
    points += 25;
    checks.push({
      id: 'title-len',
      label: 'Title Length',
      status: 'pass',
      detail: `${titleLen} chars (fits cleanly on mobile before ${cutoff}-char cutoff).`,
    });
  } else if (titleLen <= 100) {
    points += 16;
    checks.push({
      id: 'title-len',
      label: 'Title Length',
      status: 'warn',
      detail: `${titleLen}/100 chars — keep primary Surah/Reciter words before char ${cutoff} for mobile feeds.`,
    });
  } else {
    checks.push({
      id: 'title-len',
      label: 'Title Length',
      status: 'fail',
      detail: `${titleLen}/100 chars exceeds YouTube’s 100-character limit.`,
    });
  }

  // 2. Keyword front-loading (20 pts)
  const surahLocalized = getSurahNameLocalized(surahNumber, language);
  const firstHalf = cleanTitle.slice(0, Math.max(32, Math.ceil(titleLen * 0.6))).toLowerCase();
  const hasKeywordEarly =
    firstHalf.includes(surahLocalized.toLowerCase()) ||
    firstHalf.includes(surah.nameTransliterated.toLowerCase()) ||
    firstHalf.includes(surah.nameArabic) ||
    (passageMeta ? firstHalf.includes(passageMeta.name[language].toLowerCase()) : false) ||
    (reciterName ? firstHalf.includes(reciterName.split(' ')[0].toLowerCase()) : false);
  if (hasKeywordEarly) {
    points += 20;
    checks.push({
      id: 'frontload',
      label: 'Keyword Placement',
      status: 'pass',
      detail: 'Primary Surah/passage identifier appears near the start of the title.',
    });
  } else {
    points += 8;
    checks.push({
      id: 'frontload',
      label: 'Keyword Placement',
      status: 'warn',
      detail: 'Consider placing Surah or passage name earlier in the title.',
    });
  }

  // 3. Description richness / above-the-fold clarity (20 pts)
  const wordCount = cleanDesc ? cleanDesc.split(/\s+/).length : 0;
  if (formatMode === 'shorts') {
    if (cleanDesc.length >= 25) {
      points += 20;
      checks.push({ id: 'desc', label: 'Shorts Description', status: 'pass', detail: `Concise context (${wordCount} words).` });
    } else {
      checks.push({ id: 'desc', label: 'Shorts Description', status: 'warn', detail: 'Add brief Surah/Reciter context.' });
    }
  } else if (wordCount >= 40) {
    points += 20;
    checks.push({
      id: 'desc',
      label: 'Description Context',
      status: 'pass',
      detail: `${wordCount} words giving clear search & viewer context.`,
    });
  } else if (wordCount >= 15) {
    points += 12;
    checks.push({
      id: 'desc',
      label: 'Description Context',
      status: 'warn',
      detail: `${wordCount} words (Detailed mode adds helpful theme & context for search discovery).`,
    });
  } else {
    checks.push({ id: 'desc', label: 'Description Context', status: 'fail', detail: 'Description is too short.' });
  }

  // 4. Chapters compliance (20 pts)
  if (formatMode === 'shorts') {
    points += 20;
    checks.push({ id: 'chapters', label: 'Chapters', status: 'pass', detail: 'Chapters not required for Shorts.' });
  } else {
    const ch = validateYouTubeChapters(timestamps, totalDurationSeconds);
    if (ch.isCompliant) {
      points += 20;
      checks.push({
        id: 'chapters',
        label: 'YouTube Chapters',
        status: 'pass',
        detail: `${timestamps.length} valid chapters starting at 00:00 (all ≥ 10s).`,
      });
    } else {
      points += ch.startsAtZero && timestamps.length >= 3 ? 8 : 0;
      checks.push({
        id: 'chapters',
        label: 'YouTube Chapters',
        status: 'warn',
        detail: ch.issues[0] || 'Chapters need adjustment for YouTube activation.',
      });
    }
  }

  // 5. Hashtags & Tags guardrails (15 pts)
  const featuredHashtags = hashtags.slice(0, 3);
  if (hashtags.length > 15) {
    checks.push({
      id: 'hashtags',
      label: 'Hashtags',
      status: 'fail',
      detail: `${hashtags.length} hashtags (>15 causes YouTube to ignore all hashtags).`,
    });
  } else if (hashtags.length >= 2 && hashtags.length <= 6) {
    points += 10;
    checks.push({
      id: 'hashtags',
      label: 'Hashtags',
      status: 'pass',
      detail: `${hashtags.length} focused hashtags; top 3 show above title.`,
    });
  } else {
    points += 5;
    checks.push({ id: 'hashtags', label: 'Hashtags', status: 'warn', detail: 'Use 3–5 relevant hashtags.' });
  }

  const tagsLen = tags.join(', ').length;
  if (tags.length >= 4 && tagsLen <= 500) {
    points += 5;
    checks.push({ id: 'tags', label: 'Search Tags', status: 'pass', detail: `${tags.length} tags (${tagsLen}/500 chars).` });
  } else if (tagsLen > 500) {
    checks.push({ id: 'tags', label: 'Search Tags', status: 'fail', detail: `${tagsLen}/500 chars exceeds YouTube cap.` });
  } else {
    points += 2;
    checks.push({ id: 'tags', label: 'Search Tags', status: 'warn', detail: 'Add a few phonetic/transliteration tags.' });
  }

  const score = Math.min(100, Math.max(0, points));
  const grade: SeoHealthReport['grade'] = score >= 85 ? 'Excellent' : score >= 65 ? 'Good' : 'Needs Work';

  return {
    score,
    grade,
    mobileTitlePreview,
    aboveTheFoldPreview,
    featuredHashtags,
    checks,
  };
}

/**
 * Generates a dignified, ayah-grounded Pinned Comment for viewer reflection & engagement.
 */
export function generatePinnedComment(
  config: VideoTemplateConfig,
  ayahs: AyahSequenceData[],
  reciterInfo?: ReciterInfo,
  options?: {
    language?: SeoLanguage;
    digitFormat?: 'bengali' | 'english' | 'arabic';
    videoFormatMode?: VideoFormatMode;
    channelProfile?: Partial<ChannelSeoProfile>;
  },
  customTimestamp?: any
): string {
  const lang: SeoLanguage = options?.language || 'bn';
  const formatNum = createDigitFormatter(lang, options?.digitFormat);
  const resolvedFormat = resolveVideoFormat(config, ayahs, options?.videoFormatMode);
  const isSalat = isSalatJammatManifest(customTimestamp);
  const surah = getSurahByNumber(config.surahNumber);
  const surahBn = getSurahNameLocalized(config.surahNumber, 'bn');
  const { reciterBn, reciterEn, reciterAr } = resolveSeoReciterStrings(reciterInfo, 'Holy Quran');
  const practiceRaw = !isSalat ? getIslamicPracticeById(config.islamicPracticeId) : undefined;
  const practice = practiceRaw && practiceRaw.surah === config.surahNumber ? practiceRaw : undefined;

  // Pick a meaningful recited verse (> 0) for reflection quote
  const sampleAyah = ayahs.find((a) => !a.isInterstitial && a.ayah > 0);
  const arabicVerse = sampleAyah
    ? (sampleAyah.words || []).filter((w) => !w.isAyahEnd).map((w) => w.text).join(' ').trim()
    : '';
  const transVerse = sampleAyah?.primaryTranslation?.trim() || '';
  const refSurahNum = sampleAyah?.surah || config.surahNumber;
  const refAyahNum = sampleAyah?.ayah;

  const lines: string[] = [];
  if (arabicVerse && arabicVerse.length <= 260) {
    lines.push(`﴿ ${arabicVerse} ﴾`);
    if (transVerse && transVerse.length <= 280) {
      lines.push(`"${transVerse}"`);
    }
    if (refAyahNum) {
      lines.push(
        lang === 'bn'
          ? `— সূরা ${getSurahNameLocalized(refSurahNum, 'bn')}, আয়াত ${formatNum(refAyahNum)}`
          : lang === 'ar'
          ? `— سورة ${getSurahByNumber(refSurahNum).nameArabic}، الآية ${formatNum(refAyahNum)}`
          : `— Surah ${getSurahByNumber(refSurahNum).nameTransliterated} (${refSurahNum}:${refAyahNum})`
      );
    }
  }

  if (lang === 'bn') {
    if (resolvedFormat === 'shorts') {
      lines.push(`পূর্ণ সূরা ও তিলাওয়াত: [এখানে সম্পূর্ণ ভিডিওর লিংক দিন]`);
    }
    if (practice) {
      lines.push(`✦ ${practice.occasionLabel.bn} — ${practice.timing.bn}${practice.id === 'friday-kahf' ? '\nজুমুআর দিন বেশি বেশি দরুদ (সাল্লাল্লাহু আলাইহি ওয়া সাল্লাম) পাঠ করতে ভুলবেন না।' : ''}`);
    }
    lines.push(
      isSalat
        ? `ক্বারী ${reciterBn}-এর কণ্ঠে সালাতের এই অংশের কোন আয়াতটি আপনার হৃদয় ছুঁয়ে গেছে?`
        : `সূরা ${surahBn}-এর কোন আয়াতটি আজ আপনার হৃদয়ে প্রশান্তি এনে দিয়েছে?`
    );
    lines.push(`আল্লাহ আমাদের সবাইকে কুরআন বুঝে আমল করার তাওফিক দান করুন। আমিন।`);
  } else if (lang === 'ar') {
    if (resolvedFormat === 'shorts') {
      lines.push(`التلاوة الكاملة: [أضف رابط الفيديو الكامل هنا]`);
    }
    if (practice) {
      lines.push(`✦ ${practice.occasionLabel.ar} — ${practice.timing.ar}${practice.id === 'friday-kahf' ? '\nلا تنسوا الإكثار من الصلاة والسلام على النبي ﷺ يوم الجمعة.' : ''}`);
    }
    lines.push(
      `بصوت القارئ ${reciterAr} — أي آية من سورة ${surah.nameArabic} توقفت عندها وتأثرت بها اليوم؟\nنسأل الله أن يجعل القرآن ربيع قلوبنا.`
    );
  } else {
    if (resolvedFormat === 'shorts') {
      lines.push(`Full Surah Recitation: [Paste Full Video Link Here]`);
    }
    if (practice) {
      lines.push(`✦ ${practice.occasionLabel.en} — ${practice.timing.en}${practice.id === 'friday-kahf' ? '\nReminder: Send abundant Salawat upon the Prophet (SAW) today.' : ''}`);
    }
    lines.push(
      `Recited by ${reciterEn} — Which verse from Surah ${surah.nameTransliterated} spoke most to your heart today?\nMay Allah fill our hearts with peace through the Noble Quran.`
    );
  }

  if (options?.channelProfile?.defaultPinnedCommentFooter?.trim()) {
    lines.push(options.channelProfile.defaultPinnedCommentFooter.trim());
  }

  return lines.join('\n\n').trim();
}

/**
 * Generates paste-ready Localized Title & Description bundles for Bengali, English, and Arabic
 * (ready for YouTube Studio -> Subtitles -> Add Language).
 */
export function generateLocalizedSeoPack(
  config: VideoTemplateConfig,
  ayahs: AyahSequenceData[],
  reciterInfo?: ReciterInfo,
  baseOptions: Partial<YouTubeDescriptionOptions> = {},
  customTimestamp?: any
): TrilingualSeoPack {
  const langs: Array<{ code: SeoLanguage; label: string; digitFormat: 'bengali' | 'english' | 'arabic' }> = [
    { code: 'bn', label: 'বাংলা (Bengali)', digitFormat: 'bengali' },
    { code: 'en', label: 'English', digitFormat: 'english' },
    { code: 'ar', label: 'العربية (Arabic)', digitFormat: 'arabic' },
  ];

  const pack = {} as TrilingualSeoPack;
  for (const item of langs) {
    const opts: YouTubeDescriptionOptions = {
      ...DEFAULT_DESCRIPTION_OPTIONS,
      ...baseOptions,
      language: item.code,
      digitFormat: item.digitFormat,
      // When localizing, avoid rendering a mismatched single-language custom template verbatim unless matching language
      mode: baseOptions.mode === 'template' ? 'detailed' : baseOptions.mode || DEFAULT_DESCRIPTION_OPTIONS.mode,
    };
    const titles = generateYouTubeTitles(config, reciterInfo, opts, customTimestamp);
    const description = generateYouTubeDescription(config, ayahs, reciterInfo, opts, customTimestamp);
    const hashtags = generateYouTubeHashtags(config, reciterInfo, opts, customTimestamp);
    const pinnedComment = generatePinnedComment(config, ayahs, reciterInfo, opts, customTimestamp);

    pack[item.code] = {
      language: item.code,
      languageLabel: item.label,
      title: titles[0]?.text || '',
      altTitles: titles.slice(0, 3).map((t) => t.text),
      description,
      hashtags,
      pinnedComment,
    };
  }

  return pack;
}

/**
 * Exports complete metadata kit as formatted text for saving as .txt.
 * Preserves 100% backwards compatibility with existing 6-arg callers while supporting optional overrides.
 */
export function formatFullYouTubeKitText(
  config: VideoTemplateConfig,
  ayahs: AyahSequenceData[],
  reciterInfo?: ReciterInfo,
  selectedTitle?: string,
  options: YouTubeDescriptionOptions = DEFAULT_DESCRIPTION_OPTIONS,
  customTimestamp?: any,
  overrides?: {
    customDescription?: string | null;
    customTags?: string[] | null;
    altTitles?: string[];
    pinnedComment?: string;
    includeLocalizedPack?: boolean;
  }
): string {
  const titles = generateYouTubeTitles(config, reciterInfo, options, customTimestamp);
  const activeTitle = selectedTitle || titles[0]?.text || '';
  const description =
    overrides?.customDescription && overrides.customDescription.trim()
      ? overrides.customDescription
      : generateYouTubeDescription(config, ayahs, reciterInfo, options, customTimestamp);
  const tags =
    overrides?.customTags && overrides.customTags.length > 0
      ? overrides.customTags
      : generateYouTubeTags(config, reciterInfo, options, customTimestamp);
  const pinnedComment =
    overrides?.pinnedComment || generatePinnedComment(config, ayahs, reciterInfo, options, customTimestamp);
  const lang: SeoLanguage = options.language || 'bn';
  const resolvedFormat = resolveVideoFormat(config, ayahs, options.videoFormatMode);
  const hashedTagsLine = formatTagsAsHashtags(tags, resolvedFormat === 'shorts');

  const abBlock =
    overrides?.altTitles && overrides.altTitles.length > 0
      ? `\n\nA/B TEST TITLES:\n${overrides.altTitles.map((t, i) => `  ${String.fromCharCode(65 + i)}) ${t}`).join('\n')}`
      : '';

  let baseOutput = '';
  if (lang === 'bn') {
    baseOutput =
      `================================================================================\n` +
      `কুরআন ভিডিও স্টুডিও - ইউটিউব টাইটেল ও ডেসক্রিপশন কিট (বাংলা)\n` +
      `তারিখ: ${new Date().toLocaleString()}\n` +
      `================================================================================\n\n` +
      `[১] নির্বাচিত ভিডিও টাইটেল (Video Title):\n` +
      `--------------------------------------------------------------------------------\n` +
      `${activeTitle}${abBlock}\n\n` +
      `বিকল্প টাইটেলসমূহ (Alternative Titles):\n` +
      titles.map((t) => `• [${t.label}]: ${t.text}`).join('\n') +
      `\n\n` +
      `================================================================================\n` +
      `[২] সম্পূর্ণ ইউটিউব ডেসক্রিপশন (Video Description):\n` +
      `--------------------------------------------------------------------------------\n` +
      `${description}\n\n` +
      `================================================================================\n` +
      `[৩] ইউটিউব হ্যাশট্যাগসমূহ (# সহ — Shorts / Description-এর জন্য):\n` +
      `--------------------------------------------------------------------------------\n` +
      `${hashedTagsLine}\n\n` +
      `================================================================================\n` +
      `[৪] ইউটিউব স্টুডিও ট্যাগ বক্স (YouTube Studio Tags Box — Comma-separated):\n` +
      `--------------------------------------------------------------------------------\n` +
      `${tags.join(', ')}\n\n` +
      `মোট ট্যাগ অক্ষর: ${tags.join(', ').length} / ৫০০\n\n` +
      `================================================================================\n` +
      `[৫] পিন্ড কমেন্ট (Pinned Comment):\n` +
      `--------------------------------------------------------------------------------\n` +
      `${pinnedComment}\n` +
      `================================================================================\n`;
  } else if (lang === 'ar') {
    baseOutput =
      `================================================================================\n` +
      `استوديو فيديو القرآن - حزمة يوتيوب الكاملة (العربية)\n` +
      `التاريخ: ${new Date().toLocaleString()}\n` +
      `================================================================================\n\n` +
      `[١] عنوان الفيديو:\n` +
      `--------------------------------------------------------------------------------\n` +
      `${activeTitle}${abBlock}\n\n` +
      `عناوين بديلة:\n` +
      titles.map((t) => `• [${t.label}]: ${t.text}`).join('\n') +
      `\n\n` +
      `================================================================================\n` +
      `[٢] وصف الفيديو:\n` +
      `--------------------------------------------------------------------------------\n` +
      `${description}\n\n` +
      `================================================================================\n` +
      `[٣] الوسوم مع علامة # (للوصف والشورتس):\n` +
      `--------------------------------------------------------------------------------\n` +
      `${hashedTagsLine}\n\n` +
      `================================================================================\n` +
      `[٤] الكلمات المفتاحية (Tags Box):\n` +
      `--------------------------------------------------------------------------------\n` +
      `${tags.join(', ')}\n\n` +
      `إجمالي الأحرف: ${tags.join(', ').length} / 500\n\n` +
      `================================================================================\n` +
      `[٥] التعليق المثبت (Pinned Comment):\n` +
      `--------------------------------------------------------------------------------\n` +
      `${pinnedComment}\n` +
      `================================================================================\n`;
  } else {
    baseOutput =
      `================================================================================\n` +
      `QURAN VIDEO STUDIO - YOUTUBE METADATA & SEO KIT\n` +
      `Generated on: ${new Date().toLocaleString()}\n` +
      `================================================================================\n\n` +
      `[1] RECOMMENDED VIDEO TITLE:\n` +
      `--------------------------------------------------------------------------------\n` +
      `${activeTitle}${abBlock}\n\n` +
      `ALTERNATIVE TITLE OPTIONS:\n` +
      titles.map((t) => `• [${t.label}]: ${t.text}`).join('\n') +
      `\n\n` +
      `================================================================================\n` +
      `[2] COMPLETE YOUTUBE VIDEO DESCRIPTION:\n` +
      `--------------------------------------------------------------------------------\n` +
      `${description}\n\n` +
      `================================================================================\n` +
      `[3] YOUTUBE #HASHTAGS (With # prefix for Description / Shorts):\n` +
      `--------------------------------------------------------------------------------\n` +
      `${hashedTagsLine}\n\n` +
      `================================================================================\n` +
      `[4] YOUTUBE VIDEO TAGS (Paste into YouTube Studio Tags box):\n` +
      `--------------------------------------------------------------------------------\n` +
      `${tags.join(', ')}\n\n` +
      `Total Tag Characters: ${tags.join(', ').length} / 500\n\n` +
      `================================================================================\n` +
      `[5] PINNED COMMENT SUGGESTION:\n` +
      `--------------------------------------------------------------------------------\n` +
      `${pinnedComment}\n` +
      `================================================================================\n`;
  }

  if (overrides?.includeLocalizedPack) {
    const localized = generateLocalizedSeoPack(config, ayahs, reciterInfo, options, customTimestamp);
    baseOutput +=
      `\n\n================================================================================\n` +
      `TRILINGUAL LOCALIZATION PACK (YouTube Studio -> Subtitles -> Add Language)\n` +
      `================================================================================\n` +
      (['bn', 'en', 'ar'] as SeoLanguage[])
        .map(
          (code) =>
            `\n--- [${localized[code].languageLabel}] ---\nTITLE:\n${localized[code].title}\n\nDESCRIPTION:\n${localized[code].description}\n`
        )
        .join('\n');
  }

  return baseOutput;
}
