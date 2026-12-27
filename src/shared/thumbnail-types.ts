import { ColorGradePresetId } from './types';

export type TextMaterialFinish =
  | 'liquid-gold'
  | 'champagne-ivory'
  | 'pearl-platinum'
  | 'emerald-jade'
  | 'pure-white'
  | 'custom';

export type TextFillMode = 'solid' | 'gradient' | 'metallic';

export type TextBevelProfile =
  | 'none'
  | 'chisel-hard'
  | 'smooth-round'
  | 'framed-bevel'
  | 'pillow-soft'
  | 'engraved-recess';

export type TextSurfaceTexture =
  | 'smooth'
  | 'brushed-horizontal'
  | 'hammered-foil'
  | 'marble-vein'
  | 'crystal-facet';

export type TextMaterialShader =
  | 'pbr-metal'
  | 'pbr-crystal'
  | 'framed-inlay'
  | 'classic-gradient';

export type TextInlayKind = 'obsidian' | 'carrara-marble' | 'brushed-silver';

export type TextMetallicKind =
  | 'liquid-gold'
  | 'specular-gold'
  | 'mirror-chrome'
  | 'rose-gold'
  | 'burnished-copper'
  | 'emerald-foil'
  | 'sapphire-foil'
  | 'gunmetal-steel';

export interface TextGradientStop {
  offset: number; // 0..1
  color: string;
}

export interface TextGradientSpec {
  kind: 'linear' | 'radial';
  angle: number; // 0..360 deg (90 = vertical top-to-bottom)
  stops: TextGradientStop[];
}

export type TextStyleCategory = 'metallic' | 'gradient' | 'editorial' | 'decorative';

export type TextStylePresetId =
  | 'liquid-gold-24k'
  | 'specular-chrome'
  | 'metallic-amber-reflection'
  | 'rose-gold-foil'
  | 'emerald-jade-foil'
  | 'royal-sapphire-foil'
  | 'burnished-copper'
  | 'gunmetal-steel'
  | '3d-extruded-gold'
  | 'double-rim-outline'
  | 'luminous-noor-glow'
  | 'embossed-parchment'
  | 'split-horizon-gold'
  | 'sunset-amber-gradient'
  | 'celestial-aurora-gradient'
  | 'hard-cinematic-shadow'
  | 'satin-ivory'
  | 'hollow-metallic-outline'
  | 'obsidian-gold-bevel'
  | 'carrara-marble-gold'
  | 'ruby-crystal-gem'
  | 'custom-style';

export interface TextStyleConfig {
  presetId: TextStylePresetId;
  fillMode: TextFillMode;
  solidColor?: string;
  gradient?: TextGradientSpec;
  metallicKind?: TextMetallicKind;
  materialShader?: TextMaterialShader;
  bevelProfile?: TextBevelProfile;
  bevelDepth?: number;         // 0..1
  bevelWidth?: number;         // 0.03..0.15 relative to fontSize
  surfaceTexture?: TextSurfaceTexture;
  inlayKind?: TextInlayKind;
  specularGlints?: number;     // 0..1 optical 4-point glints on peak bevels
  studioContrast?: number;     // 0.5..1.8 HDR studio horizon contrast
  extrudeMetallic?: boolean;   // shaded metallic side walls vs flat color
  reflectionIntensity: number; // 0..1 specular shine band
  reflectionAngle: number;     // -60..60 deg
  bevelHighlight: number;      // 0..1 inner top rim highlight + bottom shade
  strokeEnabled: boolean;
  strokeColor: string;
  strokeWidth: number;         // normalized scale (0..12)
  outerRimEnabled?: boolean;
  outerRimColor?: string;
  outerRimWidth?: number;      // extra outer border width 0..8
  extrudeDepth: number;        // 0..16 layered 3D extrusion
  extrudeColor: string;
  extrudeAngle?: number;       // degrees (default 115)
  shadowEnabled: boolean;
  shadowColor: string;
  shadowBlur: number;          // 0..40
  shadowOffsetX?: number;
  shadowOffsetY?: number;
  glowEnabled: boolean;
  glowColor: string;
  glowBlur: number;            // 0..40
  hollowFill?: boolean;        // transparent/tinted interior with bold border
}

export interface TextGradientPresetOption {
  id: string;
  name: string;
  swatch: string;
  gradient: TextGradientSpec;
}

export interface TextStylePresetOption {
  id: TextStylePresetId;
  name: string;
  category: TextStyleCategory;
  description: string;
  swatchCss: string;
  style: TextStyleConfig;
}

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
  textStyle?: TextStyleConfig;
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

export type GlassEffectStyle =
  | 'none'
  | 'liquid-glass'
  | 'frosted-glass'
  | 'deep-glass'
  | 'grainy-glass'
  | 'tinted-glass';

export interface GlassEffectOption {
  id: GlassEffectStyle;
  label: string;
  subtitle: string;
  description: string;
  defaultBlur: number;
  defaultOpacity: number;
  defaultBorderOpacity: number;
  defaultGrain: number;
  swatchGradient: string;
}

export const GLASS_EFFECT_OPTIONS: GlassEffectOption[] = [
  {
    id: 'liquid-glass',
    label: 'Liquid Glass',
    subtitle: 'Refractive Specular',
    description: 'High-clarity optical lens blur with bright caustic top rim, chromatic sheen, and vivid backdrop saturation.',
    defaultBlur: 20,
    defaultOpacity: 0.16,
    defaultBorderOpacity: 0.72,
    defaultGrain: 0.04,
    swatchGradient: 'linear-gradient(135deg, rgba(255,255,255,0.42) 0%, rgba(148,163,184,0.12) 55%, rgba(255,255,255,0.28) 100%)',
  },
  {
    id: 'frosted-glass',
    label: 'Classic Frosted Glass',
    subtitle: 'Satin Diffused Blur',
    description: 'Balanced studio frost with soft milky translucency, even light diffusion, and crisp 1px satin hairline border.',
    defaultBlur: 22,
    defaultOpacity: 0.34,
    defaultBorderOpacity: 0.45,
    defaultGrain: 0.08,
    swatchGradient: 'linear-gradient(135deg, rgba(241,245,249,0.32) 0%, rgba(15,23,42,0.45) 100%)',
  },
  {
    id: 'deep-glass',
    label: 'Deep Glass 2.0',
    subtitle: 'Glassmorphism 2.0',
    description: 'Multi-layered obsidian smoke depth with heavy blur, crisp top specular highlight edge, and elevated drop shadow.',
    defaultBlur: 28,
    defaultOpacity: 0.56,
    defaultBorderOpacity: 0.55,
    defaultGrain: 0.06,
    swatchGradient: 'linear-gradient(180deg, rgba(30,41,59,0.72) 0%, rgba(2,6,23,0.90) 100%)',
  },
  {
    id: 'grainy-glass',
    label: 'Textured / Grainy Glass',
    subtitle: 'Sandblasted Matte',
    description: 'Tactile frosted glass infused with fine micro-noise grain and subtle fluted light refraction for editorial warmth.',
    defaultBlur: 18,
    defaultOpacity: 0.38,
    defaultBorderOpacity: 0.42,
    defaultGrain: 0.55,
    swatchGradient: 'linear-gradient(135deg, rgba(226,232,240,0.24) 0%, rgba(30,41,59,0.68) 100%)',
  },
  {
    id: 'tinted-glass',
    label: 'Tinted / Colored Glass',
    subtitle: 'Chromatic Accent',
    description: 'Rich accent-colored translucent glass with saturated backdrop bleed, inner glow, and luminous tinted border.',
    defaultBlur: 22,
    defaultOpacity: 0.42,
    defaultBorderOpacity: 0.65,
    defaultGrain: 0.06,
    swatchGradient: 'linear-gradient(135deg, rgba(16,185,129,0.42) 0%, rgba(6,78,59,0.72) 100%)',
  },
  {
    id: 'none',
    label: 'Solid / Flat',
    subtitle: 'No Backdrop Blur',
    description: 'Classic clean opaque/translucent dark backing without backdrop blur.',
    defaultBlur: 0,
    defaultOpacity: 0.80,
    defaultBorderOpacity: 0.35,
    defaultGrain: 0,
    swatchGradient: 'linear-gradient(135deg, #0f172a 0%, #020617 100%)',
  },
];

export type ThumbnailSceneStyle =
  | 'mosque-bokeh'
  | 'mihrab-light'
  | 'emerald-courtyard'
  | 'emerald-waterfall'
  | 'starlit-horizon'
  | 'obsidian-studio'
  | 'mushaf-parchment'
  | 'aurora-mesh';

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
    id: 'emerald-waterfall',
    label: 'Emerald Waterfall',
    description: 'Lush teal-emerald waterfall mist, canyon light & forest depth',
    swatch: '#06B6D4',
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
  {
    id: 'aurora-mesh',
    label: 'Aurora Mesh',
    description: 'Modern web multi-orb luminous gradient mesh ideal for Glass Blur',
    swatch: '#8B5CF6',
  },
];

export type ThumbnailLayoutMode =
  | 'scenic-hero'         // Scenic Nature Hero: centered Arabic crest + massive display title + spaced subtitle + channel footer
  | 'glass-hero-card'     // Modern Web Floating Glass Hero Card over scenic/aurora backdrop
  | 'bento-grid-hero'     // Modern SaaS Bento Grid Hero: main glass hero tile + stacked portrait/quote/spec tiles
  | 'split-glass-hero'    // Asymmetric Web Split Hero: architectural glass sidebar + open visual showcase
  | 'spotlight-aurora'    // Modern Aurora Spotlight Hero: radial bloom + monumental display + glass dock
  | 'reciter-focus'       // Dedicated reciter portrait + bold clear typography
  | 'split-screen'        // Balanced split layout: calligraphy medallion left, stacked typography right
  | 'centerpiece'         // Symmetrical grand royal layout: central floating medallion + monumental title
  | 'cinematic-hero'      // Cinematic widescreen with deep vignette & refined editorial typography
  | 'high-impact-focus';  // High-contrast stacked typography with gold pillar engineered for small mobile feed legibility

export type ThumbnailPresetId =
  | 'nafee-emerald-waterfall'
  | 'nafee-misty-river'
  | 'liquid-glass-sanctuary'
  | 'bento-studio-pro'
  | 'aurora-spotlight-noir'
  | 'obsidian-gold-split'
  | 'fluted-marble-editorial'
  | 'high-impact-gold-pillar'
  | 'rose-gold-serenity'
  | 'royal-sapphire-crystal'
  | 'square-community-mushaf'
  | 'chrome-minimal-shorts'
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
  | 'imam-recitation'
  // Islamic Practice & Occasion Badges
  | 'friday-kahf'
  | 'before-sleep'
  | 'morning-recitation'
  | 'evening-recitation'
  | 'after-salah'
  | 'ruqyah-protection'
  | 'daily-sunnah'
  | 'ramadan-special';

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
  /** Optional rich PBR TextStyleConfig applied directly instead of legacy material finish mapping */
  titleTextStyle?: TextStyleConfig;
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
  titleTextAlign?: 'auto' | 'left' | 'center' | 'right';
  titleVerticalAlign?: 'top' | 'center' | 'bottom';
  titleLanguageMode?: 'bengali' | 'english' | 'arabic' | 'calligraphy-english' | 'bilingual';
  showHookTitle?: boolean;
  hookTitleBgStyle?: ThumbnailConfig['hookTitleBgStyle'];
  showAyahQuote?: boolean;
  ayahQuoteStyle?: 'clean-divider' | 'glass-plaque' | 'mushaf-ribbon';
  ayahQuoteShowTranslation?: boolean;
  showChannelLogo?: boolean;
  channelLogoPosition?: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-center';
  activeBadge?: ThumbnailBadgeId;
  directionalShadowRamp?: boolean;
  directionalShadowOpacity?: number;
  directionalShadowWidth?: number;
  recommendedAspectRatio?: '16:9' | '9:16' | '1:1';
  // Glass Blur & Corner Watermark Extensions
  glassStyle?: GlassEffectStyle;
  glassBlur?: number;
  glassOpacity?: number;
  glassTintColor?: string;
  glassBorderOpacity?: number;
  glassCornerRadius?: number;
  glassGrainIntensity?: number;
  glassHeroFrame?: boolean;
  showCornerCalligraphyWatermark?: boolean;
  cornerWatermarkOpacity?: number;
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
  surahCalligraphyMode?: 'ligature' | 'custom-text' | 'svg-ornament';
  surahCalligraphySurahNumber?: number; // 1..114 override; undefined = follow video editor Surah
  surahCalligraphyCustomText?: string;  // custom Arabic calligraphy text when mode === 'custom-text'
  surahCalligraphySvgId?: CalligraphySvgId; // SVG ornament when mode === 'svg-ornament'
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
  reciterFontSizeScale?: number; // 0.7 to 1.5 (default 1.0)
  reciterTextColor?: string;     // default #F8FAFC
  showOrnamentalDivider?: boolean; // Show/hide accent divider bar
  subtitleColor?: string;        // Color for meaning / subtitle line

  // Video Editor Live Sync
  autoSyncWithVideo?: boolean;   // Keep Surah, Ayah range & active custom reciter synced when video changes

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
  titleTextStyle?: TextStyleConfig;
  calligraphyInheritTitleStyle?: boolean;
  calligraphyTextStyle?: TextStyleConfig;
  bilingualDualHero?: boolean;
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
  channelLogoPosition?: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-center';
  channelLogoSize?: number;
  channelLogoOpacity?: number;
  channelLogoGoldRing?: boolean;
  channelLogoShowHandle?: boolean;

  // Modern Glass Blur System (Backdrop Blur + Refraction / Grain / Tint)
  glassStyle?: GlassEffectStyle;
  glassBlur?: number;           // 0..44 px
  glassOpacity?: number;        // 0.05..0.85
  glassTintColor?: string;      // hex color for Tinted Glass & rim accents
  glassBorderOpacity?: number;  // 0..1
  glassCornerRadius?: number;   // 6..40 px
  glassGrainIntensity?: number; // 0..1 (for Textured / Grainy Glass)
  glassHeroFrame?: boolean;     // Wrap hero typography stack inside a glass panel

  // Corner Calligraphic Watermark Flourishes (Scenic Hero style)
  showCornerCalligraphyWatermark?: boolean;
  cornerWatermarkOpacity?: number;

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
  titleTextAlign?: 'auto' | 'left' | 'center' | 'right';
  titleVerticalAlign?: 'top' | 'center' | 'bottom';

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
    reciterPortraitPosition: 'right',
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

  // =========================================================================
  // SCENIC NATURE & MODERN WEB HERO PRESETS
  // =========================================================================
  {
    id: 'nafee-emerald-waterfall',
    category: 'editorial',
    name: 'Emerald Waterfall Hero',
    subtitle: 'Scenic Nature • Bold Display & Bottom Footer',
    description:
      'Lush emerald waterfall photography with subtle corner calligraphic flourishes, luminous Arabic Surah crest, towering condensed display title, and centered channel dock.',
    tags: ['Scenic Hero', 'Waterfall', 'Liquid Glass'],
    previewPalette: {
      bgStart: '#031e21',
      bgEnd: '#09383c',
      accent: '#2DD4BF',
      titleColor: '#F8FAFC',
      surface: '#062c30',
    },
    layoutMode: 'scenic-hero',
    accentColor: '#2DD4BF',
    secondaryColor: '#F8FAFC',
    badgeText: 'HEART SOOTHING RECITATION',
    badgeDotColor: '#2DD4BF',
    hookTitle: 'HEART SOOTHING RECITATION',
    hookSubtitle: 'Peaceful & Soulful Tilawat',
    bgType: 'preset',
    bgSceneStyle: 'emerald-waterfall',
    bgPresetUrl: 'https://images.unsplash.com/photo-1432405972618-c60b0225b8f9?q=80&w=1920&auto=format&fit=crop',
    bgGradientFrom: '#031e21',
    bgGradientTo: '#09383c',
    bgGradientAngle: 155,
    bgOverlayOpacity: 0.30,
    bgOverlayColor: '#021518',
    bgBlur: 0,
    bgColorGrade: 'fajr-mist',
    bgFilmGrain: 0.02,
    geometricLatticeOpacity: 0,
    mushafBorderStyle: 'none',
    showArchFrame: false,
    showArabesqueCorners: false,
    showSunRays: false,
    showGoldenSparks: false,
    goldGradientText: false,
    titleMaterialFinish: 'pearl-platinum',
    titleFontFamily: 'Oswald',
    arabicFontFamily: 'Amiri',
    titleFontSizeMultiplier: 1.12,
    showSurahCalligraphy: true,
    calligraphyMedallion: false,
    showReciterPortrait: false,
    titleLanguageMode: 'calligraphy-english',
    showHookTitle: true,
    hookTitleBgStyle: 'none',
    showChannelLogo: true,
    channelLogoPosition: 'bottom-center',
    activeBadge: 'none',
    directionalShadowRamp: false,
    glassStyle: 'liquid-glass',
    glassBlur: 20,
    glassOpacity: 0.16,
    glassTintColor: '#14B8A6',
    glassBorderOpacity: 0.65,
    glassCornerRadius: 20,
    glassGrainIntensity: 0.05,
    glassHeroFrame: false,
    showCornerCalligraphyWatermark: true,
    cornerWatermarkOpacity: 0.14,
  },
  {
    id: 'nafee-misty-river',
    category: 'editorial',
    name: 'Misty Cascades Satin',
    subtitle: 'Aerial Cascades • Satin Serif & Mist Glow',
    description:
      'Sweeping aerial river cascades with crisp Arabic ligature crest, satin silver-white display lettering, refined serif subtitle, and ambient center mist.',
    tags: ['Scenic Hero', 'Satin Display', 'Frosted Glass'],
    previewPalette: {
      bgStart: '#062629',
      bgEnd: '#0e4144',
      accent: '#38BDF8',
      titleColor: '#FFFFFF',
      surface: '#0a3337',
    },
    layoutMode: 'scenic-hero',
    accentColor: '#38BDF8',
    secondaryColor: '#E2E8F0',
    badgeText: 'MOST HEART TOUCHING',
    badgeDotColor: '#38BDF8',
    hookTitle: 'MOST HEART TOUCHING',
    hookSubtitle: 'Pure Serenity & Reflection',
    bgType: 'preset',
    bgSceneStyle: 'emerald-waterfall',
    bgPresetUrl: 'https://images.unsplash.com/photo-1501785888041-af3ef285b470?q=80&w=1920&auto=format&fit=crop',
    bgGradientFrom: '#062629',
    bgGradientTo: '#0e4144',
    bgGradientAngle: 150,
    bgOverlayOpacity: 0.28,
    bgOverlayColor: '#03181a',
    bgBlur: 0,
    bgColorGrade: 'natural',
    bgFilmGrain: 0.01,
    geometricLatticeOpacity: 0,
    mushafBorderStyle: 'none',
    showArchFrame: false,
    showArabesqueCorners: false,
    showSunRays: false,
    showGoldenSparks: false,
    goldGradientText: false,
    titleMaterialFinish: 'pearl-platinum',
    titleFontFamily: 'Barlow Condensed',
    arabicFontFamily: 'Amiri',
    titleFontSizeMultiplier: 1.12,
    showSurahCalligraphy: true,
    calligraphyMedallion: false,
    showReciterPortrait: false,
    titleLanguageMode: 'calligraphy-english',
    showHookTitle: true,
    hookTitleBgStyle: 'minimal-line',
    showChannelLogo: true,
    channelLogoPosition: 'bottom-center',
    activeBadge: 'none',
    directionalShadowRamp: false,
    glassStyle: 'frosted-glass',
    glassBlur: 22,
    glassOpacity: 0.30,
    glassTintColor: '#0EA5E9',
    glassBorderOpacity: 0.50,
    glassCornerRadius: 22,
    glassGrainIntensity: 0.08,
    glassHeroFrame: false,
    showCornerCalligraphyWatermark: false,
  },
  {
    id: 'liquid-glass-sanctuary',
    category: 'editorial',
    name: 'Liquid Glass Sanctuary',
    subtitle: 'Floating Glass Hero Card • Aurora Mesh',
    description:
      'Modern web Liquid Glass hero panel floating over a luminous aurora mesh backdrop with refractive caustic edges, 24K gold title, and crisp typography.',
    tags: ['Liquid Glass', 'Glass Hero', 'Modern Web'],
    previewPalette: {
      bgStart: '#070b18',
      bgEnd: '#1a1130',
      accent: '#F59E0B',
      titleColor: '#FEF3C7',
      surface: '#111827',
    },
    layoutMode: 'glass-hero-card',
    accentColor: '#F59E0B',
    secondaryColor: '#FDE68A',
    badgeText: 'FULL SURAH • 4K UHD',
    badgeDotColor: '#F59E0B',
    hookTitle: 'HEART SOOTHING RECITATION',
    hookSubtitle: 'Immersive Spiritual Sanctuary',
    bgType: 'gradient',
    bgSceneStyle: 'aurora-mesh',
    bgPresetUrl: 'https://images.unsplash.com/photo-1506703719100-a0f3a48c0f86?q=80&w=1920&auto=format&fit=crop',
    bgGradientFrom: '#070b18',
    bgGradientTo: '#1a1130',
    bgGradientAngle: 135,
    bgOverlayOpacity: 0.16,
    bgOverlayColor: '#04060d',
    bgBlur: 0,
    bgColorGrade: 'natural',
    bgFilmGrain: 0.02,
    geometricLatticeOpacity: 0.04,
    mushafBorderStyle: 'none',
    showArchFrame: false,
    showArabesqueCorners: false,
    showSunRays: false,
    showGoldenSparks: true,
    goldGradientText: true,
    titleMaterialFinish: 'liquid-gold',
    titleFontFamily: 'Cinzel',
    arabicFontFamily: 'Amiri',
    titleFontSizeMultiplier: 1.0,
    showSurahCalligraphy: true,
    calligraphyMedallion: false,
    showReciterPortrait: false,
    titleLanguageMode: 'calligraphy-english',
    showHookTitle: true,
    hookTitleBgStyle: 'glass-card',
    showChannelLogo: true,
    channelLogoPosition: 'top-left',
    activeBadge: '4k-uhd',
    directionalShadowRamp: false,
    glassStyle: 'liquid-glass',
    glassBlur: 24,
    glassOpacity: 0.18,
    glassTintColor: '#F59E0B',
    glassBorderOpacity: 0.75,
    glassCornerRadius: 26,
    glassGrainIntensity: 0.04,
    glassHeroFrame: true,
  },
  {
    id: 'bento-studio-pro',
    category: 'reciter',
    name: 'Bento Grid Studio',
    subtitle: 'Deep Glass 2.0 • Modular Bento Tiles',
    description:
      'Linear/Vercel-inspired Bento Grid hero combining a main Deep Glass 2.0 Surah card with stacked Reciter Portrait and Featured Ayah Quote glass tiles.',
    tags: ['Bento Grid', 'Deep Glass 2.0', 'Reciter'],
    previewPalette: {
      bgStart: '#060a14',
      bgEnd: '#101d33',
      accent: '#38BDF8',
      titleColor: '#F8FAFC',
      surface: '#0c1424',
    },
    layoutMode: 'bento-grid-hero',
    accentColor: '#38BDF8',
    secondaryColor: '#BAE6FD',
    badgeText: 'TADABBUR & REFLECTION',
    badgeDotColor: '#38BDF8',
    hookTitle: 'LISTEN WITH PRESENCE OF HEART',
    hookSubtitle: 'Clean Studio Recitation',
    bgType: 'gradient',
    bgSceneStyle: 'starlit-horizon',
    bgPresetUrl: 'https://images.unsplash.com/photo-1518837695005-2083093ee35b?q=80&w=1920&auto=format&fit=crop',
    bgGradientFrom: '#060a14',
    bgGradientTo: '#101d33',
    bgGradientAngle: 140,
    bgOverlayOpacity: 0.18,
    bgOverlayColor: '#03060c',
    bgBlur: 0,
    bgColorGrade: 'midnight-tahajjud',
    bgFilmGrain: 0.02,
    geometricLatticeOpacity: 0.03,
    mushafBorderStyle: 'none',
    showArchFrame: false,
    showArabesqueCorners: false,
    showSunRays: false,
    showGoldenSparks: false,
    goldGradientText: false,
    titleMaterialFinish: 'pearl-platinum',
    titleFontFamily: 'Inter',
    arabicFontFamily: 'Amiri',
    titleFontSizeMultiplier: 0.98,
    showSurahCalligraphy: true,
    calligraphyMedallion: false,
    showReciterPortrait: true,
    reciterPortraitPosition: 'right',
    reciterPortraitFrameStyle: 'card-glow',
    reciterPortraitFeatherWidth: 0.32,
    reciterPortraitScale: 1.05,
    reciterPortraitGlow: true,
    reciterPortraitWarmth: -0.05,
    reciterPortraitRimColor: '#38BDF8',
    titleLanguageMode: 'calligraphy-english',
    showHookTitle: true,
    hookTitleBgStyle: 'glass-card',
    showAyahQuote: true,
    ayahQuoteStyle: 'glass-plaque',
    ayahQuoteShowTranslation: true,
    showChannelLogo: true,
    channelLogoPosition: 'top-left',
    activeBadge: 'must-listen',
    directionalShadowRamp: false,
    glassStyle: 'deep-glass',
    glassBlur: 28,
    glassOpacity: 0.52,
    glassTintColor: '#38BDF8',
    glassBorderOpacity: 0.58,
    glassCornerRadius: 20,
    glassGrainIntensity: 0.06,
    glassHeroFrame: true,
  },
  {
    id: 'aurora-spotlight-noir',
    category: 'editorial',
    name: 'Aurora Spotlight Glass',
    subtitle: 'Spotlight Hero • Tinted Grainy Glass',
    description:
      'Dark Raycast-inspired aurora spotlight with emerald-tinted grainy glass dock, monumental serif typography, and subtle geometric texture.',
    tags: ['Aurora Hero', 'Tinted Glass', 'Grainy'],
    previewPalette: {
      bgStart: '#030d0b',
      bgEnd: '#09241f',
      accent: '#10B981',
      titleColor: '#ECFDF5',
      surface: '#061915',
    },
    layoutMode: 'spotlight-aurora',
    accentColor: '#10B981',
    secondaryColor: '#A7F3D0',
    badgeText: 'NOBLE QURAN • 4K',
    badgeDotColor: '#10B981',
    hookTitle: 'TRANQUIL QURAN RECITATION',
    hookSubtitle: 'Peace of the Soul & Mind',
    bgType: 'gradient',
    bgSceneStyle: 'aurora-mesh',
    bgPresetUrl: 'https://images.unsplash.com/photo-1448375240586-882707db888b?q=80&w=1920&auto=format&fit=crop',
    bgGradientFrom: '#030d0b',
    bgGradientTo: '#09241f',
    bgGradientAngle: 145,
    bgOverlayOpacity: 0.16,
    bgOverlayColor: '#020907',
    bgBlur: 0,
    bgColorGrade: 'fajr-mist',
    bgFilmGrain: 0.03,
    geometricLatticeOpacity: 0.05,
    mushafBorderStyle: 'none',
    showArchFrame: false,
    showArabesqueCorners: false,
    showSunRays: true,
    showGoldenSparks: false,
    goldGradientText: false,
    titleMaterialFinish: 'emerald-jade',
    titleFontFamily: 'Playfair Display',
    arabicFontFamily: 'Amiri',
    titleFontSizeMultiplier: 1.04,
    showSurahCalligraphy: true,
    calligraphyMedallion: false,
    showReciterPortrait: false,
    titleLanguageMode: 'calligraphy-english',
    showHookTitle: true,
    hookTitleBgStyle: 'glass-card',
    showAyahQuote: false,
    showChannelLogo: true,
    channelLogoPosition: 'bottom-center',
    activeBadge: 'full-surah',
    directionalShadowRamp: false,
    glassStyle: 'tinted-glass',
    glassBlur: 22,
    glassOpacity: 0.40,
    glassTintColor: '#10B981',
    glassBorderOpacity: 0.65,
    glassCornerRadius: 20,
    glassGrainIntensity: 0.36,
    glassHeroFrame: false,
  },
  {
    id: 'obsidian-gold-split',
    category: 'reciter',
    name: 'Obsidian & Gold Split',
    subtitle: 'Split Glass Sidebar • Beveled Obsidian PBR',
    description:
      'Architectural split-glass hero pairing a deep frosted sidebar with piano-black obsidian inlay text framed in 24K gold and a full-bleed reciter portrait.',
    tags: ['Split Glass', 'Obsidian Gold', 'Reciter'],
    previewPalette: {
      bgStart: '#070709',
      bgEnd: '#1c150c',
      accent: '#F59E0B',
      titleColor: '#FDE68A',
      surface: '#0b0c10',
    },
    layoutMode: 'split-glass-hero',
    accentColor: '#F59E0B',
    secondaryColor: '#FDE68A',
    badgeText: 'FULL SURAH • 4K UHD',
    badgeDotColor: '#F59E0B',
    hookTitle: 'SERENE NIGHT RECITATION',
    hookSubtitle: 'Pure Focus & Tranquility',
    bgType: 'gradient',
    bgSceneStyle: 'obsidian-studio',
    bgPresetUrl: 'https://images.unsplash.com/photo-1506703719100-a0f3a48c0f86?q=80&w=1920&auto=format&fit=crop',
    bgGradientFrom: '#070709',
    bgGradientTo: '#1c150c',
    bgGradientAngle: 135,
    bgOverlayOpacity: 0.2,
    bgOverlayColor: '#050507',
    bgBlur: 0,
    bgColorGrade: 'madinah-gold',
    bgFilmGrain: 0.02,
    geometricLatticeOpacity: 0.04,
    mushafBorderStyle: 'none',
    showArchFrame: false,
    showArabesqueCorners: false,
    showSunRays: true,
    showGoldenSparks: false,
    goldGradientText: true,
    titleMaterialFinish: 'liquid-gold',
    titleTextStyle: {
      presetId: 'obsidian-gold-bevel',
      fillMode: 'metallic',
      metallicKind: 'specular-gold',
      materialShader: 'framed-inlay',
      inlayKind: 'obsidian',
      bevelProfile: 'framed-bevel',
      bevelDepth: 0.95,
      bevelWidth: 0.11,
      surfaceTexture: 'smooth',
      specularGlints: 0.6,
      studioContrast: 1.5,
      extrudeMetallic: true,
      reflectionIntensity: 0.95,
      reflectionAngle: -16,
      bevelHighlight: 0.88,
      strokeEnabled: true,
      strokeColor: 'rgba(20, 10, 2, 0.65)',
      strokeWidth: 1.0,
      extrudeDepth: 5,
      extrudeColor: '#451A03',
      extrudeAngle: 115,
      shadowEnabled: true,
      shadowColor: 'rgba(0, 0, 0, 0.92)',
      shadowBlur: 20,
      shadowOffsetX: 0,
      shadowOffsetY: 6,
      glowEnabled: false,
      glowColor: '#F59E0B',
      glowBlur: 0,
    },
    titleFontFamily: 'Cinzel',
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
    reciterPortraitWarmth: 0.12,
    reciterPortraitRimColor: '#F59E0B',
    titleLanguageMode: 'calligraphy-english',
    showHookTitle: true,
    hookTitleBgStyle: 'glass-card',
    showAyahQuote: false,
    showChannelLogo: false,
    activeBadge: '4k-uhd',
    directionalShadowRamp: true,
    directionalShadowOpacity: 0.72,
    directionalShadowWidth: 0.56,
    glassStyle: 'deep-glass',
    glassBlur: 24,
    glassOpacity: 0.52,
    glassTintColor: '#F59E0B',
    glassBorderOpacity: 0.62,
    glassCornerRadius: 22,
    glassGrainIntensity: 0.08,
    glassHeroFrame: true,
  },
  {
    id: 'fluted-marble-editorial',
    category: 'mushaf',
    name: 'Fluted Marble Glass',
    subtitle: 'Ribbed Grainy Glass • Carrara Marble & Gold',
    description:
      'Editorial fluted ribbed glass hero card over warm Mihrab light shafts featuring veined Carrara white marble lettering framed in 24K beveled gold.',
    tags: ['Fluted Glass', 'Marble Gold', 'Editorial'],
    previewPalette: {
      bgStart: '#0d0906',
      bgEnd: '#261a10',
      accent: '#EAB308',
      titleColor: '#F8FAFC',
      surface: '#1b140d',
    },
    layoutMode: 'glass-hero-card',
    accentColor: '#EAB308',
    secondaryColor: '#FEF3C7',
    badgeText: 'NOBLE QURAN • 4K',
    badgeDotColor: '#EAB308',
    hookTitle: 'TIMELESS SACRED RECITATION',
    hookSubtitle: 'Carrara Marble & Illuminated Light',
    bgType: 'gradient',
    bgSceneStyle: 'mihrab-light',
    bgPresetUrl: 'https://images.unsplash.com/photo-1506703719100-a0f3a48c0f86?q=80&w=1920&auto=format&fit=crop',
    bgGradientFrom: '#0d0906',
    bgGradientTo: '#261a10',
    bgGradientAngle: 145,
    bgOverlayOpacity: 0.16,
    bgOverlayColor: '#070503',
    bgBlur: 0,
    bgColorGrade: 'madinah-gold',
    bgFilmGrain: 0.03,
    geometricLatticeOpacity: 0.05,
    mushafBorderStyle: 'hairline-gold',
    showArchFrame: false,
    showArabesqueCorners: false,
    showSunRays: true,
    showGoldenSparks: true,
    goldGradientText: true,
    titleMaterialFinish: 'liquid-gold',
    titleTextStyle: {
      presetId: 'carrara-marble-gold',
      fillMode: 'metallic',
      metallicKind: 'specular-gold',
      materialShader: 'framed-inlay',
      inlayKind: 'carrara-marble',
      bevelProfile: 'framed-bevel',
      bevelDepth: 0.92,
      bevelWidth: 0.105,
      surfaceTexture: 'marble-vein',
      specularGlints: 0.45,
      studioContrast: 1.35,
      extrudeMetallic: true,
      reflectionIntensity: 0.9,
      reflectionAngle: -15,
      bevelHighlight: 0.85,
      strokeEnabled: true,
      strokeColor: 'rgba(20, 10, 2, 0.58)',
      strokeWidth: 1.0,
      extrudeDepth: 5,
      extrudeColor: '#451A03',
      extrudeAngle: 115,
      shadowEnabled: true,
      shadowColor: 'rgba(0, 0, 0, 0.90)',
      shadowBlur: 20,
      shadowOffsetX: 0,
      shadowOffsetY: 6,
      glowEnabled: false,
      glowColor: '#F59E0B',
      glowBlur: 0,
    },
    titleFontFamily: 'Cinzel',
    arabicFontFamily: 'Amiri',
    titleFontSizeMultiplier: 1.0,
    showSurahCalligraphy: true,
    calligraphyMedallion: false,
    showReciterPortrait: false,
    titleLanguageMode: 'calligraphy-english',
    showHookTitle: true,
    hookTitleBgStyle: 'glass-card',
    showAyahQuote: false,
    showChannelLogo: false,
    activeBadge: 'full-surah',
    directionalShadowRamp: false,
    glassStyle: 'grainy-glass',
    glassBlur: 20,
    glassOpacity: 0.42,
    glassTintColor: '#EAB308',
    glassBorderOpacity: 0.65,
    glassCornerRadius: 24,
    glassGrainIntensity: 0.42,
    glassHeroFrame: true,
  },
  {
    id: 'high-impact-gold-pillar',
    category: 'bengali',
    name: 'Royal 3D Gold Pillar',
    subtitle: 'High-Impact Focus • 3D Extruded Gold',
    description:
      'Ultra-legible mobile-first composition with a luminous vertical gold pillar, directional shadow ramp, and monumental 3D extruded gold Bengali typography.',
    tags: ['3D Gold', 'High Contrast', 'Bengali'],
    previewPalette: {
      bgStart: '#06080d',
      bgEnd: '#1a1308',
      accent: '#F59E0B',
      titleColor: '#FEF08A',
      surface: '#11100a',
    },
    layoutMode: 'high-impact-focus',
    accentColor: '#F59E0B',
    secondaryColor: '#FDE68A',
    badgeText: 'FULL SURAH • 4K UHD',
    badgeDotColor: '#F59E0B',
    hookTitle: 'মন জুড়ানো পবিত্র তিলাওয়াত',
    hookSubtitle: 'High-Clarity Studio Audio',
    bgType: 'gradient',
    bgSceneStyle: 'mosque-bokeh',
    bgPresetUrl: 'https://images.unsplash.com/photo-1506703719100-a0f3a48c0f86?q=80&w=1920&auto=format&fit=crop',
    bgGradientFrom: '#06080d',
    bgGradientTo: '#1a1308',
    bgGradientAngle: 135,
    bgOverlayOpacity: 0.24,
    bgOverlayColor: '#040302',
    bgBlur: 0,
    bgColorGrade: 'madinah-gold',
    bgFilmGrain: 0.02,
    geometricLatticeOpacity: 0.03,
    mushafBorderStyle: 'none',
    showArchFrame: false,
    showArabesqueCorners: false,
    showSunRays: false,
    showGoldenSparks: true,
    goldGradientText: true,
    titleMaterialFinish: 'liquid-gold',
    titleTextStyle: {
      presetId: '3d-extruded-gold',
      fillMode: 'metallic',
      metallicKind: 'specular-gold',
      materialShader: 'pbr-metal',
      bevelProfile: 'chisel-hard',
      bevelDepth: 0.92,
      bevelWidth: 0.09,
      surfaceTexture: 'smooth',
      specularGlints: 0.7,
      studioContrast: 1.45,
      extrudeMetallic: true,
      reflectionIntensity: 0.95,
      reflectionAngle: -18,
      bevelHighlight: 0.88,
      strokeEnabled: true,
      strokeColor: 'rgba(14, 7, 2, 0.62)',
      strokeWidth: 1.0,
      extrudeDepth: 11,
      extrudeColor: '#5C2D06',
      extrudeAngle: 112,
      shadowEnabled: true,
      shadowColor: 'rgba(0, 0, 0, 0.92)',
      shadowBlur: 22,
      shadowOffsetX: 3,
      shadowOffsetY: 9,
      glowEnabled: false,
      glowColor: '#F59E0B',
      glowBlur: 0,
    },
    titleFontFamily: 'Hind Siliguri',
    arabicFontFamily: 'Amiri',
    titleFontSizeMultiplier: 1.02,
    showSurahCalligraphy: true,
    calligraphyMedallion: false,
    showReciterPortrait: true,
    reciterPortraitPosition: 'right',
    reciterPortraitFrameStyle: 'feathered-bleed',
    reciterPortraitFeatherWidth: 0.4,
    reciterPortraitScale: 1.08,
    reciterPortraitGlow: true,
    reciterPortraitWarmth: 0.14,
    reciterPortraitRimColor: '#F59E0B',
    titleLanguageMode: 'bengali',
    showHookTitle: true,
    hookTitleBgStyle: 'glass-card',
    showChannelLogo: false,
    activeBadge: '4k-uhd',
    directionalShadowRamp: true,
    directionalShadowOpacity: 0.88,
    directionalShadowWidth: 0.62,
    glassStyle: 'deep-glass',
    glassBlur: 20,
    glassOpacity: 0.48,
    glassTintColor: '#F59E0B',
    glassBorderOpacity: 0.55,
    glassCornerRadius: 16,
    glassGrainIntensity: 0.06,
    glassHeroFrame: false,
  },
  {
    id: 'rose-gold-serenity',
    category: 'editorial',
    name: 'Imperial Rose Gold',
    subtitle: 'Tinted Glass Dusk • Sculpted Rose Gold PBR',
    description:
      'Refined dusk aurora composition with corner calligraphy watermark, tinted rose glass dock, and smooth sculpted 18K rose gold lettering.',
    tags: ['Rose Gold', 'Aurora', 'Tinted Glass'],
    previewPalette: {
      bgStart: '#12070c',
      bgEnd: '#28101b',
      accent: '#FB7185',
      titleColor: '#FFE4E6',
      surface: '#1d0c14',
    },
    layoutMode: 'scenic-hero',
    accentColor: '#FB7185',
    secondaryColor: '#FECDD3',
    badgeText: 'HEART SOOTHING',
    badgeDotColor: '#FB7185',
    hookTitle: 'A MOMENT OF PEACE & REFLECTION',
    hookSubtitle: 'Calm Heart & Gentle Recitation',
    bgType: 'gradient',
    bgSceneStyle: 'aurora-mesh',
    bgPresetUrl: 'https://images.unsplash.com/photo-1506703719100-a0f3a48c0f86?q=80&w=1920&auto=format&fit=crop',
    bgGradientFrom: '#12070c',
    bgGradientTo: '#28101b',
    bgGradientAngle: 140,
    bgOverlayOpacity: 0.16,
    bgOverlayColor: '#0c0408',
    bgBlur: 0,
    bgColorGrade: 'natural',
    bgFilmGrain: 0.025,
    geometricLatticeOpacity: 0.04,
    mushafBorderStyle: 'none',
    showArchFrame: false,
    showArabesqueCorners: false,
    showSunRays: true,
    showGoldenSparks: true,
    goldGradientText: true,
    titleMaterialFinish: 'liquid-gold',
    titleTextStyle: {
      presetId: 'rose-gold-foil',
      fillMode: 'metallic',
      metallicKind: 'rose-gold',
      materialShader: 'pbr-metal',
      bevelProfile: 'smooth-round',
      bevelDepth: 0.85,
      bevelWidth: 0.085,
      surfaceTexture: 'smooth',
      specularGlints: 0.5,
      studioContrast: 1.35,
      extrudeMetallic: true,
      reflectionIntensity: 0.9,
      reflectionAngle: -16,
      bevelHighlight: 0.8,
      strokeEnabled: true,
      strokeColor: 'rgba(20, 6, 12, 0.58)',
      strokeWidth: 1.1,
      extrudeDepth: 4,
      extrudeColor: '#4C1022',
      extrudeAngle: 115,
      shadowEnabled: true,
      shadowColor: 'rgba(0, 0, 0, 0.88)',
      shadowBlur: 18,
      shadowOffsetX: 0,
      shadowOffsetY: 5,
      glowEnabled: false,
      glowColor: '#FB7185',
      glowBlur: 0,
    },
    titleFontFamily: 'Playfair Display',
    arabicFontFamily: 'Amiri',
    titleFontSizeMultiplier: 1.04,
    showSurahCalligraphy: true,
    calligraphyMedallion: false,
    showReciterPortrait: false,
    titleLanguageMode: 'calligraphy-english',
    showHookTitle: true,
    hookTitleBgStyle: 'glass-card',
    showChannelLogo: true,
    channelLogoPosition: 'bottom-center',
    activeBadge: 'heart-soothing',
    directionalShadowRamp: false,
    glassStyle: 'tinted-glass',
    glassBlur: 22,
    glassOpacity: 0.36,
    glassTintColor: '#FB7185',
    glassBorderOpacity: 0.65,
    glassCornerRadius: 22,
    glassGrainIntensity: 0.08,
    glassHeroFrame: false,
    showCornerCalligraphyWatermark: true,
    cornerWatermarkOpacity: 0.11,
  },
  {
    id: 'royal-sapphire-crystal',
    category: 'prayer',
    name: 'Sapphire Crystal Night',
    subtitle: 'Liquid Glass • Faceted Sapphire Gem PBR',
    description:
      'Late-night Tahajjud spotlight composition with starlit horizon, faceted royal sapphire crystal lettering, and luminous liquid-glass dock.',
    tags: ['Crystal Gem', 'Sapphire', 'Night'],
    previewPalette: {
      bgStart: '#030816',
      bgEnd: '#0b2247',
      accent: '#38BDF8',
      titleColor: '#E0F2FE',
      surface: '#07142b',
    },
    layoutMode: 'spotlight-aurora',
    accentColor: '#38BDF8',
    secondaryColor: '#BAE6FD',
    badgeText: 'NIGHT RECITATION',
    badgeDotColor: '#38BDF8',
    hookTitle: 'TAHAJJUD & QIYAM SERENITY',
    hookSubtitle: 'Peaceful Verses for Deep Sleep',
    bgType: 'gradient',
    bgSceneStyle: 'starlit-horizon',
    bgPresetUrl: 'https://images.unsplash.com/photo-1506703719100-a0f3a48c0f86?q=80&w=1920&auto=format&fit=crop',
    bgGradientFrom: '#030816',
    bgGradientTo: '#0b2247',
    bgGradientAngle: 150,
    bgOverlayOpacity: 0.14,
    bgOverlayColor: '#020612',
    bgBlur: 0,
    bgColorGrade: 'midnight-tahajjud',
    bgFilmGrain: 0.02,
    geometricLatticeOpacity: 0.04,
    mushafBorderStyle: 'none',
    showArchFrame: false,
    showArabesqueCorners: false,
    showSunRays: false,
    showGoldenSparks: true,
    goldGradientText: false,
    titleMaterialFinish: 'pearl-platinum',
    titleTextStyle: {
      presetId: 'royal-sapphire-foil',
      fillMode: 'metallic',
      metallicKind: 'sapphire-foil',
      materialShader: 'pbr-crystal',
      bevelProfile: 'chisel-hard',
      bevelDepth: 0.92,
      bevelWidth: 0.09,
      surfaceTexture: 'crystal-facet',
      specularGlints: 0.65,
      studioContrast: 1.5,
      extrudeMetallic: true,
      reflectionIntensity: 0.95,
      reflectionAngle: -16,
      bevelHighlight: 0.85,
      strokeEnabled: true,
      strokeColor: 'rgba(2, 10, 24, 0.58)',
      strokeWidth: 1.0,
      extrudeDepth: 4,
      extrudeColor: '#082F49',
      extrudeAngle: 115,
      shadowEnabled: true,
      shadowColor: 'rgba(0, 0, 0, 0.90)',
      shadowBlur: 18,
      shadowOffsetX: 0,
      shadowOffsetY: 5,
      glowEnabled: true,
      glowColor: '#38BDF8',
      glowBlur: 12,
    },
    titleFontFamily: 'Cinzel',
    arabicFontFamily: 'Amiri',
    titleFontSizeMultiplier: 1.02,
    showSurahCalligraphy: true,
    calligraphyMedallion: false,
    showReciterPortrait: false,
    titleLanguageMode: 'calligraphy-english',
    showHookTitle: true,
    hookTitleBgStyle: 'glass-card',
    showAyahQuote: false,
    showChannelLogo: true,
    channelLogoPosition: 'bottom-center',
    activeBadge: 'peaceful-sleep',
    directionalShadowRamp: false,
    glassStyle: 'liquid-glass',
    glassBlur: 24,
    glassOpacity: 0.28,
    glassTintColor: '#38BDF8',
    glassBorderOpacity: 0.72,
    glassCornerRadius: 22,
    glassGrainIntensity: 0.04,
    glassHeroFrame: false,
  },
  {
    id: 'square-community-mushaf',
    category: 'mushaf',
    name: 'Emerald Community (1:1)',
    subtitle: 'Square 1:1 • Frosted Glass & Emerald Crystal',
    description:
      'Balanced 1:1 square Mushaf card crafted for YouTube Community posts and Instagram, featuring emerald crystal calligraphy, double Mushaf trim, and frosted glass.',
    tags: ['1:1 Square', 'Emerald Gem', 'Mushaf'],
    previewPalette: {
      bgStart: '#03120e',
      bgEnd: '#092e25',
      accent: '#34D399',
      titleColor: '#ECFDF5',
      surface: '#062019',
    },
    layoutMode: 'centerpiece',
    recommendedAspectRatio: '1:1',
    accentColor: '#34D399',
    secondaryColor: '#A7F3D0',
    badgeText: 'NOBLE QURAN',
    badgeDotColor: '#34D399',
    hookTitle: 'REFLECT UPON THE VERSES',
    hookSubtitle: 'Daily Quranic Reminder',
    bgType: 'gradient',
    bgSceneStyle: 'emerald-courtyard',
    bgPresetUrl: 'https://images.unsplash.com/photo-1448375240586-882707db888b?q=80&w=1920&auto=format&fit=crop',
    bgGradientFrom: '#03120e',
    bgGradientTo: '#092e25',
    bgGradientAngle: 145,
    bgOverlayOpacity: 0.18,
    bgOverlayColor: '#020b08',
    bgBlur: 0,
    bgColorGrade: 'fajr-mist',
    bgFilmGrain: 0.025,
    geometricLatticeOpacity: 0.06,
    mushafBorderStyle: 'double-mushaf',
    showArchFrame: false,
    showArabesqueCorners: true,
    showSunRays: true,
    showGoldenSparks: false,
    goldGradientText: false,
    titleMaterialFinish: 'emerald-jade',
    titleTextStyle: {
      presetId: 'emerald-jade-foil',
      fillMode: 'metallic',
      metallicKind: 'emerald-foil',
      materialShader: 'pbr-crystal',
      bevelProfile: 'chisel-hard',
      bevelDepth: 0.92,
      bevelWidth: 0.09,
      surfaceTexture: 'crystal-facet',
      specularGlints: 0.65,
      studioContrast: 1.5,
      extrudeMetallic: true,
      reflectionIntensity: 0.95,
      reflectionAngle: -16,
      bevelHighlight: 0.85,
      strokeEnabled: true,
      strokeColor: 'rgba(2, 18, 12, 0.58)',
      strokeWidth: 1.0,
      extrudeDepth: 4,
      extrudeColor: '#022C22',
      extrudeAngle: 115,
      shadowEnabled: true,
      shadowColor: 'rgba(0, 0, 0, 0.90)',
      shadowBlur: 18,
      shadowOffsetX: 0,
      shadowOffsetY: 5,
      glowEnabled: true,
      glowColor: '#10B981',
      glowBlur: 12,
    },
    titleFontFamily: 'Cinzel',
    arabicFontFamily: 'Amiri',
    titleFontSizeMultiplier: 1.0,
    showSurahCalligraphy: true,
    calligraphyMedallion: true,
    showReciterPortrait: false,
    titleLanguageMode: 'arabic',
    showHookTitle: false,
    showAyahQuote: true,
    ayahQuoteStyle: 'glass-plaque',
    ayahQuoteShowTranslation: true,
    showChannelLogo: false,
    activeBadge: 'full-surah',
    directionalShadowRamp: false,
    glassStyle: 'frosted-glass',
    glassBlur: 20,
    glassOpacity: 0.34,
    glassTintColor: '#34D399',
    glassBorderOpacity: 0.58,
    glassCornerRadius: 20,
    glassGrainIntensity: 0.08,
    glassHeroFrame: false,
  },
  {
    id: 'chrome-minimal-shorts',
    category: 'shorts',
    name: 'Liquid Chrome Shorts',
    subtitle: '9:16 Vertical • Specular Chrome & Liquid Glass',
    description:
      'Sleek vertical 9:16 Shorts cover engineered with obsidian studio contrast, mirror-polished chrome lettering, and liquid glass hook card clear of Shorts UI bars.',
    tags: ['9:16 Shorts', 'Chrome', 'Liquid Glass'],
    previewPalette: {
      bgStart: '#05070b',
      bgEnd: '#141c28',
      accent: '#E2E8F0',
      titleColor: '#FFFFFF',
      surface: '#0c1118',
    },
    layoutMode: 'high-impact-focus',
    recommendedAspectRatio: '9:16',
    accentColor: '#E2E8F0',
    secondaryColor: '#CBD5E1',
    badgeText: 'NOBLE QURAN • SHORTS',
    badgeDotColor: '#E2E8F0',
    hookTitle: 'PAUSE & LISTEN',
    hookSubtitle: 'Peaceful Recitation',
    bgType: 'gradient',
    bgSceneStyle: 'obsidian-studio',
    bgPresetUrl: 'https://images.unsplash.com/photo-1506703719100-a0f3a48c0f86?q=80&w=1920&auto=format&fit=crop',
    bgGradientFrom: '#05070b',
    bgGradientTo: '#141c28',
    bgGradientAngle: 165,
    bgOverlayOpacity: 0.22,
    bgOverlayColor: '#030508',
    bgBlur: 0,
    bgColorGrade: 'sacred-noir',
    bgFilmGrain: 0.03,
    geometricLatticeOpacity: 0.03,
    mushafBorderStyle: 'none',
    showArchFrame: false,
    showArabesqueCorners: false,
    showSunRays: false,
    showGoldenSparks: false,
    goldGradientText: false,
    titleMaterialFinish: 'pearl-platinum',
    titleTextStyle: {
      presetId: 'specular-chrome',
      fillMode: 'metallic',
      metallicKind: 'mirror-chrome',
      materialShader: 'pbr-metal',
      bevelProfile: 'smooth-round',
      bevelDepth: 0.95,
      bevelWidth: 0.095,
      surfaceTexture: 'smooth',
      specularGlints: 0.65,
      studioContrast: 1.65,
      extrudeMetallic: true,
      reflectionIntensity: 1.0,
      reflectionAngle: -14,
      bevelHighlight: 0.9,
      strokeEnabled: true,
      strokeColor: 'rgba(4, 8, 18, 0.6)',
      strokeWidth: 1.0,
      extrudeDepth: 4,
      extrudeColor: '#1E293B',
      extrudeAngle: 115,
      shadowEnabled: true,
      shadowColor: 'rgba(0, 0, 0, 0.90)',
      shadowBlur: 20,
      shadowOffsetX: 0,
      shadowOffsetY: 6,
      glowEnabled: false,
      glowColor: '#E2E8F0',
      glowBlur: 0,
    },
    titleFontFamily: 'Oswald',
    arabicFontFamily: 'Amiri',
    titleFontSizeMultiplier: 1.04,
    showSurahCalligraphy: true,
    calligraphyMedallion: false,
    showReciterPortrait: true,
    reciterPortraitPosition: 'right',
    reciterPortraitFrameStyle: 'feathered-bleed',
    reciterPortraitFeatherWidth: 0.44,
    reciterPortraitScale: 1.06,
    reciterPortraitGlow: true,
    reciterPortraitWarmth: -0.25,
    reciterPortraitRimColor: '#CBD5E1',
    titleLanguageMode: 'calligraphy-english',
    showHookTitle: true,
    hookTitleBgStyle: 'glass-card',
    showChannelLogo: false,
    activeBadge: 'full-surah',
    directionalShadowRamp: true,
    directionalShadowOpacity: 0.85,
    directionalShadowWidth: 0.6,
    glassStyle: 'liquid-glass',
    glassBlur: 22,
    glassOpacity: 0.28,
    glassTintColor: '#E2E8F0',
    glassBorderOpacity: 0.68,
    glassCornerRadius: 18,
    glassGrainIntensity: 0.04,
    glassHeroFrame: false,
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
  { id: 'friday-kahf', label: '✦ জুমার সুন্নাহ • FRIDAY SUNNAH', dot: '#F59E0B' },
  { id: 'before-sleep', label: '🌙 ঘুমানোর আগে • BEFORE SLEEP', dot: '#93C5FD' },
  { id: 'morning-recitation', label: '☀ সকালের তিলাওয়াত • MORNING', dot: '#FBBF24' },
  { id: 'evening-recitation', label: '🌆 সন্ধ্যার তিলাওয়াত • EVENING', dot: '#34D399' },
  { id: 'after-salah', label: '🕌 ফরজ নামাজের পর • AFTER SALAH', dot: '#F59E0B' },
  { id: 'ruqyah-protection', label: '🛡 রুকইয়াহ ও হেফাজত • RUQYAH', dot: '#10B981' },
  { id: 'daily-sunnah', label: '✦ দৈনিক সুন্নাহ • DAILY SUNNAH', dot: '#38BDF8' },
  { id: 'ramadan-special', label: '🌙 রমজান • RAMADAN & QADR', dot: '#FDE68A' },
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
  { id: 'Oswald', label: 'Oswald (Bold Condensed Display)', category: 'english' },
  { id: 'Barlow Condensed', label: 'Barlow Condensed (Modern Tall)', category: 'english' },
  { id: 'Cinzel', label: 'Cinzel (Monumental Serif)', category: 'english' },
  { id: 'Playfair Display', label: 'Playfair Display (Editorial Serif)', category: 'english' },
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

export const TEXT_GRADIENT_PRESETS: TextGradientPresetOption[] = [
  {
    id: 'royal-amber-gold',
    name: 'Royal Amber Gold',
    swatch: 'linear-gradient(180deg, #FFFBEB 0%, #FDE68A 35%, #F59E0B 70%, #B45309 100%)',
    gradient: {
      kind: 'linear',
      angle: 90,
      stops: [
        { offset: 0, color: '#FFFBEB' },
        { offset: 0.35, color: '#FDE68A' },
        { offset: 0.72, color: '#F59E0B' },
        { offset: 1, color: '#B45309' },
      ],
    },
  },
  {
    id: 'sunset-amber-coral',
    name: 'Sunset Amber',
    swatch: 'linear-gradient(135deg, #FEF08A 0%, #FB923C 50%, #DC2626 100%)',
    gradient: {
      kind: 'linear',
      angle: 135,
      stops: [
        { offset: 0, color: '#FEF08A' },
        { offset: 0.5, color: '#FB923C' },
        { offset: 1, color: '#DC2626' },
      ],
    },
  },
  {
    id: 'medina-emerald-teal',
    name: 'Medina Emerald',
    swatch: 'linear-gradient(180deg, #ECFDF5 0%, #6EE7B7 40%, #10B981 75%, #047857 100%)',
    gradient: {
      kind: 'linear',
      angle: 90,
      stops: [
        { offset: 0, color: '#ECFDF5' },
        { offset: 0.4, color: '#6EE7B7' },
        { offset: 0.75, color: '#10B981' },
        { offset: 1, color: '#047857' },
      ],
    },
  },
  {
    id: 'celestial-sapphire',
    name: 'Celestial Sapphire',
    swatch: 'linear-gradient(135deg, #F0F9FF 0%, #7DD3FC 38%, #0284C7 75%, #1E3A8A 100%)',
    gradient: {
      kind: 'linear',
      angle: 120,
      stops: [
        { offset: 0, color: '#F0F9FF' },
        { offset: 0.38, color: '#7DD3FC' },
        { offset: 0.75, color: '#0284C7' },
        { offset: 1, color: '#1E3A8A' },
      ],
    },
  },
  {
    id: 'desert-rose-gold',
    name: 'Desert Rose Gold',
    swatch: 'linear-gradient(180deg, #FFF1F2 0%, #FECDD3 38%, #E11D48 75%, #9F1239 100%)',
    gradient: {
      kind: 'linear',
      angle: 90,
      stops: [
        { offset: 0, color: '#FFF1F2' },
        { offset: 0.38, color: '#FDA4AF' },
        { offset: 0.75, color: '#F43F5E' },
        { offset: 1, color: '#881337' },
      ],
    },
  },
  {
    id: 'aurora-gold-emerald',
    name: 'Gold & Emerald',
    swatch: 'linear-gradient(90deg, #FDE68A 0%, #F59E0B 45%, #34D399 100%)',
    gradient: {
      kind: 'linear',
      angle: 0,
      stops: [
        { offset: 0, color: '#FDE68A' },
        { offset: 0.48, color: '#F59E0B' },
        { offset: 1, color: '#34D399' },
      ],
    },
  },
  {
    id: 'midnight-violet-silver',
    name: 'Amethyst Silver',
    swatch: 'linear-gradient(180deg, #FFFFFF 0%, #DDD6FE 42%, #8B5CF6 78%, #4C1D95 100%)',
    gradient: {
      kind: 'linear',
      angle: 90,
      stops: [
        { offset: 0, color: '#FFFFFF' },
        { offset: 0.42, color: '#DDD6FE' },
        { offset: 0.78, color: '#8B5CF6' },
        { offset: 1, color: '#4C1D95' },
      ],
    },
  },
  {
    id: 'pearl-ice-mist',
    name: 'Pearl Mist',
    swatch: 'linear-gradient(180deg, #FFFFFF 0%, #E2E8F0 52%, #94A3B8 100%)',
    gradient: {
      kind: 'linear',
      angle: 90,
      stops: [
        { offset: 0, color: '#FFFFFF' },
        { offset: 0.52, color: '#E2E8F0' },
        { offset: 1, color: '#94A3B8' },
      ],
    },
  },
  {
    id: 'radial-spotlight-gold',
    name: 'Spotlight Gold',
    swatch: 'radial-gradient(circle, #FFFDF2 0%, #FBBF24 55%, #92400E 100%)',
    gradient: {
      kind: 'radial',
      angle: 90,
      stops: [
        { offset: 0, color: '#FFFDF2' },
        { offset: 0.55, color: '#FBBF24' },
        { offset: 1, color: '#92400E' },
      ],
    },
  },
  {
    id: 'crimson-ruby-amber',
    name: 'Ruby Amber',
    swatch: 'linear-gradient(135deg, #FEF3C7 0%, #F59E0B 45%, #B91C1C 100%)',
    gradient: {
      kind: 'linear',
      angle: 135,
      stops: [
        { offset: 0, color: '#FEF3C7' },
        { offset: 0.45, color: '#F59E0B' },
        { offset: 1, color: '#B91C1C' },
      ],
    },
  },
];

export const TEXT_STYLE_PRESETS: TextStylePresetOption[] = [
  {
    id: 'liquid-gold-24k',
    name: '24K Forged Gold',
    category: 'metallic',
    description: 'Chiseled 24K hammered gold with studio horizon reflections & specular glints',
    swatchCss: 'linear-gradient(180deg, #FFFDF2 0%, #FDE68A 30%, #F5B335 65%, #92400E 100%)',
    style: {
      presetId: 'liquid-gold-24k',
      fillMode: 'metallic',
      metallicKind: 'liquid-gold',
      materialShader: 'pbr-metal',
      bevelProfile: 'chisel-hard',
      bevelDepth: 0.85,
      bevelWidth: 0.085,
      surfaceTexture: 'hammered-foil',
      specularGlints: 0.55,
      studioContrast: 1.35,
      extrudeMetallic: true,
      reflectionIntensity: 0.92,
      reflectionAngle: -16,
      bevelHighlight: 0.82,
      strokeEnabled: true,
      strokeColor: 'rgba(10, 6, 2, 0.55)',
      strokeWidth: 1.2,
      extrudeDepth: 3,
      extrudeColor: '#5C2D06',
      extrudeAngle: 114,
      shadowEnabled: true,
      shadowColor: 'rgba(0, 0, 0, 0.88)',
      shadowBlur: 18,
      shadowOffsetX: 0,
      shadowOffsetY: 5,
      glowEnabled: false,
      glowColor: '#F59E0B',
      glowBlur: 0,
    },
  },
  {
    id: '3d-extruded-gold',
    name: 'Royal 3D Gold',
    category: 'decorative',
    description: 'Monumental 3D extruded gold with deep shaded metallic side walls',
    swatchCss: 'linear-gradient(180deg, #FFFDF2 0%, #FDE68A 35%, #F59E0B 70%, #78350F 100%)',
    style: {
      presetId: '3d-extruded-gold',
      fillMode: 'metallic',
      metallicKind: 'specular-gold',
      materialShader: 'pbr-metal',
      bevelProfile: 'chisel-hard',
      bevelDepth: 0.92,
      bevelWidth: 0.09,
      surfaceTexture: 'smooth',
      specularGlints: 0.7,
      studioContrast: 1.45,
      extrudeMetallic: true,
      reflectionIntensity: 0.95,
      reflectionAngle: -18,
      bevelHighlight: 0.88,
      strokeEnabled: true,
      strokeColor: 'rgba(14, 7, 2, 0.62)',
      strokeWidth: 1.0,
      extrudeDepth: 11,
      extrudeColor: '#5C2D06',
      extrudeAngle: 112,
      shadowEnabled: true,
      shadowColor: 'rgba(0, 0, 0, 0.92)',
      shadowBlur: 22,
      shadowOffsetX: 3,
      shadowOffsetY: 9,
      glowEnabled: false,
      glowColor: '#F59E0B',
      glowBlur: 0,
    },
  },
  {
    id: 'specular-chrome',
    name: 'Liquid Chrome',
    category: 'metallic',
    description: 'Mirror-polished 3D silver chrome with sharp studio horizon reflection',
    swatchCss: 'linear-gradient(175deg, #FFFFFF 0%, #E2E8F0 30%, #334155 50%, #F8FAFC 58%, #94A3B8 80%, #1E293B 100%)',
    style: {
      presetId: 'specular-chrome',
      fillMode: 'metallic',
      metallicKind: 'mirror-chrome',
      materialShader: 'pbr-metal',
      bevelProfile: 'smooth-round',
      bevelDepth: 0.95,
      bevelWidth: 0.095,
      surfaceTexture: 'smooth',
      specularGlints: 0.65,
      studioContrast: 1.65,
      extrudeMetallic: true,
      reflectionIntensity: 1.0,
      reflectionAngle: -14,
      bevelHighlight: 0.9,
      strokeEnabled: true,
      strokeColor: 'rgba(4, 8, 18, 0.6)',
      strokeWidth: 1.0,
      extrudeDepth: 4,
      extrudeColor: '#1E293B',
      extrudeAngle: 115,
      shadowEnabled: true,
      shadowColor: 'rgba(0, 0, 0, 0.90)',
      shadowBlur: 20,
      shadowOffsetX: 0,
      shadowOffsetY: 6,
      glowEnabled: false,
      glowColor: '#E2E8F0',
      glowBlur: 0,
    },
  },
  {
    id: 'metallic-amber-reflection',
    name: 'Brushed Champagne',
    category: 'metallic',
    description: 'Fine brushed champagne gold with warm architectural sheen',
    swatchCss: 'linear-gradient(180deg, #FFFBEB 0%, #FDE68A 42%, #D97706 75%, #92400E 100%)',
    style: {
      presetId: 'metallic-amber-reflection',
      fillMode: 'metallic',
      metallicKind: 'specular-gold',
      materialShader: 'pbr-metal',
      bevelProfile: 'smooth-round',
      bevelDepth: 0.72,
      bevelWidth: 0.08,
      surfaceTexture: 'brushed-horizontal',
      specularGlints: 0.25,
      studioContrast: 1.15,
      extrudeMetallic: true,
      reflectionIntensity: 0.78,
      reflectionAngle: -14,
      bevelHighlight: 0.72,
      strokeEnabled: true,
      strokeColor: 'rgba(12, 8, 4, 0.52)',
      strokeWidth: 1.1,
      extrudeDepth: 2,
      extrudeColor: '#5C2D06',
      extrudeAngle: 115,
      shadowEnabled: true,
      shadowColor: 'rgba(0, 0, 0, 0.88)',
      shadowBlur: 18,
      shadowOffsetX: 0,
      shadowOffsetY: 5,
      glowEnabled: false,
      glowColor: '#FBBF24',
      glowBlur: 0,
    },
  },
  {
    id: 'rose-gold-foil',
    name: 'Imperial Rose Gold',
    category: 'metallic',
    description: 'Smooth sculpted 18K rose gold with studio softbox speculars',
    swatchCss: 'linear-gradient(180deg, #FFF1F2 0%, #FECDD3 34%, #E11D48 68%, #881337 100%)',
    style: {
      presetId: 'rose-gold-foil',
      fillMode: 'metallic',
      metallicKind: 'rose-gold',
      materialShader: 'pbr-metal',
      bevelProfile: 'smooth-round',
      bevelDepth: 0.85,
      bevelWidth: 0.085,
      surfaceTexture: 'smooth',
      specularGlints: 0.5,
      studioContrast: 1.35,
      extrudeMetallic: true,
      reflectionIntensity: 0.9,
      reflectionAngle: -16,
      bevelHighlight: 0.8,
      strokeEnabled: true,
      strokeColor: 'rgba(20, 6, 12, 0.58)',
      strokeWidth: 1.1,
      extrudeDepth: 4,
      extrudeColor: '#4C1022',
      extrudeAngle: 115,
      shadowEnabled: true,
      shadowColor: 'rgba(0, 0, 0, 0.88)',
      shadowBlur: 18,
      shadowOffsetX: 0,
      shadowOffsetY: 5,
      glowEnabled: false,
      glowColor: '#FB7185',
      glowBlur: 0,
    },
  },
  {
    id: 'burnished-copper',
    name: 'Damascus Bronze',
    category: 'metallic',
    description: 'Hammered antique bronze & burnished copper with warm reflections',
    swatchCss: 'linear-gradient(180deg, #FFEDD5 0%, #FB923C 36%, #9A3412 70%, #431407 100%)',
    style: {
      presetId: 'burnished-copper',
      fillMode: 'metallic',
      metallicKind: 'burnished-copper',
      materialShader: 'pbr-metal',
      bevelProfile: 'chisel-hard',
      bevelDepth: 0.88,
      bevelWidth: 0.085,
      surfaceTexture: 'hammered-foil',
      specularGlints: 0.35,
      studioContrast: 1.4,
      extrudeMetallic: true,
      reflectionIntensity: 0.85,
      reflectionAngle: -18,
      bevelHighlight: 0.78,
      strokeEnabled: true,
      strokeColor: 'rgba(15, 6, 2, 0.6)',
      strokeWidth: 1.1,
      extrudeDepth: 5,
      extrudeColor: '#3B1506',
      extrudeAngle: 115,
      shadowEnabled: true,
      shadowColor: 'rgba(0, 0, 0, 0.90)',
      shadowBlur: 18,
      shadowOffsetX: 0,
      shadowOffsetY: 6,
      glowEnabled: false,
      glowColor: '#EA580C',
      glowBlur: 0,
    },
  },
  {
    id: 'gunmetal-steel',
    name: 'Titanium Gunmetal',
    category: 'metallic',
    description: 'Brushed dark titanium steel with crisp beveled silver edges',
    swatchCss: 'linear-gradient(180deg, #F8FAFC 0%, #94A3B8 35%, #334155 64%, #0F172A 100%)',
    style: {
      presetId: 'gunmetal-steel',
      fillMode: 'metallic',
      metallicKind: 'gunmetal-steel',
      materialShader: 'pbr-metal',
      bevelProfile: 'chisel-hard',
      bevelDepth: 0.85,
      bevelWidth: 0.085,
      surfaceTexture: 'brushed-horizontal',
      specularGlints: 0.4,
      studioContrast: 1.5,
      extrudeMetallic: true,
      reflectionIntensity: 0.88,
      reflectionAngle: -14,
      bevelHighlight: 0.8,
      strokeEnabled: true,
      strokeColor: 'rgba(0, 0, 0, 0.65)',
      strokeWidth: 1.1,
      extrudeDepth: 4,
      extrudeColor: '#0F172A',
      extrudeAngle: 115,
      shadowEnabled: true,
      shadowColor: 'rgba(0, 0, 0, 0.90)',
      shadowBlur: 18,
      shadowOffsetX: 0,
      shadowOffsetY: 5,
      glowEnabled: false,
      glowColor: '#94A3B8',
      glowBlur: 0,
    },
  },
  {
    id: 'obsidian-gold-bevel',
    name: 'Obsidian & Gold',
    category: 'decorative',
    description: 'Glossy piano-black obsidian inlay set inside a sculpted 24K gold frame',
    swatchCss: 'linear-gradient(180deg, #FDE68A 0%, #1E293B 24%, #09090B 76%, #D97706 100%)',
    style: {
      presetId: 'obsidian-gold-bevel',
      fillMode: 'metallic',
      metallicKind: 'specular-gold',
      materialShader: 'framed-inlay',
      inlayKind: 'obsidian',
      bevelProfile: 'framed-bevel',
      bevelDepth: 0.95,
      bevelWidth: 0.11,
      surfaceTexture: 'smooth',
      specularGlints: 0.6,
      studioContrast: 1.5,
      extrudeMetallic: true,
      reflectionIntensity: 0.95,
      reflectionAngle: -16,
      bevelHighlight: 0.88,
      strokeEnabled: true,
      strokeColor: 'rgba(20, 10, 2, 0.65)',
      strokeWidth: 1.0,
      extrudeDepth: 5,
      extrudeColor: '#451A03',
      extrudeAngle: 115,
      shadowEnabled: true,
      shadowColor: 'rgba(0, 0, 0, 0.92)',
      shadowBlur: 20,
      shadowOffsetX: 0,
      shadowOffsetY: 6,
      glowEnabled: false,
      glowColor: '#F59E0B',
      glowBlur: 0,
    },
  },
  {
    id: 'carrara-marble-gold',
    name: 'Marble & Gold Trim',
    category: 'decorative',
    description: 'Veined Carrara white marble inlay framed by 24K beveled gold',
    swatchCss: 'linear-gradient(180deg, #FDE68A 0%, #F8FAFC 26%, #E2E8F0 74%, #D97706 100%)',
    style: {
      presetId: 'carrara-marble-gold',
      fillMode: 'metallic',
      metallicKind: 'specular-gold',
      materialShader: 'framed-inlay',
      inlayKind: 'carrara-marble',
      bevelProfile: 'framed-bevel',
      bevelDepth: 0.92,
      bevelWidth: 0.105,
      surfaceTexture: 'marble-vein',
      specularGlints: 0.45,
      studioContrast: 1.35,
      extrudeMetallic: true,
      reflectionIntensity: 0.9,
      reflectionAngle: -15,
      bevelHighlight: 0.85,
      strokeEnabled: true,
      strokeColor: 'rgba(20, 10, 2, 0.58)',
      strokeWidth: 1.0,
      extrudeDepth: 5,
      extrudeColor: '#451A03',
      extrudeAngle: 115,
      shadowEnabled: true,
      shadowColor: 'rgba(0, 0, 0, 0.90)',
      shadowBlur: 20,
      shadowOffsetX: 0,
      shadowOffsetY: 6,
      glowEnabled: false,
      glowColor: '#F59E0B',
      glowBlur: 0,
    },
  },
  {
    id: 'double-rim-outline',
    name: 'Silver & Gold Trim',
    category: 'decorative',
    description: 'Brushed platinum-silver face framed inside a sculpted gold bezel',
    swatchCss: 'linear-gradient(180deg, #FDE68A 0%, #FFFFFF 28%, #CBD5E1 72%, #D97706 100%)',
    style: {
      presetId: 'double-rim-outline',
      fillMode: 'metallic',
      metallicKind: 'specular-gold',
      materialShader: 'framed-inlay',
      inlayKind: 'brushed-silver',
      bevelProfile: 'framed-bevel',
      bevelDepth: 0.9,
      bevelWidth: 0.10,
      surfaceTexture: 'brushed-horizontal',
      specularGlints: 0.45,
      studioContrast: 1.3,
      extrudeMetallic: true,
      reflectionIntensity: 0.88,
      reflectionAngle: -15,
      bevelHighlight: 0.82,
      strokeEnabled: true,
      strokeColor: 'rgba(15, 8, 2, 0.55)',
      strokeWidth: 1.0,
      extrudeDepth: 4,
      extrudeColor: '#451A03',
      extrudeAngle: 115,
      shadowEnabled: true,
      shadowColor: 'rgba(0, 0, 0, 0.90)',
      shadowBlur: 18,
      shadowOffsetX: 0,
      shadowOffsetY: 6,
      glowEnabled: false,
      glowColor: '#F59E0B',
      glowBlur: 0,
    },
  },
  {
    id: 'emerald-jade-foil',
    name: 'Emerald Crystal',
    category: 'metallic',
    description: 'Faceted deep emerald gemstone with crisp white dielectric glints',
    swatchCss: 'linear-gradient(180deg, #ECFDF5 0%, #34D399 34%, #059669 68%, #022C22 100%)',
    style: {
      presetId: 'emerald-jade-foil',
      fillMode: 'metallic',
      metallicKind: 'emerald-foil',
      materialShader: 'pbr-crystal',
      bevelProfile: 'chisel-hard',
      bevelDepth: 0.92,
      bevelWidth: 0.09,
      surfaceTexture: 'crystal-facet',
      specularGlints: 0.65,
      studioContrast: 1.5,
      extrudeMetallic: true,
      reflectionIntensity: 0.95,
      reflectionAngle: -16,
      bevelHighlight: 0.85,
      strokeEnabled: true,
      strokeColor: 'rgba(2, 18, 12, 0.58)',
      strokeWidth: 1.0,
      extrudeDepth: 4,
      extrudeColor: '#022C22',
      extrudeAngle: 115,
      shadowEnabled: true,
      shadowColor: 'rgba(0, 0, 0, 0.90)',
      shadowBlur: 18,
      shadowOffsetX: 0,
      shadowOffsetY: 5,
      glowEnabled: true,
      glowColor: '#10B981',
      glowBlur: 12,
    },
  },
  {
    id: 'royal-sapphire-foil',
    name: 'Sapphire Crystal',
    category: 'metallic',
    description: 'Cut royal sapphire crystal with brilliant faceted edge highlights',
    swatchCss: 'linear-gradient(180deg, #F0F9FF 0%, #38BDF8 34%, #0284C7 68%, #082F49 100%)',
    style: {
      presetId: 'royal-sapphire-foil',
      fillMode: 'metallic',
      metallicKind: 'sapphire-foil',
      materialShader: 'pbr-crystal',
      bevelProfile: 'chisel-hard',
      bevelDepth: 0.92,
      bevelWidth: 0.09,
      surfaceTexture: 'crystal-facet',
      specularGlints: 0.65,
      studioContrast: 1.5,
      extrudeMetallic: true,
      reflectionIntensity: 0.95,
      reflectionAngle: -16,
      bevelHighlight: 0.85,
      strokeEnabled: true,
      strokeColor: 'rgba(2, 10, 24, 0.58)',
      strokeWidth: 1.0,
      extrudeDepth: 4,
      extrudeColor: '#082F49',
      extrudeAngle: 115,
      shadowEnabled: true,
      shadowColor: 'rgba(0, 0, 0, 0.90)',
      shadowBlur: 18,
      shadowOffsetX: 0,
      shadowOffsetY: 5,
      glowEnabled: true,
      glowColor: '#38BDF8',
      glowBlur: 12,
    },
  },
  {
    id: 'ruby-crystal-gem',
    name: 'Crimson Ruby Gem',
    category: 'metallic',
    description: 'Faceted deep crimson ruby gemstone with crisp diamond-like catchlights',
    swatchCss: 'linear-gradient(180deg, #FFF1F2 0%, #FB7185 34%, #E11D48 68%, #4C0519 100%)',
    style: {
      presetId: 'ruby-crystal-gem',
      fillMode: 'metallic',
      metallicKind: 'rose-gold',
      materialShader: 'pbr-crystal',
      bevelProfile: 'chisel-hard',
      bevelDepth: 0.92,
      bevelWidth: 0.09,
      surfaceTexture: 'crystal-facet',
      specularGlints: 0.6,
      studioContrast: 1.5,
      extrudeMetallic: true,
      reflectionIntensity: 0.95,
      reflectionAngle: -16,
      bevelHighlight: 0.85,
      strokeEnabled: true,
      strokeColor: 'rgba(24, 4, 10, 0.58)',
      strokeWidth: 1.0,
      extrudeDepth: 4,
      extrudeColor: '#4C0519',
      extrudeAngle: 115,
      shadowEnabled: true,
      shadowColor: 'rgba(0, 0, 0, 0.90)',
      shadowBlur: 18,
      shadowOffsetX: 0,
      shadowOffsetY: 5,
      glowEnabled: true,
      glowColor: '#F43F5E',
      glowBlur: 10,
    },
  },
  {
    id: 'luminous-noor-glow',
    name: 'Sunlit Noor Gold',
    category: 'decorative',
    description: 'Chiseled warm gold letters with subtle sunlit atmospheric halo',
    swatchCss: 'linear-gradient(180deg, #FFFFFF 0%, #FEF08A 40%, #F59E0B 82%, #B45309 100%)',
    style: {
      presetId: 'luminous-noor-glow',
      fillMode: 'metallic',
      metallicKind: 'liquid-gold',
      materialShader: 'pbr-metal',
      bevelProfile: 'chisel-hard',
      bevelDepth: 0.75,
      bevelWidth: 0.08,
      surfaceTexture: 'smooth',
      specularGlints: 0.5,
      studioContrast: 1.25,
      extrudeMetallic: true,
      reflectionIntensity: 0.8,
      reflectionAngle: -15,
      bevelHighlight: 0.7,
      strokeEnabled: true,
      strokeColor: 'rgba(15, 10, 4, 0.50)',
      strokeWidth: 1.0,
      extrudeDepth: 2,
      extrudeColor: '#5C2D06',
      extrudeAngle: 115,
      shadowEnabled: true,
      shadowColor: 'rgba(0, 0, 0, 0.82)',
      shadowBlur: 16,
      shadowOffsetX: 0,
      shadowOffsetY: 4,
      glowEnabled: true,
      glowColor: '#F59E0B',
      glowBlur: 20,
    },
  },
  {
    id: 'embossed-parchment',
    name: 'Carved Gold Leaf',
    category: 'editorial',
    description: 'Recessed hammered gold leaf relief for classic manuscript backgrounds',
    swatchCss: 'linear-gradient(180deg, #FEF3C7 0%, #D97706 60%, #78350F 100%)',
    style: {
      presetId: 'embossed-parchment',
      fillMode: 'metallic',
      metallicKind: 'burnished-copper',
      materialShader: 'pbr-metal',
      bevelProfile: 'engraved-recess',
      bevelDepth: 0.85,
      bevelWidth: 0.085,
      surfaceTexture: 'hammered-foil',
      specularGlints: 0.25,
      studioContrast: 1.2,
      extrudeMetallic: true,
      reflectionIntensity: 0.7,
      reflectionAngle: -10,
      bevelHighlight: 0.75,
      strokeEnabled: true,
      strokeColor: 'rgba(41, 20, 4, 0.65)',
      strokeWidth: 1.2,
      extrudeDepth: 2,
      extrudeColor: '#451A03',
      extrudeAngle: 115,
      shadowEnabled: true,
      shadowColor: 'rgba(0, 0, 0, 0.80)',
      shadowBlur: 12,
      shadowOffsetX: 0,
      shadowOffsetY: 4,
      glowEnabled: false,
      glowColor: '#F59E0B',
      glowBlur: 0,
    },
  },
  {
    id: 'split-horizon-gold',
    name: 'Split Horizon Gold',
    category: 'gradient',
    description: 'Crisp horizon reflection across chiseled 24K metallic faces',
    swatchCss: 'linear-gradient(180deg, #FFFBEB 0%, #FDE68A 46%, #B45309 52%, #F59E0B 100%)',
    style: {
      presetId: 'split-horizon-gold',
      fillMode: 'metallic',
      metallicKind: 'specular-gold',
      materialShader: 'pbr-metal',
      bevelProfile: 'chisel-hard',
      bevelDepth: 0.8,
      bevelWidth: 0.08,
      surfaceTexture: 'smooth',
      specularGlints: 0.45,
      studioContrast: 1.7,
      extrudeMetallic: true,
      reflectionIntensity: 0.96,
      reflectionAngle: 0,
      bevelHighlight: 0.78,
      strokeEnabled: true,
      strokeColor: 'rgba(0, 0, 0, 0.58)',
      strokeWidth: 1.2,
      extrudeDepth: 3,
      extrudeColor: '#451A03',
      extrudeAngle: 115,
      shadowEnabled: true,
      shadowColor: 'rgba(0, 0, 0, 0.88)',
      shadowBlur: 18,
      shadowOffsetX: 0,
      shadowOffsetY: 5,
      glowEnabled: false,
      glowColor: '#F59E0B',
      glowBlur: 0,
    },
  },
  {
    id: 'sunset-amber-gradient',
    name: 'Sunset Saffron',
    category: 'gradient',
    description: 'Balanced vertical saffron-to-amber gradient with soft pillow lighting',
    swatchCss: 'linear-gradient(180deg, #FEF9C3 0%, #FBBF24 45%, #EA580C 100%)',
    style: {
      presetId: 'sunset-amber-gradient',
      fillMode: 'gradient',
      materialShader: 'classic-gradient',
      bevelProfile: 'pillow-soft',
      bevelDepth: 0.55,
      bevelWidth: 0.08,
      surfaceTexture: 'smooth',
      specularGlints: 0.15,
      studioContrast: 1.0,
      gradient: {
        kind: 'linear',
        angle: 90,
        stops: [
          { offset: 0, color: '#FEF9C3' },
          { offset: 0.48, color: '#F59E0B' },
          { offset: 1, color: '#EA580C' },
        ],
      },
      reflectionIntensity: 0.35,
      reflectionAngle: -15,
      bevelHighlight: 0.35,
      strokeEnabled: true,
      strokeColor: 'rgba(0, 0, 0, 0.62)',
      strokeWidth: 1.5,
      extrudeDepth: 2,
      extrudeColor: '#431407',
      extrudeAngle: 115,
      shadowEnabled: true,
      shadowColor: 'rgba(0, 0, 0, 0.86)',
      shadowBlur: 18,
      shadowOffsetX: 0,
      shadowOffsetY: 5,
      glowEnabled: false,
      glowColor: '#F97316',
      glowBlur: 0,
    },
  },
  {
    id: 'celestial-aurora-gradient',
    name: 'Medina Gold-Emerald',
    category: 'gradient',
    description: 'Uniform vertical champagne gold transitioning into rich Medina emerald',
    swatchCss: 'linear-gradient(180deg, #FEF3C7 0%, #FBBF24 45%, #10B981 100%)',
    style: {
      presetId: 'celestial-aurora-gradient',
      fillMode: 'gradient',
      materialShader: 'classic-gradient',
      bevelProfile: 'pillow-soft',
      bevelDepth: 0.55,
      bevelWidth: 0.08,
      surfaceTexture: 'smooth',
      specularGlints: 0.15,
      studioContrast: 1.0,
      gradient: {
        kind: 'linear',
        angle: 90,
        stops: [
          { offset: 0, color: '#FEF3C7' },
          { offset: 0.45, color: '#FBBF24' },
          { offset: 1, color: '#10B981' },
        ],
      },
      reflectionIntensity: 0.35,
      reflectionAngle: -15,
      bevelHighlight: 0.35,
      strokeEnabled: true,
      strokeColor: 'rgba(0, 0, 0, 0.62)',
      strokeWidth: 1.5,
      extrudeDepth: 2,
      extrudeColor: '#064E3B',
      extrudeAngle: 115,
      shadowEnabled: true,
      shadowColor: 'rgba(0, 0, 0, 0.86)',
      shadowBlur: 18,
      shadowOffsetX: 0,
      shadowOffsetY: 5,
      glowEnabled: false,
      glowColor: '#34D399',
      glowBlur: 0,
    },
  },
  {
    id: 'hard-cinematic-shadow',
    name: 'Editorial Silver Relief',
    category: 'editorial',
    description: 'Crisp pure platinum ivory face with solid 3D editorial depth',
    swatchCss: 'linear-gradient(180deg, #FFFFFF 0%, #E2E8F0 100%)',
    style: {
      presetId: 'hard-cinematic-shadow',
      fillMode: 'gradient',
      materialShader: 'classic-gradient',
      bevelProfile: 'pillow-soft',
      bevelDepth: 0.45,
      bevelWidth: 0.075,
      surfaceTexture: 'smooth',
      specularGlints: 0,
      studioContrast: 1.0,
      gradient: {
        kind: 'linear',
        angle: 90,
        stops: [
          { offset: 0, color: '#FFFFFF' },
          { offset: 1, color: '#E2E8F0' },
        ],
      },
      reflectionIntensity: 0.18,
      reflectionAngle: 0,
      bevelHighlight: 0.25,
      strokeEnabled: true,
      strokeColor: 'rgba(0, 0, 0, 0.72)',
      strokeWidth: 1.5,
      extrudeDepth: 7,
      extrudeColor: '#09090B',
      extrudeAngle: 122,
      shadowEnabled: true,
      shadowColor: 'rgba(0, 0, 0, 0.75)',
      shadowBlur: 12,
      shadowOffsetX: 4,
      shadowOffsetY: 7,
      glowEnabled: false,
      glowColor: '#FFFFFF',
      glowBlur: 0,
    },
  },
  {
    id: 'satin-ivory',
    name: 'Illuminated Pearl',
    category: 'editorial',
    description: 'Warm pearl-ivory with gentle 3D pillow softness & clean drop shadow',
    swatchCss: 'linear-gradient(180deg, #FFFFFF 0%, #FFF6E0 55%, #E8C88B 100%)',
    style: {
      presetId: 'satin-ivory',
      fillMode: 'gradient',
      materialShader: 'classic-gradient',
      bevelProfile: 'pillow-soft',
      bevelDepth: 0.42,
      bevelWidth: 0.075,
      surfaceTexture: 'smooth',
      specularGlints: 0,
      studioContrast: 1.0,
      gradient: {
        kind: 'linear',
        angle: 90,
        stops: [
          { offset: 0, color: '#FFFFFF' },
          { offset: 0.55, color: '#FFF6E0' },
          { offset: 1, color: '#E8C88B' },
        ],
      },
      reflectionIntensity: 0.25,
      reflectionAngle: 0,
      bevelHighlight: 0.22,
      strokeEnabled: true,
      strokeColor: 'rgba(0, 0, 0, 0.52)',
      strokeWidth: 1.4,
      extrudeDepth: 0,
      extrudeColor: '#000000',
      shadowEnabled: true,
      shadowColor: 'rgba(0, 0, 0, 0.80)',
      shadowBlur: 16,
      shadowOffsetX: 0,
      shadowOffsetY: 4,
      glowEnabled: false,
      glowColor: '#FDE68A',
      glowBlur: 0,
    },
  },
  {
    id: 'hollow-metallic-outline',
    name: 'Hollow Gold Frame',
    category: 'decorative',
    description: 'Translucent interior framed by a sculpted 24K metallic gold border',
    swatchCss: 'linear-gradient(180deg, rgba(253,230,138,0.22) 0%, rgba(245,158,11,0.32) 100%)',
    style: {
      presetId: 'hollow-metallic-outline',
      fillMode: 'metallic',
      metallicKind: 'specular-gold',
      materialShader: 'pbr-metal',
      bevelProfile: 'smooth-round',
      bevelDepth: 0.8,
      bevelWidth: 0.08,
      surfaceTexture: 'smooth',
      specularGlints: 0.3,
      studioContrast: 1.25,
      reflectionIntensity: 0.75,
      reflectionAngle: -16,
      bevelHighlight: 0.65,
      strokeEnabled: true,
      strokeColor: '#FBBF24',
      strokeWidth: 3.2,
      outerRimEnabled: true,
      outerRimColor: 'rgba(0, 0, 0, 0.82)',
      outerRimWidth: 1.6,
      extrudeDepth: 0,
      extrudeColor: '#000000',
      shadowEnabled: true,
      shadowColor: 'rgba(0, 0, 0, 0.85)',
      shadowBlur: 16,
      shadowOffsetX: 0,
      shadowOffsetY: 4,
      glowEnabled: true,
      glowColor: '#F59E0B',
      glowBlur: 12,
      hollowFill: true,
    },
  },
];

export function cloneTextStyleConfig(style: TextStyleConfig): TextStyleConfig {
  return {
    ...style,
    gradient: style.gradient
      ? {
          ...style.gradient,
          stops: style.gradient.stops.map((s) => ({ ...s })),
        }
      : undefined,
  };
}

export function resolveTextStylePreset(id?: TextStylePresetId): TextStylePresetOption {
  return TEXT_STYLE_PRESETS.find((p) => p.id === id) || TEXT_STYLE_PRESETS[0];
}

export function resolveLegacyFinishToTextStyle(
  finish: TextMaterialFinish | undefined,
  customColor?: string
): TextStyleConfig {
  switch (finish) {
    case 'champagne-ivory':
      return cloneTextStyleConfig(resolveTextStylePreset('satin-ivory').style);
    case 'pearl-platinum':
      return {
        ...cloneTextStyleConfig(resolveTextStylePreset('satin-ivory').style),
        presetId: 'custom-style',
        fillMode: 'gradient',
        materialShader: 'classic-gradient',
        bevelProfile: 'pillow-soft',
        bevelDepth: 0.45,
        gradient: {
          kind: 'linear',
          angle: 90,
          stops: [
            { offset: 0, color: '#FFFFFF' },
            { offset: 0.52, color: '#F1F5F9' },
            { offset: 1, color: '#CBD5E1' },
          ],
        },
        reflectionIntensity: 0.25,
      };
    case 'emerald-jade':
      return cloneTextStyleConfig(resolveTextStylePreset('emerald-jade-foil').style);
    case 'pure-white':
      return {
        ...cloneTextStyleConfig(resolveTextStylePreset('satin-ivory').style),
        presetId: 'custom-style',
        fillMode: 'solid',
        materialShader: 'classic-gradient',
        bevelProfile: 'pillow-soft',
        bevelDepth: 0.3,
        solidColor: '#FFFFFF',
        gradient: undefined,
      };
    case 'custom':
      return {
        ...cloneTextStyleConfig(resolveTextStylePreset('satin-ivory').style),
        presetId: 'custom-style',
        fillMode: 'solid',
        materialShader: 'classic-gradient',
        bevelProfile: 'pillow-soft',
        bevelDepth: 0.3,
        solidColor: customColor || '#FFFFFF',
        gradient: undefined,
      };
    case 'liquid-gold':
    default:
      return cloneTextStyleConfig(resolveTextStylePreset('liquid-gold-24k').style);
  }
}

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
  surahCalligraphyMode: 'ligature',
  surahCalligraphySurahNumber: undefined,
  surahCalligraphyCustomText: undefined,
  surahCalligraphySvgId: 'bismillah-thuluth',
  surahCalligraphyScale: 1.15,
  surahCalligraphyColor: '#F59E0B',
  surahCalligraphyGlow: true,
  calligraphyMedallion: false,

  showArabicSurahName: false,
  arabicSurahNameSize: 34,
  arabicSurahNameColor: '#FEF3C7',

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
  reciterFontSizeScale: 1.0,
  reciterTextColor: '#F8FAFC',
  showOrnamentalDivider: true,
  subtitleColor: undefined,
  autoSyncWithVideo: true,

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
  titleTextStyle: cloneTextStyleConfig(TEXT_STYLE_PRESETS[0].style),
  calligraphyInheritTitleStyle: true,
  bilingualDualHero: true,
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

  // Modern Glass Blur System
  glassStyle: 'deep-glass',
  glassBlur: 22,
  glassOpacity: 0.42,
  glassTintColor: '#F59E0B',
  glassBorderOpacity: 0.55,
  glassCornerRadius: 20,
  glassGrainIntensity: 0.35,
  glassHeroFrame: false,
  showCornerCalligraphyWatermark: false,
  cornerWatermarkOpacity: 0.14,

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
  titleTextAlign: 'auto',
  titleVerticalAlign: 'center',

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
    surahCalligraphySurahNumber: _calligSurah,
    surahCalligraphyCustomText: _calligCustom,
    bgCustomUrl: _customBg,
    reciterPortraitCustomUrl: _customPortrait,
    ...rest
  } = config;

  const isLocalMachinePath = (p?: string) =>
    Boolean(p && (/^[a-zA-Z]:[\\/]/.test(p) || p.startsWith('app-media://') || (p.startsWith('/') && !p.startsWith('/reciter_images/') && !p.startsWith('/calligraphy/') && !p.startsWith('/icon'))));

  const nextBgType: ThumbnailConfig['bgType'] =
    config.bgType === 'captured-frame'
      ? config.bgPresetUrl
        ? 'preset'
        : 'gradient'
      : config.bgType === 'custom'
      ? config.bgPresetUrl
        ? 'preset'
        : 'gradient'
      : config.bgType;

  const cloned: Partial<ThumbnailConfig> = {
    ...rest,
    bgType: nextBgType,
    reciterPortraitSource:
      config.reciterPortraitSource === 'custom' || config.reciterPortraitSource === 'captured-frame'
        ? 'auto'
        : config.reciterPortraitSource,
    customLayers: Array.isArray(config.customLayers)
      ? config.customLayers
          .filter((l) => !(l.kind === 'image' && isLocalMachinePath(l.imageUrl)))
          .map((l) => ({
            ...l,
            textStyle: l.textStyle ? cloneTextStyleConfig(l.textStyle) : undefined,
          }))
      : [],
    titleTextStyle: config.titleTextStyle ? cloneTextStyleConfig(config.titleTextStyle) : undefined,
    calligraphyTextStyle: config.calligraphyTextStyle
      ? cloneTextStyleConfig(config.calligraphyTextStyle)
      : undefined,
    layerTransforms: config.layerTransforms
      ? Object.fromEntries(
          Object.entries(config.layerTransforms).map(([k, v]) => [k, { ...v }])
        )
      : {},
  };

  return cloned;
}
