const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');

console.log('🚀 Compiling and running YouTube SEO & Timestamp Kit Automated Test Suite...\n');

const tempOutDir = path.join(__dirname, '..', '.cache', 'seo-test');
if (!fs.existsSync(tempOutDir)) {
  fs.mkdirSync(tempOutDir, { recursive: true });
}

// Transpile typescript modules for Node
execSync(
  `npx tsc src/shared/youtube-seo-generator.ts src/shared/islamic-practices.ts src/shared/surahs.ts src/shared/surah-localization.ts src/shared/quran-seo-knowledge.ts src/shared/subtitle-exporter.ts --outDir "${tempOutDir}" --module commonjs --target es2020 --skipLibCheck --moduleResolution node --resolveJsonModule --esModuleInterop`,
  { stdio: 'inherit' }
);

const {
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
  renderCustomDescriptionTemplate,
  formatFullYouTubeKitText,
  DEFAULT_DESCRIPTION_OPTIONS,
} = require(path.join(tempOutDir, 'youtube-seo-generator.js'));
const {
  detectFamousPassage,
  SURAH_THEMES_114,
  AUTHENTIC_SURAH_VIRTUES,
  getPhoneticSearchVariants,
} = require(path.join(tempOutDir, 'quran-seo-knowledge.js'));
const {
  generateSubtitlesFromTimeline,
  formatSrtTimestamp,
  formatVttTimestamp,
} = require(path.join(tempOutDir, 'subtitle-exporter.js'));

// Mock data representing Surah Al-Mulk (67: 1-5)
const mockConfig = {
  surahNumber: 67,
  fromAyah: 1,
  toAyah: 5,
  fps: 30,
  enableIntroVideo: true,
  introVideoDurationSeconds: 4,
  enableSurahTitleCard: true,
  titleCardDurationSeconds: 3.5,
  enableOutroVideo: true,
  outroVideoDurationSeconds: 4,
  primaryTranslationLang: 'English',
  primaryTranslationFile: 'Saheeh_International.json.txt',
  showPrimaryTranslation: true,
  showSecondaryTranslation: false,
};

const mockReciter = {
  name: 'Mishari Rashid Al-Afasy',
  style: 'Murattal',
  link: 'https://everyayah.com/data/Alafasy_128kbps',
};

const mockAyahs = [
  {
    surah: 67,
    ayah: 1,
    durationInFrames: 360, // 12 seconds
    words: [{ id: 1, text: 'تَبَارَكَ' }, { id: 2, text: 'الَّذِي' }, { id: 3, text: 'بِيَدِهِ' }, { id: 4, text: 'الْمُلْكُ' }],
    primaryTranslation: 'Blessed is He in whose hand is dominion, and He is over all things competent.',
  },
  {
    surah: 67,
    ayah: 2,
    durationInFrames: 420, // 14 seconds
    words: [{ id: 1, text: 'الَّذِي' }, { id: 2, text: 'خَلَقَ' }, { id: 3, text: 'الْمَوْتَ' }, { id: 4, text: 'وَالْحَيَاةَ' }],
    primaryTranslation: '[He] who created death and life to test you [as to] which of you is best in deed.',
  },
  {
    surah: 67,
    ayah: 3,
    durationInFrames: 390, // 13 seconds
    words: [{ id: 1, text: 'الَّذِي' }, { id: 2, text: 'خَلَقَ' }, { id: 3, text: 'سَبْعَ' }, { id: 4, text: 'سَمَاوَاتٍ' }],
    primaryTranslation: '[And] who created seven heavens in layers.',
  },
  {
    surah: 67,
    ayah: 4,
    durationInFrames: 330, // 11 seconds
    words: [{ id: 1, text: 'ثُمَّ' }, { id: 2, text: 'ارْجِعِ' }, { id: 3, text: 'الْبَصَرَ' }],
    primaryTranslation: 'Then return [your] vision twice again. [Your] vision will return to you humbled.',
  },
  {
    surah: 67,
    ayah: 5,
    durationInFrames: 300, // 10 seconds
    words: [{ id: 1, text: 'وَلَقَدْ' }, { id: 2, text: 'زَيَّنَّا' }, { id: 3, text: 'السَّمَاءَ' }],
    primaryTranslation: 'And We have certainly beautified the nearest heaven with stars.',
  },
];

let allPassed = true;

// 1. Test Timestamp Calculation (Bengali & English)
console.log('\nTesting 1: Chapter Timestamps Calculation (Bengali Mode)...');
const timestampsBn = calculateYouTubeTimestamps(mockConfig, mockAyahs, { language: 'bn', digitFormat: 'bengali' });

console.log('  - Chapters Generated: ' + timestampsBn.length);
console.log('  - First Chapter Time: ' + timestampsBn[0].timeFormatted + ' (' + timestampsBn[0].label + ')');
console.log('  - Ayah 1 Start Time: ' + timestampsBn[1].timeFormatted + ' (' + timestampsBn[1].label + ')');
console.log('  - Outro Time: ' + timestampsBn[timestampsBn.length - 1].timeFormatted);

const startsAtZero = timestampsBn[0].timeFormatted === '00:00';
const hasCorrectIntroOffset = timestampsBn[1].seconds >= 7.0 && timestampsBn[1].seconds <= 8.0;
const hasBengaliAyahLabel = timestampsBn[1].label === 'আয়াত ১';
console.log('  - YouTube 00:00 Compliance: ' + (startsAtZero ? '✅ PASS' : '❌ FAIL'));
console.log('  - Intro & Title Card Timing Offset: ' + (hasCorrectIntroOffset ? '✅ PASS' : '❌ FAIL'));
console.log('  - Bengali Ayah Label (আয়াত ১): ' + (hasBengaliAyahLabel ? '✅ PASS' : '❌ FAIL'));

if (!startsAtZero || !hasCorrectIntroOffset || !hasBengaliAyahLabel) allPassed = false;

// 2. Test Titles Generation (Bengali Clean Standard)
console.log('\nTesting 2: Clean Bengali Title Generation...');
const titlesBn = generateYouTubeTitles(mockConfig, mockReciter, { language: 'bn', digitFormat: 'bengali' });
console.log('  - Titles Formulated: ' + titlesBn.length);
titlesBn.forEach((t) => console.log('    • [' + t.label + ']: ' + t.text));

const titlesValidBn =
  titlesBn.length >= 4 &&
  titlesBn.some((t) => t.text.includes('সূরা আল-মুলক')) &&
  titlesBn.some((t) => t.text.includes('মিশারি রাশিদ আল-আফাসি'));
console.log('  - Bengali Title Templates Valid: ' + (titlesValidBn ? '✅ PASS' : '❌ FAIL'));
if (!titlesValidBn) allPassed = false;

// 3. Test Description Generation (Bengali Clean Mode - Zero Fluff)
console.log('\nTesting 3: Bengali Clean Description (Zero Fluff)...');
const descriptionBn = generateYouTubeDescription(mockConfig, mockAyahs, mockReciter, {
  ...DEFAULT_DESCRIPTION_OPTIONS,
  language: 'bn',
  mode: 'clean',
  digitFormat: 'bengali',
});

const hasSurahBn = descriptionBn.includes('সূরা আল-মুলক');
const hasReciterBn = descriptionBn.includes('মিশারি রাশিদ আল-আফাসি');
const hasAyahCountBn = descriptionBn.includes('আয়াত সংখ্যা:');
const hasTimelineBn = descriptionBn.includes('সময়সূচী / টাইমলাইন:') && descriptionBn.includes('00:07 - আয়াত ১');
const hasHashtagsBn = descriptionBn.includes('#সূরা_আল_মুলক');
const hasNoFluff = !descriptionBn.includes('━━━━━━━━━━━━━━━━━━━━━━━━━') && !descriptionBn.includes('Subscribe');

console.log('  - Surah Header Present: ' + (hasSurahBn ? '✅ PASS' : '❌ FAIL'));
console.log('  - Bengali Reciter Present: ' + (hasReciterBn ? '✅ PASS' : '❌ FAIL'));
console.log('  - Ayah Metadata Present: ' + (hasAyahCountBn ? '✅ PASS' : '❌ FAIL'));
console.log('  - Ayah Timeline Present: ' + (hasTimelineBn ? '✅ PASS' : '❌ FAIL'));
console.log('  - Clean Hashtags Present: ' + (hasHashtagsBn ? '✅ PASS' : '❌ FAIL'));
console.log('  - Zero Fluff & No Extraneous Text: ' + (hasNoFluff ? '✅ PASS' : '❌ FAIL'));

if (!hasSurahBn || !hasReciterBn || !hasAyahCountBn || !hasTimelineBn || !hasHashtagsBn || !hasNoFluff) {
  allPassed = false;
}

// 4. Test English Compatibility
console.log('\nTesting 4: English Mode Compatibility...');
const titlesEn = generateYouTubeTitles(mockConfig, mockReciter, { language: 'en' });
const descEn = generateYouTubeDescription(mockConfig, mockAyahs, mockReciter, {
  ...DEFAULT_DESCRIPTION_OPTIONS,
  language: 'en',
  mode: 'detailed',
});
const enTitlesValid = titlesEn.length >= 4 && titlesEn.some((t) => t.text.includes('Al-Mulk'));
const enDescValid = descEn.includes('Surah Al-Mulk') && descEn.includes('00:00');
console.log('  - English Titles Valid: ' + (enTitlesValid ? '✅ PASS' : '❌ FAIL'));
console.log('  - English Detailed Description Valid: ' + (enDescValid ? '✅ PASS' : '❌ FAIL'));
if (!enTitlesValid || !enDescValid) allPassed = false;

// 5. Test YouTube Tags
console.log('\nTesting 5: YouTube Tags Character Compliance...');
const tagsBn = generateYouTubeTags(mockConfig, mockReciter, { language: 'bn' });
const tagsString = tagsBn.join(', ');
console.log('  - Total Tags: ' + tagsBn.length);
console.log('  - Tags Character Count: ' + tagsString.length + ' / 500 characters');
const tagsUnderLimit = tagsString.length <= 500;
console.log('  - Under 500 Character Limit: ' + (tagsUnderLimit ? '✅ PASS' : '❌ FAIL'));
if (!tagsUnderLimit) allPassed = false;

const hashedTagsStr = formatTagsAsHashtags(tagsBn, true);
const allTagsHaveHash =
  hashedTagsStr.startsWith('#Shorts ') &&
  hashedTagsStr.split(/\s+/).every((t) => t.startsWith('#') && t.length > 1) &&
  formatTagAsHashtag('সূরা আল-মুলক') === '#সূরা_আল_মুলক';
console.log('  - All Tags Formatted With # Prefix: ' + (allTagsHaveHash ? '✅ PASS' : '❌ FAIL'));
if (!allTagsHaveHash) allPassed = false;

// 6. Test Full Kit Text Export
console.log('\nTesting 6: Full Text Export File Generation...');
const fullKitBn = formatFullYouTubeKitText(mockConfig, mockAyahs, mockReciter, titlesBn[0].text, {
  ...DEFAULT_DESCRIPTION_OPTIONS,
  language: 'bn',
  mode: 'clean',
});
const kitValid = fullKitBn.includes('কুরআন ভিডিও স্টুডিও') && fullKitBn.length > 200;
console.log('  - Full Kit Export String Valid: ' + (kitValid ? '✅ PASS' : '❌ FAIL'));
if (!kitValid) allPassed = false;

// 7. Test Salat Jama'ah Multi-Surah Prayer SEO Kit
console.log('\nTesting 7: Salat Jama\'ah Multi-Surah Prayer SEO Kit...');
const mockSalatManifest = {
  mode: 'salat_jammat',
  total_duration_ms: 180000,
  segments_count: 2,
  segments: [
    {
      segment_id: 1,
      label: "Rak'ah 1: Surah Al-Fatihah",
      surah_number: 1,
      surah_name_ar: 'الفاتحة',
      surah_name_en: 'Al-Faatiha',
      start_ayah: 1,
      end_ayah: 7,
      start_ms: 1200,
      end_ms: 45000,
      duration_ms: 43800,
    },
    {
      segment_id: 2,
      label: "Rak'ah 1: Second Surah",
      surah_number: 19,
      surah_name_ar: 'مريم',
      surah_name_en: 'Maryam',
      start_ayah: 75,
      end_ayah: 98,
      start_ms: 50000,
      end_ms: 175000,
      duration_ms: 125000,
    },
  ],
};

const mockSalatAyahs = [
  {
    surah: 1,
    ayah: 0,
    isInterstitial: true,
    interstitialTitle: "Rak'ah 1: Surah Al-Fatihah",
    durationInFrames: 36,
    segmentId: 1,
    segmentLabel: "Rak'ah 1: Surah Al-Fatihah",
  },
  {
    surah: 1,
    ayah: 1,
    durationInFrames: 150,
    segmentId: 1,
    segmentLabel: "Rak'ah 1: Surah Al-Fatihah",
    words: [{ id: 1, text: 'بِسْمِ' }],
  },
  {
    surah: 19,
    ayah: 0,
    isInterstitial: true,
    interstitialTitle: "Rak'ah 1: Second Surah",
    durationInFrames: 150,
    segmentId: 2,
    segmentLabel: "Rak'ah 1: Second Surah",
  },
  {
    surah: 19,
    ayah: 75,
    durationInFrames: 210,
    segmentId: 2,
    segmentLabel: "Rak'ah 1: Second Surah",
    words: [{ id: 1, text: 'قُلْ' }],
  },
  {
    surah: 19,
    ayah: 0,
    isInterstitial: true,
    interstitialTitle: "Salat Jama'ah",
    interstitialSubtitle: 'رُكُوعٌ وَسُجُودٌ',
    durationInFrames: 150,
    segmentId: 'tail_ruku_sujood',
  },
];

const salatTitlesBn = generateYouTubeTitles(
  mockConfig,
  mockReciter,
  { language: 'bn', salatPrayerType: 'taraweeh' },
  mockSalatManifest
);
const salatTitlesEn = generateYouTubeTitles(
  mockConfig,
  mockReciter,
  { language: 'en', salatPrayerType: 'taraweeh' },
  mockSalatManifest
);
console.log('  - Salat Titles Generated (Bengali): ' + salatTitlesBn[0].text);
console.log('  - Salat Titles Generated (English): ' + salatTitlesEn[0].text);
const salatTitlesValid =
  salatTitlesBn.some((t) => t.text.includes('তারাবীহ') && t.text.includes('মারইয়াম')) &&
  salatTitlesEn.some((t) => t.text.includes('Taraweeh') && t.text.includes('Maryam'));
console.log('  - Multi-Surah Prayer Titles Valid: ' + (salatTitlesValid ? '✅ PASS' : '❌ FAIL'));
if (!salatTitlesValid) allPassed = false;

const salatTimestamps = calculateYouTubeTimestamps(
  mockConfig,
  mockSalatAyahs,
  { language: 'bn', salatPrayerType: 'taraweeh', salatChapterMode: 'segments' },
  mockSalatManifest
);
const salatChaptersValid =
  salatTimestamps.length >= 3 &&
  salatTimestamps[0].timeFormatted === '00:00' &&
  salatTimestamps.some((t) => t.label.includes('রুকু') || t.label.includes('Second Surah') || t.label.includes('মারইয়াম'));
console.log('  - Salat Segment Chapters Generated: ' + salatTimestamps.length);
salatTimestamps.forEach((ch) => console.log(`    • ${ch.timeFormatted} - ${ch.label}`));
console.log('  - Salat Segment Chapters Valid: ' + (salatChaptersValid ? '✅ PASS' : '❌ FAIL'));
if (!salatChaptersValid) allPassed = false;

const salatDescBn = generateYouTubeDescription(
  mockConfig,
  mockSalatAyahs,
  mockReciter,
  {
    ...DEFAULT_DESCRIPTION_OPTIONS,
    language: 'bn',
    mode: 'detailed',
    salatPrayerType: 'taraweeh',
    includeVirtues: true,
  },
  mockSalatManifest
);
const salatDescValid =
  salatDescBn.includes('তারাবীহ') &&
  salatDescBn.includes('সহীহ বুখারী') &&
  salatDescBn.includes('মারইয়াম');
console.log('  - Salat Detailed Description with Hadith Valid: ' + (salatDescValid ? '✅ PASS' : '❌ FAIL'));
if (!salatDescValid) allPassed = false;

const salatTags = generateYouTubeTags(
  mockConfig,
  mockReciter,
  { language: 'bn', salatPrayerType: 'taraweeh' },
  mockSalatManifest
);
const salatTagsValid =
  salatTags.includes('তারাবীহ সালাত') &&
  salatTags.some((t) => t.includes('মারইয়াম')) &&
  salatTags.join(', ').length <= 485;
console.log('  - Salat Tags Under 485 chars: ' + (salatTagsValid ? '✅ PASS' : '❌ FAIL') + ` (${salatTags.join(', ').length} chars)`);
if (!salatTagsValid) allPassed = false;

// 8. Test Arabic (ar) Native Titles, Descriptions, Chapters, Tags & Arabic-Indic Digits
console.log('\nTesting 8: Native Arabic (ar) Mode & Arabic-Indic Digits...');
const titlesAr = generateYouTubeTitles(mockConfig, mockReciter, { language: 'ar', digitFormat: 'arabic' });
const descAr = generateYouTubeDescription(mockConfig, mockAyahs, mockReciter, {
  ...DEFAULT_DESCRIPTION_OPTIONS,
  language: 'ar',
  digitFormat: 'arabic',
  mode: 'detailed',
  includeVirtues: true,
});
const tagsAr = generateYouTubeTags(mockConfig, mockReciter, { language: 'ar' });
const arValid =
  titlesAr.length >= 4 &&
  titlesAr.some((t) => t.text.includes('سورة الملك') && t.text.includes('مشاري راشد العفاسي')) &&
  descAr.includes('سورة الملك') &&
  descAr.includes('جامع الترمذي') &&
  descAr.includes('الآية ١') &&
  tagsAr.includes('سورة الملك') &&
  tagsAr.join(', ').length <= 485;
console.log('  - Arabic Title Sample: ' + titlesAr[0].text);
console.log('  - Arabic Titles, Description, Digits & Tags Valid: ' + (arValid ? '✅ PASS' : '❌ FAIL'));
if (!arValid) allPassed = false;

// 9. Test Famous Passage Detection, 114-Surah Themes & Zero English Leakage in Bengali Virtues
console.log('\nTesting 9: Passage Detection, 114 Surah Themes & Bengali Virtues...');
const kursy = detectFamousPassage(2, 255, 255);
const baqarahLast2 = detectFamousPassage(2, 285, 286);
const hashrLast3 = detectFamousPassage(59, 22, 24);
const kursyConfig = { ...mockConfig, surahNumber: 2, fromAyah: 255, toAyah: 255 };
const kursyTitlesBn = generateYouTubeTitles(kursyConfig, mockReciter, { language: 'bn', digitFormat: 'bengali' });
const all114ThemesValid = Array.from({ length: 114 }, (_, i) => i + 1).every((num) => {
  const entry = SURAH_THEMES_114[num];
  return entry && entry.theme.bn.length > 5 && entry.theme.en.length > 5 && entry.theme.ar.length > 5;
});
const mulkDescBnDetailed = generateYouTubeDescription(mockConfig, mockAyahs, mockReciter, {
  ...DEFAULT_DESCRIPTION_OPTIONS,
  language: 'bn',
  mode: 'detailed',
  includeVirtues: true,
});
const noEnglishLeakInBnVirtue =
  mulkDescBnDetailed.includes('জামে তিরমিযী ২৮৯১') && !mulkDescBnDetailed.includes('There is a Surah of thirty verses');

const passageValid =
  kursy?.id === 'ayat-al-kursi' &&
  baqarahLast2?.id === 'baqarah-last-two' &&
  hashrLast3?.id === 'hashr-last-three' &&
  kursyTitlesBn[0].text.includes('আয়াতুল কুরসি') &&
  all114ThemesValid &&
  noEnglishLeakInBnVirtue;
console.log('  - 2:255 Detected: ' + (kursy?.name.en || 'none'));
console.log('  - All 114 Surah Themes Present (BN/EN/AR): ' + (all114ThemesValid ? '✅ PASS' : '❌ FAIL'));
console.log('  - Bengali Virtue Zero English Leakage: ' + (noEnglishLeakInBnVirtue ? '✅ PASS' : '❌ FAIL'));
if (!passageValid) allPassed = false;

// 10. Test Chapter < 10s Validator & Auto-Safe Grouping Fix
console.log('\nTesting 10: Chapter <10s Validator & Auto-Safe Grouping...');
const shortAyahs = Array.from({ length: 6 }, (_, i) => ({
  surah: 1,
  ayah: i + 1,
  durationInFrames: 120, // 4 seconds each (breaks YouTube 10s rule per-Ayah!)
  words: [{ id: 1, text: 'الْحَمْدُ' }],
  primaryTranslation: 'Praise be to Allah',
}));
const perAyahShort = calculateYouTubeTimestamps(mockConfig, shortAyahs, {
  language: 'en',
  chapterGroupingMode: 'every-ayah',
});
const perAyahCheck = validateYouTubeChapters(perAyahShort, 35.5);
const autoSafeChapters = calculateYouTubeTimestamps(mockConfig, shortAyahs, {
  language: 'en',
  chapterGroupingMode: 'auto-safe',
});
const autoSafeCheck = validateYouTubeChapters(autoSafeChapters, 35.5);
const groupingValid =
  !perAyahCheck.isCompliant &&
  perAyahCheck.shortChapters.length > 0 &&
  autoSafeChapters[0].timeFormatted === '00:00' &&
  autoSafeCheck.shortChapters.length === 0;
console.log('  - Per-Ayah Detected Short Violations: ' + perAyahCheck.shortChapters.length);
console.log('  - Auto-Safe Short Violations Remaining: ' + autoSafeCheck.shortChapters.length);
console.log('  - Auto-Safe Chapter Grouping Valid: ' + (groupingValid ? '✅ PASS' : '❌ FAIL'));
if (!groupingValid) allPassed = false;

// 11. Test Shorts (9:16) Mode Auto-Detection
console.log('\nTesting 11: YouTube Shorts (9:16) Auto-Detection...');
const shortsConfig = { ...mockConfig, aspectRatio: '9:16', skipIntroForShorts: true, skipTitleCardForShorts: true };
const shortsTitles = generateYouTubeTitles(shortsConfig, mockReciter, { language: 'en', videoFormatMode: 'auto' });
const shortsHashtags = generateYouTubeHashtags(shortsConfig, mockReciter, { language: 'en', videoFormatMode: 'auto' });
const shortsDesc = generateYouTubeDescription(shortsConfig, mockAyahs, mockReciter, {
  ...DEFAULT_DESCRIPTION_OPTIONS,
  language: 'en',
  videoFormatMode: 'auto',
});
const shortsValid =
  shortsTitles[0].text.includes('#Shorts') &&
  shortsHashtags[0] === '#Shorts' &&
  !shortsDesc.includes('00:00 -');
console.log('  - Shorts Title: ' + shortsTitles[0].text);
console.log('  - Shorts Auto-Detection Valid: ' + (shortsValid ? '✅ PASS' : '❌ FAIL'));
if (!shortsValid) allPassed = false;

// 12. Test .SRT & .VTT Closed Captions Exporter
console.log('\nTesting 12: .SRT & .VTT Closed Captions Generator...');
const srtBilingual = generateSubtitlesFromTimeline(mockConfig, mockAyahs, {
  format: 'srt',
  track: 'bilingual-arabic-primary',
  includeAyahNumber: true,
});
const vttPrimary = generateSubtitlesFromTimeline(mockConfig, mockAyahs, {
  format: 'vtt',
  track: 'primary',
  includeAyahNumber: false,
});
const captionsValid =
  srtBilingual.cueCount === 5 &&
  srtBilingual.cues[0].startMs === 7500 &&
  srtBilingual.content.includes(formatSrtTimestamp(7500) + ' --> ') &&
  srtBilingual.content.includes('(67:1)') &&
  vttPrimary.content.startsWith('WEBVTT') &&
  vttPrimary.content.includes(formatVttTimestamp(7500) + ' --> ') &&
  srtBilingual.cues.every((c, i, arr) => i === 0 || c.startMs >= arr[i - 1].endMs);
console.log('  - SRT Cues: ' + srtBilingual.cueCount + ', Start Offset: ' + srtBilingual.cues[0].startMs + 'ms');
console.log('  - SRT & VTT Monotonic Captions Valid: ' + (captionsValid ? '✅ PASS' : '❌ FAIL'));
if (!captionsValid) allPassed = false;

// 13. Test Health Evaluator, Phonetic Variants, Template Renderer, Pinned Comment & Trilingual Pack
console.log('\nTesting 13: Health Score, Phonetic Variants, Template, Pinned Comment & Pack...');
const health = evaluateYouTubeSeoHealth({
  title: titlesBn[0].text,
  description: mulkDescBnDetailed,
  timestamps: calculateYouTubeTimestamps(mockConfig, mockAyahs, { language: 'bn', chapterGroupingMode: 'auto-safe' }),
  tags: tagsBn,
  hashtags: generateYouTubeHashtags(mockConfig, mockReciter, { language: 'bn' }),
  formatMode: 'long-form',
  language: 'bn',
  surahNumber: 67,
  reciterName: mockReciter.name,
  passageMeta: null,
  totalDurationSeconds: 72,
});
const phoneticMulk = getPhoneticSearchVariants(67, mockReciter.name, 'en');
const customRendered = renderCustomDescriptionTemplate('Title: {{surah_en}} | {{reciter}} | {{channel_handle}}', {
  surah_en: 'Surah Al-Mulk',
  reciter: 'Mishari Alafasy',
  channel_handle: '@QuranStudio',
});
const pinnedBn = generatePinnedComment(mockConfig, mockAyahs, mockReciter, { language: 'bn', digitFormat: 'bengali' });
const trilingualPack = generateLocalizedSeoPack(mockConfig, mockAyahs, mockReciter, { mode: 'clean' });
const extrasValid =
  health.score >= 80 &&
  phoneticMulk.includes('Surah Mulk') &&
  customRendered === 'Title: Surah Al-Mulk | Mishari Alafasy | @QuranStudio' &&
  pinnedBn.includes('تَبَارَكَ') &&
  trilingualPack.bn.title.includes('সূরা আল-মুলক') &&
  trilingualPack.en.title.includes('Surah Al-Mulk') &&
  trilingualPack.ar.title.includes('سورة الملك');
console.log('  - Health Score: ' + health.score + '/100 (' + health.grade + ')');
console.log('  - Extras & Trilingual Pack Valid: ' + (extrasValid ? '✅ PASS' : '❌ FAIL'));
if (!extrasValid) allPassed = false;

// 14. Test Islamic Practice / Occasion Mode (Authentic Friday Kahf vs Popular Morning Ya-Sin)
console.log('\nTesting 14: Islamic Practice & Occasion Mode...');
const {
  ISLAMIC_PRACTICE_PRESETS,
  getIslamicPracticeById,
} = require(path.join(tempOutDir, 'islamic-practices.js'));
const kahfConfig = {
  ...mockConfig,
  surahNumber: 18,
  fromAyah: 1,
  toAyah: 110,
  islamicPracticeId: 'friday-kahf',
};
const kahfTitlesEn = generateYouTubeTitles(kahfConfig, mockReciter, { language: 'en' });
const kahfDescEn = generateYouTubeDescription(kahfConfig, mockAyahs, mockReciter, {
  ...DEFAULT_DESCRIPTION_OPTIONS,
  language: 'en',
  mode: 'detailed',
  includeVirtues: true,
});
const kahfTagsEn = generateYouTubeTags(kahfConfig, mockReciter, { language: 'en' });
const kahfHashtagsEn = generateYouTubeHashtags(kahfConfig, mockReciter, { language: 'en' });
const kahfPinnedEn = generatePinnedComment(kahfConfig, mockAyahs, mockReciter, { language: 'en' });

const yasinConfig = {
  ...mockConfig,
  surahNumber: 36,
  fromAyah: 1,
  toAyah: 83,
  islamicPracticeId: 'morning-yasin',
};
const yasinDescEn = generateYouTubeDescription(yasinConfig, mockAyahs, mockReciter, {
  ...DEFAULT_DESCRIPTION_OPTIONS,
  language: 'en',
  mode: 'detailed',
  includeVirtues: true,
});
const practiceValid =
  ISLAMIC_PRACTICE_PRESETS.length >= 18 &&
  Boolean(getIslamicPracticeById('friday-kahf')) &&
  kahfTitlesEn[0].text.includes('Friday') &&
  kahfDescEn.includes('Sahih al-Jami') &&
  kahfTagsEn.some((t) => t.toLowerCase().includes('friday')) &&
  kahfTagsEn.join(', ').length <= 485 &&
  kahfHashtagsEn.includes('#FridaySunnah') &&
  kahfPinnedEn.toLowerCase().includes('salawat') &&
  yasinDescEn.includes('Scholarly Note');
console.log(`  - Catalog Size: ${ISLAMIC_PRACTICE_PRESETS.length} practices`);
console.log(`  - Friday Kahf Title: ${kahfTitlesEn[0].text}`);
console.log(`  - Practice SEO, Hadith & Honest Popular Note Valid: ${practiceValid ? '✅ PASS' : '❌ FAIL'}`);
if (!practiceValid) allPassed = false;

console.log('\n==================================================');
if (allPassed) {
  console.log('🎉 ALL YOUTUBE SEO & TIMESTAMP TESTS PASSED!');
} else {
  console.error('❌ Some tests failed.');
  process.exit(1);
}
console.log('==================================================\n');
