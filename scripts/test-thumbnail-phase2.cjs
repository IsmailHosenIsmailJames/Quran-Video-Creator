const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');

console.log('🚀 Running Phase 2 Interactive Thumbnail Studio Verification Suite...\n');

const rootDir = path.join(__dirname, '..');
const tempOutDir = path.join(rootDir, '.cache', 'thumbnail-phase2-test');
if (!fs.existsSync(tempOutDir)) {
  fs.mkdirSync(tempOutDir, { recursive: true });
}

execSync(
  `npx tsc src/shared/thumbnail-types.ts src/shared/visual-effects-utils.ts --outDir "${tempOutDir}" --module commonjs --target es2020 --skipLibCheck --moduleResolution node --esModuleInterop`,
  { cwd: rootDir, stdio: 'inherit' }
);

const {
  THUMBNAIL_PRESET_OPTIONS,
  THUMBNAIL_BADGE_PRESETS,
  CALLIGRAPHY_SVG_ASSETS,
  THUMBNAIL_FONT_OPTIONS,
  TEXT_MATERIAL_FINISH_OPTIONS,
  DEFAULT_THUMBNAIL_CONFIG,
  THUMBNAIL_SCENE_OPTIONS,
  GLASS_EFFECT_OPTIONS,
  extractReusableTemplateConfig,
  resolveThumbnailPresetOption,
  LEGACY_THUMBNAIL_PRESET_MAP,
} = require(path.join(tempOutDir, 'thumbnail-types.js'));

const { COLOR_GRADE_PRESETS } = require(path.join(tempOutDir, 'visual-effects-utils.js'));

let allPassed = true;
const assert = (cond, label) => {
  console.log(`  - ${label}: ${cond ? '✅ PASS' : '❌ FAIL'}`);
  if (!cond) allPassed = false;
};

console.log('\n1. Calligraphy SVG Assets on Disk:');
assert(CALLIGRAPHY_SVG_ASSETS.length === 6, '6 Calligraphy SVG assets cataloged');
for (const asset of CALLIGRAPHY_SVG_ASSETS) {
  const rel = asset.path.replace(/^\.\//, '');
  const fullPath = path.join(rootDir, 'public', rel);
  assert(fs.existsSync(fullPath), `Exists public/${rel}`);
}

console.log('\n2. Dignified Presets & Badges (Zero Clickbait / Annotated Copy):');
const badCopyPattern = /(viral|🔥|\(Ref\s*\d|#1\s*CTR|2026 Gold Standard)/i;
const cleanPresets = THUMBNAIL_PRESET_OPTIONS.every(
  (p) =>
    !badCopyPattern.test(p.name) &&
    !badCopyPattern.test(p.subtitle) &&
    !badCopyPattern.test(p.description) &&
    !badCopyPattern.test(p.badgeText)
);
const cleanBadges = THUMBNAIL_BADGE_PRESETS.every((b) => !badCopyPattern.test(b.label));
const tabSrc = fs.readFileSync(
  path.join(rootDir, 'src/renderer/components/thumbnail/ThumbnailTab.tsx'),
  'utf-8'
);
const cleanUiLabels = !/(\(Ref\s*\d|SPLIT #1 CTR|'VIRAL'|RECITER #1|High-CTR Hook Banner)/i.test(tabSrc);
assert(cleanPresets, 'All preset names, subtitles, descriptions, and badges are clean & dignified');
assert(cleanBadges, 'All badge presets use dignified language');
assert(cleanUiLabels, 'ThumbnailTab UI contains zero annotated (Ref ...) or #1 CTR / VIRAL labels');
assert(
  THUMBNAIL_PRESET_OPTIONS.some((p) => p.id === 'nufais-gold') &&
    THUMBNAIL_PRESET_OPTIONS.some((p) => p.id === 'taraweeh-emerald'),
  'Core preset IDs preserved'
);

const validCategories = new Set(['bengali', 'reciter', 'mushaf', 'editorial', 'prayer', 'shorts']);
const validScenes = new Set(THUMBNAIL_SCENE_OPTIONS.map((s) => s.id));
const presetsHaveMetadataAndGradients = THUMBNAIL_PRESET_OPTIONS.every(
  (p) =>
    validCategories.has(p.category) &&
    validScenes.has(p.bgSceneStyle) &&
    Array.isArray(p.tags) &&
    p.tags.length >= 2 &&
    p.previewPalette &&
    typeof p.previewPalette.bgStart === 'string' &&
    typeof p.previewPalette.bgEnd === 'string' &&
    typeof p.previewPalette.accent === 'string' &&
    typeof p.bgGradientFrom === 'string' &&
    typeof p.bgGradientTo === 'string'
);
assert(
  THUMBNAIL_PRESET_OPTIONS.length === 25 &&
    THUMBNAIL_SCENE_OPTIONS.length === 8 &&
    presetsHaveMetadataAndGradients,
  '25 curated presets + 8 procedural scenes define valid category, sceneStyle, tags, previewPalette, and offline gradients'
);
assert(
  Array.isArray(GLASS_EFFECT_OPTIONS) &&
    GLASS_EFFECT_OPTIONS.length === 6 &&
    ['liquid-glass', 'frosted-glass', 'deep-glass', 'grainy-glass', 'tinted-glass', 'none'].every((id) =>
      GLASS_EFFECT_OPTIONS.some((g) => g.id === id)
    ),
  'All 5 Glass Blur Effects + Solid fallback cataloged in GLASS_EFFECT_OPTIONS'
);
const resolvedLegacy = resolveThumbnailPresetOption('grand-gold-calligraphy');
assert(
  Boolean(LEGACY_THUMBNAIL_PRESET_MAP['grand-gold-calligraphy']) &&
    resolvedLegacy &&
    resolvedLegacy.id === 'liquid-gold',
  'Legacy preset ID resolves cleanly to modern preset via LEGACY_THUMBNAIL_PRESET_MAP'
);

console.log('\n3. Font Catalog Alignment with src/renderer/index.css:');
const indexCss = fs.readFileSync(path.join(rootDir, 'src/renderer/index.css'), 'utf-8');
const arabicFonts = THUMBNAIL_FONT_OPTIONS.filter((f) => f.category === 'arabic');
assert(arabicFonts.length >= 4, 'At least 4 Arabic script fonts available');
for (const af of arabicFonts) {
  assert(indexCss.includes(af.id), `Font '${af.id}' declared in src/renderer/index.css`);
}

console.log('\n4. Material Finishes, Color Grades & Default Config Completeness:');
assert(TEXT_MATERIAL_FINISH_OPTIONS.length === 6, '6 material finish options defined');
assert(COLOR_GRADE_PRESETS.length === 6, '6 color grade presets available for thumbnails');
assert(
  DEFAULT_THUMBNAIL_CONFIG.titleMaterialFinish === 'liquid-gold' &&
    DEFAULT_THUMBNAIL_CONFIG.bgColorGrade === 'natural' &&
    Array.isArray(DEFAULT_THUMBNAIL_CONFIG.customLayers) &&
    typeof DEFAULT_THUMBNAIL_CONFIG.layerTransforms === 'object' &&
    DEFAULT_THUMBNAIL_CONFIG.showAyahQuote === false &&
    DEFAULT_THUMBNAIL_CONFIG.bgExposure === 1.0 &&
    DEFAULT_THUMBNAIL_CONFIG.reciterPortraitExposure === 1.0 &&
    DEFAULT_THUMBNAIL_CONFIG.glassStyle === 'deep-glass' &&
    typeof DEFAULT_THUMBNAIL_CONFIG.glassBlur === 'number',
  'DEFAULT_THUMBNAIL_CONFIG contains safe Phase 2 + Glass Blur defaults'
);

console.log('\n5. Phase 3 Reusable Template Extraction & Variant Support:');
const customLayerSample = [
  {
    id: 'layer_txt_sample',
    name: 'Watermark',
    kind: 'text',
    text: '@MyChannel',
    x: 0.5,
    y: 0.9,
    scale: 1,
    opacity: 0.8,
    visible: true,
    locked: false,
  },
];
const extractedTemplate = extractReusableTemplateConfig({
  ...DEFAULT_THUMBNAIL_CONFIG,
  layoutMode: 'split-right',
  bgType: 'captured-frame',
  bgCapturedDataUrl: 'data:image/jpeg;base64,MOCK_FRAME_DATA',
  bgColorGrade: 'medina-gold',
  titleFontFamily: 'hind-siliguri',
  titleMaterialFinish: 'warm-parchment',
  mushafBorderStyle: 'classic-gold',
  reciterPortraitWarmth: 0.35,
  bengaliSurahTitleText: 'সূরা আল-বাকারা',
  englishSurahNameText: 'Al-Baqarah',
  arabicCustomTitleText: 'سورة البقرة',
  ayahQuoteArabicText: 'ذَٰلِكَ الْكِتَابُ لَا رَيْبَ فِيهِ',
  customLayers: customLayerSample,
});
assert(
  extractedTemplate.bengaliSurahTitleText === undefined &&
    extractedTemplate.englishSurahNameText === undefined &&
    extractedTemplate.arabicCustomTitleText === undefined &&
    extractedTemplate.bgCapturedDataUrl === undefined &&
    extractedTemplate.ayahQuoteArabicText === undefined,
  'extractReusableTemplateConfig strips Surah-specific text & captured frame data'
);
assert(
  extractedTemplate.bgType === 'preset',
  'extractReusableTemplateConfig normalizes captured-frame bgType to preset'
);
assert(
  extractedTemplate.layoutMode === 'split-right' &&
    extractedTemplate.bgColorGrade === 'medina-gold' &&
    extractedTemplate.titleFontFamily === 'hind-siliguri' &&
    extractedTemplate.titleMaterialFinish === 'warm-parchment' &&
    extractedTemplate.mushafBorderStyle === 'classic-gold' &&
    extractedTemplate.reciterPortraitWarmth === 0.35 &&
    Array.isArray(extractedTemplate.customLayers) &&
    extractedTemplate.customLayers.length === 1 &&
    extractedTemplate.customLayers[0].id === 'layer_txt_sample',
  'extractReusableTemplateConfig preserves reusable styling, borders, lighting, and customLayers'
);

console.log('\n==================================================');
if (allPassed) {
  console.log('🎉 ALL PHASE 2 THUMBNAIL STUDIO TESTS PASSED!');
} else {
  console.error('❌ Some Phase 2 thumbnail tests failed.');
  process.exit(1);
}
console.log('==================================================\n');
