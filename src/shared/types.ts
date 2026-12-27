// ==========================================
// 1. Scripture & Word Data Models
// ==========================================
export interface QuranWord {
  id: number;
  location: string;    // "surah:ayah:word" e.g. "1:1:1"
  surah: number;
  ayah: number;
  word: number;        // 1-based index within the Ayah
  text: string;        // Vocalized Arabic word or Ayah numeral
  hasWaqf?: boolean;   // Whether this word carries a waqf pause sign or presentation form stop
  waqfMark?: string;   // Extracted Unicode waqf glyph(s) rendered with safe RTL spacing
  isAyahEnd?: boolean; // True when token represents the verse-end marker
}

export interface AyahChunk {
  id: string;
  chunkIndex: number;
  totalChunks: number;
  startWordIndex: number;
  endWordIndex: number;
  startMs: number;
  endMs: number;
  words: QuranWord[];
  primaryTranslation?: string;
  secondaryTranslation?: string;
}

export type ScriptType = 'qpc-nastaleeq' | 'indopak-nastaleeq' | 'imlaei';

export interface SurahMeta {
  number: number;
  nameArabic: string;
  nameTransliterated: string;
  nameEnglish: string;
  totalAyahs: number;
  revelationType: 'Meccan' | 'Medinan';
}

// ==========================================
// 2. Recitation & Synchronization
// ==========================================
export interface ReciterInfo {
  id?: string;
  slug?: string;            // Local recitation library folder slug
  hasLocalLibrary?: boolean;// True when local continuous .m4a + timestamps are ready on disk
  localSurahCount?: number; // Number of surahs found in local library for this reciter
  name: string;
  nameBn?: string;          // Optional custom Bengali display name
  nameAr?: string;          // Optional custom Arabic display name
  style: string;            // "Murattal" | "Mujawwad" | "Warsh"
  link: string;             // Base CDN URL
  segments_url?: string;    // Compressed timing manifest URL
  img?: string;
  local_img?: string;       // High-resolution local portrait asset (reciter_images/<slug>.<ext>)
  bio?: string;
  source?: string;
  isCustom?: boolean;       // True when overridden by a custom/local reciter identity
}

export interface SavedCustomReciter {
  id: string;
  name: string;
  style?: string;
  nameBn?: string;
  nameAr?: string;
  imagePath?: string;
  createdAt: number;
}

export interface LocalLibraryStatus {
  rootPath: string | null;
  configuredRootPath?: string | null;
  availableSlugs: string[];
  surahCountsBySlug: Record<string, number>;
  totalAvailableReciters: number;
}

export interface LocalSurahBundle {
  reciterSlug: string;
  surahNumber: number;
  audioPath: string;
  audioFileName: string;
  audioDurationSeconds: number | null;
  timestampPath: string;
  timestampJson: string;
}

export interface WordSegment {
  wordIndex: number;        // 1-based index matching QuranWord.word
  startMs: number;          // Start timestamp in milliseconds
  endMs: number;            // End timestamp in milliseconds
}

export interface AyahTimingManifestEntry {
  surah_number: number;
  ayah_number: number;
  audio_url: string;
  duration: number | null;
  segments: [number, number, number][]; // [word_pos, start_ms, end_ms]
}

export type AyahTimingManifest = Record<string, AyahTimingManifestEntry>; // Key: "surah:ayah"

export interface AyahAudioData {
  audioUrl: string;
  durationInSeconds: number;
  segments: WordSegment[];
}

export interface WhisperWordInterval {
  start_ms: number;
  end_ms: number;
  is_repeat?: boolean;
}

export interface WhisperWordTiming {
  word_index: number;
  text_uthmani: string;
  start_ms: number;
  end_ms: number;
  matched?: boolean;
  intervals?: WhisperWordInterval[];
}

export interface WhisperTimelineSegment {
  word_index: number;
  text_uthmani?: string;
  start_ms: number;
  end_ms: number;
  is_repeat?: boolean;
}

export interface WhisperAyahTiming {
  ayah_number: number;
  text_uthmani: string;
  start_ms: number;
  end_ms: number;
  duration_ms: number;
  word_count: number;
  words: WhisperWordTiming[];
  timeline_segments?: WhisperTimelineSegment[];
}

export interface WhisperPreambleItem {
  text: string;
  start_ms: number;
  end_ms: number;
  duration_ms: number;
  word_count?: number;
  words?: WhisperWordTiming[];
  timeline_segments?: WhisperTimelineSegment[];
}

export interface WhisperPreamble {
  has_istiadha: boolean;
  istiadha?: WhisperPreambleItem | null;
  has_basmala: boolean;
  basmala?: WhisperPreambleItem | null;
}

export interface WhisperTimestampManifest {
  surah_number: number;
  surah_name_ar: string;
  surah_name_en: string;
  start_ayah: number;
  end_ayah: number;
  is_partial: boolean;
  total_duration_ms: number;
  parts_processed?: number;
  model_used?: string;
  model_choice?: string;
  requested_model_choice?: string;
  fallback_used?: boolean;
  device?: string;
  compute_type?: string;
  preamble?: WhisperPreamble;
  ayahs: WhisperAyahTiming[];
  is_video?: boolean;
  video_url?: string | null;
  audio_url?: string | null;
  filename?: string;
}

export interface WhisperSalatAyahTiming extends WhisperAyahTiming {
  segment_id?: number;
  segment_label?: string;
  surah_number: number;
  surah_name_en: string;
  surah_name_ar: string;
}

export interface WhisperSalatSegment {
  segment_id: number;
  label: string;
  surah_number: number;
  surah_name_ar: string;
  surah_name_en: string;
  start_ayah: number;
  end_ayah: number;
  is_partial: boolean;
  start_sec: number;
  end_sec: number;
  start_ms: number;
  end_ms: number;
  duration_ms: number;
  preamble?: WhisperPreamble;
  ayahs: WhisperSalatAyahTiming[];
}

export interface SalatJammatManifest {
  mode: 'salat_jammat' | string;
  total_duration_ms: number;
  segments_count: number;
  model_used?: string;
  model_choice?: string;
  requested_model_choice?: string;
  fallback_used?: boolean;
  device?: string;
  compute_type?: string;
  segments: WhisperSalatSegment[];
  all_ayahs?: WhisperSalatAyahTiming[];
  is_video?: boolean;
  video_url?: string | null;
  audio_url?: string | null;
  filename?: string;
}

export type UnifiedTimestampManifest = WhisperTimestampManifest | SalatJammatManifest;

export function isSalatJammatManifest(
  manifest: UnifiedTimestampManifest | null | undefined
): manifest is SalatJammatManifest {
  if (!manifest) return false;
  return (
    (manifest as SalatJammatManifest).mode === 'salat_jammat' ||
    Array.isArray((manifest as SalatJammatManifest).segments)
  );
}

// ==========================================
// 3. Translation Data Models
// ==========================================
export type TranslationFileContent = Record<string, { t: string }>; // Key: "surah:ayah"

export interface TranslationSelection {
  language: string;
  translatorFile: string;
  displayName: string;
}

// ==========================================
// 4. Composition Props & Studio State
// ==========================================
export interface AyahSequenceData {
  surah: number;
  ayah: number;
  surahNameArabic: string;
  surahNameTransliterated: string;
  surahNameLocalized?: string;
  ayahLabelLocalized?: string;
  words: QuranWord[];
  primaryTranslation?: string;
  secondaryTranslation?: string;
  audioUrl: string;
  durationInFrames: number;
  segments: WordSegment[];
  audioStartMs?: number;
  audioEndMs?: number;
  preambleType?: 'taawwudh' | 'bismillah';
  isSeparatePreambleAudio?: boolean; // True when audioUrl is standalone (not part of continuous full-surah audio)
  preamblePlaybackRate?: number;     // Playback rate for standalone preamble audio (default 1.0)
  isInterstitial?: boolean;
  interstitialTitle?: string;
  interstitialSubtitle?: string;
  segmentId?: number | string;
  segmentLabel?: string;
  segmentStartAyah?: number;
  segmentEndAyah?: number;
}

export type TransitionType =
  | 'crossfade'
  | 'zoom-fade'
  | 'blur-fade'
  | 'slide-left'
  | 'dip-black'
  | 'cut';

export interface BackgroundClip {
  id: string;
  type: 'image' | 'video' | 'preset';
  source: string;
  name: string;
  percentage?: number; // Visualization time percentage (0 to 100), sums to 100% across all clips
  durationRatio: number; // Proportional ratio (kept in sync with percentage)
  speed: number;
  autoFitSpeed?: boolean; // When true (default: true for video), slows down video to reach from start to end without repeating
  loopVideo?: boolean; // When true, video repeats seamlessly at `speed` across its slot instead of slowing down; overrides autoFitSpeed
  sourceDurationSeconds?: number; // Probed natural duration of source video file (in seconds)
  trimStartSeconds: number;
  trimEndSeconds?: number;
  kenBurns?: boolean;
  transition: TransitionType;
  transitionDurationFrames: number;
}

export type ScriptBlockType = 'arabic' | 'primary' | 'secondary';

export type VerticalAlignmentType = 'middle' | 'top' | 'bottom' | 'split';

export type TextAnimationIn =
  | 'float-up'
  | 'fade'
  | 'blur-fade'
  | 'scale-up'
  | 'rtl-ink-reveal'
  | 'word-cascade'
  | 'soft-expand'
  | 'split-curtain'
  | 'drift-rtl'
  | 'none';

export type TextAnimationOut =
  | 'fade'
  | 'float-up'
  | 'float-down'
  | 'blur-fade'
  | 'scale-down'
  | 'rtl-ink-fade'
  | 'drift-ltr'
  | 'none';

export type KenBurnsMotionType =
  | 'zoom-in'
  | 'zoom-out'
  | 'pan-left'
  | 'pan-right'
  | 'diagonal-drift'
  | 'breathing'
  | 'orbital';

export type KenBurnsIntensity = 'subtle' | 'medium' | 'dramatic';

export type AmbientEffectType =
  | 'none'
  | 'golden-dust'
  | 'light-rays'
  | 'aurora-halo'
  | 'falling-petals'
  | 'twilight-stars'
  | 'rain-bokeh'
  | 'lantern-glow';

export type ReadingProgressBarStyle =
  | 'none'
  | 'bottom-line'
  | 'top-shimmer'
  | 'ayah-dots';

export type ArabicSurfaceEffect =
  | 'none'
  | 'gilded-luster'
  | 'soft-breathe'
  | 'embossed-depth'
  | 'sacred-bloom'
  | 'golden-mist';

export type ArabicPlateStyle =
  | 'none'
  | 'soft-aura'
  | 'frosted-glass'
  | 'manuscript-ribbon'
  | 'royal-cartouche';

export type SubtitleTextEffect =
  | 'clean'
  | 'crisp-shadow'
  | 'word-fade-in'
  | 'glass-pill';

export type ColorGradePresetId =
  | 'natural'
  | 'midnight-tahajjud'
  | 'madinah-gold'
  | 'fajr-mist'
  | 'desert-parchment'
  | 'sacred-noir';

export type BackgroundGradientScrim = 'none' | 'center-band' | 'bottom-fade' | 'top-bottom';

export type MushafFrameStyle = 'none' | 'hairline-divider' | 'corner-arabesque' | 'illuminated-arch';

export type AudioReverbPreset = 'none' | 'studio-soft' | 'masjid-gentle';

export interface AyahFontOverride {
  arabicFontSize?: number;
  primaryFontSize?: number;
  secondaryFontSize?: number;
  verticalAlignment?: VerticalAlignmentType;
  verticalOffset?: number; // In pixels (-650 to +650)
  contentWidthPercent?: number; // In percent (50 to 98)
  animationIn?: TextAnimationIn | 'inherit';
  animationOut?: TextAnimationOut | 'inherit';
}

export type IntroMode = 'preset' | 'custom-video';

export type IntroPresetId =
  | 'golden-elegance'
  | 'modern-minimal'
  | 'sacred-geometry'
  | 'cinematic-reveal'
  | 'islamic-calligraphy';

export type OutroMode = 'preset' | 'custom-video';

export type OutroPresetId =
  | 'golden-sadaqallah'
  | 'peaceful-closure'
  | 'sacred-geometry'
  | 'modern-subscribe'
  | 'cinematic-fade';

export type TitleCardPresetId =
  | 'royal-gold'
  | 'celestial-emerald'
  | 'cinematic-glass'
  | 'minimal-noir'
  | 'sacred-medina';

export type PreambleAnimationStyle =
  | 'calligraphy-reveal'
  | 'royal-tughra'
  | 'illuminated-arch'
  | 'celestial-glow'
  | 'minimal-sacred'
  | 'classic-verse';

export type TaawwudhAudioSource = 'qari' | 'custom-audio' | 'embedded';
export type BismillahAudioSource = 'main-qari' | 'specific-qari' | 'custom-audio' | 'embedded';

export type WaveformType =
  | 'smooth-wave'
  | 'mirrored-bars'
  | 'gradient-bars'
  | 'circular-halo'
  | 'dual-symmetrical-wave'
  | 'dotted-matrix'
  | 'minimal-line-pulse';

export type AyahEndMarkerStyle = 'ornate' | 'plain' | 'hidden';
export type ArabicHighlightStyle =
  | 'glow'
  | 'tint'
  | 'focus-dim'
  | 'underline'
  | 'gold-leaf'
  | 'spotlight-pill'
  | 'warm-halo'
  | 'double-shimmer';
export type ArabicShadowStrength = 'soft' | 'crisp' | 'deep';
export type ExportQualityPreset = 'fast' | 'balanced' | 'master';
export type ExportPerformanceMode = 'balanced' | 'high' | 'turbo';

export interface AudioWaveformEnvelope {
  sampleRateHz: number;
  durationSeconds: number;
  amplitudesB64: string; // Base64 Uint8Array [0..255] quantized RMS envelope
}

export interface VideoTemplateConfig {
  // Scripture Selection
  surahNumber: number;
  fromAyah: number;
  toAyah: number;
  includeTaawwudh?: boolean;
  taawwudhAudioSource?: TaawwudhAudioSource;
  taawwudhReciterIndex?: number;
  taawwudhCustomAudioPath?: string;
  taawwudhCustomAudioDurationSeconds?: number;
  taawwudhCustomAudioFileName?: string;
  taawwudhEmbeddedDurationSeconds?: number;
  includeBismillah?: boolean;
  bismillahAudioSource?: BismillahAudioSource;
  bismillahReciterIndex?: number;
  bismillahCustomAudioPath?: string;
  bismillahCustomAudioDurationSeconds?: number;
  bismillahCustomAudioFileName?: string;
  bismillahEmbeddedDurationSeconds?: number;
  preambleAnimationStyle?: PreambleAnimationStyle;
  preambleThemeColor?: string;
  preambleShowTranslation?: boolean;
  preambleShowKaraoke?: boolean;
  recitationMode?: 'single-surah' | 'salat-jammat';
  salatSegments?: WhisperSalatSegment[];
  islamicPracticeId?: string;
  showPracticeBadgeInTitleCard?: boolean;

  // Scripture Typography & Styling
  script: ScriptType;
  selectedQuranFont: string;
  arabicFontSize: number;
  arabicLineHeight: number;
  arabicTextColor: string;
  arabicActiveColor: string;
  arabicActiveGlow: boolean;
  arabicHighlightStyle?: ArabicHighlightStyle;
  arabicActiveScale?: number;             // 1.00 to 1.12 (1.00 = no size jump)
  arabicHighlightTransitionMs?: number;   // 0 to 300ms smooth transition
  arabicPauseBridgeMs?: number;           // 0 to 1200ms inter-word pause bridge
  arabicShadowStrength?: ArabicShadowStrength;
  arabicTextScrim?: number;               // 0.0 to 0.6 localized contrast scrim
  arabicSurfaceEffect?: ArabicSurfaceEffect; // Sculpted / illuminated effect across the Arabic sentence
  arabicPlateStyle?: ArabicPlateStyle;    // Ornamental backdrop plate framing the Arabic sentence
  ayahEndMarkerStyle?: AyahEndMarkerStyle;
  enableRecitedWordTrail?: boolean;       // 3-state flow: Upcoming (70%) -> Active (100%) -> Recited (94%)
  mushafFrameStyle?: MushafFrameStyle;    // Dignified Mushaf framing / ornamental divider

  // Per-Ayah Custom Font Size Overrides (Key: `${surah}:${ayah}`)
  ayahFontOverrides?: Record<string, AyahFontOverride>;
  autoAdjustFontSizeByLength?: boolean;
  textScaleMultiplier?: number;            // Global scale multiplier (0.8x to 2.0x, default 1.0, recommended 1.5 for mobile)
  enableAyahChunking?: boolean;             // Divide long Ayahs into natural Waqf/pause phrases (default: false)
  maxWordsPerChunk?: number;               // Word ceiling per chunk (6 to 18 words, default: 10)
  chunkTransition?: 'fade' | 'float-up' | 'none'; // Transition between Ayah chunks (default: 'fade')
  splitTranslationsWithChunks?: boolean;   // Synchronously paginate translations per chunk (default: true)
  translationChunkMode?: 'sentence-hold' | 'weighted-clause'; // Hold full sentences across chunks vs weighted clause split (default: 'sentence-hold')

  // Subtitles
  showPrimaryTranslation: boolean;
  primaryTranslationLang: string;
  primaryTranslationFile: string;
  primaryFontSize: number;
  primaryTextColor: string;

  showSecondaryTranslation: boolean;
  secondaryTranslationLang: string;
  secondaryTranslationFile: string;
  secondaryFontSize: number;
  secondaryTextColor: string;

  // Layout, Reordering, Alignment & Container
  scriptLayoutOrder?: ScriptBlockType[];
  showTranslationContainer?: boolean;
  subtitleTextEffect?: SubtitleTextEffect;
  textAlignment?: 'center' | 'left' | 'right';
  verticalAlignment?: VerticalAlignmentType;
  verticalCustomOffset?: number; // In pixels (-650 to +650, default 0)
  shortsSafePadding?: boolean; // Automatically clear Shorts / Reels UI overlays in 9:16 portrait mode (default: true)
  contentWidthPercent?: number; // Content container width percentage (50% to 98%, default 75)
  showSurahHeader?: boolean;
  headerLanguage?: string;
  showSalatInterstitialCards?: boolean; // When true (default: true), shows transition cards during prayer segment pauses
  hiddenSalatSegmentCards?: Array<number | string>; // Specific segment IDs whose transition cards should be hidden

  // Scripture & Subtitle In/Out Motion Animations
  animationIn: TextAnimationIn;
  animationOut: TextAnimationOut;
  animationDurationFrames: number; // e.g. 10 to 30 frames (default 18)
  staggerSubtitles?: boolean; // When true, subtitles glide in 4 frames after Arabic text

  // Layout & Background
  aspectRatio: '16:9' | '9:16' | '1:1';
  backgroundType: 'video' | 'image' | 'preset';
  backgroundPath: string;
  backgroundClips: BackgroundClip[];
  defaultTransition: TransitionType;
  overlayOpacity: number;       // 0.2 to 0.85
  vignetteIntensity: number;    // 0.0 to 1.0
  kenBurnsEffect: boolean;
  kenBurnsMotion?: KenBurnsMotionType;    // Camera choreography for single-photo / image backgrounds
  kenBurnsIntensity?: KenBurnsIntensity;  // Subtle, medium, or dramatic motion depth
  ambientEffect?: AmbientEffectType;      // Living atmospheric particles / light rays / bokeh overlay
  ambientEffectIntensity?: number;        // 0.15 to 1.0
  ambientEffectSpeed?: number;            // 0.4 to 1.8 playback tempo multiplier
  ambientEffectColor?: string;            // Optional override hex (defaults to accent/active color)
  bgBreathPulse?: boolean;                // Gentle breathing vignette/luminance pulse for static photos
  readingProgressBar?: ReadingProgressBarStyle; // Subtle recitation pacing indicator
  backgroundColorGrade?: ColorGradePresetId;
  backgroundBlur?: number;                // 0 to 14px depth-of-field background blur
  backgroundFilmGrain?: number;           // 0 to 10 subtle cinema grain
  backgroundGradientScrim?: BackgroundGradientScrim;
  enableLetterbox?: boolean;
  geometricWatermarkOpacity?: number;     // 0.0 to 0.15 subtle static Islamic geometric pattern
  recitationVideoPath?: string;
  useRecitationVideoAsBackground?: boolean;
  useRecitationVideoAudio?: boolean;
  recitationVideoDurationSeconds?: number;
  recitationVideoFileName?: string;

  // Audio & Waveform
  reciterIndex: number;
  customReciterEnabled?: boolean;
  customReciterName?: string;
  customReciterStyle?: string;
  customReciterNameBn?: string;
  customReciterNameAr?: string;
  customReciterImagePath?: string;
  recitationSpeed: number;      // 0.75x to 1.25x (default 1.0)
  recitationSourceMode?: 'auto-library' | 'cdn-per-ayah' | 'custom-file';
  localLibraryRoot?: string;
  recitationAudioMode?: 'cdn-per-ayah' | 'full-surah-file';
  audioLoudnessNorm?: boolean;            // -14 LUFS broadcast loudness normalization
  audioVoiceWarmth?: boolean;             // Gentle high-pass + studio voice warmth EQ
  audioReverbPreset?: AudioReverbPreset;
  audioFadeOutSeconds?: number;           // 0 to 4s graceful end fade-out
  customAudioPath?: string;
  customAudioDurationSeconds?: number;
  customAudioFileName?: string;
  customTimestampPath?: string;
  hasCustomTimestamp?: boolean;
  showWaveform: boolean;
  waveformType: WaveformType;
  waveformColor: string;
  waveformColorSecondary?: string;
  waveformHeight: number;
  waveformWidth?: number;       // Percentage of canvas width (e.g. 50% to 100%, default 92%)
  waveformAmplitude?: number;   // Dynamic gain multiplier (e.g. 1.0 to 3.5, default 2.2)
  waveformPositionY: number;   // Percentage from top (e.g. 78%)
  waveformGlow?: boolean;       // Enable neon drop-shadow glow (default: true)
  waveformGlowIntensity?: number; // 0 to 3 (default: 1.5)
  waveformFillArea?: boolean;   // Translucent gradient fill under wave (default: false)
  waveformBarWidth?: number;    // Width of bars in px (2 to 14, default: 6)
  waveformSampleCount?: number; // Number of sample points (32, 48, 64, 96, 128, default: 64)
  waveformCircularRadius?: number; // Radius for circular-halo mode in px (default: 130)
  waveformOpacity?: number;     // Waveform layer opacity (0.2 to 1.0, default: 0.9)

  // Branding
  showBranding: boolean;
  logoPath?: string;
  channelHandle: string;
  brandingPosition: 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left';
  brandingScale: number;

  // Channel Intro Video Bumper
  enableIntroVideo?: boolean;
  introMode?: IntroMode;
  introPreset?: IntroPresetId;
  introTitle?: string;
  introSubtitle?: string;
  introCustomLogo?: string;
  introThemeColor?: string;
  introVideoPath?: string;
  introVideoDurationSeconds?: number;
  skipIntroForShorts?: boolean;
  introMuted?: boolean;
  introTransition?: TransitionType;

  // Surah Title & Reciter Info Transition Screen (Plays immediately after Intro Video)
  enableSurahTitleCard?: boolean;
  titleCardDurationSeconds?: number;
  titleCardPreset?: TitleCardPresetId;
  titleCardThemeColor?: string;
  titleCardScale?: number;            // Scale multiplier for title card elements (0.8 to 1.35, default: 1.0)
  titleCardWidthPercent?: number;     // Width percentage of title card relative to canvas (60% to 98%, default: 86%)
  showReciterInTitleCard?: boolean;
  showStyleInTitleCard?: boolean;
  showVerseRangeInTitleCard?: boolean;
  showTranslationInTitleCard?: boolean;
  titleCardTransition?: TransitionType;
  skipTitleCardForShorts?: boolean;

  // Channel Ending / Outro Video Bumper
  enableOutroVideo?: boolean;
  outroMode?: OutroMode;
  outroPreset?: OutroPresetId;
  outroTitle?: string;
  outroSubtitle?: string;
  outroCustomLogo?: string;
  outroThemeColor?: string;
  outroVideoPath?: string;
  outroVideoDurationSeconds?: number;
  skipOutroForShorts?: boolean;
  outroMuted?: boolean;
  outroTransition?: TransitionType;

  // Video Output
  fps: 30 | 60;
  resolution: '1080p' | '4k' | '720p';
  exportQuality?: ExportQualityPreset;
  exportPerformanceMode?: ExportPerformanceMode;
  useGpuRasterization?: boolean;
  useHardwareEncoder?: boolean;
  customExportFileName?: string;
}

export interface HardwareEncoderInfo {
  ffmpegPath: string;
  isSystemFfmpeg: boolean;
  encoder: 'h264_nvenc' | 'h264_vaapi' | 'h264_amf' | 'h264_qsv' | 'h264_videotoolbox' | 'libx264';
  displayName: string;
  vendor: 'amd' | 'nvidia' | 'intel' | 'apple' | 'cpu';
  isHardware: boolean;
  vaapiDevice?: string;
  hwDecodeAccel?: 'vaapi' | 'cuda' | 'd3d11va' | 'qsv' | 'videotoolbox' | null;
  vramMB: number | null;
  gttMB?: number | null;
  systemRamMB?: number;
  recommendedConcurrency: number;
  recommended4kConcurrency: number;
  recommendedHighConcurrency: number;
  recommendedTurboConcurrency: number;
  recommendedHigh4kConcurrency: number;
  recommendedTurbo4kConcurrency: number;
  chromiumGl: 'angle' | 'angle-egl' | null;
  supportsHybridCompositor: boolean;
}

export type QuranVideoCompositionProps = {
  config: VideoTemplateConfig;
  ayahs: AyahSequenceData[];
  totalDurationInFrames: number;
  reciterInfo?: ReciterInfo;
  mediaServerPort?: number;
  fullAudioWaveformEnvelope?: AudioWaveformEnvelope;
  renderBackground?: boolean;
  [key: string]: unknown;
};

export interface RenderProgressPayload {
  jobId: string;
  progress: number;            // 0.0 to 1.0
  currentFrame?: number;
  totalFrames?: number;
  currentChunk?: number;
  totalChunks?: number;
  isResumed?: boolean;
  renderEstimatedTime?: number; // Estimated remaining time in ms
  status: 'rendering' | 'encoding' | 'completed' | 'failed' | 'cancelled';
  error?: string;
  message?: string;
}

export interface RenderSessionCheckResult {
  hasExistingSession: boolean;
  completedChunks: number;
  totalChunks: number;
  percentComplete: number;
  sessionId: string;
  outputPath: string;
}
