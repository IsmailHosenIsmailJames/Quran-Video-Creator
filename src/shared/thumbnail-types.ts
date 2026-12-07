import { ColorGradePresetId } from './types';

export type TextMaterialFinish =
  | 'liquid-gold'
  | 'champagne-ivory'
  | 'pearl-platinum'
  | 'emerald-jade'
  | 'pure-white'
  | 'custom';

export type MushafThumbnailBorder = 'none' | 'hairline-gold' | 'double-mushaf';

export type CalligraphySvgId =
  | 'bismillah-thuluth'
  | 'bismillah-diwani'
  | 'bismillah-kashida'
  | 'bismillah-medallion'
  | 'bismillah-tughra'
  | 'taawwudh-thuluth';

export interface ThumbnailLayerTransform {
  offsetX: number;
  offsetY: number;
  scale: number;
  locked?: boolean;
  hidden?: boolean;
}

export interface ThumbnailCustomLayer {
  id: string;
  name: string;
  kind: 'text' | 'calligraphy-svg' | 'image';
  visible: boolean;
  locked?: boolean;
  x: number; // Normalized 0..1 relative to canvas width
  y: number; // Normalized 0..1 relative to canvas height
  scale: number;
  opacity: number;
  // Text properties
  text?: string;
  fontFamily?: string;
  fontSize?: number;
  fontWeight?: number;
  color?: string;
  materialFinish?: TextMaterialFinish;
  align?: 'left' | 'center' | 'right';
  bgPill?: boolean;
  bgColor?: string;
  stroke?: boolean;
  isRtl?: boolean;
  // Calligraphy SVG properties
  svgAssetId?: CalligraphySvgId;
  tintColor?: string;
  glow?: boolean;
  // Image properties
  imageUrl?: string;
  borderRadius?: number;
  shadow?: boolean;
}

export interface CanvasLayerBounds {
  id: string;
  label: string;
  kind: 'builtin' | 'custom';
  x: number;
  y: number;
  width: number;
  height: number;
  locked?: boolean;
}

export type ThumbnailExportResolution = '720p' | '1080p' | '4k';

export type ThumbnailVariantSlot = 'A' | 'B' | 'C';

export interface SavedThumbnailTemplate {
  id: string;
  name: string;
  createdAt: string;
  config: Partial<ThumbnailConfig>;
}

export type ThumbnailPresetCategory =
  | 'bengali'
  | 'reciter'
  | 'mushaf'
  | 'editorial'
  | 'prayer'
  | 'shorts';

export type ThumbnailSceneStyle =
  | 'mosque-bokeh'
  | 'mihrab-light'
  | 'emerald-courtyard'
  | 'starlit-horizon'
  | 'obsidian-studio'
  | 'mushaf-parchment';

export const THUMBNAIL_SCENE_OPTIONS: Array<{
  id: ThumbnailSceneStyle;
  label: string;
  description: string;
  swatch: string;
}> = [
  {
    id: 'mosque-bokeh',
    label: 'Mosque Bokeh',
    description: 'Warm amber lantern bokeh over deep bronze shadow',
    swatch: '#F59E0B',
  },
  {
    id: 'mihrab-light',
    label: 'Mihrab Light',
    description: 'Volumetric diagonal light shafts & warm dust motes',
    swatch: '#D97706',
  },
  {
    id: 'emerald-courtyard',
    label: 'Emerald Courtyard',
    description: 'Velvet emerald architectural twilight & soft horizon mist',
    swatch: '#10B981',
  },
  {
    id: 'starlit-horizon',
    label: 'Starlit Horizon',
    description: 'Nocturnal indigo-sapphire sky with crisp starlight',
    swatch: '#38BDF8',
  },
  {
    id: 'obsidian-studio',
    label: 'Obsidian Studio',
    description: 'Dark cinema studio key-light falloff & shadow depth',
    swatch: '#94A3B8',
  },
  {
    id: 'mushaf-parchment',
    label: 'Mushaf Parchment',
    description: 'Warm illuminated manuscript ground & delicate shamsa relief',
    swatch: '#EAB308',
  },
];

export type ThumbnailLayoutMode =
  | 'reciter-focus'       // Dedicated reciter portrait + bold clear typography
  | 'split-screen'        // Balanced split layout: calligraphy medallion left, stacked typography right
  | 'centerpiece'         // Symmetrical grand royal layout: central floating medallion + monumental title
  | 'cinematic-hero'      // Cinematic widescreen with deep vignette & refined editorial typography
  | 'high-impact-focus';  // High-contrast stacked typography engineered for small mobile feed legibility

export type ThumbnailPresetId =
  | 'nufais-gold'
  | 'dukhain-amber'
  | 'bengali-ayah-plaque'
  | 'minimal-studio'
  | 'moonlit-night'
  | 'reciter-medallion-gold'
  | 'madani-mushaf-classic'
  | 'andalusian-arch-heritage'
  | 'emerald-sanctuary'
  | 'liquid-gold'
  | 'minimalist-luxury'
  | 'taraweeh-emerald'
  | 'night-prayer-gold'
  | 'shorts-vertical-gold'
  // Legacy preset IDs (automatically resolved to modern equivalents via LEGACY_THUMBNAIL_PRESET_MAP)
  | 'midnight-sapphire'
  | 'royal-amethyst'
  | 'dusk-ember'
  | 'celestial-dawn'
  | 'high-ctr-viral'
  | 'grand-gold-calligraphy'
  | 'emerald-medina'
  | 'cinematic-night'
  | 'sunset-serenity'
  | 'royal-velvet'
  | 'minimal-focus'
  | 'dramatic-clouds'
  | 'sacred-arch';

export type ThumbnailBadgeId =
  | 'none'
  | 'must-listen'
  | 'heart-soothing'
  | 'full-surah'
  | 'emotional'
  | 'peaceful-sleep'
  | 'protection'
  | 'use-headphones'
  | '4k-uhd'
  | 'surah-virtue'
  // Prayer & Salat Jama'ah Badges
  | 'salat-jamaah'
  | 'taraweeh'
  | 'tahajjud-qiyam'
  | 'jumuah-salat'
  | 'rakah-1-2'
  | 'imam-recitation';

export interface ThumbnailPresetOption {
  id: ThumbnailPresetId;
  category: ThumbnailPresetCategory;
  name: string;
  subtitle: string;
  description: string;
  tags: string[];
  previewPalette: {
    bgStart: string;
    bgEnd: string;
    accent: string;
    titleColor: string;
    surface?: string;
  };
  layoutMode: ThumbnailLayoutMode;
  accentColor: string;
  secondaryColor: string;
  badgeText: string;
  badgeDotColor?: string;
  hookTitle: string;
  hookSubtitle: string;
  bgType?: 'preset' | 'gradient';
  bgSceneStyle?: ThumbnailSceneStyle;
  bgPresetUrl: string;
  bgGradientFrom?: string;
  bgGradientTo?: string;
  bgGradientAngle?: number;
  bgOverlayOpacity: number;
  bgOverlayColor: string;
  bgBlur?: number;
  bgColorGrade?: ColorGradePresetId;
  bgFilmGrain?: number;
  geometricLatticeOpacity?: number;
  mushafBorderStyle?: MushafThumbnailBorder;
  showArchFrame: boolean;
  showArabesqueCorners: boolean;
  showSunRays: boolean;
  showGoldenSparks: boolean;
  goldGradientText: boolean;
  titleMaterialFinish?: TextMaterialFinish;
  titleFontFamily?: string;
  arabicFontFamily?: string;
  titleFontSizeMultiplier?: number;
  showSurahCalligraphy?: boolean;
  calligraphyMedallion?: boolean;
  showReciterPortrait?: boolean;
  reciterPortraitPosition?: 'left' | 'right';
  reciterPortraitFrameStyle?: 'feathered-bleed' | 'islamic-arch' | 'circular-medallion' | 'card-glow';
  reciterPortraitFeatherWidth?: number;
  reciterPortraitScale?: number;
  reciterPortraitGlow?: boolean;
  reciterPortraitWarmth?: number;
  reciterPortraitRimColor?: string;
  titleLanguageMode?: 'bengali' | 'english' | 'arabic' | 'calligraphy-english' | 'bilingual';
  showHookTitle?: boolean;
  hookTitleBgStyle?: ThumbnailConfig['hookTitleBgStyle'];
  showAyahQuote?: boolean;
  ayahQuoteStyle?: 'clean-divider' | 'glass-plaque' | 'mushaf-ribbon';
  ayahQuoteShowTranslation?: boolean;
  showChannelLogo?: boolean;
  channelLogoPosition?: 'top-left' | 'top-right' | 'bottom-left';
  activeBadge?: ThumbnailBadgeId;
  directionalShadowRamp?: boolean;
  directionalShadowOpacity?: number;
  directionalShadowWidth?: number;
  recommendedAspectRatio?: '16:9' | '9:16' | '1:1';
  calligraphyOrnament?: {
    svgAssetId: CalligraphySvgId;
    x: number;
    y: number;
    scale: number;
    tintColor: 'gold' | 'ivory' | 'emerald' | 'white';
  };
}

export interface ThumbnailConfig {
  preset: ThumbnailPresetId;
  layoutMode: ThumbnailLayoutMode;
  aspectRatio: '16:9' | '9:16' | '1:1';
  width: number;
  height: number;

  // Background
  bgType: 'preset' | 'custom' | 'captured-frame' | 'gradient';
  bgSceneStyle?: ThumbnailSceneStyle;
  bgPresetUrl: string;
  bgCustomUrl?: string;
  bgCapturedDataUrl?: string;
  bgGradientFrom: string;
  bgGradientTo: string;
  bgGradientAngle: number;
  bgOverlayOpacity: number; // 0.0 to 0.95
  bgOverlayColor: string;
  bgBlur: number;          // 0 to 20 px
  bgVignette: boolean;

  // Scripture & Calligraphy Centerpiece
  showSurahCalligraphy: boolean;
  surahCalligraphyScale: number; // 0.6 to 1.8 (default 1.0)
  surahCalligraphyColor: string;
  surahCalligraphyGlow: boolean;
  calligraphyMedallion: boolean; // Elegant circular frosted/gold medallion frame

  showArabicSurahName: boolean;
  arabicSurahNameSize: number;
  arabicSurahNameColor: string;

  showEnglishSurahName: boolean;
  englishSurahNameText?: string;
  englishSurahNameSize: number;
  englishSurahNameColor: string;
  goldGradientText: boolean;

  showEnglishMeaning: boolean;
  englishMeaningText?: string;

  // Ayah Range Badge
  showAyahRangeBadge: boolean;
  ayahRangeBadgeText?: string;

  // Hook / Subtitle Banner
  showHookTitle: boolean;
  hookTitleText: string;
  hookTitleSubtitle?: string;
  hookTitleFontSize: number;
  hookTitleColor: string;
  hookTitleBgStyle: 'none' | 'gradient-pill' | 'solid-banner' | 'glass-card' | 'glow-outline' | 'minimal-line';
  hookTitleBgColor: string;
  hookTitleStroke: boolean;
  hookTitleStrokeColor: string;
  hookTitleStrokeWidth: number;
  hookTitleGlow: boolean;

  // Reciter & Attribution Badges
  showReciterBadge: boolean;
  reciterNameText?: string;
  showReciterStyle: boolean;
  reciterStyleText?: string;
  showTranslationBadge: boolean;
  translationBadgeText?: string;

  // Reciter Portrait Feature
  showReciterPortrait: boolean;
  reciterPortraitSource: 'auto' | 'local_img' | 'custom' | 'captured-frame';
  reciterPortraitCustomUrl?: string;
  reciterPortraitPosition: 'left' | 'right';
  reciterPortraitFrameStyle: 'feathered-bleed' | 'islamic-arch' | 'circular-medallion' | 'card-glow';
  reciterPortraitFeatherWidth: number; // 0.15 to 0.60 (default 0.38)
  reciterPortraitScale: number; // 0.7 to 1.6 (default 1.15)
  reciterPortraitOffsetX: number; // -300 to +300 (default 0)
  reciterPortraitOffsetY: number; // -200 to +200 (default 0)
  reciterPortraitFlip: boolean; // Flip horizontally
  reciterPortraitBottomFade: boolean; // Soft bottom edge alpha gradient fade
  reciterPortraitShadow: boolean; // Ambient soft drop shadow
  reciterPortraitGlow: boolean; // Subtle edge backlight aura
  directionalShadowRamp: boolean; // Dark gradient behind text side
  directionalShadowOpacity: number; // 0.0 to 1.0 (default 0.85)
  directionalShadowWidth: number; // 0.3 to 0.9 (default 0.6)

  // Language & Title Typography Settings
  titleLanguageMode: 'bengali' | 'english' | 'arabic' | 'calligraphy-english' | 'bilingual';
  bengaliSurahPrefix: string; // e.g. "সূরা: "
  bengaliSurahTitleText?: string; // e.g. "আল-আন'আম"
  bengaliReciterNameText?: string; // e.g. "আহমদ আল নুফাইস"
  arabicCustomTitleText?: string;
  arabicReciterNameText?: string;
  showMicIcon: boolean; // e.g. mic badge next to reciter
  titleMetallicGold: boolean; // Luxury liquid gold/amber 3D gradient
  titleFontSizeMultiplier: number; // 0.8 to 1.5
  titleMaterialFinish?: TextMaterialFinish;
  titleFontFamily?: string;
  arabicFontFamily?: string;
  titleLetterSpacing?: number;

  // Direct Manipulation & Custom Overlay Layers
  layerTransforms?: Record<string, ThumbnailLayerTransform>;
  customLayers?: ThumbnailCustomLayer[];

  // Featured Sacred Ayah Quote Layer
  showAyahQuote?: boolean;
  ayahQuoteIndex?: number;
  ayahQuoteArabicText?: string;
  ayahQuoteTranslationText?: string;
  ayahQuoteShowTranslation?: boolean;
  ayahQuoteFontFamily?: string;
  ayahQuoteFontSize?: number;
  ayahQuoteStyle?: 'clean-divider' | 'glass-plaque' | 'mushaf-ribbon';

  // Channel Logo Watermark Layer
  showChannelLogo?: boolean;
  channelLogoPosition?: 'top-left' | 'top-right' | 'bottom-left';
  channelLogoSize?: number;
  channelLogoOpacity?: number;
  channelLogoGoldRing?: boolean;
  channelLogoShowHandle?: boolean;

  // Background Color Grading & Atmosphere
  bgColorGrade?: ColorGradePresetId;
  bgExposure?: number;
  bgContrast?: number;
  bgSaturation?: number;
  bgFilmGrain?: number;
  geometricLatticeOpacity?: number;
  mushafBorderStyle?: MushafThumbnailBorder;

  // Portrait Lighting Harmony
  reciterPortraitExposure?: number;
  reciterPortraitContrast?: number;
  reciterPortraitSaturation?: number;
  reciterPortraitWarmth?: number;
  reciterPortraitRimColor?: string;

  // Clickable Eye-Catching Badges / Ribbons
  activeBadge: ThumbnailBadgeId;
  badgeCustomText?: string;
  badgePosition: 'top-left' | 'top-right' | 'bottom-left' | 'inline-header';

  // Islamic Decorative Overlays
  showIslamicArchFrame: boolean;
  showArabesqueCorners: boolean;
  showGoldenSparks: boolean;
  showSunRays: boolean;
  accentThemeColor: string;

  // Safe Zone Guide & Helpers (Rendered as UI overlay, never baked into export)
  showYouTubeSafeZone: boolean;
  showRuleOfThirds: boolean;

  // Prayer & Salat Jama'ah Specific
  isSalatMode?: boolean;
  salatPrayerType?: 'taraweeh' | 'tahajjud' | 'salat-jamaah' | 'jumuah' | 'general-salat';
  salatImamLabel?: 'imam' | 'qari' | 'imam-qari';
}

export const THUMBNAIL_PRESET_OPTIONS: ThumbnailPresetOption[] = [
  // =========================================================================
  // BENGALI RECITATION PRESETS
  // =========================================================================
  {
    id: 'nufais-gold',
    category: 'bengali',
    name: 'Royal Bengali Gold',
    subtitle: 'Full-Bleed Right Portrait • Vertical 24K Gold',
    description:
      'Edge-anchored feathered portrait with warm lantern bokeh, calligraphic Surah crest, vertical 24K liquid gold Bengali title, and crisp vector mic credit.',
    tags: ['Bengali', '24K Gold', 'Right Portrait'],
    previewPalette: {
      bgStart: '#0b0907',
      bgEnd: '#1c150c',
      accent: '#F59E0B',
      titleColor: '#FDE68A',
      surface: '#17120b',
    },
    layoutMode: 'reciter-focus',
    accentColor: '#F59E0B',
    secondaryColor: '#FDE68A',
    badgeText: 'FULL SURAH • 4K UHD',
    badgeDotColor: '#F59E0B',
    hookTitle: 'হৃদয় জুড়ানো তিলাওয়াত',
    hookSubtitle: 'Listen With Presence of Heart',
    bgType: 'gradient',
    bgSceneStyle: 'mosque-bokeh',
    bgPresetUrl: 'https://images.unsplash.com/photo-1542816417-0983c9c9ad53?q=80&w=1920&auto=format&fit=crop',
    bgGradientFrom: '#0b0907',
    bgGradientTo: '#1c150c',
    bgGradientAngle: 135,
    bgOverlayOpacity: 0.24,
    bgOverlayColor: '#050403',
    bgBlur: 0,
    bgColorGrade: 'madinah-gold',
    bgFilmGrain: 0.02,
    geometricLatticeOpacity: 0.04,
    mushafBorderStyle: 'none',
    showArchFrame: false,
    showArabesqueCorners: false,
    showSunRays: false,
    showGoldenSparks: false,
    goldGradientText: true,
    titleMaterialFinish: 'liquid-gold',
    titleFontFamily: 'Hind Siliguri',
    arabicFontFamily: 'Amiri',
    titleFontSizeMultiplier: 1.0,
    showSurahCalligraphy: true,
    calligraphyMedallion: false,
    showReciterPortrait: true,
    reciterPortraitPosition: 'right',
    reciterPortraitFrameStyle: 'feathered-bleed',
    reciterPortraitFeatherWidth: 0.42,
    reciterPortraitScale: 1.08,
    reciterPortraitGlow: true,
    reciterPortraitWarmth: 0.16,
    reciterPortraitRimColor: '#F59E0B',
    titleLanguageMode: 'bengali',
    showHookTitle: false,
    showChannelLogo: true,
    channelLogoPosition: 'top-left',
    activeBadge: 'none',
    directionalShadowRamp: true,
    directionalShadowOpacity: 0.92,
    directionalShadowWidth: 0.62,
  },
  {
    id: 'dukhain-amber',
    category: 'bengali',
    name: 'Warm Amber Sanctuary',
    subtitle: 'Full-Bleed Left Portrait • Tiro Bangla Gold',
    description:
      'Soft left-side portrait dissolved into volumetric Mihrab light shafts with subtle film grain and noble Tiro Bangla golden typography.',
    tags: ['Bengali', 'Mihrab Light', 'Left Portrait'],
    previewPalette: {
      bgStart: '#140b05',
      bgEnd: '#28170a',
      accent: '#F59E0B',
      titleColor: '#FDE68A',
      surface: '#211207',
    },
    layoutMode: 'reciter-focus',
    accentColor: '#F59E0B',
    secondaryColor: '#FBBF24',
    badgeText: 'HEART SOOTHING',
    badgeDotColor: '#FBBF24',
    hookTitle: 'হৃদয় জুড়ানো তিলাওয়াত',
    hookSubtitle: 'Peaceful & Tranquil Recitation',
    bgType: 'gradient',
    bgSceneStyle: 'mihrab-light',
    bgPresetUrl: 'https://images.unsplash.com/photo-1519817650390-64a93db51149?q=80&w=1920&auto=format&fit=crop',
    bgGradientFrom: '#140b05',
    bgGradientTo: '#28170a',
    bgGradientAngle: 140,
    bgOverlayOpacity: 0.24,
    bgOverlayColor: '#0e0702',
    bgBlur: 0,
    bgColorGrade: 'desert-parchment',
    bgFilmGrain: 0.04,
    geometricLatticeOpacity: 0.03,
    mushafBorderStyle: 'none',
    showArchFrame: false,
    showArabesqueCorners: false,
    showSunRays: false,
    showGoldenSparks: false,
    goldGradientText: true,
    titleMaterialFinish: 'liquid-gold',
    titleFontFamily: 'Tiro Bangla',
    arabicFontFamily: 'Amiri',
    titleFontSizeMultiplier: 1.0,
    showSurahCalligraphy: true,
    calligraphyMedallion: false,
    showReciterPortrait: true,
    reciterPortraitPosition: 'left',
    reciterPortraitFrameStyle: 'feathered-bleed',
    reciterPortraitFeatherWidth: 0.42,
    reciterPortraitScale: 1.08,
    reciterPortraitGlow: true,
    reciterPortraitWarmth: 0.24,
    reciterPortraitRimColor: '#FBBF24',
    titleLanguageMode: 'bengali',
    showHookTitle: false,
    showChannelLogo: false,
    activeBadge: 'none',
    directionalShadowRamp: true,
    directionalShadowOpacity: 0.90,
    directionalShadowWidth: 0.62,
  },
  {
    id: 'bengali-ayah-plaque',
    category: 'bengali',
    name: 'Emerald Tilawat & Verse',
    subtitle: 'Full-Bleed Emerald • Column Ayah Quote',
    description:
      'Velvet emerald courtyard backdrop, full-bleed right portrait, champagne ivory Bengali title, and a substantial Ayah quote aligned neatly inside the text column.',
    tags: ['Bengali', 'Ayah Quote', 'Emerald'],
    previewPalette: {
      bgStart: '#03130f',
      bgEnd: '#0b2921',
      accent: '#34D399',
      titleColor: '#FEF3C7',
      surface: '#09221c',
    },
    layoutMode: 'reciter-focus',
    accentColor: '#10B981',
    secondaryColor: '#FEF3C7',
    badgeText: 'TADABBUR & REFLECTION',
    badgeDotColor: '#34D399',
    hookTitle: 'অর্থসহ পবিত্র কুরআন তিলাওয়াত',
    hookSubtitle: 'Reflect Upon the Sacred Verses',
    bgType: 'gradient',
    bgSceneStyle: 'emerald-courtyard',
    bgPresetUrl: 'https://images.unsplash.com/photo-1448375240586-882707db888b?q=80&w=1920&auto=format&fit=crop',
    bgGradientFrom: '#03130f',
    bgGradientTo: '#0b2921',
    bgGradientAngle: 135,
    bgOverlayOpacity: 0.22,
    bgOverlayColor: '#020f0b',
    bgBlur: 0,
    bgColorGrade: 'fajr-mist',
    bgFilmGrain: 0.02,
    geometricLatticeOpacity: 0.05,
    mushafBorderStyle: 'none',
    showArchFrame: false,
    showArabesqueCorners: false,
    showSunRays: false,
    showGoldenSparks: false,
    goldGradientText: false,
    titleMaterialFinish: 'champagne-ivory',
    titleFontFamily: 'Hind Siliguri',
    arabicFontFamily: 'Amiri',
    titleFontSizeMultiplier: 0.96,
    showSurahCalligraphy: true,
    calligraphyMedallion: false,
    showReciterPortrait: true,
    reciterPortraitPosition: 'right',
    reciterPortraitFrameStyle: 'feathered-bleed',
    reciterPortraitFeatherWidth: 0.42,
    reciterPortraitScale: 1.08,
    reciterPortraitGlow: true,
    reciterPortraitWarmth: 0.10,
    reciterPortraitRimColor: '#34D399',
    titleLanguageMode: 'bengali',
    showHookTitle: false,
    showAyahQuote: true,
    ayahQuoteStyle: 'mushaf-ribbon',
    ayahQuoteShowTranslation: true,
    showChannelLogo: true,
    channelLogoPosition: 'top-left',
    activeBadge: 'none',
    directionalShadowRamp: true,
    directionalShadowOpacity: 0.88,
    directionalShadowWidth: 0.62,
  },

  // =========================================================================
  // RECITER FOCUS PRESETS
  // =========================================================================
  {
    id: 'minimal-studio',
    category: 'reciter',
    name: 'Noir Studio Cinema',
    subtitle: 'Chiaroscuro Portrait • Pearl Platinum Serif',
    description:
      'Editorial obsidian cinema lighting with dramatic left portrait, grain texture, Arabic Surah crest, and clean Cinzel pearl-platinum title.',
    tags: ['Arabic + EN', 'Studio Noir', 'Cinema'],
    previewPalette: {
      bgStart: '#06070c',
      bgEnd: '#131823',
      accent: '#E2E8F0',
      titleColor: '#F8FAFC',
      surface: '#111827',
    },
    layoutMode: 'reciter-focus',
    accentColor: '#E2E8F0',
    secondaryColor: '#CBD5E1',
    badgeText: 'CONTEMPLATIVE • 4K UHD',
    badgeDotColor: '#CBD5E1',
    hookTitle: 'TRANQUIL QURAN RECITATION',
    hookSubtitle: 'Reflect Upon The Sacred Verses',
    bgType: 'gradient',
    bgSceneStyle: 'obsidian-studio',
    bgPresetUrl: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?q=80&w=1920&auto=format&fit=crop',
    bgGradientFrom: '#06070c',
    bgGradientTo: '#131823',
    bgGradientAngle: 145,
    bgOverlayOpacity: 0.25,
    bgOverlayColor: '#040508',
    bgBlur: 0,
    bgColorGrade: 'sacred-noir',
    bgFilmGrain: 0.05,
    geometricLatticeOpacity: 0,
    mushafBorderStyle: 'none',
    showArchFrame: false,
    showArabesqueCorners: false,
    showSunRays: false,
    showGoldenSparks: false,
    goldGradientText: false,
    titleMaterialFinish: 'pearl-platinum',
    titleFontFamily: 'Cinzel',
    arabicFontFamily: 'Amiri',
    titleFontSizeMultiplier: 1.0,
    showSurahCalligraphy: true,
    calligraphyMedallion: false,
    showReciterPortrait: true,
    reciterPortraitPosition: 'left',
    reciterPortraitFrameStyle: 'feathered-bleed',
    reciterPortraitFeatherWidth: 0.44,
    reciterPortraitScale: 1.08,
    reciterPortraitGlow: false,
    reciterPortraitWarmth: -0.05,
    titleLanguageMode: 'calligraphy-english',
    showHookTitle: false,
    showChannelLogo: false,
    activeBadge: 'none',
    directionalShadowRamp: true,
    directionalShadowOpacity: 0.92,
    directionalShadowWidth: 0.62,
  },
  {
    id: 'moonlit-night',
    category: 'reciter',
    name: 'Moonlit Twilight',
    subtitle: 'Starlit Sky • Sapphire Rim & Pure White Serif',
    description:
      'Starlit indigo sky with cool sapphire portrait rim light, Lateef Surah crest, bold pure white title, and frosted reflection card.',
    tags: ['Arabic + EN', 'Starlit Sky', 'Sapphire'],
    previewPalette: {
      bgStart: '#040a18',
      bgEnd: '#0f2345',
      accent: '#60A5FA',
      titleColor: '#FFFFFF',
      surface: '#0f172a',
    },
    layoutMode: 'reciter-focus',
    accentColor: '#60A5FA',
    secondaryColor: '#BFDBFE',
    badgeText: 'DEEP FOCUS • NIGHT',
    badgeDotColor: '#60A5FA',
    hookTitle: 'PEACEFUL & RELAXING RECITATION',
    hookSubtitle: 'Calm Your Heart & Mind',
    bgType: 'gradient',
    bgSceneStyle: 'starlit-horizon',
    bgPresetUrl: 'https://images.unsplash.com/photo-1506703719100-a0f3a48c0f86?q=80&w=1920&auto=format&fit=crop',
    bgGradientFrom: '#040a18',
    bgGradientTo: '#0f2345',
    bgGradientAngle: 135,
    bgOverlayOpacity: 0.22,
    bgOverlayColor: '#030712',
    bgBlur: 0,
    bgColorGrade: 'midnight-tahajjud',
    bgFilmGrain: 0,
    geometricLatticeOpacity: 0.02,
    mushafBorderStyle: 'none',
    showArchFrame: false,
    showArabesqueCorners: false,
    showSunRays: false,
    showGoldenSparks: false,
    goldGradientText: false,
    titleMaterialFinish: 'pure-white',
    titleFontFamily: 'Cinzel',
    arabicFontFamily: 'Lateef',
    titleFontSizeMultiplier: 1.0,
    showSurahCalligraphy: true,
    calligraphyMedallion: false,
    showReciterPortrait: true,
    reciterPortraitPosition: 'left',
    reciterPortraitFrameStyle: 'feathered-bleed',
    reciterPortraitFeatherWidth: 0.42,
    reciterPortraitScale: 1.08,
    reciterPortraitGlow: true,
    reciterPortraitWarmth: -0.20,
    reciterPortraitRimColor: '#60A5FA',
    titleLanguageMode: 'calligraphy-english',
    showHookTitle: true,
    hookTitleBgStyle: 'glass-card',
    showChannelLogo: false,
    activeBadge: 'none',
    directionalShadowRamp: true,
    directionalShadowOpacity: 0.88,
    directionalShadowWidth: 0.60,
  },
  {
    id: 'reciter-medallion-gold',
    category: 'reciter',
    name: 'Portrait Medallion Classic',
    subtitle: 'Face-Safe Gold Coin Frame • Bilingual Hero',
    description:
      'Circular 24K gold portrait coin with inner studio vignette to tame studio highlights, paired with commanding calligraphy and bilingual title.',
    tags: ['Bilingual', 'Gold Coin', 'Channel Logo'],
    previewPalette: {
      bgStart: '#070b15',
      bgEnd: '#171d30',
      accent: '#F59E0B',
      titleColor: '#FDE68A',
      surface: '#111827',
    },
    layoutMode: 'reciter-focus',
    accentColor: '#F59E0B',
    secondaryColor: '#FDE68A',
    badgeText: 'NOBLE QURAN • 4K',
    badgeDotColor: '#F59E0B',
    hookTitle: 'পবিত্র কুরআন তিলাওয়াত',
    hookSubtitle: 'High-Fidelity Recitation',
    bgType: 'gradient',
    bgSceneStyle: 'obsidian-studio',
    bgPresetUrl: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?q=80&w=1920&auto=format&fit=crop',
    bgGradientFrom: '#070b15',
    bgGradientTo: '#171d30',
    bgGradientAngle: 135,
    bgOverlayOpacity: 0.22,
    bgOverlayColor: '#050811',
    bgBlur: 0,
    bgColorGrade: 'madinah-gold',
    bgFilmGrain: 0.02,
    geometricLatticeOpacity: 0.06,
    mushafBorderStyle: 'hairline-gold',
    showArchFrame: false,
    showArabesqueCorners: false,
    showSunRays: false,
    showGoldenSparks: false,
    goldGradientText: true,
    titleMaterialFinish: 'liquid-gold',
    titleFontFamily: 'Hind Siliguri',
    arabicFontFamily: 'Amiri',
    titleFontSizeMultiplier: 1.0,
    showSurahCalligraphy: true,
    calligraphyMedallion: false,
    showReciterPortrait: true,
    reciterPortraitPosition: 'right',
    reciterPortraitFrameStyle: 'circular-medallion',
    reciterPortraitFeatherWidth: 0.30,
    reciterPortraitScale: 1.05,
    reciterPortraitGlow: true,
    reciterPortraitWarmth: 0.15,
    reciterPortraitRimColor: '#F59E0B',
    titleLanguageMode: 'bilingual',
    showHookTitle: false,
    showChannelLogo: true,
    channelLogoPosition: 'top-left',
    activeBadge: 'none',
    directionalShadowRamp: true,
    directionalShadowOpacity: 0.72,
    directionalShadowWidth: 0.55,
  },

  // =========================================================================
  // MUSHAF & CALLIGRAPHY PRESETS
  // =========================================================================
  {
    id: 'madani-mushaf-classic',
    category: 'mushaf',
    name: 'Madani Illuminated Mushaf',
    subtitle: 'Centered Manuscript • Zero-Overlap Sacred Stack',
    description:
      'Pure calligraphic Mushaf cover without portrait: warm illuminated walnut ground, double gold frame, Bismillah Thuluth, glowing Surah crest, smart Ayah quote, and reciter credit.',
    tags: ['Arabic RTL', 'Mushaf', 'Bismillah'],
    previewPalette: {
      bgStart: '#120b05',
      bgEnd: '#26180a',
      accent: '#F59E0B',
      titleColor: '#FDE68A',
      surface: '#1b1207',
    },
    layoutMode: 'centerpiece',
    accentColor: '#F59E0B',
    secondaryColor: '#FDE68A',
    badgeText: 'الْمُصْحَفُ الشَّرِيفُ',
    badgeDotColor: '#F59E0B',
    hookTitle: 'تِلَاوَةٌ خَاشِعَةٌ مُبَارَكَةٌ',
    hookSubtitle: 'Uthmanic Script Edition',
    bgType: 'gradient',
    bgSceneStyle: 'mushaf-parchment',
    bgPresetUrl: 'https://images.unsplash.com/photo-1519817650390-64a93db51149?q=80&w=1920&auto=format&fit=crop',
    bgGradientFrom: '#120b05',
    bgGradientTo: '#26180a',
    bgGradientAngle: 150,
    bgOverlayOpacity: 0.18,
    bgOverlayColor: '#0e0803',
    bgBlur: 0,
    bgColorGrade: 'madinah-gold',
    bgFilmGrain: 0.03,
    geometricLatticeOpacity: 0.06,
    mushafBorderStyle: 'double-mushaf',
    showArchFrame: false,
    showArabesqueCorners: true,
    showSunRays: false,
    showGoldenSparks: false,
    goldGradientText: true,
    titleMaterialFinish: 'liquid-gold',
    titleFontFamily: 'Cinzel',
    arabicFontFamily: 'KFGQPC Uthmanic Script HAFS',
    titleFontSizeMultiplier: 1.0,
    showSurahCalligraphy: true,
    calligraphyMedallion: false,
    showReciterPortrait: false,
    titleLanguageMode: 'arabic',
    showHookTitle: false,
    showAyahQuote: true,
    ayahQuoteStyle: 'mushaf-ribbon',
    ayahQuoteShowTranslation: false,
    showChannelLogo: false,
    activeBadge: 'none',
    directionalShadowRamp: false,
    calligraphyOrnament: {
      svgAssetId: 'bismillah-thuluth',
      x: 0.5,
      y: 0.11,
      scale: 0.65,
      tintColor: 'gold',
    },
  },
  {
    id: 'emerald-sanctuary',
    category: 'mushaf',
    name: 'Emerald Calligraphy Split',
    subtitle: 'Illuminated Split Medallion • Emerald Jade',
    description:
      'Balanced split composition over emerald courtyard dusk: glowing left Surah medallion paired with luminous jade typography and reflection plaque.',
    tags: ['Split Layout', 'Emerald Jade', 'Medallion'],
    previewPalette: {
      bgStart: '#02150e',
      bgEnd: '#093022',
      accent: '#10B981',
      titleColor: '#6EE7B7',
      surface: '#062318',
    },
    layoutMode: 'split-screen',
    accentColor: '#10B981',
    secondaryColor: '#6EE7B7',
    badgeText: 'PEACE OF THE SOUL',
    badgeDotColor: '#10B981',
    hookTitle: 'TRANQUIL & SOOTHING RECITATION',
    hookSubtitle: 'Calm Your Heart & Find Inner Peace',
    bgType: 'gradient',
    bgSceneStyle: 'emerald-courtyard',
    bgPresetUrl: 'https://images.unsplash.com/photo-1448375240586-882707db888b?q=80&w=1920&auto=format&fit=crop',
    bgGradientFrom: '#02150e',
    bgGradientTo: '#093022',
    bgGradientAngle: 135,
    bgOverlayOpacity: 0.20,
    bgOverlayColor: '#02120b',
    bgBlur: 0,
    bgColorGrade: 'fajr-mist',
    bgFilmGrain: 0.02,
    geometricLatticeOpacity: 0.06,
    mushafBorderStyle: 'hairline-gold',
    showArchFrame: false,
    showArabesqueCorners: false,
    showSunRays: false,
    showGoldenSparks: false,
    goldGradientText: true,
    titleMaterialFinish: 'emerald-jade',
    titleFontFamily: 'Cinzel',
    arabicFontFamily: 'Amiri',
    titleFontSizeMultiplier: 1.0,
    showSurahCalligraphy: true,
    calligraphyMedallion: true,
    showReciterPortrait: false,
    titleLanguageMode: 'calligraphy-english',
    showHookTitle: true,
    hookTitleBgStyle: 'glass-card',
    showChannelLogo: false,
    activeBadge: 'none',
    directionalShadowRamp: false,
  },

  // =========================================================================
  // EDITORIAL & WIDESCREEN PRESETS
  // =========================================================================
  {
    id: 'liquid-gold',
    category: 'editorial',
    name: 'Obsidian 24K Editorial',
    subtitle: 'Signature Split Layout • Mihrab Light',
    description:
      'Clean split-screen editorial design with Mihrab volumetric glow, hairline gold border, 24K calligraphy medallion, and frosted reflection card.',
    tags: ['Split Layout', 'Obsidian Gold', '4K Clean'],
    previewPalette: {
      bgStart: '#0a0806',
      bgEnd: '#1a140d',
      accent: '#F59E0B',
      titleColor: '#FDE68A',
      surface: '#14100a',
    },
    layoutMode: 'split-screen',
    accentColor: '#F59E0B',
    secondaryColor: '#FDE68A',
    badgeText: 'FULL SURAH • 4K UHD',
    badgeDotColor: '#F59E0B',
    hookTitle: 'HEART SOOTHING RECITATION',
    hookSubtitle: 'Listen With Pure Focus & Presence',
    bgType: 'gradient',
    bgSceneStyle: 'mihrab-light',
    bgPresetUrl: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?q=80&w=1920&auto=format&fit=crop',
    bgGradientFrom: '#0a0806',
    bgGradientTo: '#1a140d',
    bgGradientAngle: 135,
    bgOverlayOpacity: 0.22,
    bgOverlayColor: '#050402',
    bgBlur: 0,
    bgColorGrade: 'madinah-gold',
    bgFilmGrain: 0.03,
    geometricLatticeOpacity: 0.04,
    mushafBorderStyle: 'hairline-gold',
    showArchFrame: false,
    showArabesqueCorners: false,
    showSunRays: false,
    showGoldenSparks: false,
    goldGradientText: true,
    titleMaterialFinish: 'liquid-gold',
    titleFontFamily: 'Cinzel',
    arabicFontFamily: 'Amiri',
    titleFontSizeMultiplier: 1.0,
    showSurahCalligraphy: true,
    calligraphyMedallion: true,
    showReciterPortrait: false,
    titleLanguageMode: 'calligraphy-english',
    showHookTitle: true,
    hookTitleBgStyle: 'glass-card',
    showChannelLogo: false,
    activeBadge: 'none',
    directionalShadowRamp: false,
  },
  {
    id: 'minimalist-luxury',
    category: 'editorial',
    name: 'Documentary Widescreen',
    subtitle: 'Obsidian Cinema • Ayah Divider & Serif',
    description:
      'Commanding centered cinema hero composition with obsidian studio lighting, pearl platinum typography, fine hairline trim, and clean Ayah divider.',
    tags: ['Cinematic', 'Pearl Platinum', 'Ayah Divider'],
    previewPalette: {
      bgStart: '#05070c',
      bgEnd: '#121723',
      accent: '#E2E8F0',
      titleColor: '#F8FAFC',
      surface: '#111622',
    },
    layoutMode: 'cinematic-hero',
    accentColor: '#E2E8F0',
    secondaryColor: '#F59E0B',
    badgeText: 'IMMERSIVE AUDIO',
    badgeDotColor: '#F59E0B',
    hookTitle: 'FEEL THE NOBLE MAJESTY',
    hookSubtitle: 'High Fidelity Quranic Recitation',
    bgType: 'gradient',
    bgSceneStyle: 'obsidian-studio',
    bgPresetUrl: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?q=80&w=1920&auto=format&fit=crop',
    bgGradientFrom: '#05070c',
    bgGradientTo: '#121723',
    bgGradientAngle: 145,
    bgOverlayOpacity: 0.24,
    bgOverlayColor: '#030408',
    bgBlur: 0,
    bgColorGrade: 'sacred-noir',
    bgFilmGrain: 0.04,
    geometricLatticeOpacity: 0,
    mushafBorderStyle: 'hairline-gold',
    showArchFrame: false,
    showArabesqueCorners: false,
    showSunRays: false,
    showGoldenSparks: false,
    goldGradientText: false,
    titleMaterialFinish: 'pearl-platinum',
    titleFontFamily: 'Cinzel',
    arabicFontFamily: 'Amiri',
    titleFontSizeMultiplier: 1.0,
    showSurahCalligraphy: true,
    calligraphyMedallion: false,
    showReciterPortrait: false,
    titleLanguageMode: 'calligraphy-english',
    showHookTitle: false,
    showAyahQuote: true,
    ayahQuoteStyle: 'clean-divider',
    ayahQuoteShowTranslation: true,
    showChannelLogo: false,
    activeBadge: 'none',
    directionalShadowRamp: false,
  },

  // =========================================================================
  // PRAYER & NIGHT RECITATION PRESETS
  // =========================================================================
  {
    id: 'taraweeh-emerald',
    category: 'prayer',
    name: 'Taraweeh Mosque Night',
    subtitle: 'Full-Bleed Emerald • Taraweeh Badge & Gold',
    description:
      'Rich emerald courtyard glow with full-bleed right Imam portrait, vector crescent Taraweeh badge, and radiant vertical liquid gold Bengali title.',
    tags: ['Taraweeh', 'Bengali', 'Emerald'],
    previewPalette: {
      bgStart: '#03150f',
      bgEnd: '#0b2f23',
      accent: '#10B981',
      titleColor: '#FDE68A',
      surface: '#06291d',
    },
    layoutMode: 'reciter-focus',
    accentColor: '#10B981',
    secondaryColor: '#F59E0B',
    badgeText: 'তারাবীহ সালাত • TARAWEEH',
    badgeDotColor: '#10B981',
    hookTitle: 'মন জুড়ানো তারাবীহ সালাত',
    hookSubtitle: 'রাকআত ১ ও ২ • মন দিয়ে শুনুন',
    bgType: 'gradient',
    bgSceneStyle: 'emerald-courtyard',
    bgPresetUrl: 'https://images.unsplash.com/photo-1542816417-0983c9c9ad53?q=80&w=1920&auto=format&fit=crop',
    bgGradientFrom: '#03150f',
    bgGradientTo: '#0b2f23',
    bgGradientAngle: 135,
    bgOverlayOpacity: 0.22,
    bgOverlayColor: '#02150e',
    bgBlur: 0,
    bgColorGrade: 'fajr-mist',
    bgFilmGrain: 0.02,
    geometricLatticeOpacity: 0.05,
    mushafBorderStyle: 'none',
    showArchFrame: false,
    showArabesqueCorners: false,
    showSunRays: false,
    showGoldenSparks: true,
    goldGradientText: true,
    titleMaterialFinish: 'liquid-gold',
    titleFontFamily: 'Hind Siliguri',
    arabicFontFamily: 'Amiri',
    titleFontSizeMultiplier: 1.0,
    showSurahCalligraphy: true,
    calligraphyMedallion: false,
    showReciterPortrait: true,
    reciterPortraitPosition: 'right',
    reciterPortraitFrameStyle: 'feathered-bleed',
    reciterPortraitFeatherWidth: 0.42,
    reciterPortraitScale: 1.08,
    reciterPortraitGlow: true,
    reciterPortraitWarmth: 0.16,
    reciterPortraitRimColor: '#34D399',
    titleLanguageMode: 'bengali',
    showHookTitle: false,
    hookTitleBgStyle: 'glass-card',
    showChannelLogo: false,
    activeBadge: 'taraweeh',
    directionalShadowRamp: true,
    directionalShadowOpacity: 0.88,
    directionalShadowWidth: 0.62,
  },
  {
    id: 'night-prayer-gold',
    category: 'prayer',
    name: 'Tahajjud Sapphire Night',
    subtitle: 'Starlit Sky • Sapphire Rim & Tahajjud Ribbon',
    description:
      'Nocturnal starlit sky, feathered left portrait with sky-blue rim light, champagne ivory Bengali title, and vector-badged Tahajjud ribbon.',
    tags: ['Tahajjud', 'Bengali', 'Starlit'],
    previewPalette: {
      bgStart: '#040b1a',
      bgEnd: '#0f2246',
      accent: '#38BDF8',
      titleColor: '#FEF3C7',
      surface: '#0a1630',
    },
    layoutMode: 'reciter-focus',
    accentColor: '#38BDF8',
    secondaryColor: '#FDE68A',
    badgeText: 'তাহাজ্জুদ ও কিয়াম • TAHAJJUD',
    badgeDotColor: '#38BDF8',
    hookTitle: 'রাতের নীরবতায় তিলাওয়াত',
    hookSubtitle: 'Tahajjud & Qiyam ul-Layl',
    bgType: 'gradient',
    bgSceneStyle: 'starlit-horizon',
    bgPresetUrl: 'https://images.unsplash.com/photo-1518837695005-2083093ee35b?q=80&w=1920&auto=format&fit=crop',
    bgGradientFrom: '#040b1a',
    bgGradientTo: '#0f2246',
    bgGradientAngle: 140,
    bgOverlayOpacity: 0.22,
    bgOverlayColor: '#040b18',
    bgBlur: 0,
    bgColorGrade: 'midnight-tahajjud',
    bgFilmGrain: 0,
    geometricLatticeOpacity: 0.03,
    mushafBorderStyle: 'none',
    showArchFrame: false,
    showArabesqueCorners: false,
    showSunRays: false,
    showGoldenSparks: true,
    goldGradientText: false,
    titleMaterialFinish: 'champagne-ivory',
    titleFontFamily: 'Hind Siliguri',
    arabicFontFamily: 'Amiri',
    titleFontSizeMultiplier: 1.0,
    showSurahCalligraphy: true,
    calligraphyMedallion: false,
    showReciterPortrait: true,
    reciterPortraitPosition: 'left',
    reciterPortraitFrameStyle: 'feathered-bleed',
    reciterPortraitFeatherWidth: 0.42,
    reciterPortraitScale: 1.08,
    reciterPortraitGlow: true,
    reciterPortraitWarmth: -0.16,
    reciterPortraitRimColor: '#38BDF8',
    titleLanguageMode: 'bengali',
    showHookTitle: false,
    hookTitleBgStyle: 'glass-card',
    showChannelLogo: false,
    activeBadge: 'tahajjud-qiyam',
    directionalShadowRamp: true,
    directionalShadowOpacity: 0.88,
    directionalShadowWidth: 0.62,
  },

  // =========================================================================
  // SHORTS (9:16 VERTICAL) PRESET
  // =========================================================================
  {
    id: 'shorts-vertical-gold',
    category: 'shorts',
    name: 'Vertical Shorts Gold (9:16)',
    subtitle: 'Full-Bleed Top Portrait • Bengali + Ayah Plaque',
    description:
      'Purpose-built 9:16 YouTube Shorts cover: feathered top portrait, monumental 24K liquid gold Bengali title, crisp reciter bar, and compact glass Ayah plaque.',
    tags: ['9:16 Shorts', 'Bengali', 'Ayah Plaque'],
    previewPalette: {
      bgStart: '#0a0806',
      bgEnd: '#1c150c',
      accent: '#F59E0B',
      titleColor: '#FDE68A',
      surface: '#14100a',
    },
    layoutMode: 'reciter-focus',
    recommendedAspectRatio: '9:16',
    accentColor: '#F59E0B',
    secondaryColor: '#FDE68A',
    badgeText: 'QURAN SHORTS • 4K',
    badgeDotColor: '#F59E0B',
    hookTitle: 'মন জুড়ানো আয়াত',
    hookSubtitle: 'Daily Quran Reflection',
    bgType: 'gradient',
    bgSceneStyle: 'mosque-bokeh',
    bgPresetUrl: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?q=80&w=1920&auto=format&fit=crop',
    bgGradientFrom: '#0a0806',
    bgGradientTo: '#1c150c',
    bgGradientAngle: 165,
    bgOverlayOpacity: 0.24,
    bgOverlayColor: '#050403',
    bgBlur: 0,
    bgColorGrade: 'madinah-gold',
    bgFilmGrain: 0.02,
    geometricLatticeOpacity: 0.04,
    mushafBorderStyle: 'none',
    showArchFrame: false,
    showArabesqueCorners: false,
    showSunRays: false,
    showGoldenSparks: false,
    goldGradientText: true,
    titleMaterialFinish: 'liquid-gold',
    titleFontFamily: 'Hind Siliguri',
    arabicFontFamily: 'Amiri',
    titleFontSizeMultiplier: 1.0,
    showSurahCalligraphy: true,
    calligraphyMedallion: false,
    showReciterPortrait: true,
    reciterPortraitPosition: 'right',
    reciterPortraitFrameStyle: 'feathered-bleed',
    reciterPortraitFeatherWidth: 0.36,
    reciterPortraitScale: 1.08,
    reciterPortraitGlow: true,
    reciterPortraitWarmth: 0.16,
    reciterPortraitRimColor: '#F59E0B',
    titleLanguageMode: 'bengali',
    showHookTitle: false,
    showAyahQuote: true,
    ayahQuoteStyle: 'glass-plaque',
    ayahQuoteShowTranslation: true,
    showChannelLogo: true,
    channelLogoPosition: 'top-left',
    activeBadge: 'none',
    directionalShadowRamp: true,
    directionalShadowOpacity: 0.90,
    directionalShadowWidth: 0.62,
  },
];

/**
 * Maps legacy preset IDs from older projects to curated modern equivalents.
 */
export const LEGACY_THUMBNAIL_PRESET_MAP: Partial<Record<ThumbnailPresetId, ThumbnailPresetId>> = {
  'andalusian-arch-heritage': 'madani-mushaf-classic',
  'midnight-sapphire': 'night-prayer-gold',
  'royal-amethyst': 'minimalist-luxury',
  'dusk-ember': 'dukhain-amber',
  'celestial-dawn': 'liquid-gold',
  'high-ctr-viral': 'liquid-gold',
  'grand-gold-calligraphy': 'liquid-gold',
  'emerald-medina': 'emerald-sanctuary',
  'cinematic-night': 'moonlit-night',
  'sunset-serenity': 'dukhain-amber',
  'royal-velvet': 'madani-mushaf-classic',
  'minimal-focus': 'minimal-studio',
  'dramatic-clouds': 'moonlit-night',
  'sacred-arch': 'madani-mushaf-classic',
};

export function resolveThumbnailPresetOption(presetId: ThumbnailPresetId): ThumbnailPresetOption {
  const direct = THUMBNAIL_PRESET_OPTIONS.find((p) => p.id === presetId);
  if (direct) return direct;
  const mappedId = LEGACY_THUMBNAIL_PRESET_MAP[presetId];
  if (mappedId) {
    const mapped = THUMBNAIL_PRESET_OPTIONS.find((p) => p.id === mappedId);
    if (mapped) return mapped;
  }
  return THUMBNAIL_PRESET_OPTIONS[0];
}

export const THUMBNAIL_HOOK_SUGGESTIONS = [
  'তারাবীহ সালাত তিলাওয়াত',
  'মন জুড়ানো জামাত সালাত',
  'ক্রন্দনময় তারাবীহ তিলাওয়াত',
  'EMOTIONAL TARAWEEH PRAYER',
  'HEART SOOTHING SALAT JAMAAH',
  'TAHAJJUD & QIYAM UL-LAYL',
  'HEART SOOTHING RECITATION',
  'PROTECTION FROM ALL EVIL',
  'LISTEN BEFORE SLEEPING',
  'TEARFUL EMOTIONAL RECITATION',
  'CURE FOR ANXIETY & WORRY',
  'SURAH AL-KAHF — FRIDAY BLESSING',
  'PEACE OF THE SOUL & MIND',
  'RECITATION THAT TOUCHES HEARTS',
  'FEEL THE MAJESTY OF QURAN',
  'PROTECTION FROM THE GRAVE',
  'SURAH YASIN — HEART OF QURAN',
  'RECITATION FOR ANGER & GRIEF',
  'SURAH AL-WAQI\'AH — WEALTH & SUSTENANCE',
];

export const THUMBNAIL_BADGE_PRESETS: { id: ThumbnailBadgeId; label: string; dot: string }[] = [
  { id: 'none', label: 'None (Hidden)', dot: 'transparent' },
  { id: 'taraweeh', label: '🌙 তারাবীহ সালাত • TARAWEEH', dot: '#F59E0B' },
  { id: 'salat-jamaah', label: '🕌 জামাত সালাত • SALAT JAMAAH', dot: '#10B981' },
  { id: 'tahajjud-qiyam', label: '⭐ তাহাজ্জুদ • TAHAJJUD & QIYAM', dot: '#38BDF8' },
  { id: 'jumuah-salat', label: '🤲 জুমুআ সালাত • JUMU\'AH', dot: '#10B981' },
  { id: 'rakah-1-2', label: '📿 রাকআত ১ ও ২ • RAK\'AH 1 & 2', dot: '#C084FC' },
  { id: 'imam-recitation', label: '🎙️ ইমামতি তিলাওয়াত • IMAM RECITATION', dot: '#F59E0B' },
  { id: '4k-uhd', label: '● FULL SURAH • 4K UHD', dot: '#F59E0B' },
  { id: 'heart-soothing', label: '● HEART SOOTHING', dot: '#10B981' },
  { id: 'peaceful-sleep', label: '🌙 NIGHT RECITATION', dot: '#38BDF8' },
  { id: 'must-listen', label: '● TADABBUR & REFLECTION', dot: '#F59E0B' },
  { id: 'full-surah', label: '● NOBLE QURAN', dot: '#A855F7' },
  { id: 'protection', label: '● DIVINE PROTECTION', dot: '#10B981' },
  { id: 'use-headphones', label: '● IMMERSIVE AUDIO', dot: '#6366F1' },
  { id: 'emotional', label: '● TRANQUIL & MOVING', dot: '#EC4899' },
  { id: 'surah-virtue', label: '● REFLECTIVE VERSES', dot: '#F59E0B' },
];

export const CALLIGRAPHY_SVG_ASSETS: Array<{
  id: CalligraphySvgId;
  label: string;
  path: string;
}> = [
  { id: 'bismillah-thuluth', label: 'Bismillah (Thuluth)', path: './calligraphy/bismillah-thuluth.svg' },
  { id: 'bismillah-diwani', label: 'Bismillah (Diwani)', path: './calligraphy/bismillah-diwani.svg' },
  { id: 'bismillah-kashida', label: 'Bismillah (Kashida)', path: './calligraphy/bismillah-kashida.svg' },
  { id: 'bismillah-medallion', label: 'Bismillah (Medallion)', path: './calligraphy/bismillah-medallion.svg' },
  { id: 'bismillah-tughra', label: 'Bismillah (Tughra)', path: './calligraphy/bismillah-tughra.svg' },
  { id: 'taawwudh-thuluth', label: "Ta'awwudh (Thuluth)", path: './calligraphy/taawwudh-thuluth.svg' },
];

export const THUMBNAIL_FONT_OPTIONS: Array<{
  id: string;
  label: string;
  category: 'bengali' | 'english' | 'arabic';
}> = [
  { id: 'Hind Siliguri', label: 'Hind Siliguri (Modern Bangla)', category: 'bengali' },
  { id: 'Tiro Bangla', label: 'Tiro Bangla (Classic Editorial)', category: 'bengali' },
  { id: 'Noto Sans Bengali', label: 'Noto Sans Bengali', category: 'bengali' },
  { id: 'Cinzel', label: 'Cinzel (Monumental Serif)', category: 'english' },
  { id: 'Inter', label: 'Inter (Clean Sans)', category: 'english' },
  { id: 'Amiri', label: 'Amiri (Classical Naskh)', category: 'arabic' },
  { id: 'Lateef', label: 'Lateef (Graceful Naskh)', category: 'arabic' },
  { id: 'KFGQPC Uthmanic Script HAFS', label: 'Uthmanic Hafs (Madani Mushaf)', category: 'arabic' },
  { id: 'Al Qalam Quran Majeed Web', label: 'Al Qalam Quran Majeed', category: 'arabic' },
  { id: 'AlQuran IndoPak by QuranWBW', label: 'IndoPak Nastaleeq', category: 'arabic' },
];

export const TEXT_MATERIAL_FINISH_OPTIONS: Array<{
  id: TextMaterialFinish;
  label: string;
  swatch: string;
}> = [
  { id: 'liquid-gold', label: '24K Liquid Gold', swatch: '#F59E0B' },
  { id: 'champagne-ivory', label: 'Champagne Ivory', swatch: '#FEF3C7' },
  { id: 'pearl-platinum', label: 'Pearl Platinum', swatch: '#E2E8F0' },
  { id: 'emerald-jade', label: 'Emerald Jade', swatch: '#34D399' },
  { id: 'pure-white', label: 'Pure White', swatch: '#FFFFFF' },
  { id: 'custom', label: 'Custom Color', swatch: '#A855F7' },
];

export const DEFAULT_THUMBNAIL_CONFIG: ThumbnailConfig = {
  preset: 'nufais-gold',
  layoutMode: 'reciter-focus',
  aspectRatio: '16:9',
  width: 1280,
  height: 720,

  // Background
  bgType: 'gradient',
  bgSceneStyle: 'mosque-bokeh',
  bgPresetUrl: 'https://images.unsplash.com/photo-1542816417-0983c9c9ad53?q=80&w=1920&auto=format&fit=crop',
  bgCustomUrl: undefined,
  bgCapturedDataUrl: undefined,
  bgGradientFrom: '#0b0907',
  bgGradientTo: '#1c150c',
  bgGradientAngle: 135,
  bgOverlayOpacity: 0.24,
  bgOverlayColor: '#050403',
  bgBlur: 0,
  bgVignette: true,

  // Scripture & Calligraphy Centerpiece
  showSurahCalligraphy: true,
  surahCalligraphyScale: 1.15,
  surahCalligraphyColor: '#F59E0B',
  surahCalligraphyGlow: true,
  calligraphyMedallion: false,

  showArabicSurahName: true,
  arabicSurahNameSize: 34,
  arabicSurahNameColor: '#FFFFFF',

  showEnglishSurahName: true,
  englishSurahNameText: undefined,
  englishSurahNameSize: 48,
  englishSurahNameColor: '#FFFFFF',
  goldGradientText: true,

  showEnglishMeaning: true,
  englishMeaningText: undefined,

  // Ayah Range Badge
  showAyahRangeBadge: true,
  ayahRangeBadgeText: undefined,

  // Banner
  showHookTitle: false,
  hookTitleText: 'HEART SOOTHING RECITATION',
  hookTitleSubtitle: 'Listen With Presence of Heart',
  hookTitleFontSize: 24,
  hookTitleColor: '#FDE68A',
  hookTitleBgStyle: 'glass-card',
  hookTitleBgColor: 'rgba(12, 17, 29, 0.75)',
  hookTitleStroke: true,
  hookTitleStrokeColor: 'rgba(245, 158, 11, 0.35)',
  hookTitleStrokeWidth: 1.5,
  hookTitleGlow: true,

  // Reciter & Attribution Badges
  showReciterBadge: true,
  reciterNameText: undefined,
  showReciterStyle: true,
  reciterStyleText: undefined,
  showTranslationBadge: true,
  translationBadgeText: undefined,

  // Reciter Portrait Feature
  showReciterPortrait: true,
  reciterPortraitSource: 'auto',
  reciterPortraitCustomUrl: undefined,
  reciterPortraitPosition: 'right',
  reciterPortraitFrameStyle: 'feathered-bleed',
  reciterPortraitFeatherWidth: 0.42,
  reciterPortraitScale: 1.08,
  reciterPortraitOffsetX: 0,
  reciterPortraitOffsetY: 0,
  reciterPortraitFlip: false,
  reciterPortraitBottomFade: true,
  reciterPortraitShadow: true,
  reciterPortraitGlow: true,
  directionalShadowRamp: true,
  directionalShadowOpacity: 0.92,
  directionalShadowWidth: 0.62,

  // Language & Title Typography Settings
  titleLanguageMode: 'bengali',
  bengaliSurahPrefix: 'সূরা: ',
  bengaliSurahTitleText: undefined,
  bengaliReciterNameText: undefined,
  arabicCustomTitleText: undefined,
  arabicReciterNameText: undefined,
  showMicIcon: true,
  titleMetallicGold: true,
  titleFontSizeMultiplier: 1.0,
  titleMaterialFinish: 'liquid-gold',
  titleFontFamily: 'Hind Siliguri',
  arabicFontFamily: 'Amiri',
  titleLetterSpacing: 0,

  // Direct Manipulation & Custom Overlay Layers
  layerTransforms: {},
  customLayers: [],

  // Featured Sacred Ayah Quote Layer
  showAyahQuote: false,
  ayahQuoteIndex: 0,
  ayahQuoteArabicText: undefined,
  ayahQuoteTranslationText: undefined,
  ayahQuoteShowTranslation: true,
  ayahQuoteFontFamily: 'Amiri',
  ayahQuoteFontSize: 28,
  ayahQuoteStyle: 'glass-plaque',

  // Channel Logo Watermark Layer
  showChannelLogo: false,
  channelLogoPosition: 'top-left',
  channelLogoSize: 54,
  channelLogoOpacity: 0.92,
  channelLogoGoldRing: true,
  channelLogoShowHandle: true,

  // Background Color Grading & Atmosphere
  bgColorGrade: 'natural',
  bgExposure: 1.0,
  bgContrast: 1.0,
  bgSaturation: 1.0,
  bgFilmGrain: 0.02,
  geometricLatticeOpacity: 0.04,
  mushafBorderStyle: 'none',

  // Portrait Lighting Harmony
  reciterPortraitExposure: 1.0,
  reciterPortraitContrast: 1.0,
  reciterPortraitSaturation: 1.0,
  reciterPortraitWarmth: 0.18,
  reciterPortraitRimColor: '#F59E0B',

  // Clickable Eye-Catching Badges / Ribbons
  activeBadge: 'none',
  badgeCustomText: undefined,
  badgePosition: 'top-left',

  // Islamic Decorative Overlays (Clean default to avoid clutter)
  showIslamicArchFrame: false,
  showArabesqueCorners: false,
  showGoldenSparks: false,
  showSunRays: false,
  accentThemeColor: '#F59E0B',

  // Safe Zone Guide & Helpers (Live preview only, not in export)
  showYouTubeSafeZone: false,
  showRuleOfThirds: false,
};

/**
 * Extracts a reusable channel thumbnail styling template by stripping project/Surah-specific
 * text overrides and captured frame data URLs while keeping visual style, fonts, grading, and overlays.
 */
export function extractReusableTemplateConfig(config: ThumbnailConfig): Partial<ThumbnailConfig> {
  const {
    bengaliSurahTitleText: _bnTitle,
    englishSurahNameText: _enTitle,
    englishMeaningText: _enMeaning,
    arabicCustomTitleText: _arTitle,
    ayahRangeBadgeText: _ayahRange,
    bgCapturedDataUrl: _capturedBg,
    ayahQuoteArabicText: _quoteAr,
    ayahQuoteTranslationText: _quoteTr,
    ayahQuoteIndex: _quoteIdx,
    ...rest
  } = config;

  const cloned: Partial<ThumbnailConfig> = {
    ...rest,
    bgType: config.bgType === 'captured-frame' ? 'preset' : config.bgType,
    customLayers: Array.isArray(config.customLayers)
      ? config.customLayers.map((l) => ({ ...l }))
      : [],
    layerTransforms: config.layerTransforms
      ? Object.fromEntries(
          Object.entries(config.layerTransforms).map(([k, v]) => [k, { ...v }])
        )
      : {},
  };

  return cloned;
}
