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

export type ThumbnailLayoutMode =
  | 'reciter-focus'       // Dedicated YouTube Creator format with prominent reciter portrait + high-impact typography
  | 'split-screen'        // #1 Top-converting YouTube format: Left calligraphy medallion, right bold stacked text
  | 'centerpiece'         // Symmetrical grand royal layout: Central floating medallion + monumental title
  | 'cinematic-hero'      // Cinematic widescreen with deep vignette & refined luxury editorial typography
  | 'high-impact-focus';  // High-contrast punchy typography engineered for small mobile feed clicks

export type ThumbnailPresetId =
  | 'nufais-gold'
  | 'dukhain-amber'
  | 'minimal-studio'
  | 'moonlit-night'
  | 'liquid-gold'
  | 'emerald-sanctuary'
  | 'midnight-sapphire'
  | 'royal-amethyst'
  | 'dusk-ember'
  | 'minimalist-luxury'
  | 'celestial-dawn'
  | 'high-ctr-viral'
  // Prayer & Salat Jama'ah Presets
  | 'taraweeh-emerald'
  | 'night-prayer-gold'
  // Backwards compatibility aliases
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
  name: string;
  subtitle: string;
  description: string;
  layoutMode: ThumbnailLayoutMode;
  accentColor: string;
  secondaryColor: string;
  badgeText: string;
  badgeDotColor?: string;
  hookTitle: string;
  hookSubtitle: string;
  bgPresetUrl: string;
  bgOverlayOpacity: number;
  bgOverlayColor: string;
  bgBlur?: number;
  showArchFrame: boolean;
  showArabesqueCorners: boolean;
  showSunRays: boolean;
  showGoldenSparks: boolean;
  goldGradientText: boolean;
  // Reciter & Typography Defaults
  reciterPortraitPosition?: 'left' | 'right';
  reciterPortraitFrameStyle?: 'feathered-bleed' | 'islamic-arch' | 'circular-medallion' | 'card-glow';
  reciterPortraitFeatherWidth?: number;
  titleLanguageMode?: 'bengali' | 'english' | 'arabic' | 'calligraphy-english' | 'bilingual';
  showHookTitle?: boolean;
  activeBadge?: ThumbnailBadgeId;
  directionalShadowRamp?: boolean;
  directionalShadowOpacity?: number;
  directionalShadowWidth?: number;
}

export interface ThumbnailConfig {
  preset: ThumbnailPresetId;
  layoutMode: ThumbnailLayoutMode;
  aspectRatio: '16:9' | '9:16' | '1:1';
  width: number;
  height: number;

  // Background
  bgType: 'preset' | 'custom' | 'captured-frame' | 'gradient';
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

  // High-Impact Hook / Title Banner (Crucial for YouTube CTR)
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

  // Reciter Portrait Feature (Matching YouTube Creator Reference Standards)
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
  {
    id: 'nufais-gold',
    name: 'Ahmad Al-Nufais Gold (Ref 1)',
    subtitle: 'Bengali Reciter Focus Format',
    description: 'Prominent reciter on the right seamlessly feathered, deep moody shadow ramp on the left, 3D metallic liquid gold Bengali Surah title, and mic-badged reciter subtitle.',
    layoutMode: 'reciter-focus',
    accentColor: '#F59E0B',
    secondaryColor: '#FDE68A',
    badgeText: '● FULL SURAH • 4K UHD',
    badgeDotColor: '#F59E0B',
    hookTitle: 'হৃদয় জুড়ানো তিলাওয়াত',
    hookSubtitle: 'Listen With Presence of Heart',
    bgPresetUrl: 'https://images.unsplash.com/photo-1542816417-0983c9c9ad53?q=80&w=1920&auto=format&fit=crop',
    bgOverlayOpacity: 0.72,
    bgOverlayColor: '#03050a',
    bgBlur: 14,
    showArchFrame: false,
    showArabesqueCorners: false,
    showSunRays: false,
    showGoldenSparks: false,
    goldGradientText: true,
    reciterPortraitPosition: 'right',
    reciterPortraitFrameStyle: 'feathered-bleed',
    reciterPortraitFeatherWidth: 0.38,
    titleLanguageMode: 'bengali',
    showHookTitle: false,
    activeBadge: 'none',
    directionalShadowRamp: true,
    directionalShadowOpacity: 0.92,
    directionalShadowWidth: 0.65,
  },
  {
    id: 'dukhain-amber',
    name: 'Haitham Al-Dukhin Amber (Ref 2/3)',
    subtitle: 'Warm Islamic Texture & Bokeh',
    description: 'Left-side smiling reciter portrait seamlessly dissolved into warm amber Islamic bokeh backdrop with polished 3D liquid gold Bengali typography.',
    layoutMode: 'reciter-focus',
    accentColor: '#D97706',
    secondaryColor: '#FBBF24',
    badgeText: '● HEART SOOTHING • 4K UHD',
    badgeDotColor: '#FBBF24',
    hookTitle: 'হৃদয় জুড়ানো তিলাওয়াত',
    hookSubtitle: 'Peaceful & Relaxing Recitation',
    bgPresetUrl: 'https://images.unsplash.com/photo-1519817650390-64a93db51149?q=80&w=1920&auto=format&fit=crop',
    bgOverlayOpacity: 0.60,
    bgOverlayColor: '#120a03',
    bgBlur: 12,
    showArchFrame: false,
    showArabesqueCorners: false,
    showSunRays: false,
    showGoldenSparks: false,
    goldGradientText: true,
    reciterPortraitPosition: 'left',
    reciterPortraitFrameStyle: 'feathered-bleed',
    reciterPortraitFeatherWidth: 0.38,
    titleLanguageMode: 'bengali',
    showHookTitle: false,
    activeBadge: 'none',
    directionalShadowRamp: true,
    directionalShadowOpacity: 0.88,
    directionalShadowWidth: 0.62,
  },
  {
    id: 'minimal-studio',
    name: 'Omar Hisham Studio (Ref 4)',
    subtitle: 'Cinematic Dark Minimalism',
    description: 'Dark studio spotlight atmosphere with contemplative reciter portrait, authentic Arabic calligraphy, and pure white typography.',
    layoutMode: 'reciter-focus',
    accentColor: '#E2E8F0',
    secondaryColor: '#94A3B8',
    badgeText: '● CONTEMPLATIVE • 4K UHD',
    badgeDotColor: '#94A3B8',
    hookTitle: 'SOUL TOUCHING RECITATION',
    hookSubtitle: 'Reflect Upon The Divine Words',
    bgPresetUrl: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?q=80&w=1920&auto=format&fit=crop',
    bgOverlayOpacity: 0.78,
    bgOverlayColor: '#050508',
    bgBlur: 16,
    showArchFrame: false,
    showArabesqueCorners: false,
    showSunRays: false,
    showGoldenSparks: false,
    goldGradientText: false,
    reciterPortraitPosition: 'left',
    reciterPortraitFrameStyle: 'feathered-bleed',
    reciterPortraitFeatherWidth: 0.40,
    titleLanguageMode: 'calligraphy-english',
    showHookTitle: false,
    activeBadge: 'none',
    directionalShadowRamp: true,
    directionalShadowOpacity: 0.94,
    directionalShadowWidth: 0.65,
  },
  {
    id: 'moonlit-night',
    name: 'Muhammad Dibirov Night (Ref 5)',
    subtitle: 'Atmospheric Moonlit Horizon',
    description: 'Dramatic moonlit night sky with reciter portrait, Arabic calligraphy crest, monumental bold English title, and relaxing recitation hook.',
    layoutMode: 'reciter-focus',
    accentColor: '#60A5FA',
    secondaryColor: '#BFDBFE',
    badgeText: '● DEEP FOCUS • 4K UHD',
    badgeDotColor: '#60A5FA',
    hookTitle: 'VERY RELAXING RECITATION',
    hookSubtitle: 'Calm Your Heart & Mind',
    bgPresetUrl: 'https://images.unsplash.com/photo-1506703719100-a0f3a48c0f86?q=80&w=1920&auto=format&fit=crop',
    bgOverlayOpacity: 0.68,
    bgOverlayColor: '#030712',
    bgBlur: 10,
    showArchFrame: false,
    showArabesqueCorners: false,
    showSunRays: false,
    showGoldenSparks: false,
    goldGradientText: false,
    reciterPortraitPosition: 'left',
    reciterPortraitFrameStyle: 'feathered-bleed',
    reciterPortraitFeatherWidth: 0.38,
    titleLanguageMode: 'calligraphy-english',
    showHookTitle: true,
    activeBadge: 'none',
    directionalShadowRamp: true,
    directionalShadowOpacity: 0.90,
    directionalShadowWidth: 0.60,
  },
  {
    id: 'liquid-gold',
    name: 'Liquid Gold & Obsidian',
    subtitle: 'The 2026 Gold Standard',
    description: 'Ultra-luxurious 24K liquid gold calligraphy medallion, obsidian starry cosmos, and sleek frosted glass status chip.',
    layoutMode: 'split-screen',
    accentColor: '#F59E0B',
    secondaryColor: '#FDE68A',
    badgeText: '● FULL SURAH • 4K UHD',
    badgeDotColor: '#F59E0B',
    hookTitle: 'HEART SOOTHING RECITATION',
    hookSubtitle: 'Listen With Pure Focus & Presence',
    bgPresetUrl: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?q=80&w=1920&auto=format&fit=crop',
    bgOverlayOpacity: 0.65,
    bgOverlayColor: '#03050a',
    bgBlur: 6,
    showArchFrame: false,
    showArabesqueCorners: false,
    showSunRays: false,
    showGoldenSparks: false,
    goldGradientText: true,
    activeBadge: 'none',
    showHookTitle: true,
  },
  {
    id: 'emerald-sanctuary',
    name: 'Emerald Medina Sanctuary',
    subtitle: 'Peaceful & Spiritual',
    description: 'Deep Islamic emerald night backdrop with mint-leaf luminescence and heart-calming reflection typography.',
    layoutMode: 'split-screen',
    accentColor: '#10B981',
    secondaryColor: '#6EE7B7',
    badgeText: '● PEACE OF THE SOUL',
    badgeDotColor: '#10B981',
    hookTitle: 'CURE FOR ANXIETY & WORRY',
    hookSubtitle: 'Calm Your Heart & Find Inner Peace',
    bgPresetUrl: 'https://images.unsplash.com/photo-1448375240586-882707db888b?q=80&w=1920&auto=format&fit=crop',
    bgOverlayOpacity: 0.65,
    bgOverlayColor: '#02160e',
    bgBlur: 6,
    showArchFrame: false,
    showArabesqueCorners: false,
    showSunRays: false,
    showGoldenSparks: false,
    goldGradientText: true,
    activeBadge: 'none',
    showHookTitle: true,
  },
  {
    id: 'midnight-sapphire',
    name: 'Midnight Sapphire Cosmos',
    subtitle: 'Nocturnal Serenity',
    description: 'Dramatic nocturnal deep sapphire bokeh, cool moonlight volumetric back-glow, and high-contrast diamond-white typography.',
    layoutMode: 'centerpiece',
    accentColor: '#38BDF8',
    secondaryColor: '#BAE6FD',
    badgeText: '🌙 NIGHT RECITATION',
    badgeDotColor: '#38BDF8',
    hookTitle: 'LISTEN BEFORE SLEEPING',
    hookSubtitle: 'Protection, Peace & Deep Rest',
    bgPresetUrl: 'https://images.unsplash.com/photo-1518837695005-2083093ee35b?q=80&w=1920&auto=format&fit=crop',
    bgOverlayOpacity: 0.68,
    bgOverlayColor: '#040b18',
    bgBlur: 8,
    showArchFrame: false,
    showArabesqueCorners: false,
    showSunRays: false,
    showGoldenSparks: false,
    goldGradientText: false,
    activeBadge: 'none',
    showHookTitle: true,
  },
  {
    id: 'royal-amethyst',
    name: 'Royal Velvet & Gold',
    subtitle: 'Majestic & Emotional',
    description: 'Regal deep twilight plum & amethyst background with warm champagne gold calligraphy and celestial star-dust accents.',
    layoutMode: 'centerpiece',
    accentColor: '#C084FC',
    secondaryColor: '#FDE047',
    badgeText: '💎 EMOTIONAL RECITATION',
    badgeDotColor: '#C084FC',
    hookTitle: 'A VOICE THAT TOUCHES HEARTS',
    hookSubtitle: 'Tearful & Sincere Quranic Recitation',
    bgPresetUrl: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?q=80&w=1920&auto=format&fit=crop',
    bgOverlayOpacity: 0.62,
    bgOverlayColor: '#0d051a',
    bgBlur: 8,
    showArchFrame: false,
    showArabesqueCorners: false,
    showSunRays: false,
    showGoldenSparks: false,
    goldGradientText: true,
    activeBadge: 'none',
    showHookTitle: true,
  },
  {
    id: 'dusk-ember',
    name: 'Dusk Minarets & Sunset',
    subtitle: 'Warm Cinematic Sunset',
    description: 'Golden-hour warm desert sunset glow, soothing amber hues, radiant halo, and heart-touching reflection hook.',
    layoutMode: 'cinematic-hero',
    accentColor: '#FB923C',
    secondaryColor: '#FDE68A',
    badgeText: '🤲 DUAA & REFLECTION',
    badgeDotColor: '#FB923C',
    hookTitle: 'PROTECTION FROM ALL EVIL',
    hookSubtitle: 'Recite In Morning & Evening',
    bgPresetUrl: 'https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?q=80&w=1920&auto=format&fit=crop',
    bgOverlayOpacity: 0.58,
    bgOverlayColor: '#160803',
    bgBlur: 6,
    showArchFrame: false,
    showArabesqueCorners: false,
    showSunRays: false,
    showGoldenSparks: false,
    goldGradientText: true,
    activeBadge: 'none',
    showHookTitle: true,
  },
  {
    id: 'minimalist-luxury',
    name: 'Minimalist Obsidian Luxury',
    subtitle: 'Prestigious & Modern',
    description: 'Pure dark carbon background, sleek fine-line gold trim, pristine editorial typography, and generous cinematic whitespace.',
    layoutMode: 'cinematic-hero',
    accentColor: '#E2E8F0',
    secondaryColor: '#F59E0B',
    badgeText: '🎧 IMMERSIVE 3D AUDIO',
    badgeDotColor: '#F59E0B',
    hookTitle: 'FEEL THE NOBLE MAJESTY',
    hookSubtitle: 'High Fidelity Quranic Audio',
    bgPresetUrl: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?q=80&w=1920&auto=format&fit=crop',
    bgOverlayOpacity: 0.72,
    bgOverlayColor: '#030408',
    bgBlur: 6,
    showArchFrame: false,
    showArabesqueCorners: false,
    showSunRays: false,
    showGoldenSparks: false,
    goldGradientText: false,
    activeBadge: 'none',
    showHookTitle: true,
  },
  {
    id: 'celestial-dawn',
    name: 'Celestial Dawn God-Rays',
    subtitle: 'Epic Volumetric Light',
    description: 'Cinematic dawn clouds with radiant golden illuminated calligraphy.',
    layoutMode: 'high-impact-focus',
    accentColor: '#FBBF24',
    secondaryColor: '#FFFFFF',
    badgeText: '⭐ SURAH YOU MUST KNOW',
    badgeDotColor: '#F59E0B',
    hookTitle: 'POWERFUL RECITATION',
    hookSubtitle: 'Clear Audio & High Definition',
    bgPresetUrl: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?q=80&w=1920&auto=format&fit=crop',
    bgOverlayOpacity: 0.60,
    bgOverlayColor: '#02040a',
    bgBlur: 6,
    showArchFrame: false,
    showArabesqueCorners: false,
    showSunRays: false,
    showGoldenSparks: false,
    goldGradientText: true,
    activeBadge: 'none',
    showHookTitle: true,
  },
  {
    id: 'high-ctr-viral',
    name: 'High-Contrast Editorial Focus',
    subtitle: 'Engineered For Mobile Clarity',
    description: 'Optimized for small mobile feeds with crisp stacked typography, balanced emerald-amber contrast, and serene framing.',
    layoutMode: 'split-screen',
    accentColor: '#F59E0B',
    secondaryColor: '#FBBF24',
    badgeText: '🌙 NIGHT RECITATION',
    badgeDotColor: '#F59E0B',
    hookTitle: 'PEACE & DIVINE PROTECTION',
    hookSubtitle: 'Recite & Reflect Every Night',
    bgPresetUrl: 'https://images.unsplash.com/photo-1518837695005-2083093ee35b?q=80&w=1920&auto=format&fit=crop',
    bgOverlayOpacity: 0.65,
    bgOverlayColor: '#000000',
    bgBlur: 6,
    showArchFrame: false,
    showArabesqueCorners: false,
    showSunRays: false,
    showGoldenSparks: false,
    goldGradientText: true,
    activeBadge: 'none',
    showHookTitle: true,
  },
  {
    id: 'taraweeh-emerald',
    name: 'Taraweeh Emerald Sanctuary',
    subtitle: 'Congregational Prayer',
    description: 'Deep sacred emerald mosque atmosphere, radiant golden calligraphy arch, and emotional congregational prayer styling.',
    layoutMode: 'reciter-focus',
    accentColor: '#10B981',
    secondaryColor: '#F59E0B',
    badgeText: '🌙 তারাবীহ সালাত • TARAWEEH',
    badgeDotColor: '#10B981',
    hookTitle: 'মন জুড়ানো তারাবীহ সালাত',
    hookSubtitle: 'রাকআত ১ ও ২ • মন দিয়ে শুনুন',
    bgPresetUrl: 'https://images.unsplash.com/photo-1542816417-0983c9c9ad53?q=80&w=1920&auto=format&fit=crop',
    bgOverlayOpacity: 0.65,
    bgOverlayColor: '#021a11',
    bgBlur: 6,
    showArchFrame: true,
    showArabesqueCorners: true,
    showSunRays: true,
    showGoldenSparks: true,
    goldGradientText: true,
    activeBadge: 'taraweeh',
    showHookTitle: true,
    titleLanguageMode: 'bengali',
  },
  {
    id: 'night-prayer-gold',
    name: 'Tahajjud & Qiyam Sapphire',
    subtitle: 'Night Prayer',
    description: 'Nocturnal deep midnight sapphire bokeh, moonlight volumetric halo, and glowing gold prayer calligraphy.',
    layoutMode: 'reciter-focus',
    accentColor: '#38BDF8',
    secondaryColor: '#F59E0B',
    badgeText: '⭐ তাহাজ্জুদ ও কিয়াম • TAHAJJUD',
    badgeDotColor: '#38BDF8',
    hookTitle: 'রাতের নীরবতায় অশ্রুসিক্ত তিলাওয়াত',
    hookSubtitle: 'Tahajjud & Qiyam ul-Layl',
    bgPresetUrl: 'https://images.unsplash.com/photo-1518837695005-2083093ee35b?q=80&w=1920&auto=format&fit=crop',
    bgOverlayOpacity: 0.68,
    bgOverlayColor: '#040b18',
    bgBlur: 8,
    showArchFrame: false,
    showArabesqueCorners: true,
    showSunRays: false,
    showGoldenSparks: true,
    goldGradientText: true,
    activeBadge: 'tahajjud-qiyam',
    showHookTitle: true,
    titleLanguageMode: 'bengali',
  },
  // Backwards-compatible entries so existing projects load seamlessly
  {
    id: 'grand-gold-calligraphy',
    name: 'Grand Golden Calligraphy',
    subtitle: 'Royal Classic',
    description: 'Opulent royal gold calligraphy with dark backdrop and luminous amber accents.',
    layoutMode: 'split-screen',
    accentColor: '#F59E0B',
    secondaryColor: '#FBBF24',
    badgeText: '● FULL SURAH • 4K',
    badgeDotColor: '#F59E0B',
    hookTitle: 'HEART SOOTHING RECITATION',
    hookSubtitle: 'Listen With Presence of Heart',
    bgPresetUrl: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?q=80&w=1920&auto=format&fit=crop',
    bgOverlayOpacity: 0.5,
    bgOverlayColor: '#000000',
    showArchFrame: false,
    showArabesqueCorners: true,
    showSunRays: true,
    showGoldenSparks: true,
    goldGradientText: true,
  },
  {
    id: 'emerald-medina',
    name: 'Emerald Medina Arch',
    subtitle: 'Classic Green',
    description: 'Deep Islamic emerald green with intricate arabesque accents.',
    layoutMode: 'split-screen',
    accentColor: '#10B981',
    secondaryColor: '#34D399',
    badgeText: '● PEACE OF SOUL',
    badgeDotColor: '#10B981',
    hookTitle: 'BEAUTIFUL & PEACEFUL',
    hookSubtitle: 'Calm Your Heart & Mind',
    bgPresetUrl: 'https://images.unsplash.com/photo-1448375240586-882707db888b?q=80&w=1920&auto=format&fit=crop',
    bgOverlayOpacity: 0.52,
    bgOverlayColor: '#021a14',
    showArchFrame: false,
    showArabesqueCorners: true,
    showSunRays: false,
    showGoldenSparks: true,
    goldGradientText: true,
  },
  {
    id: 'cinematic-night',
    name: 'Cinematic Dark Bokeh',
    subtitle: 'Midnight Blue',
    description: 'Ultra-dark moody midnight atmosphere and celestial bokeh.',
    layoutMode: 'centerpiece',
    accentColor: '#38BDF8',
    secondaryColor: '#0284C7',
    badgeText: '🌙 NIGHT RECITATION',
    badgeDotColor: '#38BDF8',
    hookTitle: 'LISTEN BEFORE SLEEPING',
    hookSubtitle: 'Sleep In Peace & Protection',
    bgPresetUrl: 'https://images.unsplash.com/photo-1518837695005-2083093ee35b?q=80&w=1920&auto=format&fit=crop',
    bgOverlayOpacity: 0.58,
    bgOverlayColor: '#040914',
    showArchFrame: true,
    showArabesqueCorners: true,
    showSunRays: true,
    showGoldenSparks: true,
    goldGradientText: false,
  },
  {
    id: 'sunset-serenity',
    name: 'Warm Sunset & Minarets',
    subtitle: 'Desert Glow',
    description: 'Warm golden-hour desert sunset, soothing amber hues.',
    layoutMode: 'cinematic-hero',
    accentColor: '#FB923C',
    secondaryColor: '#F59E0B',
    badgeText: '🤲 DUAA & REFLECTION',
    badgeDotColor: '#FB923C',
    hookTitle: 'PROTECTION FROM EVIL',
    hookSubtitle: 'Recite Every Morning & Evening',
    bgPresetUrl: 'https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?q=80&w=1920&auto=format&fit=crop',
    bgOverlayOpacity: 0.46,
    bgOverlayColor: '#120702',
    showArchFrame: false,
    showArabesqueCorners: true,
    showSunRays: true,
    showGoldenSparks: true,
    goldGradientText: true,
  },
  {
    id: 'royal-velvet',
    name: 'Royal Velvet & Gold',
    subtitle: 'Purple Luxury',
    description: 'Regal deep indigo-purple and gold trim.',
    layoutMode: 'centerpiece',
    accentColor: '#C084FC',
    secondaryColor: '#F59E0B',
    badgeText: '💎 FULL SURAH',
    badgeDotColor: '#C084FC',
    hookTitle: 'EMOTIONAL RECITATION',
    hookSubtitle: 'A Recitation That Brings Tears',
    bgPresetUrl: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?q=80&w=1920&auto=format&fit=crop',
    bgOverlayOpacity: 0.52,
    bgOverlayColor: '#0c051a',
    showArchFrame: true,
    showArabesqueCorners: true,
    showSunRays: false,
    showGoldenSparks: true,
    goldGradientText: true,
  },
  {
    id: 'minimal-focus',
    name: 'Modern Editorial Focus',
    subtitle: 'High Contrast Calm',
    description: 'Split layout optimized for mobile clarity and dignified visual hierarchy.',
    layoutMode: 'split-screen',
    accentColor: '#F59E0B',
    secondaryColor: '#FBBF24',
    badgeText: '● TADABBUR & REFLECTION',
    badgeDotColor: '#F59E0B',
    hookTitle: 'REFLECT UPON THE VERSES',
    hookSubtitle: 'Virtues, Meanings & Tranquility',
    bgPresetUrl: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?q=80&w=1920&auto=format&fit=crop',
    bgOverlayOpacity: 0.65,
    bgOverlayColor: '#000000',
    showArchFrame: false,
    showArabesqueCorners: true,
    showSunRays: false,
    showGoldenSparks: false,
    goldGradientText: true,
  },
  {
    id: 'dramatic-clouds',
    name: 'Epic Storm & God-Rays',
    subtitle: 'Atmospheric Rays',
    description: 'Dramatic volumetric god-rays piercing heavy cinematic clouds.',
    layoutMode: 'high-impact-focus',
    accentColor: '#FBBF24',
    secondaryColor: '#FFFFFF',
    badgeText: '⭐ 4K ULTRA HD',
    badgeDotColor: '#FBBF24',
    hookTitle: 'POWERFUL RECITATION',
    hookSubtitle: 'Clear Audio & High Definition',
    bgPresetUrl: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?q=80&w=1920&auto=format&fit=crop',
    bgOverlayOpacity: 0.48,
    bgOverlayColor: '#000000',
    showArchFrame: false,
    showArabesqueCorners: true,
    showSunRays: true,
    showGoldenSparks: true,
    goldGradientText: true,
  },
  {
    id: 'sacred-arch',
    name: 'Andalusian Moorish Arch',
    subtitle: 'Sacred Heritage',
    description: 'Classic Moorish horseshoe arch enclosing the scripture.',
    layoutMode: 'centerpiece',
    accentColor: '#D97706',
    secondaryColor: '#F59E0B',
    badgeText: '🎧 USE HEADPHONES',
    badgeDotColor: '#D97706',
    hookTitle: 'IMMERSIVE 3D AUDIO',
    hookSubtitle: 'Experience the Sacred Words',
    bgPresetUrl: 'https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?q=80&w=1920&auto=format&fit=crop',
    bgOverlayOpacity: 0.55,
    bgOverlayColor: '#080502',
    showArchFrame: true,
    showArabesqueCorners: true,
    showSunRays: false,
    showGoldenSparks: true,
    goldGradientText: true,
  },
];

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
  bgType: 'preset',
  bgPresetUrl: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?q=80&w=1920&auto=format&fit=crop',
  bgCustomUrl: undefined,
  bgCapturedDataUrl: undefined,
  bgGradientFrom: '#03050a',
  bgGradientTo: '#0b1329',
  bgGradientAngle: 135,
  bgOverlayOpacity: 0.5,
  bgOverlayColor: '#03050a',
  bgBlur: 0,
  bgVignette: true,

  // Scripture & Calligraphy Centerpiece
  showSurahCalligraphy: true,
  surahCalligraphyScale: 1.15,
  surahCalligraphyColor: '#F59E0B',
  surahCalligraphyGlow: true,
  calligraphyMedallion: true,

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

  // High-Impact Hook / Title Banner
  showHookTitle: true,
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

  // Reciter Portrait Feature (Default Enabled for Professional YouTube Thumbnails)
  showReciterPortrait: true,
  reciterPortraitSource: 'auto',
  reciterPortraitCustomUrl: undefined,
  reciterPortraitPosition: 'right',
  reciterPortraitFrameStyle: 'feathered-bleed',
  reciterPortraitFeatherWidth: 0.38,
  reciterPortraitScale: 1.15,
  reciterPortraitOffsetX: 0,
  reciterPortraitOffsetY: 0,
  reciterPortraitFlip: false,
  reciterPortraitBottomFade: true,
  reciterPortraitShadow: true,
  reciterPortraitGlow: false,
  directionalShadowRamp: true,
  directionalShadowOpacity: 0.90,
  directionalShadowWidth: 0.65,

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
  bgFilmGrain: 0,
  geometricLatticeOpacity: 0,
  mushafBorderStyle: 'none',

  // Portrait Lighting Harmony
  reciterPortraitExposure: 1.0,
  reciterPortraitContrast: 1.0,
  reciterPortraitSaturation: 1.0,
  reciterPortraitWarmth: 0,
  reciterPortraitRimColor: undefined,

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
