const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { execSync } = require('child_process');

const rootDir = path.join(__dirname, '..');
const cacheDir = path.join(rootDir, '.cache', 'single-photo-verify');
if (fs.existsSync(cacheDir)) {
  fs.rmSync(cacheDir, { recursive: true, force: true });
}
fs.mkdirSync(cacheDir, { recursive: true });

console.log('Running Single-Photo Effects Verification...\n');

// 1. Transpile shared modules used in runtime checks
execSync(
  `npx tsc src/shared/constants.ts src/shared/video-presets.ts src/shared/foreground-frame-planner.ts --outDir "${cacheDir}" --module commonjs --target es2020 --skipLibCheck --moduleResolution node --resolveJsonModule --esModuleInterop`,
  { cwd: rootDir, stdio: 'inherit' }
);

const {
  DEFAULT_TEMPLATE_CONFIG,
  TYPOGRAPHY_LOOK_PRESETS,
  TEXT_ANIMATION_IN_OPTIONS,
  TEXT_ANIMATION_OUT_OPTIONS,
  KEN_BURNS_MOTION_OPTIONS,
  AMBIENT_EFFECT_OPTIONS,
  ARABIC_SURFACE_EFFECT_OPTIONS,
  ARABIC_PLATE_STYLE_OPTIONS,
  SUBTITLE_TEXT_EFFECT_OPTIONS,
  READING_PROGRESS_BAR_OPTIONS,
} = require(path.join(cacheDir, 'constants.js'));
const { VIDEO_STYLE_PRESETS } = require(path.join(cacheDir, 'video-presets.js'));
const { checkForegroundDedupEligibility } = require(path.join(cacheDir, 'foreground-frame-planner.js'));

// 2. Verify all new default values are safe & backwards-compatible
assert.strictEqual(DEFAULT_TEMPLATE_CONFIG.kenBurnsMotion, 'zoom-in');
assert.strictEqual(DEFAULT_TEMPLATE_CONFIG.kenBurnsIntensity, 'medium');
assert.strictEqual(DEFAULT_TEMPLATE_CONFIG.ambientEffect, 'none');
assert.strictEqual(DEFAULT_TEMPLATE_CONFIG.ambientEffectIntensity, 0.55);
assert.strictEqual(DEFAULT_TEMPLATE_CONFIG.ambientEffectSpeed, 1.0);
assert.strictEqual(DEFAULT_TEMPLATE_CONFIG.bgBreathPulse, false);
assert.strictEqual(DEFAULT_TEMPLATE_CONFIG.readingProgressBar, 'none');
assert.strictEqual(DEFAULT_TEMPLATE_CONFIG.arabicSurfaceEffect, 'none');
assert.strictEqual(DEFAULT_TEMPLATE_CONFIG.arabicPlateStyle, 'none');
assert.strictEqual(DEFAULT_TEMPLATE_CONFIG.subtitleTextEffect, 'clean');
console.log('  [PASS] Default config values are backwards-compatible');

// 3. Verify option counts and uniqueness
for (const [label, arr] of [
  ['TEXT_ANIMATION_IN_OPTIONS', TEXT_ANIMATION_IN_OPTIONS],
  ['TEXT_ANIMATION_OUT_OPTIONS', TEXT_ANIMATION_OUT_OPTIONS],
  ['KEN_BURNS_MOTION_OPTIONS', KEN_BURNS_MOTION_OPTIONS],
  ['AMBIENT_EFFECT_OPTIONS', AMBIENT_EFFECT_OPTIONS],
  ['ARABIC_SURFACE_EFFECT_OPTIONS', ARABIC_SURFACE_EFFECT_OPTIONS],
  ['ARABIC_PLATE_STYLE_OPTIONS', ARABIC_PLATE_STYLE_OPTIONS],
  ['SUBTITLE_TEXT_EFFECT_OPTIONS', SUBTITLE_TEXT_EFFECT_OPTIONS],
  ['READING_PROGRESS_BAR_OPTIONS', READING_PROGRESS_BAR_OPTIONS],
]) {
  const ids = arr.map((x) => x.id);
  assert.strictEqual(new Set(ids).size, ids.length, `${label} must have unique ids`);
}
assert(TEXT_ANIMATION_IN_OPTIONS.length >= 10, 'Expected >= 10 entrance animations');
assert(TEXT_ANIMATION_OUT_OPTIONS.length >= 8, 'Expected >= 8 exit animations');
assert(KEN_BURNS_MOTION_OPTIONS.length >= 7, 'Expected >= 7 photo motion styles');
assert(AMBIENT_EFFECT_OPTIONS.length >= 8, 'Expected >= 8 ambient effects');
assert(ARABIC_SURFACE_EFFECT_OPTIONS.length >= 6, 'Expected >= 6 Arabic surface effects');
assert(ARABIC_PLATE_STYLE_OPTIONS.length >= 5, 'Expected >= 5 Arabic plate styles');
assert(SUBTITLE_TEXT_EFFECT_OPTIONS.length >= 4, 'Expected >= 4 subtitle text effects');
assert(READING_PROGRESS_BAR_OPTIONS.length >= 4, 'Expected >= 4 reading progress styles');
console.log('  [PASS] All effect option registries are complete and unique');

// 4. Verify single-photo video presets and typography presets reference valid ids
const validSets = {
  ambientEffect: new Set(AMBIENT_EFFECT_OPTIONS.map((x) => x.id)),
  kenBurnsMotion: new Set(KEN_BURNS_MOTION_OPTIONS.map((x) => x.id)),
  arabicSurfaceEffect: new Set(ARABIC_SURFACE_EFFECT_OPTIONS.map((x) => x.id)),
  arabicPlateStyle: new Set(ARABIC_PLATE_STYLE_OPTIONS.map((x) => x.id)),
  subtitleTextEffect: new Set(SUBTITLE_TEXT_EFFECT_OPTIONS.map((x) => x.id)),
  readingProgressBar: new Set(READING_PROGRESS_BAR_OPTIONS.map((x) => x.id)),
  animationIn: new Set(TEXT_ANIMATION_IN_OPTIONS.map((x) => x.id)),
  animationOut: new Set(TEXT_ANIMATION_OUT_OPTIONS.map((x) => x.id)),
};

const singlePhotoPresets = VIDEO_STYLE_PRESETS.filter((p) => p.id.startsWith('single-photo-'));
assert(singlePhotoPresets.length >= 4, 'Expected at least 4 single-photo presets');
for (const preset of [...VIDEO_STYLE_PRESETS, ...TYPOGRAPHY_LOOK_PRESETS]) {
  for (const [k, validSet] of Object.entries(validSets)) {
    if (preset.config[k] !== undefined) {
      assert(validSet.has(preset.config[k]), `Preset ${preset.id} has invalid ${k}: ${preset.config[k]}`);
    }
  }
}
console.log(`  [PASS] All ${VIDEO_STYLE_PRESETS.length} video presets & ${TYPOGRAPHY_LOOK_PRESETS.length} typography presets valid`);

// 5. Verify PERSISTABLE_CONFIG_KEYS includes every new key
const settingsSrc = fs.readFileSync(path.join(rootDir, 'src/main/services/settings-service.ts'), 'utf8');
const newPersistKeys = [
  'arabicSurfaceEffect',
  'arabicPlateStyle',
  'subtitleTextEffect',
  'kenBurnsMotion',
  'kenBurnsIntensity',
  'ambientEffect',
  'ambientEffectIntensity',
  'ambientEffectSpeed',
  'ambientEffectColor',
  'bgBreathPulse',
  'readingProgressBar',
];
for (const k of newPersistKeys) {
  assert(settingsSrc.includes(`'${k}'`), `PERSISTABLE_CONFIG_KEYS missing '${k}'`);
}
console.log(`  [PASS] All ${newPersistKeys.length} new config keys are persistable in SQLite`);

// 6. Verify foreground frame dedup eligibility correctly handles static vs animated effects
const staticBaseConfig = {
  ...DEFAULT_TEMPLATE_CONFIG,
  showWaveform: false,
  showBranding: false,
  kenBurnsEffect: false,
  backgroundClips: [
    {
      id: 'img1',
      type: 'image',
      source: '/tmp/test.jpg',
      name: 'test.jpg',
      durationRatio: 1,
      speed: 1,
      trimStartSeconds: 0,
      kenBurns: false,
      transition: 'cut',
      transitionDurationFrames: 0,
    },
  ],
};

assert.strictEqual(
  checkForegroundDedupEligibility(staticBaseConfig, false).eligible,
  true,
  'Pure static config should remain dedup-eligible'
);
assert.strictEqual(
  checkForegroundDedupEligibility({ ...staticBaseConfig, ambientEffect: 'golden-dust' }, false).eligible,
  false,
  'Ambient effect must disable static dedup'
);
assert.strictEqual(
  checkForegroundDedupEligibility({ ...staticBaseConfig, bgBreathPulse: true }, false).eligible,
  false,
  'Breathing light pulse must disable static dedup'
);
assert.strictEqual(
  checkForegroundDedupEligibility({ ...staticBaseConfig, readingProgressBar: 'bottom-line' }, false).eligible,
  false,
  'Reading progress bar must disable static dedup'
);
assert.strictEqual(
  checkForegroundDedupEligibility({ ...staticBaseConfig, arabicSurfaceEffect: 'gilded-luster' }, false).eligible,
  false,
  'Gilded luster animation must disable static dedup'
);
assert.strictEqual(
  checkForegroundDedupEligibility({ ...staticBaseConfig, arabicSurfaceEffect: 'soft-breathe' }, false).eligible,
  false,
  'Soft breathe animation must disable static dedup'
);
assert.strictEqual(
  checkForegroundDedupEligibility({ ...staticBaseConfig, arabicSurfaceEffect: 'embossed-depth' }, false).eligible,
  true,
  'Static embossed-depth surface effect should remain dedup-eligible'
);
assert.strictEqual(
  checkForegroundDedupEligibility({ ...staticBaseConfig, arabicPlateStyle: 'royal-cartouche' }, false).eligible,
  true,
  'Static royal-cartouche plate should remain dedup-eligible'
);
console.log('  [PASS] Foreground frame dedup eligibility rules verified');

// 7. Verify settings-search indexes the new single-photo section
const searchSrc = fs.readFileSync(path.join(rootDir, 'src/renderer/components/common/settings-search.ts'), 'utf8');
assert(searchSrc.includes('visuals-single-photo-effects'), 'settings-search.ts missing visuals-single-photo-effects');
console.log('  [PASS] Settings search index covers new single-photo section');

console.log('\nAll single-photo effects verification checks passed!');
