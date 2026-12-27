import { VideoTemplateConfig } from './types';

export const FONT_OPTIONS = [
  { id: 'KFGQPC Uthmanic Script HAFS', name: 'KFGQPC Uthmanic Script HAFS (Medina)', script: 'qpc-nastaleeq' },
  { id: 'KFGQPC HAFS Uthmanic Script', name: 'KFGQPC HAFS Uthmanic (Modern Hafs)', script: 'qpc-nastaleeq' },
  { id: 'me_quran', name: 'me_quran (Medina Mushaf Volt)', script: 'qpc-nastaleeq' },
  { id: 'AlQuran Neo v5x1', name: 'AlQuran Neo v5x1 (Digital Medina)', script: 'qpc-nastaleeq' },
  { id: 'AlQuran IndoPak by QuranWBW', name: 'IndoPak Nastaleeq (South Asian QuranWBW)', script: 'indopak-nastaleeq' },
  { id: 'Al Qalam Quran Majeed Web', name: 'Al Qalam Quran Majeed Web', script: 'indopak-nastaleeq' },
  { id: 'noorehira', name: 'Noorehira Regular (Nastaleeq)', script: 'indopak-nastaleeq' },
  { id: 'noorehuda', name: 'Noorehuda Regular (Nastaleeq)', script: 'indopak-nastaleeq' },
  { id: 'Amiri', name: 'Amiri (Classical Naskh)', script: 'imlaei' },
  { id: 'Lateef', name: 'Lateef Regular', script: 'imlaei' },
];

export const SCRIPT_FONT_MAP = {
  'qpc-nastaleeq': 'KFGQPC Uthmanic Script HAFS',
  'indopak-nastaleeq': 'AlQuran IndoPak by QuranWBW',
  'imlaei': 'Amiri',
};

export const SCRIPT_LINE_HEIGHT_MAP = {
  'qpc-nastaleeq': 2.3,
  'indopak-nastaleeq': 2.7,
  'imlaei': 2.3,
};

// Built-in cinematic presets for backgrounds
export const BACKGROUND_PRESETS = [
  {
    id: 'clouds-night',
    name: 'Moody Clouds & Stars',
    type: 'preset' as const,
    url: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?q=80&w=1920&auto=format&fit=crop',
  },
  {
    id: 'calm-mountains',
    name: 'Misty Mountains',
    type: 'preset' as const,
    url: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?q=80&w=1920&auto=format&fit=crop',
  },
  {
    id: 'golden-desert',
    name: 'Dusk Desert Dunes',
    type: 'preset' as const,
    url: 'https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?q=80&w=1920&auto=format&fit=crop',
  },
  {
    id: 'deep-ocean',
    name: 'Nocturnal Ocean Waves',
    type: 'preset' as const,
    url: 'https://images.unsplash.com/photo-1518837695005-2083093ee35b?q=80&w=1920&auto=format&fit=crop',
  },
  {
    id: 'forest-fog',
    name: 'Sacred Forest Fog',
    type: 'preset' as const,
    url: 'https://images.unsplash.com/photo-1448375240586-882707db888b?q=80&w=1920&auto=format&fit=crop',
  },
  {
    id: 'twilight-mosque',
    name: 'Twilight Mosque & Minaret',
    type: 'preset' as const,
    url: 'https://images.unsplash.com/photo-1542816417-0983c9c9ad53?q=80&w=1920&auto=format&fit=crop',
  },
  {
    id: 'cosmic-nebula',
    name: 'Celestial Cosmos & Nebula',
    type: 'preset' as const,
    url: 'https://images.unsplash.com/photo-1506703719100-a0f3a48c0f86?q=80&w=1920&auto=format&fit=crop',
  },
  {
    id: 'marble-courtyard',
    name: 'Sacred Marble Courtyard',
    type: 'preset' as const,
    url: 'https://images.unsplash.com/photo-1564769625905-50e93615e769?q=80&w=1920&auto=format&fit=crop',
  },
  {
    id: 'emerald-waterfall',
    name: 'Emerald Waterfall & Stream',
    type: 'preset' as const,
    url: 'https://images.unsplash.com/photo-1432405972618-c60b0225b8f9?q=80&w=1920&auto=format&fit=crop',
  },
  {
    id: 'tropical-cascades',
    name: 'Lush River Cascades',
    type: 'preset' as const,
    url: 'https://images.unsplash.com/photo-1501785888041-af3ef285b470?q=80&w=1920&auto=format&fit=crop',
  },
];

export const DEFAULT_TEMPLATE_CONFIG: VideoTemplateConfig = {
  surahNumber: 1,
  fromAyah: 1,
  toAyah: 7,
  includeTaawwudh: false,
  islamicPracticeId: undefined,
  showPracticeBadgeInTitleCard: true,
  taawwudhAudioSource: 'qari',
  taawwudhReciterIndex: undefined,
  taawwudhCustomAudioPath: undefined,
  taawwudhCustomAudioDurationSeconds: undefined,
  taawwudhCustomAudioFileName: undefined,
  taawwudhEmbeddedDurationSeconds: 4.5,
  includeBismillah: true,
  bismillahAudioSource: 'main-qari',
  bismillahReciterIndex: 0,
  bismillahCustomAudioPath: undefined,
  bismillahCustomAudioDurationSeconds: undefined,
  bismillahCustomAudioFileName: undefined,
  bismillahEmbeddedDurationSeconds: 5.0,
  preambleAnimationStyle: 'calligraphy-reveal',
  preambleThemeColor: '#F59E0B',
  preambleShowTranslation: true,
  preambleShowKaraoke: true,
  recitationMode: 'single-surah',
  salatSegments: undefined,

  // Scripture Typography
  script: 'qpc-nastaleeq',
  selectedQuranFont: 'KFGQPC Uthmanic Script HAFS',
  arabicFontSize: 56,
  arabicLineHeight: 2.3,
  arabicTextColor: '#FFFFFF',
  arabicActiveColor: '#FBBF24', // Amber/gold
  arabicActiveGlow: true,
  arabicHighlightStyle: 'glow',
  arabicActiveScale: 1.05,
  arabicHighlightTransitionMs: 110,
  arabicPauseBridgeMs: 650,
  arabicShadowStrength: 'crisp',
  arabicTextScrim: 0,
  arabicSurfaceEffect: 'none',
  arabicPlateStyle: 'none',
  ayahEndMarkerStyle: 'ornate',
  enableRecitedWordTrail: false,
  mushafFrameStyle: 'none',

  // Per-Ayah Custom Font Size Overrides
  ayahFontOverrides: {},
  autoAdjustFontSizeByLength: true,
  textScaleMultiplier: 1.0,
  enableAyahChunking: false,
  maxWordsPerChunk: 10,
  chunkTransition: 'fade',
  splitTranslationsWithChunks: true,
  translationChunkMode: 'sentence-hold',

  // Subtitles
  showPrimaryTranslation: true,
  primaryTranslationLang: 'Bengali',
  primaryTranslationFile: 'Taisirul_Quran.json.txt',
  primaryFontSize: 26,
  primaryTextColor: '#E5E7EB',

  showSecondaryTranslation: true,
  secondaryTranslationLang: 'English',
  secondaryTranslationFile: 'Saheeh_International.json.txt',
  secondaryFontSize: 21,
  secondaryTextColor: '#9CA3AF',

  // Layout, Reordering, Alignment & Container
  scriptLayoutOrder: ['arabic', 'secondary', 'primary'],
  showTranslationContainer: true,
  subtitleTextEffect: 'clean',
  textAlignment: 'center',
  verticalAlignment: 'middle',
  verticalCustomOffset: 0,
  shortsSafePadding: true,
  contentWidthPercent: 75,
  showSurahHeader: true,
  headerLanguage: 'auto',
  showSalatInterstitialCards: true,
  hiddenSalatSegmentCards: [],

  // Scripture & Subtitle In/Out Motion Animations
  animationIn: 'float-up',
  animationOut: 'fade',
  animationDurationFrames: 18,
  staggerSubtitles: true,

  // Layout & Background
  aspectRatio: '16:9',
  backgroundType: 'preset',
  backgroundPath: BACKGROUND_PRESETS[0].url,
  backgroundClips: [
    {
      id: 'clip-preset-1',
      type: 'preset',
      source: BACKGROUND_PRESETS[0].url,
      name: BACKGROUND_PRESETS[0].name,
      percentage: 100,
      durationRatio: 1.0,
      speed: 1.0,
      autoFitSpeed: true,
      trimStartSeconds: 0,
      kenBurns: true,
      transition: 'zoom-fade',
      transitionDurationFrames: 24,
    },
  ],
  defaultTransition: 'zoom-fade',
  overlayOpacity: 0.45,
  vignetteIntensity: 0.85,
  kenBurnsEffect: true,
  kenBurnsMotion: 'zoom-in',
  kenBurnsIntensity: 'medium',
  ambientEffect: 'none',
  ambientEffectIntensity: 0.55,
  ambientEffectSpeed: 1.0,
  ambientEffectColor: undefined,
  bgBreathPulse: false,
  readingProgressBar: 'none',
  backgroundColorGrade: 'natural',
  backgroundBlur: 0,
  backgroundFilmGrain: 0,
  backgroundGradientScrim: 'none',
  enableLetterbox: false,
  geometricWatermarkOpacity: 0,
  recitationVideoPath: undefined,
  useRecitationVideoAsBackground: false,
  useRecitationVideoAudio: false,
  recitationVideoDurationSeconds: undefined,
  recitationVideoFileName: undefined,

  // Audio & Waveform
  reciterIndex: 0, // Mishary Rashid Alafasy
  recitationSpeed: 1.0,
  recitationSourceMode: 'auto-library',
  localLibraryRoot: undefined,
  recitationAudioMode: 'cdn-per-ayah',
  audioLoudnessNorm: false,
  audioVoiceWarmth: false,
  audioReverbPreset: 'none',
  audioFadeOutSeconds: 0,
  customAudioPath: undefined,
  customAudioDurationSeconds: undefined,
  customAudioFileName: undefined,
  customTimestampPath: undefined,
  hasCustomTimestamp: false,
  showWaveform: true,
  waveformType: 'smooth-wave',
  waveformColor: '#F59E0B',
  waveformColorSecondary: '#FBBF24',
  waveformHeight: 120,
  waveformWidth: 92,
  waveformAmplitude: 2.2,
  waveformPositionY: 74, // Lower-third
  waveformGlow: true,
  waveformGlowIntensity: 1.5,
  waveformFillArea: false,
  waveformBarWidth: 6,
  waveformSampleCount: 64,
  waveformCircularRadius: 130,
  waveformOpacity: 0.9,

  // Branding
  showBranding: false,
  logoPath: undefined,
  channelHandle: '',
  brandingPosition: 'top-right',
  brandingScale: 1.0,

  // Channel Intro Video Bumper
  enableIntroVideo: false,
  introMode: 'preset',
  introPreset: 'golden-elegance',
  introTitle: '',
  introSubtitle: 'Holy Quran Recitation',
  introCustomLogo: undefined,
  introThemeColor: '#F59E0B',
  introVideoPath: undefined,
  introVideoDurationSeconds: 4.0,
  skipIntroForShorts: false,
  introMuted: false,
  introTransition: 'dip-black',

  // Surah Title & Reciter Info Transition Screen (Section after Intro)
  enableSurahTitleCard: true,
  titleCardDurationSeconds: 3.5,
  titleCardPreset: 'royal-gold',
  titleCardThemeColor: '#F59E0B',
  titleCardScale: 1.0,
  titleCardWidthPercent: 86,
  showReciterInTitleCard: true,
  showStyleInTitleCard: true,
  showVerseRangeInTitleCard: true,
  showTranslationInTitleCard: true,
  titleCardTransition: 'dip-black',
  skipTitleCardForShorts: false,

  // Channel Ending / Outro Video Bumper
  enableOutroVideo: false,
  outroMode: 'preset',
  outroPreset: 'golden-sadaqallah',
  outroTitle: 'صَدَقَ اللهُ العَظِيمُ',
  outroSubtitle: 'Like, Share & Subscribe for more Quran recitations',
  outroCustomLogo: undefined,
  outroThemeColor: '#F59E0B',
  outroVideoPath: undefined,
  outroVideoDurationSeconds: 4.5,
  skipOutroForShorts: false,
  outroMuted: false,
  outroTransition: 'dip-black',

  // Video Output
  fps: 30,
  resolution: '1080p',
  exportQuality: 'balanced',
  useHardwareEncoder: true,
};

export interface TypographyLookPreset {
  id: string;
  name: string;
  description: string;
  accentColor: string;
  config: Partial<VideoTemplateConfig>;
}

export const TYPOGRAPHY_LOOK_PRESETS: TypographyLookPreset[] = [
  {
    id: 'soft-cream-gold',
    name: 'Soft Cream Gold',
    description: 'Clean warm-gold highlight with crisp drop shadows, zero scale jump, and minimalist clean line',
    accentColor: '#FDE68A',
    config: {
      arabicTextColor: '#FFFFFF',
      arabicActiveColor: '#FDE68A',
      arabicActiveGlow: false,
      arabicHighlightStyle: 'tint',
      arabicActiveScale: 1.0,
      arabicHighlightTransitionMs: 140,
      arabicShadowStrength: 'deep',
      arabicTextScrim: 0.16,
      ayahEndMarkerStyle: 'hidden',
    },
  },
  {
    id: 'royal-amber-glow',
    name: 'Royal Amber Glow',
    description: 'Warm golden highlight with radiant halo, ornate circular verse medallion, and gentle emphasis',
    accentColor: '#FBBF24',
    config: {
      arabicTextColor: '#FFFFFF',
      arabicActiveColor: '#FBBF24',
      arabicActiveGlow: true,
      arabicHighlightStyle: 'glow',
      arabicActiveScale: 1.05,
      arabicHighlightTransitionMs: 110,
      arabicShadowStrength: 'crisp',
      arabicTextScrim: 0,
      ayahEndMarkerStyle: 'ornate',
    },
  },
  {
    id: 'focus-dim-emerald',
    name: 'Calm Focus Dim',
    description: 'Resting words softly dim so only the recited phrase commands clarity without neon bloom',
    accentColor: '#34D399',
    config: {
      arabicTextColor: '#F8FAFC',
      arabicActiveColor: '#6EE7B7',
      arabicActiveGlow: false,
      arabicHighlightStyle: 'focus-dim',
      arabicActiveScale: 1.02,
      arabicHighlightTransitionMs: 150,
      arabicShadowStrength: 'crisp',
      arabicTextScrim: 0.12,
      ayahEndMarkerStyle: 'ornate',
    },
  },
  {
    id: 'editorial-underline',
    name: 'Scholarly Underline',
    description: 'Subtle crisp underline beam tracking the active word without altering glyph geometry',
    accentColor: '#F59E0B',
    config: {
      arabicTextColor: '#FFFFFF',
      arabicActiveColor: '#FCD34D',
      arabicActiveGlow: false,
      arabicHighlightStyle: 'underline',
      arabicActiveScale: 1.0,
      arabicHighlightTransitionMs: 120,
      arabicShadowStrength: 'deep',
      arabicTextScrim: 0.1,
      ayahEndMarkerStyle: 'ornate',
    },
  },
  {
    id: 'illuminated-gold-leaf',
    name: 'Illuminated Gold Leaf',
    description: 'Gilded Ottoman Mushaf gold-leaf highlight with 3-state word flow and hairline divider',
    accentColor: '#FDE68A',
    config: {
      arabicTextColor: '#FFFFFF',
      arabicActiveColor: '#FDE68A',
      arabicActiveGlow: false,
      arabicHighlightStyle: 'gold-leaf',
      arabicActiveScale: 1.0,
      arabicHighlightTransitionMs: 140,
      arabicShadowStrength: 'deep',
      arabicTextScrim: 0.12,
      arabicSurfaceEffect: 'gilded-luster',
      arabicPlateStyle: 'none',
      ayahEndMarkerStyle: 'ornate',
      enableRecitedWordTrail: true,
      mushafFrameStyle: 'hairline-divider',
    },
  },
  {
    id: 'golden-sunlit-halo',
    name: 'Sunlit Halo Cinema',
    description: 'Warm backlit aura on each recited word with gentle sentence breathing glow and soft aura backdrop',
    accentColor: '#FCD34D',
    config: {
      arabicTextColor: '#FFFDF7',
      arabicActiveColor: '#FCD34D',
      arabicActiveGlow: false,
      arabicHighlightStyle: 'warm-halo',
      arabicActiveScale: 1.03,
      arabicHighlightTransitionMs: 150,
      arabicShadowStrength: 'deep',
      arabicTextScrim: 0,
      arabicSurfaceEffect: 'sacred-bloom',
      arabicPlateStyle: 'soft-aura',
      ayahEndMarkerStyle: 'ornate',
      enableRecitedWordTrail: true,
      mushafFrameStyle: 'hairline-divider',
    },
  },
  {
    id: 'modern-spotlight-pill',
    name: 'Frosted Spotlight Pill',
    description: 'Sleek glass spotlight pill glides across recited words over an embossed dark frosted plate',
    accentColor: '#38BDF8',
    config: {
      arabicTextColor: '#FFFFFF',
      arabicActiveColor: '#7DD3FC',
      arabicActiveGlow: false,
      arabicHighlightStyle: 'spotlight-pill',
      arabicActiveScale: 1.0,
      arabicHighlightTransitionMs: 120,
      arabicShadowStrength: 'crisp',
      arabicTextScrim: 0,
      arabicSurfaceEffect: 'embossed-depth',
      arabicPlateStyle: 'frosted-glass',
      ayahEndMarkerStyle: 'ornate',
      enableRecitedWordTrail: false,
      mushafFrameStyle: 'none',
    },
  },
  {
    id: 'royal-cartouche-shimmer',
    name: 'Royal Cartouche Shimmer',
    description: 'Double-shimmer active calligrapher beams framed inside an illuminated Mushaf cartouche',
    accentColor: '#F59E0B',
    config: {
      arabicTextColor: '#FFFBEB',
      arabicActiveColor: '#FBBF24',
      arabicActiveGlow: false,
      arabicHighlightStyle: 'double-shimmer',
      arabicActiveScale: 1.02,
      arabicHighlightTransitionMs: 140,
      arabicShadowStrength: 'deep',
      arabicTextScrim: 0,
      arabicSurfaceEffect: 'gilded-luster',
      arabicPlateStyle: 'royal-cartouche',
      ayahEndMarkerStyle: 'ornate',
      enableRecitedWordTrail: true,
      mushafFrameStyle: 'corner-arabesque',
    },
  },
];

export const INTRO_PRESET_OPTIONS = [
  {
    id: 'golden-elegance' as const,
    name: 'Golden Islamic Elegance',
    description: 'Radiant metallic gold calligraphy, glowing emblem, and elegant divider with particle dust',
    accentColor: '#F59E0B',
    previewGradient: 'from-amber-600/30 to-amber-950/80',
  },
  {
    id: 'sacred-geometry' as const,
    name: 'Sacred Geometric Aura',
    description: 'Concentric rotating 8-point Islamic geometric arabesques with serene cosmic halo',
    accentColor: '#10B981',
    previewGradient: 'from-emerald-600/30 to-teal-950/80',
  },
  {
    id: 'modern-minimal' as const,
    name: 'Modern Minimalist Glow',
    description: 'Ultra-clean dark glassmorphism card, neon accent flare, and high-impact channel typography',
    accentColor: '#38BDF8',
    previewGradient: 'from-sky-600/30 to-slate-950/80',
  },
  {
    id: 'cinematic-reveal' as const,
    name: 'Cinematic Title Reveal',
    description: 'Wide anamorphic lens flare beam, defocus blur reveal, and smooth cinematic scale-up',
    accentColor: '#E2E8F0',
    previewGradient: 'from-slate-600/30 to-zinc-950/80',
  },
  {
    id: 'islamic-calligraphy' as const,
    name: 'Divine Calligraphy & Crescent',
    description: 'Regal Islamic crescent emblem, sacred ornamental brackets, and rich emerald ambiance',
    accentColor: '#F59E0B',
    previewGradient: 'from-amber-500/30 to-emerald-950/80',
  },
];

export const TITLE_CARD_PRESET_OPTIONS = [
  {
    id: 'royal-gold' as const,
    name: 'Royal Gold Calligraphy',
    description: 'Majestic golden calligraphy badge, radiant amber aura, ornate diamond divider, and crisp reciter pills',
    accentColor: '#F59E0B',
    previewGradient: 'from-amber-600/30 to-amber-950/80',
  },
  {
    id: 'celestial-emerald' as const,
    name: 'Celestial Sacred Emerald',
    description: 'Serene Islamic emerald nebula, luminous jade accents, illuminated calligraphy and divine tranquility',
    accentColor: '#10B981',
    previewGradient: 'from-emerald-600/30 to-teal-950/80',
  },
  {
    id: 'cinematic-glass' as const,
    name: 'Modern Frosted Glass',
    description: 'Contemporary frosted dark glassmorphism card, cyan flare rim light, and high-precision typography',
    accentColor: '#38BDF8',
    previewGradient: 'from-sky-600/30 to-slate-950/80',
  },
  {
    id: 'minimal-noir' as const,
    name: 'Minimalist Monolith',
    description: 'Deep monochromatic luxury with delicate pearl dividers, high-contrast serif typography, and understated grace',
    accentColor: '#E2E8F0',
    previewGradient: 'from-slate-600/30 to-zinc-950/80',
  },
  {
    id: 'sacred-medina' as const,
    name: 'Sacred Medina Night',
    description: 'Royal sapphire and indigo night sky with golden manuscript illumination and classical Islamic arabesques',
    accentColor: '#818CF8',
    previewGradient: 'from-indigo-600/30 to-slate-950/80',
  },
];

export const OUTRO_PRESET_OPTIONS = [
  {
    id: 'golden-sadaqallah' as const,
    name: 'Golden Sadaqallahul Azim',
    description: 'Radiant metallic gold calligraphy of Sadaqallahul Azim, glowing particle dust, and channel subscribe reminder',
    accentColor: '#F59E0B',
    previewGradient: 'from-amber-600/30 to-amber-950/80',
  },
  {
    id: 'peaceful-closure' as const,
    name: 'Peaceful Dua & Reflection',
    description: 'Sacred supplication "Rabbana Taqabbal Minna" with serene halo, peaceful emerald gradient, and channel watermark',
    accentColor: '#10B981',
    previewGradient: 'from-emerald-600/30 to-teal-950/80',
  },
  {
    id: 'sacred-geometry' as const,
    name: 'Sacred Geometric Mandala',
    description: 'Rotating 8-point geometric arabesque mandala with "Thank you for listening" reflection and channel socials',
    accentColor: '#38BDF8',
    previewGradient: 'from-sky-600/30 to-slate-950/80',
  },
  {
    id: 'modern-subscribe' as const,
    name: 'Modern Creator Endscreen',
    description: 'Sleek dark glass card, glowing channel avatar ring, animated bell notification icon, and Like & Subscribe CTA',
    accentColor: '#F43F5E',
    previewGradient: 'from-rose-600/30 to-zinc-950/80',
  },
  {
    id: 'cinematic-fade' as const,
    name: 'Cinematic Anamorphic Fade',
    description: 'Wide anamorphic lens flare defocus, noble closing reflection, and tranquil fadeout to black',
    accentColor: '#E2E8F0',
    previewGradient: 'from-slate-600/30 to-zinc-950/80',
  },
];

export const TEXT_ANIMATION_IN_OPTIONS = [
  { id: 'float-up' as const, name: 'Soft Float Up', description: 'Fade in with a gentle upward rise' },
  { id: 'fade' as const, name: 'Pure Fade', description: 'Peaceful zero-motion cross-dissolve' },
  { id: 'blur-fade' as const, name: 'Defocus Blur', description: 'Cinematic blur transition into focus' },
  { id: 'scale-up' as const, name: 'Subtle Zoom In', description: 'Gentle depth scale from 92% to 100%' },
  { id: 'rtl-ink-reveal' as const, name: 'RTL Silk Ink Reveal', description: 'Gentle right-to-left brush reveal matching natural Arabic reading direction' },
  { id: 'word-cascade' as const, name: 'RTL Word Cascade', description: 'Each Arabic word softly floats in sequentially from right to left' },
  { id: 'soft-expand' as const, name: 'Cinematic Focus Expand', description: 'Refined soft blur-resolve with gentle scale & serene rise' },
  { id: 'split-curtain' as const, name: 'Center Veil Reveal', description: 'Graceful curtain wipe opening outward from the center' },
  { id: 'drift-rtl' as const, name: 'Right-to-Left Glide', description: 'Calm horizontal drift arriving from the Arabic reading origin' },
  { id: 'none' as const, name: 'Instant Cut', description: 'Instant appearance with zero delay' },
];

export const TEXT_ANIMATION_OUT_OPTIONS = [
  { id: 'fade' as const, name: 'Pure Fade', description: 'Gentle peaceful dissolve into transparency' },
  { id: 'float-up' as const, name: 'Float Up & Fade', description: 'Continues floating upward while fading out' },
  { id: 'float-down' as const, name: 'Float Down & Fade', description: 'Softly sinks downward while fading out' },
  { id: 'blur-fade' as const, name: 'Defocus Blur', description: 'Cinematic blur into transparency' },
  { id: 'scale-down' as const, name: 'Subtle Zoom Out', description: 'Gentle scale down while fading out' },
  { id: 'rtl-ink-fade' as const, name: 'RTL Ink Dissolve', description: 'Softly wipes away right-to-left following Arabic reading flow' },
  { id: 'drift-ltr' as const, name: 'Glide Left Exit', description: 'Serenely slides left while fading out for the next verse' },
  { id: 'none' as const, name: 'Instant Cut', description: 'Instant disappearance with zero delay' },
];

export const KEN_BURNS_MOTION_OPTIONS = [
  { id: 'zoom-in' as const, name: 'Slow Zoom In', description: 'Classic gradual push into the image' },
  { id: 'zoom-out' as const, name: 'Cinematic Reveal', description: 'Starts slightly close and pulls back' },
  { id: 'pan-left' as const, name: 'Drift Left', description: 'Gentle horizontal pan toward the left' },
  { id: 'pan-right' as const, name: 'Drift Right', description: 'Gentle horizontal pan toward the right' },
  { id: 'diagonal-drift' as const, name: 'Diagonal Drift', description: 'Subtle corner-to-corner glide with push-in' },
  { id: 'breathing' as const, name: 'Infinite Breathing', description: 'Continuous serene zoom pulse ideal for long single-photo recitations' },
  { id: 'orbital' as const, name: 'Orbital Float', description: 'Smooth gimbal-like figure-eight drift that never hits the end' },
];

export const AMBIENT_EFFECT_OPTIONS = [
  { id: 'none' as const, name: 'None', description: 'Clean backdrop with zero floating overlays' },
  { id: 'golden-dust' as const, name: 'Golden Dust', description: 'Soft illuminated motes drifting peacefully upward' },
  { id: 'light-rays' as const, name: 'Light Rays', description: 'Volumetric sunlit shafts angled through gentle mist' },
  { id: 'aurora-halo' as const, name: 'Aurora Halo', description: 'Soft ambient color orbs glowing behind the verse' },
  { id: 'falling-petals' as const, name: 'Drifting Petals', description: 'Delicate translucent light motes floating diagonally' },
  { id: 'twilight-stars' as const, name: 'Starlight', description: 'Calm twinkling celestial stars for night & Tahajjud photos' },
  { id: 'rain-bokeh' as const, name: 'Rain & Bokeh', description: 'Gentle mist rain streaks with warm defocused droplets' },
  { id: 'lantern-glow' as const, name: 'Lantern Glow', description: 'Warm candlelit edge glow with rising golden embers' },
];

export const ARABIC_SURFACE_EFFECT_OPTIONS = [
  { id: 'none' as const, name: 'Clean', description: 'Pure crisp Quranic glyph rendering' },
  { id: 'gilded-luster' as const, name: 'Gilded Luster', description: 'Slow right-to-left golden sheen wave across the verse' },
  { id: 'soft-breathe' as const, name: 'Living Halo', description: 'Calm breathing backlit luminance around the Arabic line' },
  { id: 'embossed-depth' as const, name: 'Embossed Relief', description: 'Sculpted manuscript rim highlight with deep crisp shadow' },
  { id: 'sacred-bloom' as const, name: 'Sacred Bloom', description: 'Soft dreamy atmospheric backlight separating text from busy photos' },
  { id: 'golden-mist' as const, name: 'Warm Mist', description: 'Champagne backlit mist cushion behind the Arabic script' },
];

export const ARABIC_PLATE_STYLE_OPTIONS = [
  { id: 'none' as const, name: 'Floating', description: 'Text floats directly over the scene' },
  { id: 'soft-aura' as const, name: 'Soft Aura', description: 'Feathered dark atmospheric vignette cushion behind the verse' },
  { id: 'frosted-glass' as const, name: 'Frosted Glass', description: 'Luxury dark glass card with luminous top specular rim' },
  { id: 'manuscript-ribbon' as const, name: 'Gold Ribbon', description: 'Faded horizontal band bordered by hairline antique-gold rules' },
  { id: 'royal-cartouche' as const, name: 'Royal Cartouche', description: 'Illuminated Mushaf frame with double-gold border & corner studs' },
];

export const SUBTITLE_TEXT_EFFECT_OPTIONS = [
  { id: 'clean' as const, name: 'Clean', description: 'Standard crisp subtitle typography' },
  { id: 'crisp-shadow' as const, name: 'Deep Shadow', description: 'High-contrast multi-layer shadow for boxless readability' },
  { id: 'word-fade-in' as const, name: 'Silk Reveal', description: 'Feathered directional wipe matching reading flow on entry' },
  { id: 'glass-pill' as const, name: 'Accent Glass', description: 'Individual subtle frosted pill capsule with accent side edge' },
];

export const READING_PROGRESS_BAR_OPTIONS = [
  { id: 'none' as const, name: 'None', description: 'No pacing indicator' },
  { id: 'bottom-line' as const, name: 'Bottom Line', description: 'Whisper-thin golden progress line along the bottom edge' },
  { id: 'top-shimmer' as const, name: 'Top Shimmer', description: 'Delicate luminous beam along the very top edge' },
  { id: 'ayah-dots' as const, name: 'Ayah Pips', description: 'Minimal sacred dots marking verse-by-verse progression' },
];

export const PREAMBLE_ANIMATION_OPTIONS = [
  {
    id: 'calligraphy-reveal' as const,
    name: '24K Thuluth Brush',
    description: 'Sweeping Kashida Thuluth vector with golden Qalam contour draw, RTL ink reveal & specular sheen',
    accentColor: '#F59E0B',
    previewKey: 'bismillahKashida' as const,
  },
  {
    id: 'royal-tughra' as const,
    name: 'Royal Dome Tughra',
    description: 'Arched Ottoman Tughra dome crest with 12-point rotating Shamseh sun-star & filigree wings',
    accentColor: '#FBBF24',
    previewKey: 'bismillahTughra' as const,
  },
  {
    id: 'illuminated-arch' as const,
    name: 'Sacred Mihrab Arch',
    description: 'Classical Balanced Thuluth inside a self-drawing pointed Mihrab arch & octagonal corner medallions',
    accentColor: '#10B981',
    previewKey: 'bismillahThuluth' as const,
  },
  {
    id: 'celestial-glow' as const,
    name: 'Celestial Khatam Rays',
    description: 'Interlaced vertical Thuluth emblem framed by rotating Khatam rings, volumetric light shafts & starlight',
    accentColor: '#38BDF8',
    previewKey: 'bismillahMedallion' as const,
  },
  {
    id: 'minimal-sacred' as const,
    name: 'Diwani Frosted Studio',
    description: 'Long-tail Diwani sweep over sleek dark frosted glass with anamorphic horizon light beams',
    accentColor: '#E2E8F0',
    previewKey: 'bismillahDiwani' as const,
  },
  {
    id: 'classic-verse' as const,
    name: 'Classic Verse Style',
    description: 'Standard Quranic font words matching regular Ayahs with word-by-word karaoke highlight',
    accentColor: '#FBBF24',
    previewKey: null,
  },
];

export const TA_AWWUDH_ARABIC_WORDS = [
  'أَعُوذُ',
  'بِاللَّهِ',
  'مِنَ',
  'الشَّيْطَانِ',
  'الرَّجِيمِ',
];

export const TA_AWWUDH_TRANSLATIONS: Record<string, string> = {
  en: 'I seek refuge with Allah from Satan, the accursed.',
  bn: 'আমি বিতাড়িত শয়তান থেকে আল্লাহর নিকট আশ্রয় প্রার্থনা করছি।',
  ur: 'میں اللہ کی پناہ مانگتا ہوں شیطان مردود سے۔',
  hi: 'मैं धुतकारे हुए शैतान से अल्लाह की पनाह माँगता हूँ।',
  id: 'Aku berlindung kepada Allah dari godaan setan yang terkutuk.',
  ms: 'Aku berlindung kepada Allah daripada syaitan yang direjam.',
  tr: 'Kovulmuş şeytandan Allah’a sığınırım.',
  fr: 'Je cherche refuge auprès d’Allah contre Satan le maudit.',
  de: 'Ich suche Zuflucht bei Allah vor dem verfluchten Satan.',
  es: 'Me refugio en Allah del maldito Satanás.',
  ru: 'Прибегаю к защите Аллаха от проклятого шайтана.',
  ar: 'أعوذ بالله من الشيطان الرجيم',
};
