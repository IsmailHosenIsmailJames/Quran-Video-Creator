const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');

console.log('🚀 Running Mobile Text Scaling & Smart Ayah Chunking Automated Test Suite...\n');

const tempOutDir = path.join(__dirname, '..', '.cache', 'chunking-test');
if (!fs.existsSync(tempOutDir)) {
  fs.mkdirSync(tempOutDir, { recursive: true });
}

// Transpile typescript modules for Node
execSync(
  `npx tsc src/shared/typography-utils.ts src/shared/surah-localization.ts --outDir "${tempOutDir}" --module commonjs --target es2020 --skipLibCheck --moduleResolution node --resolveJsonModule --esModuleInterop`,
  { stdio: 'inherit' }
);

const {
  computeAdaptiveFontSizes,
  computeAyahChunks,
  splitTranslationIntoClauses,
  splitTranslationForChunks,
} = require(path.join(tempOutDir, 'typography-utils.js'));

let passed = 0;
let total = 0;

function assert(condition, testName) {
  total++;
  if (condition) {
    console.log(`  ✅ [PASS] ${testName}`);
    passed++;
  } else {
    console.error(`  ❌ [FAIL] ${testName}`);
    process.exitCode = 1;
  }
}

// ==========================================
// Test 1: Mobile Scaling Multiplier (1.5x)
// ==========================================
console.log('--- Test Group 1: Mobile Scaling Multiplier ---');

const baseConfig = {
  arabicFontSize: 56,
  primaryFontSize: 26,
  secondaryFontSize: 21,
  aspectRatio: '16:9',
  textScaleMultiplier: 1.0,
};

const shortAyahWords = Array.from({ length: 4 }, (_, i) => ({
  id: i + 1,
  location: `1:1:${i + 1}`,
  surah: 1,
  ayah: 1,
  word: i + 1,
  text: 'كلمة',
}));

const desktopSizes = computeAdaptiveFontSizes(baseConfig, { words: shortAyahWords });
assert(desktopSizes.arabicFontSize === 56, '1.0x Scale on short ayah produces exact base Arabic font (56px)');
assert(desktopSizes.primaryFontSize === 26, '1.0x Scale produces exact base Primary font (26px)');

const mobileConfig = { ...baseConfig, textScaleMultiplier: 1.5 };
const mobileSizes = computeAdaptiveFontSizes(mobileConfig, { words: shortAyahWords });
assert(
  mobileSizes.arabicFontSize === 84,
  `1.5x Mobile Scale multiplies base font size: 56 * 1.5 = 84px (got ${mobileSizes.arabicFontSize}px)`
);
assert(
  mobileSizes.primaryFontSize === 39,
  `1.5x Mobile Scale multiplies primary subtitle: 26 * 1.5 = 39px (got ${mobileSizes.primaryFontSize}px)`
);

// Aspect ratio 9:16 floor check
const longAyahWords = Array.from({ length: 90 }, (_, i) => ({
  id: i + 1,
  location: `2:282:${i + 1}`,
  surah: 2,
  ayah: 282,
  word: i + 1,
  text: 'كلمة',
}));

const shortsConfig = { ...baseConfig, aspectRatio: '9:16', textScaleMultiplier: 1.5 };
const shortsSizes = computeAdaptiveFontSizes(shortsConfig, { words: longAyahWords });
assert(
  shortsSizes.arabicFontSize >= 35,
  `9:16 Mobile floor keeps long Ayahs legible (got ${shortsSizes.arabicFontSize}px >= 35px)`
);

// ==========================================
// Test 2: Translation Sentence & Clause Splitting
// ==========================================
console.log('\n--- Test Group 2: Translation Sentence & Clause Splitting ---');

const bengaliText =
  'আল্লাহ, তিনি ছাড়া সত্যিকারের কোন উপাস্য নেই, তিনি চিরঞ্জীব, সর্বদা রক্ষণাবেক্ষণকারী। তাঁকে তন্দ্রা ও নিদ্রা স্পর্শ করে না। আকাশমন্ডলে ও ভূমন্ডলে যা কিছু আছে, তাঁরই। কে সেই ব্যক্তি যে তাঁর অনুমতি ছাড়া তাঁর নিকট সুপারিশ করে? তিনি লোকদের সমুদয় প্রকাশ্য ও অপ্রকাশ্য অবস্থা জানেন।';

const bnClauses = splitTranslationIntoClauses(bengaliText, 5);
assert(bnClauses.length === 5, `Bengali translation splits into exactly 5 clauses (got ${bnClauses.length})`);
assert(bnClauses[0].includes('উপাস্য নেই'), 'First clause contains opening sentence');
assert(bnClauses[1].includes('তন্দ্রা ও নিদ্রা'), 'Second clause contains second sentence');

const englishText =
  'Allāh - there is no deity except Him, the Ever-Living, the Self-Sustaining. Neither drowsiness overtakes Him nor sleep. To Him belongs whatever is in the heavens and whatever is on the earth. Who is it that can intercede with Him except by His permission? He knows what is [presently] before them and what will be after them.';

const enClauses = splitTranslationIntoClauses(englishText, 5);
assert(enClauses.length === 5, `English translation splits into exactly 5 clauses (got ${enClauses.length})`);
assert(enClauses[0].includes('Ever-Living'), 'First English clause matches opening sentence');

// ==========================================
// Test 3: Smart Ayah Chunking on Ayat al-Kursi (50 Words)
// ==========================================
console.log('\n--- Test Group 3: Smart Ayah Chunking on Long Ayah (Ayat al-Kursi) ---');

// Mock 50 words with waqf markers at words 7, 12, 19, 26, 32, 40, 44, 47, 50
const mockWords = Array.from({ length: 50 }, (_, i) => {
  const wordIdx = i + 1;
  const isWaqf = [7, 12, 19, 26, 32, 40, 44, 47, 50].includes(wordIdx);
  return {
    id: wordIdx,
    location: `2:255:${wordIdx}`,
    surah: 2,
    ayah: 255,
    word: wordIdx,
    text: `word_${wordIdx}` + (isWaqf ? ' ۚ' : ''),
    hasWaqf: isWaqf,
  };
});

// Mock segments spanning 50 seconds (50000ms), 1 sec per word
const mockSegments = mockWords.map((w, i) => ({
  wordIndex: w.word,
  startMs: i * 1000 + 100,
  endMs: i * 1000 + 900,
}));

const mockAyahData = {
  surah: 2,
  ayah: 255,
  surahNameArabic: 'البقرة',
  surahNameTransliterated: 'Al-Baqarah',
  words: mockWords,
  primaryTranslation: bengaliText,
  secondaryTranslation: englishText,
  audioUrl: '/audio/002255.mp3',
  durationInFrames: 1500, // 50 seconds at 30fps
  segments: mockSegments,
};

const chunkingConfig = {
  enableAyahChunking: true,
  maxWordsPerChunk: 10,
  fps: 30,
  splitTranslationsWithChunks: true,
};

const chunks = computeAyahChunks(mockAyahData, chunkingConfig);
assert(chunks.length > 1, `Ayat al-Kursi is split into multiple manageable chunks (got ${chunks.length} chunks)`);
assert(
  chunks.every((c) => c.words.length <= 12),
  `All chunks have reasonable word counts <= 12 words (max chunk size: ${Math.max(...chunks.map((c) => c.words.length))})`
);

// Verify timeline continuity
let timelineValid = true;
for (let i = 0; i < chunks.length - 1; i++) {
  if (chunks[i].endMs !== chunks[i + 1].startMs) {
    timelineValid = false;
    break;
  }
}
assert(timelineValid, 'Chunk timelines are contiguous with ZERO blank gaps between consecutive chunks');
assert(chunks[0].startMs === 0, 'First chunk starts at 0ms');
assert(chunks[chunks.length - 1].endMs >= 50000, 'Last chunk covers full duration of the verse');

// ==========================================
// Test 4: Short Ayah Unchunked Bypass
// ==========================================
console.log('\n--- Test Group 4: Short Ayah Bypass (< 10 words) ---');

const shortAyahData = {
  surah: 1,
  ayah: 1,
  surahNameArabic: 'الفاتحة',
  surahNameTransliterated: 'Al-Fatihah',
  words: shortAyahWords,
  primaryTranslation: 'পরম করুণাময় অসীম দয়ালু আল্লাহর নামে শুরু করছি।',
  secondaryTranslation: 'In the name of Allah, the Entirely Merciful, the Especially Merciful.',
  audioUrl: '/audio/001001.mp3',
  durationInFrames: 150,
  segments: shortAyahWords.map((w, i) => ({
    wordIndex: w.word,
    startMs: i * 1000,
    endMs: i * 1000 + 800,
  })),
};

const shortChunks = computeAyahChunks(shortAyahData, chunkingConfig);
assert(shortChunks.length === 1, `Short Ayah (4 words) remains 1 single chunk without splitting (got ${shortChunks.length})`);
assert(shortChunks[0].words.length === 4, 'Chunk holds all 4 words');

// ==========================================
// Test 5: Bengali Discourse Openers, Hyphens, Verbatim Integrity & Sentence-Hold
// ==========================================
console.log('\n--- Test Group 5: Bengali Discourse Guards, Hyphens, Verbatim Integrity & Sentence-Hold ---');

const normalizeWs = (s) => s.replace(/\s+/g, ' ').trim();
const uniqueConsecutive = (arr) => arr.filter((v, i) => i === 0 || v !== arr[i - 1]);

const v6_47 =
  'বল, তোমরা কি চিন্তা করে দেখেছ, যদি তোমাদের কাছে আকস্মিক বা প্রকাশ্যে আল্লাহর শাস্তি নেমে আসে তাহলে যালিম সম্প্রদায় ছাড়া আর কে ধ্বংস হবে?';
const v2_94 =
  'বল, ‘যদি আল্লাহর নিকট পরকালের বাসস্থান অন্যলোক ছাড়া কেবলমাত্র তোমাদের জন্যই হয়, তাহলে তোমরা মৃত্যু কামনা কর, যদি সত্যবাদী হয়ে থাক’।';
const v2_97 =
  'বল, ‘যে ব্যক্তি জিবরাঈলের শত্রু হয়েছে, (সে রাগে মরে যাক) কেননা সে তো আল্লাহর হুকুমে তোমার অন্তরে কুরআন পৌঁছিয়ে দিয়েছে, যা এর পূর্ববর্তী কিতাবের সমর্থক এবং যাতে ঈমানদারদের জন্য পথনির্দেশ ও সুসংবাদ রয়েছে’।';
const v6_19 =
  'বল, সাক্ষ্যে সবচেয়ে বড় বিষয় কোনটি? বল, আল্লাহ আমার ও তোমাদের মধ্যে সাক্ষী। আর এ কুরআন আমার প্রতি নাযিল করা হয়েছে যাতে আমি তার সাহায্যে তোমাদেরকে আর যাদের কাছে তা পৌঁছবে তাদেরকে সতর্ক করি। তোমরা কি এমন সাক্ষ্য দিতে পার যে, আল্লাহর সঙ্গে অন্য ইলাহও আছে? বল, আমি এমন সাক্ষ্য দেই না, বল তিনি তো এক ইলাহ আর তোমরা যে তাঁর অংশীদার স্থাপন কর, তা থেকে আমি সম্পূর্ণ মুক্ত।';
const v6_151 =
  'বল, ‘এসো, তোমাদের প্রতিপালক তোমাদের জন্য যা নিষিদ্ধ করেছেন তা পড়ে শোনাই, তা এই যে, তাঁর সাথে কোন কিছুকে শরীক করো না, পিতা-মাতার সঙ্গে সদ্ব্যবহার কর, দরিদ্রতার ভয়ে তোমাদের সন্তানদের হত্যা করো না, আমিই তোমাদেরকে আর তাদেরকে জীবিকা দিয়ে থাকি, প্রকাশ্য বা গোপন কোন অশ্লীলতার কাছেও যেয়ো না, আল্লাহ যে প্রাণ হরণ করা হারাম করেছেন তা ন্যায় সঙ্গত কারণ ছাড়া হত্যা করো না। এ সম্পর্কে তিনি তোমাদেরকে নির্দেশ দিচ্ছেন যাতে তোমরা চিন্তা-ভাবনা করে কাজ কর।';
const v2_255_full =
  'আল্লাহ, তিনি ছাড়া সত্যিকারের কোন উপাস্য নেই, তিনি চিরঞ্জীব, সর্বদা রক্ষণাবেক্ষণকারী। তাঁকে তন্দ্রা ও নিদ্রা স্পর্শ করে না। আকাশমন্ডলে ও ভূমন্ডলে যা কিছু আছে, তাঁরই। কে সেই ব্যক্তি যে তাঁর অনুমতি ছাড়া তাঁর নিকট সুপারিশ করে? তিনি লোকদের সমুদয় প্রকাশ্য ও অপ্রকাশ্য অবস্থা জানেন। পক্ষান্তরে মানুষ তাঁর জ্ঞানের কোনকিছুই আয়ত্ত করতে সক্ষম নয়, তিনি যে পরিমাণ ইচ্ছে করেন সেটুকু ছাড়া। তাঁর কুরসী আকাশ ও পৃথিবী পরিবেষ্টন করে আছে এবং এ দু’য়ের রক্ষণাবেক্ষণ তাঁকে ক্লান্ত করে না, তিনি উচ্চ মর্যাদাশীল, মহান।';

// 5A. Sentence-Hold keeps single short-to-medium Bengali sentence intact (never isolates "বল,")
const held6_47 = splitTranslationForChunks(v6_47, [10, 5], {
  mode: 'sentence-hold',
  maxCharsBeforeSplit: 165,
});
assert(
  held6_47.length === 2 && held6_47[0] === v6_47 && held6_47[1] === v6_47,
  'Sentence-Hold keeps 6:47 complete across both Arabic chunks (never isolates "বল,")'
);

const held2_94 = splitTranslationForChunks(v2_94, [10, 8], {
  mode: 'sentence-hold',
  maxCharsBeforeSplit: 165,
});
assert(
  held2_94.length === 2 && held2_94[0] === v2_94 && held2_94[1] === v2_94,
  'Sentence-Hold keeps 2:94 complete across both Arabic chunks'
);

// 5B. Oversized single sentence splits safely at balanced clause (never at "বল,")
const split2_97_portrait = splitTranslationForChunks(v2_97, [10, 9], {
  mode: 'sentence-hold',
  maxCharsBeforeSplit: 165,
});
assert(
  split2_97_portrait.length === 2 &&
    split2_97_portrait[0].split(/\s+/).length >= 8 &&
    split2_97_portrait[1].split(/\s+/).length >= 8 &&
    normalizeWs(split2_97_portrait.join(' ')) === normalizeWs(v2_97),
  'Oversized 2:97 splits cleanly into 2 balanced clauses verbatim in 9:16 mode'
);

// 5C. Even in weighted-clause mode, "বল," is NEVER isolated
for (const [label, verse, w] of [
  ['6:47', v6_47, [10, 5]],
  ['2:94', v2_94, [10, 8]],
  ['2:97', v2_97, [10, 9]],
  ['6:151', v6_151, [10, 10, 10]],
]) {
  const res = splitTranslationIntoClauses(verse, w, { mode: 'weighted-clause' });
  const minWords = Math.min(...res.map((c) => c.trim().split(/\s+/).length));
  assert(
    minWords >= 4,
    `Weighted DP (${label}) avoids tiny chunks (minWords=${minWords} >= 4)`
  );
  assert(
    normalizeWs(uniqueConsecutive(res).join(' ')) === normalizeWs(verse),
    `Weighted DP (${label}) preserves exact verbatim text with zero loss or duplication`
  );
}

// 5D. No tail duplication / corruption bugs on 6:19, 6:151, 2:255
for (const [label, verse, k] of [
  ['6:19', v6_19, 2],
  ['6:19 (3)', v6_19, 3],
  ['6:151 (3)', v6_151, 3],
  ['2:255 (2)', v2_255_full, 2],
  ['2:255 (3)', v2_255_full, 3],
  ['2:255 (7)', v2_255_full, 7],
]) {
  const res = splitTranslationForChunks(verse, Array(k).fill(1), {
    mode: 'sentence-hold',
    maxCharsBeforeSplit: 165,
  });
  assert(
    normalizeWs(uniqueConsecutive(res).join(' ')) === normalizeWs(verse),
    `Sentence-Hold (${label}) preserves exact verbatim text with zero duplication/corruption`
  );
}

// 5E. Hyphenated words (পিতা-মাতার, চিন্তা-ভাবনা) are never split
const v6_151_chunks = splitTranslationForChunks(v6_151, [1, 1, 1, 1], {
  mode: 'weighted-clause',
});
assert(
  v6_151_chunks.some((c) => c.includes('পিতা-মাতার')) &&
    v6_151_chunks.some((c) => c.includes('চিন্তা-ভাবনা')),
  'Hyphenated Bengali compounds (পিতা-মাতার, চিন্তা-ভাবনা) stay intact across splits'
);

// 5F. English discourse opener ("Say,") is also never isolated
const enSay =
  'Say, "I do not tell you that I have the depositories of Allah or that I know the unseen, nor do I tell you that I am an angel."';
const enSayChunks = splitTranslationIntoClauses(enSay, [10, 6], { mode: 'weighted-clause' });
assert(
  enSayChunks[0].split(/\s+/).length >= 4 &&
    normalizeWs(enSayChunks.join(' ')) === normalizeWs(enSay),
  'English opener "Say," is never isolated as a standalone chunk'
);

// 5G. computeAyahChunks integration in Sentence-Hold mode keeps Ayat al-Kursi whole-sentence aligned
const ayatKursiData = {
  ...mockAyahData,
  primaryTranslation: v2_255_full,
};
const kursiChunks = computeAyahChunks(ayatKursiData, {
  ...chunkingConfig,
  aspectRatio: '16:9',
  translationChunkMode: 'sentence-hold',
});
assert(
  normalizeWs(uniqueConsecutive(kursiChunks.map((c) => c.primaryTranslation)).join(' ')) ===
    normalizeWs(v2_255_full),
  'computeAyahChunks on 2:255 preserves exact verbatim Bengali translation with zero duplication'
);
assert(
  !kursiChunks.some((c) => (c.primaryTranslation || '').includes('মহান। মহান।')),
  'computeAyahChunks on 2:255 has zero "মহান। মহান।" duplication'
);

// 5H. Short vocative exclamation openers ("হে মানুষ!", "হে মু’মিনগণ!") & tiny ";" clauses ("অভিশপ্ত অবস্থায়;") are never isolated
const v2_21 =
  'হে মানুষ! ‘তোমরা তোমাদের সেই প্রতিপালকের ইবাদাত কর যিনি তোমাদেরকে ও তোমাদের পূর্ববর্তীদেরকে সৃষ্টি করেছেন, যাতে তোমরা মুত্তাকী (পরহেযগার) হতে পার’।';
const v2_153 =
  'হে মু’মিনগণ! ধৈর্য ও সলাতের মাধ্যমে সাহায্য প্রার্থনা কর, নিশ্চয় আল্লাহ ধৈর্যশীলদের সঙ্গে আছেন।';
const v33_61 =
  'অভিশপ্ত অবস্থায়; তাদেরকে যেখানেই পাওয়া যাবে ধরা হবে এবং হত্যা করার মতই হত্যা করা হবে।';

assert(
  splitTranslationForChunks(v2_21, [10, 5], { mode: 'sentence-hold', maxCharsBeforeSplit: 165 })[0] === v2_21,
  'Sentence-Hold merges vocative "হে মানুষ!" into the following sentence (2:21)'
);
assert(
  splitTranslationForChunks(v2_153, [10, 5], { mode: 'sentence-hold', maxCharsBeforeSplit: 165 })[0] === v2_153,
  'Sentence-Hold merges vocative "হে মু’মিনগণ!" into the following sentence (2:153)'
);
assert(
  splitTranslationIntoClauses(v33_61, [10, 5], { mode: 'weighted-clause' })[0].split(/\s+/).length >= 4,
  'Weighted DP blocks tiny semicolon opener "অভিশপ্ত অবস্থায়;" (33:61)'
);

// 5I. Default-OFF check: omitted enableAyahChunking keeps long ayah as a single unchunked block
const defaultChunks = computeAyahChunks(ayatKursiData, { fps: 30 });
assert(
  defaultChunks.length === 1 && defaultChunks[0].words.length === ayatKursiData.words.length,
  'Auto-chunking is OFF by default when enableAyahChunking is omitted'
);

console.log(`\n==========================================`);
console.log(`Results: ${passed} / ${total} tests passed.`);
console.log(`==========================================\n`);

if (passed === total) {
  process.exit(0);
} else {
  process.exit(1);
}
