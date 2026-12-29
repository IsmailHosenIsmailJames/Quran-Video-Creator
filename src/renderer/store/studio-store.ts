import { create } from 'zustand';
import {
  VideoTemplateConfig,
  AyahSequenceData,
  AyahAudioData,
  ReciterInfo,
  LocalLibraryStatus,
  ScriptType,
  BackgroundClip,
  WordSegment,
  AyahFontOverride,
  QuranWord,
  WhisperTimestampManifest,
  WhisperSalatSegment,
  WhisperSalatAyahTiming,
  UnifiedTimestampManifest,
  isSalatJammatManifest,
  SavedCustomReciter,
} from '../../shared/types';
import {
  DEFAULT_TEMPLATE_CONFIG,
  BACKGROUND_PRESETS,
  SCRIPT_FONT_MAP,
  SCRIPT_LINE_HEIGHT_MAP,
  TA_AWWUDH_ARABIC_WORDS,
  TA_AWWUDH_TRANSLATIONS,
} from '../../shared/constants';
import {
  VIDEO_STYLE_PRESETS,
  VideoPresetScope,
  extractVideoPresetPatch,
  getVideoPresetScopeKeys,
} from '../../shared/video-presets';

export type ThumbnailPresetScope = 'design' | 'style' | 'full';
import { getIslamicPracticeById } from '../../shared/islamic-practices';
import {
  ThumbnailConfig,
  ThumbnailPresetId,
  ThumbnailCustomLayer,
  ThumbnailVariantSlot,
  ThumbnailExportResolution,
  TextStyleConfig,
  SavedThumbnailTemplate,
  extractReusableTemplateConfig,
  resolveLegacyFinishToTextStyle,
  cloneTextStyleConfig,
  DEFAULT_THUMBNAIL_CONFIG,
  resolveThumbnailPresetOption,
  THUMBNAIL_BADGE_PRESETS,
} from '../../shared/thumbnail-types';
import {
  YouTubeDescriptionOptions,
  DEFAULT_DESCRIPTION_OPTIONS,
  ChannelSeoProfile,
  DEFAULT_CHANNEL_SEO_PROFILE,
} from '../../shared/youtube-seo-generator';
import { getSurahByNumber } from '../../shared/surahs';
import { getLocalizedHeader, normalizeLanguageCode } from '../../shared/surah-localization';
import {
  validateAndParseTimestampJson,
  convertAyahToRelativeSegments,
  convertPreambleToRelativeSegments,
  allocateWallClockFrames,
  inspectManifestPreamble,
  ayahTimingToPreambleItem,
} from '../../shared/custom-timestamp-utils';

export type WorkspaceMode = 'video' | 'thumbnail' | 'publish';
export type TypographySubView = 'arabic' | 'translations' | 'overrides';
export type AudioSubView = 'source' | 'waveform' | 'mastering';
export type VisualsSubView = 'media' | 'effects';
export type BrandingSubView = 'identity' | 'bumpers';
export type StudioTabId =
  | 'scripture'
  | 'typography'
  | 'subtitles'
  | 'visuals'
  | 'audio'
  | 'branding'
  | 'thumbnail'
  | 'youtube';

let lastHistoryPushAt = 0;

const SCRIPTURE_RELOAD_KEYS: Array<keyof VideoTemplateConfig> = [
  'fps',
  'surahNumber',
  'fromAyah',
  'toAyah',
  'script',
  'reciterIndex',
  'recitationSpeed',
  'includeTaawwudh',
  'taawwudhAudioSource',
  'taawwudhReciterIndex',
  'taawwudhCustomAudioPath',
  'taawwudhEmbeddedDurationSeconds',
  'includeBismillah',
  'bismillahAudioSource',
  'bismillahReciterIndex',
  'bismillahCustomAudioPath',
  'bismillahEmbeddedDurationSeconds',
  'primaryTranslationLang',
  'primaryTranslationFile',
  'secondaryTranslationLang',
  'secondaryTranslationFile',
  'showPrimaryTranslation',
  'showSecondaryTranslation',
  'recitationAudioMode',
  'customAudioPath',
  'customTimestampPath',
  'recitationVideoPath',
  'useRecitationVideoAudio',
  'useRecitationVideoAsBackground',
];

const BUMPER_DURATION_KEYS: Array<keyof VideoTemplateConfig> = [
  'enableIntroVideo',
  'introMode',
  'introVideoPath',
  'introVideoDurationSeconds',
  'skipIntroForShorts',
  'enableSurahTitleCard',
  'titleCardDurationSeconds',
  'skipTitleCardForShorts',
  'enableOutroVideo',
  'outroMode',
  'outroVideoPath',
  'outroVideoDurationSeconds',
  'skipOutroForShorts',
  'aspectRatio',
];

function doesDiffRequireScriptureReload(partial: Partial<VideoTemplateConfig>): boolean {
  return SCRIPTURE_RELOAD_KEYS.some((k) => partial[k] !== undefined);
}

function doesDiffAffectBumperFrames(partial: Partial<VideoTemplateConfig>): boolean {
  return BUMPER_DURATION_KEYS.some((k) => partial[k] !== undefined);
}

function doesConfigsDiffRequireReload(
  a: VideoTemplateConfig,
  b: VideoTemplateConfig
): boolean {
  return SCRIPTURE_RELOAD_KEYS.some((k) => a[k] !== b[k]);
}

interface StudioState {
  config: VideoTemplateConfig;
  ayahs: AyahSequenceData[];
  totalDurationInFrames: number;
  isLoading: boolean;
  statusMessage: string;

  // Playhead & Playback Sync
  currentFrame: number;
  isPlaying: boolean;

  availableLanguages: string[];
  translatorsPrimary: string[];
  translatorsSecondary: string[];
  reciters: ReciterInfo[];
  localLibraryStatus: LocalLibraryStatus | null;

  workspaceMode: WorkspaceMode;
  activeTab: StudioTabId;
  typographySubView: TypographySubView;
  audioSubView: AudioSubView;
  visualsSubView: VisualsSubView;
  brandingSubView: BrandingSubView;
  isSidebarCollapsed: boolean;
  sidebarWidth: number;
  isTimelineCollapsed: boolean;
  searchFilterQuery: string;
  isProMode: boolean;
  activeVideoPresetId: string | null;
  activeVideoPresetScope: VideoPresetScope;
  isSafeZoneOverlayEnabled: boolean;
  previewQuality: 'full' | 'half' | 'quarter';
  isHelpModalOpen: boolean;
  isCommandPaletteOpen: boolean;
  isExportModalOpen: boolean;
  isThumbnailModalOpen: boolean;
  thumbnailConfig: ThumbnailConfig;
  seoTitle: string;
  seoTitleManuallyEdited: boolean;
  seoAltTitles: string[];
  seoCustomDescription: string | null;
  seoCustomTags: string[] | null;
  seoChapterLabelOverrides: Record<number, string>;
  seoOptions: YouTubeDescriptionOptions;
  channelSeoProfile: ChannelSeoProfile;

  // Custom AI / Whisper Alignment Data (Single Surah or Salat Jama'ah)
  customTimestamp: UnifiedTimestampManifest | null;
  customTimestampPath: string | null;
  customTimestampError: string | null;

  // Undo / Redo Config History
  pastConfigs: VideoTemplateConfig[];
  futureConfigs: VideoTemplateConfig[];
  canUndo: boolean;
  canRedo: boolean;

  // Thumbnail Undo / Redo & Interactive Layer Selection
  pastThumbnailConfigs: ThumbnailConfig[];
  futureThumbnailConfigs: ThumbnailConfig[];
  canUndoThumbnail: boolean;
  canRedoThumbnail: boolean;
  selectedThumbnailLayerId: string | null;
  sidebarAutoFollowSelection: boolean;
  thumbnailFocusField: 'text' | null;
  copiedThumbnailLayer: ThumbnailCustomLayer | null;
  copiedThumbnailTextStyle: TextStyleConfig | null;
  thumbnailActionToast: { id: number; message: string; undoable?: boolean } | null;

  // Phase 3: A/B/C Thumbnail Variants & Saved Channel Templates
  activeThumbnailVariantSlot: ThumbnailVariantSlot;
  thumbnailVariants: Partial<Record<ThumbnailVariantSlot, ThumbnailConfig>>;
  thumbnailExportResolution: ThumbnailExportResolution;
  savedThumbnailTemplates: SavedThumbnailTemplate[];
  savedCustomReciters: SavedCustomReciter[];

  // Actions
  setWorkspaceMode: (mode: WorkspaceMode) => void;
  setActiveTab: (tab: StudioTabId) => void;
  setTypographySubView: (subView: TypographySubView) => void;
  setAudioSubView: (subView: AudioSubView) => void;
  setVisualsSubView: (subView: VisualsSubView) => void;
  setBrandingSubView: (subView: BrandingSubView) => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleSidebarCollapsed: () => void;
  setSidebarWidth: (width: number) => void;
  setTimelineCollapsed: (collapsed: boolean) => void;
  toggleTimelineCollapsed: () => void;
  setSearchFilterQuery: (query: string) => void;
  setProMode: (isPro: boolean) => void;
  toggleProMode: () => void;
  applyVideoStylePreset: (presetId: string, opts?: { scope?: VideoPresetScope }) => void;
  applyIslamicPractice: (
    practiceId: string | undefined,
    opts?: { loadSurah?: boolean; applyLook?: boolean; syncThumbnail?: boolean }
  ) => void;
  toggleSafeZoneOverlay: () => void;
  setSafeZoneOverlayEnabled: (enabled: boolean) => void;
  setPreviewQuality: (quality: 'full' | 'half' | 'quarter') => void;
  setHelpModalOpen: (open: boolean) => void;
  setCommandPaletteOpen: (open: boolean) => void;
  setSeoTitle: (title: string, manual?: boolean) => void;
  updateSeoOptions: (partial: Partial<YouTubeDescriptionOptions>) => void;
  updateChannelSeoProfile: (partial: Partial<ChannelSeoProfile>) => void;
  setSeoAltTitles: (titles: string[]) => void;
  setSeoCustomDescription: (desc: string | null) => void;
  setSeoCustomTags: (tags: string[] | null) => void;
  setSeoChapterLabelOverride: (index: number, label: string | null) => void;
  resetSeoManualEdits: () => void;
  navigateToTabSection: (
    tab: StudioTabId,
    sectionId?: string
  ) => void;
  setExportModalOpen: (open: boolean) => void;
  setThumbnailModalOpen: (open: boolean) => void;
  updateThumbnailConfig: (partial: Partial<ThumbnailConfig>, options?: { skipHistory?: boolean }) => void;
  applyThumbnailPreset: (presetId: ThumbnailPresetId, opts?: { scope?: ThumbnailPresetScope }) => void;
  commitThumbnailHistorySnapshot: () => void;
  undoThumbnailConfig: () => void;
  redoThumbnailConfig: () => void;
  setSelectedThumbnailLayerId: (id: string | null) => void;
  setSidebarAutoFollowSelection: (follow: boolean) => void;
  setThumbnailFocusField: (field: 'text' | null) => void;
  showThumbnailActionToast: (message: string, undoable?: boolean) => void;
  clearThumbnailActionToast: () => void;
  removeOrHideThumbnailLayer: (id: string) => void;
  toggleThumbnailLayerVisibility: (id: string) => void;
  toggleThumbnailLayerLock: (id: string) => void;
  duplicateThumbnailLayer: (id: string) => string | null;
  resetThumbnailLayerTransform: (id: string) => void;
  centerThumbnailLayer: (id: string, axis?: 'x' | 'y' | 'both') => void;
  setThumbnailLayerZOrder: (id: string, action: 'front' | 'back' | 'forward' | 'backward') => void;
  copyThumbnailLayer: (id: string) => void;
  pasteThumbnailLayer: () => void;
  copyThumbnailTextStyle: (id: string) => void;
  pasteThumbnailTextStyle: (id: string) => void;
  syncThumbnailFromVideo: (mode?: 'all' | 'look' | 'content') => void;
  addThumbnailCustomLayer: (layer: ThumbnailCustomLayer) => void;
  updateThumbnailCustomLayer: (id: string, partial: Partial<ThumbnailCustomLayer>) => void;
  removeThumbnailCustomLayer: (id: string) => void;
  reorderThumbnailCustomLayer: (id: string, direction: 'up' | 'down') => void;
  switchThumbnailVariant: (slot: ThumbnailVariantSlot) => void;
  duplicateThumbnailToVariant: (targetSlot: ThumbnailVariantSlot) => void;
  deleteThumbnailVariant: (slot: 'B' | 'C') => void;
  setThumbnailExportResolution: (res: ThumbnailExportResolution) => void;
  saveCurrentThumbnailAsTemplate: (name: string) => void;
  applySavedThumbnailTemplate: (templateId: string) => void;
  deleteSavedThumbnailTemplate: (templateId: string) => void;
  saveCurrentCustomReciterProfile: () => void;
  applySavedCustomReciterProfile: (profileId: string) => void;
  deleteSavedCustomReciterProfile: (profileId: string) => void;
  setCurrentFrame: (currentFrame: number) => void;
  setIsPlaying: (isPlaying: boolean) => void;
  updateConfig: (partial: Partial<VideoTemplateConfig>, options?: { preservePreset?: boolean }) => void;
  undoConfig: () => void;
  redoConfig: () => void;
  saveProjectToFile: () => Promise<boolean>;
  openProjectFromFile: () => Promise<boolean>;
  loadCustomTimestamp: (content: string | unknown, filePath?: string) => Promise<{ success: boolean; message?: string }>;
  clearCustomTimestamp: () => Promise<void>;
  selectFullRecitationAudio: (filePath: string) => Promise<void>;
  clearFullRecitationAudio: () => Promise<void>;
  setRecitationSourceMode: (mode: 'auto-library' | 'cdn-per-ayah') => Promise<void>;
  selectLocalLibraryDirectory: () => Promise<void>;
  resetLocalLibraryDirectory: () => Promise<void>;
  selectBismillahAudio: (filePath: string) => Promise<void>;
  clearBismillahAudio: () => Promise<void>;
  selectTaawwudhAudio: (filePath: string) => Promise<void>;
  clearTaawwudhAudio: () => Promise<void>;
  selectRecitationVideo: (filePath: string) => Promise<void>;
  clearRecitationVideo: () => Promise<void>;
  toggleRecitationVideoBackground: (enabled: boolean) => void;
  toggleRecitationVideoAudio: (enabled: boolean) => Promise<void>;
  updateAyahFontOverride: (surah: number, ayah: number, overrides: Partial<AyahFontOverride>) => void;
  resetAyahFontOverride: (surah: number, ayah: number) => void;
  setRecitationSpeed: (speed: number) => Promise<void>;
  addBackgroundClip: (clip: Omit<BackgroundClip, 'id'>) => Promise<void> | void;
  addBackgroundClips: (clips: Array<Omit<BackgroundClip, 'id'>>) => Promise<void> | void;
  removeBackgroundClip: (id: string) => void;
  updateBackgroundClip: (id: string, partial: Partial<BackgroundClip>) => void;
  updateClipPercentage: (id: string, percentage: number) => void;
  reorderBackgroundClips: (fromIndex: number, toIndex: number) => void;
  resetBackgroundClips: () => void;
  restoreBackgroundClips: (clips: BackgroundClip[]) => void;
  changeSurah: (surahNumber: number) => Promise<void>;
  changeAyahRange: (fromAyah: number, toAyah: number) => Promise<void>;
  changeScript: (script: ScriptType) => Promise<void>;
  changeReciter: (reciterIndex: number) => Promise<void>;
  refreshAyahSequence: () => Promise<void>;
  initializeStudio: () => Promise<void>;
  resetToDefault: () => Promise<void>;
}

async function resolveLocalLibraryBundleState(
  api: Window['electronAPI'] | undefined,
  reciterIndex: number,
  surahNumber: number,
  currentConfig: VideoTemplateConfig,
  reciters: ReciterInfo[]
): Promise<{
  config: VideoTemplateConfig;
  customTimestamp: UnifiedTimestampManifest | null;
  customTimestampPath: string | null;
  customTimestampError: string | null;
  statusMessage?: string;
}> {
  const clearLibraryAudioAndTimestamps = (fallbackMsg?: string) => {
    const revertsBismillah = currentConfig.bismillahAudioSource === 'embedded';
    const revertsTaawwudh = currentConfig.taawwudhAudioSource === 'embedded';
    return {
      config: {
        ...currentConfig,
        reciterIndex,
        surahNumber,
        recitationSourceMode: 'auto-library' as const,
        recitationMode: 'single-surah' as const,
        salatSegments: undefined,
        recitationAudioMode: 'cdn-per-ayah' as const,
        customAudioPath: undefined,
        customAudioDurationSeconds: undefined,
        customAudioFileName: undefined,
        customTimestampPath: undefined,
        hasCustomTimestamp: false,
        bismillahAudioSource: revertsBismillah ? ('main-qari' as const) : currentConfig.bismillahAudioSource,
        includeBismillah: surahNumber === 9 ? false : currentConfig.includeBismillah,
        taawwudhAudioSource: revertsTaawwudh ? ('qari' as const) : currentConfig.taawwudhAudioSource,
        includeTaawwudh: revertsTaawwudh ? false : currentConfig.includeTaawwudh,
      },
      customTimestamp: null,
      customTimestampPath: null,
      customTimestampError: null,
      statusMessage: fallbackMsg,
    };
  };

  if (!api?.getLocalSurahBundle) {
    return clearLibraryAudioAndTimestamps();
  }

  try {
    const bundle = await api.getLocalSurahBundle(
      reciterIndex,
      surahNumber,
      currentConfig.localLibraryRoot
    );
    if (!bundle) {
      const reciter = reciters[reciterIndex];
      return clearLibraryAudioAndTimestamps(
        reciter
          ? `Online CDN: ${reciter.name} (Surah ${surahNumber})`
          : `Online CDN stream ready`
      );
    }

    const parsed = validateAndParseTimestampJson(bundle.timestampJson);
    if (!parsed.success || !parsed.data || isSalatJammatManifest(parsed.data)) {
      return clearLibraryAudioAndTimestamps();
    }

    const manifest = parsed.data;
    const preambleInfo = inspectManifestPreamble(manifest);
    const hasBasmala = preambleInfo.bismillahLocation === 'preamble';
    const hasIstiadha = preambleInfo.hasIstiadha;

    const hasCustomBismillah =
      currentConfig.bismillahAudioSource === 'custom-audio' &&
      Boolean(currentConfig.bismillahCustomAudioPath);
    const hasCustomTaawwudh =
      currentConfig.taawwudhAudioSource === 'custom-audio' &&
      Boolean(currentConfig.taawwudhCustomAudioPath);

    const nextBismillahSource = hasCustomBismillah
      ? ('custom-audio' as const)
      : hasBasmala
      ? currentConfig.bismillahAudioSource === 'specific-qari'
        ? ('specific-qari' as const)
        : ('embedded' as const)
      : currentConfig.bismillahAudioSource === 'embedded'
      ? ('main-qari' as const)
      : currentConfig.bismillahAudioSource || ('main-qari' as const);

    const nextTaawwudhSource = hasCustomTaawwudh
      ? ('custom-audio' as const)
      : hasIstiadha
      ? ('embedded' as const)
      : currentConfig.taawwudhAudioSource === 'embedded'
      ? ('qari' as const)
      : currentConfig.taawwudhAudioSource || ('qari' as const);

    const nextIncludeBismillah =
      surahNumber === 9
        ? false
        : hasBasmala
        ? true
        : hasCustomBismillah
        ? currentConfig.includeBismillah
        : currentConfig.includeBismillah;

    const nextIncludeTaawwudh = hasIstiadha
      ? true
      : hasCustomTaawwudh
      ? currentConfig.includeTaawwudh
      : currentConfig.taawwudhAudioSource === 'embedded'
      ? false
      : currentConfig.includeTaawwudh;

    const reciterName = reciters[reciterIndex]?.name || bundle.reciterSlug;

    return {
      config: {
        ...currentConfig,
        reciterIndex,
        surahNumber,
        recitationSourceMode: 'auto-library',
        recitationMode: 'single-surah',
        salatSegments: undefined,
        recitationAudioMode: 'full-surah-file',
        customAudioPath: bundle.audioPath,
        customAudioFileName: bundle.audioFileName,
        customAudioDurationSeconds:
          bundle.audioDurationSeconds && bundle.audioDurationSeconds > 0
            ? bundle.audioDurationSeconds
            : manifest.total_duration_ms / 1000,
        customTimestampPath: bundle.timestampPath,
        hasCustomTimestamp: true,
        includeBismillah: nextIncludeBismillah,
        bismillahAudioSource: nextBismillahSource,
        includeTaawwudh: nextIncludeTaawwudh,
        taawwudhAudioSource: nextTaawwudhSource,
      },
      customTimestamp: manifest,
      customTimestampPath: bundle.timestampPath,
      customTimestampError: null,
      statusMessage: `Studio Library: ${reciterName} • ${manifest.surah_name_en} ready`,
    };
  } catch (err) {
    console.warn('[StudioStore] Failed to resolve local library bundle:', err);
    return clearLibraryAudioAndTimestamps();
  }
}

export function computeTotalCompositionFrames(
  ayahs: AyahSequenceData[],
  config: VideoTemplateConfig
): number {
  const scriptureFrames = ayahs.reduce((sum, a) => sum + (a.durationInFrames || 0), 0);

  const isIntroActive = Boolean(
    config.enableIntroVideo &&
    (config.introMode === 'custom-video' ? config.introVideoPath : true) &&
    !(Boolean(config.skipIntroForShorts) && config.aspectRatio === '9:16')
  );
  const introFrames = isIntroActive
    ? Math.max(1, Math.round((config.introVideoDurationSeconds || 4) * config.fps))
    : 0;

  const isTitleCardActive = Boolean(
    config.enableSurahTitleCard &&
    !(Boolean(config.skipTitleCardForShorts) && config.aspectRatio === '9:16')
  );
  const titleCardFrames = isTitleCardActive
    ? Math.max(1, Math.round((config.titleCardDurationSeconds || 3.5) * config.fps))
    : 0;

  const isOutroActive = Boolean(
    config.enableOutroVideo &&
    (config.outroMode === 'custom-video' ? config.outroVideoPath : true) &&
    !(Boolean(config.skipOutroForShorts) && config.aspectRatio === '9:16')
  );
  const outroFrames = isOutroActive
    ? Math.max(1, Math.round((config.outroVideoDurationSeconds || 4.5) * config.fps))
    : 0;

  return Math.max(30, scriptureFrames + introFrames + titleCardFrames + outroFrames);
}

export const useStudioStore = create<StudioState>((set, get) => ({
  config: DEFAULT_TEMPLATE_CONFIG,
  ayahs: [],
  totalDurationInFrames: 180,
  isLoading: false,
  statusMessage: 'Ready',

  currentFrame: 0,
  isPlaying: false,

  availableLanguages: ['Bengali', 'English', 'Urdu', 'Hindi'],
  translatorsPrimary: ['Taisirul_Quran.json.txt'],
  translatorsSecondary: ['Saheeh_International.json.txt'],
  reciters: [],
  localLibraryStatus: null,

  workspaceMode: 'video',
  activeTab: 'scripture',
  typographySubView: 'arabic',
  audioSubView: 'source',
  visualsSubView: 'media',
  brandingSubView: 'identity',
  isSidebarCollapsed: false,
  sidebarWidth: 440,
  isTimelineCollapsed: false,
  searchFilterQuery: '',
  isProMode: false,
  activeVideoPresetId: 'royal-gold',
  activeVideoPresetScope: 'colors',
  isSafeZoneOverlayEnabled: false,
  previewQuality: 'full',
  isHelpModalOpen: false,
  isCommandPaletteOpen: false,
  isExportModalOpen: false,
  isThumbnailModalOpen: false,
  thumbnailConfig: DEFAULT_THUMBNAIL_CONFIG,
  seoTitle: '',
  seoTitleManuallyEdited: false,
  seoAltTitles: [],
  seoCustomDescription: null,
  seoCustomTags: null,
  seoChapterLabelOverrides: {},
  seoOptions: { ...DEFAULT_DESCRIPTION_OPTIONS },
  channelSeoProfile: { ...DEFAULT_CHANNEL_SEO_PROFILE },

  customTimestamp: null,
  customTimestampPath: null,
  customTimestampError: null,

  pastConfigs: [],
  futureConfigs: [],
  canUndo: false,
  canRedo: false,
  pastThumbnailConfigs: [],
  futureThumbnailConfigs: [],
  canUndoThumbnail: false,
  canRedoThumbnail: false,
  selectedThumbnailLayerId: null,
  sidebarAutoFollowSelection: true,
  thumbnailFocusField: null,
  copiedThumbnailLayer: null,
  copiedThumbnailTextStyle: null,
  thumbnailActionToast: null,
  activeThumbnailVariantSlot: 'A',
  thumbnailVariants: {},
  thumbnailExportResolution: '1080p',
  savedThumbnailTemplates: [],
  savedCustomReciters: [],

  setWorkspaceMode: (mode) => {
    if (mode === 'thumbnail') {
      set({ workspaceMode: 'thumbnail', activeTab: 'thumbnail' });
    } else if (mode === 'publish') {
      set({ workspaceMode: 'publish', activeTab: 'youtube' });
    } else {
      const currentTab = get().activeTab;
      const validVideoTabs = ['scripture', 'typography', 'subtitles', 'visuals', 'audio', 'branding'];
      const nextTab = validVideoTabs.includes(currentTab) ? currentTab : 'scripture';
      set({ workspaceMode: 'video', activeTab: nextTab as StudioTabId });
    }
  },
  setActiveTab: (activeTab) => {
    let mode: WorkspaceMode = get().workspaceMode;
    let nextSubView = get().typographySubView;
    if (activeTab === 'thumbnail') {
      mode = 'thumbnail';
    } else if (activeTab === 'youtube') {
      mode = 'publish';
    } else {
      mode = 'video';
      if (activeTab === 'subtitles') {
        nextSubView = 'translations';
      }
    }
    set({ activeTab, workspaceMode: mode, typographySubView: nextSubView });
  },
  setTypographySubView: (typographySubView) => set({ typographySubView }),
  setAudioSubView: (audioSubView) => set({ audioSubView }),
  setVisualsSubView: (visualsSubView) => set({ visualsSubView }),
  setBrandingSubView: (brandingSubView) => set({ brandingSubView }),
  setSidebarCollapsed: (isSidebarCollapsed) => set({ isSidebarCollapsed }),
  toggleSidebarCollapsed: () => set((state) => ({ isSidebarCollapsed: !state.isSidebarCollapsed })),
  setSidebarWidth: (sidebarWidth) => set({ sidebarWidth: Math.max(340, Math.min(640, sidebarWidth)) }),
  setTimelineCollapsed: (isTimelineCollapsed) => set({ isTimelineCollapsed }),
  toggleTimelineCollapsed: () => set((state) => ({ isTimelineCollapsed: !state.isTimelineCollapsed })),
  setSearchFilterQuery: (searchFilterQuery) => set({ searchFilterQuery }),
  setProMode: (isProMode) => set({ isProMode }),
  toggleProMode: () => set((state) => ({ isProMode: !state.isProMode })),
  applyVideoStylePreset: (presetId, opts) => {
    const preset = VIDEO_STYLE_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    const scope: VideoPresetScope = opts?.scope ?? 'colors';
    const patch = extractVideoPresetPatch(preset, scope, get().config);
    get().updateConfig(patch, { preservePreset: true });
    set({
      activeVideoPresetId: presetId,
      activeVideoPresetScope: scope,
      statusMessage:
        scope === 'colors'
          ? `Applied ${preset.name} colors (other settings kept)`
          : scope === 'atmosphere'
          ? `Applied ${preset.name} colors & scene (fonts & layout kept)`
          : `Applied full ${preset.name} preset`,
    });
  },
  applyIslamicPractice: (practiceId, opts) => {
    const loadSurah = opts?.loadSurah !== false;
    const applyLook = opts?.applyLook === true;
    const syncThumbnail = opts?.syncThumbnail === true;

    if (!practiceId) {
      get().updateConfig({ islamicPracticeId: undefined }, { preservePreset: true });
      set({
        statusMessage: 'Cleared Islamic Practice tag (other settings kept)',
      });
      return;
    }

    const practice = getIslamicPracticeById(practiceId);
    if (!practice) return;

    const currentConfig = get().config;
    const surahChanged = loadSurah && practice.surah !== currentConfig.surahNumber;
    const videoPreset = applyLook
      ? VIDEO_STYLE_PRESETS.find((p) => p.id === practice.recommendedVideoPresetId)
      : undefined;
    // Even when the user explicitly opts into matching colors, never overwrite
    // fonts, script, translation box, waveform toggle/type, animations, or aspect ratio.
    const lookColorsPatch = videoPreset
      ? extractVideoPresetPatch(videoPreset, 'colors', currentConfig)
      : {};

    const patch: Partial<VideoTemplateConfig> = {
      ...lookColorsPatch,
      islamicPracticeId: practice.id,
      ...(currentConfig.showPracticeBadgeInTitleCard === undefined
        ? { showPracticeBadgeInTitleCard: true }
        : {}),
      ...(loadSurah
        ? {
            surahNumber: practice.surah,
            fromAyah: practice.fromAyah,
            toAyah: practice.toAyah,
          }
        : {}),
      ...(applyLook
        ? {
            backgroundColorGrade: practice.recommendedColorGrade,
            titleCardThemeColor: practice.recommendedThemeColor,
          }
        : {}),
    };

    get().updateConfig(patch, { preservePreset: !applyLook });

    const stateAfter = get();
    if (applyLook && videoPreset) {
      set({
        activeVideoPresetId: videoPreset.id,
        activeVideoPresetScope: 'colors',
      });
    }

    if (syncThumbnail) {
      const thumb = stateAfter.thumbnailConfig;
      const thumbLang =
        thumb.titleLanguageMode === 'bengali'
          ? 'bn'
          : thumb.titleLanguageMode === 'arabic'
          ? 'ar'
          : 'en';
      const badgePreset = THUMBNAIL_BADGE_PRESETS.find(
        (b) => b.id === practice.recommendedBadgeId
      );
      const nextPast = [...stateAfter.pastThumbnailConfigs, thumb].slice(-30);
      const shouldResetSurahTitles = surahChanged && thumb.autoSyncWithVideo !== false;
      set({
        thumbnailConfig: {
          ...thumb,
          ...(shouldResetSurahTitles
            ? {
                bengaliSurahTitleText: undefined,
                englishSurahNameText: undefined,
                englishMeaningText: undefined,
                arabicCustomTitleText: undefined,
                surahCalligraphySurahNumber: undefined,
                surahCalligraphyCustomText: undefined,
                ayahRangeBadgeText: undefined,
              }
            : {}),
          activeBadge: practice.recommendedBadgeId,
          badgeCustomText: badgePreset?.label || practice.occasionLabel[thumbLang],
          showHookTitle: true,
          hookTitleText: practice.hookTitle[thumbLang],
          hookTitleSubtitle: practice.hookSubtitle[thumbLang],
          ...(applyLook ? { accentThemeColor: practice.recommendedThemeColor } : {}),
        },
        pastThumbnailConfigs: nextPast,
        futureThumbnailConfigs: [],
        canUndoThumbnail: nextPast.length > 0,
        canRedoThumbnail: false,
      });
    }

    const updatedParts: string[] = [];
    if (loadSurah) updatedParts.push(`S${practice.surah}:${practice.fromAyah}–${practice.toAyah}`);
    if (applyLook) updatedParts.push('theme colors');
    if (syncThumbnail) updatedParts.push('thumbnail badge');
    set({
      statusMessage:
        updatedParts.length > 0
          ? `Practice set: ${practice.name.en} (${updatedParts.join(', ')} — other settings kept)`
          : `Practice tagged: ${practice.name.en} (other settings kept)`,
    });
  },
  toggleSafeZoneOverlay: () => set((state) => ({ isSafeZoneOverlayEnabled: !state.isSafeZoneOverlayEnabled })),
  setSafeZoneOverlayEnabled: (isSafeZoneOverlayEnabled) => set({ isSafeZoneOverlayEnabled }),
  setPreviewQuality: (previewQuality) => set({ previewQuality }),
  setHelpModalOpen: (isHelpModalOpen) => set({ isHelpModalOpen }),
  setCommandPaletteOpen: (isCommandPaletteOpen) => set({ isCommandPaletteOpen }),
  setSeoTitle: (seoTitle, manual = false) =>
    set({
      seoTitle,
      ...(manual ? { seoTitleManuallyEdited: true } : {}),
    }),
  updateSeoOptions: (partial) =>
    set((state) => ({
      seoOptions: { ...state.seoOptions, ...partial },
    })),
  updateChannelSeoProfile: (partial) =>
    set((state) => ({
      channelSeoProfile: { ...state.channelSeoProfile, ...partial },
    })),
  setSeoAltTitles: (seoAltTitles) => set({ seoAltTitles: seoAltTitles.slice(0, 3) }),
  setSeoCustomDescription: (seoCustomDescription) => set({ seoCustomDescription }),
  setSeoCustomTags: (seoCustomTags) => set({ seoCustomTags }),
  setSeoChapterLabelOverride: (index, label) =>
    set((state) => {
      const next = { ...state.seoChapterLabelOverrides };
      if (!label || !label.trim()) {
        delete next[index];
      } else {
        next[index] = label.trim();
      }
      return { seoChapterLabelOverrides: next };
    }),
  resetSeoManualEdits: () =>
    set({
      seoTitleManuallyEdited: false,
      seoCustomDescription: null,
      seoCustomTags: null,
      seoChapterLabelOverrides: {},
    }),
  navigateToTabSection: (tab, sectionId) => {
    let mode: WorkspaceMode = get().workspaceMode;
    if (tab === 'thumbnail') mode = 'thumbnail';
    else if (tab === 'youtube') mode = 'publish';
    else mode = 'video';

    let nextSubView = get().typographySubView;
    let nextAudioSubView = get().audioSubView;
    let nextVisualsSubView = get().visualsSubView;
    let nextBrandingSubView = get().brandingSubView;
    let shouldEnablePro = get().isProMode;
    if ((tab === 'typography' || tab === 'subtitles') && sectionId) {
      if (sectionId.startsWith('ayah-typography-overrides') || sectionId.startsWith('ayah-override-')) {
        nextSubView = 'overrides';
        shouldEnablePro = true;
      } else if (sectionId.startsWith('translations-') || sectionId.startsWith('subtitle-box-')) {
        nextSubView = 'translations';
      } else if (sectionId.startsWith('arabic-')) {
        nextSubView = 'arabic';
        if (sectionId === 'arabic-chunking') {
          shouldEnablePro = true;
        }
      }
    } else if (tab === 'subtitles') {
      nextSubView = 'translations';
    } else if (tab === 'audio' && sectionId) {
      if (sectionId === 'audio-waveform') {
        nextAudioSubView = 'waveform';
      } else if (sectionId === 'audio-mastering') {
        nextAudioSubView = 'mastering';
      } else {
        nextAudioSubView = 'source';
      }
    } else if (tab === 'visuals' && sectionId) {
      if (sectionId === 'visuals-transitions') {
        nextVisualsSubView = 'effects';
        shouldEnablePro = true;
      } else if (sectionId === 'visuals-single-photo-effects') {
        nextVisualsSubView = 'effects';
      } else {
        nextVisualsSubView = 'media';
      }
    } else if (tab === 'branding' && sectionId) {
      if (sectionId === 'branding-intro' || sectionId === 'branding-outro') {
        nextBrandingSubView = 'bumpers';
      } else {
        nextBrandingSubView = 'identity';
      }
    }

    set({
      activeTab: tab,
      workspaceMode: mode,
      isSidebarCollapsed: false,
      typographySubView: nextSubView,
      audioSubView: nextAudioSubView,
      visualsSubView: nextVisualsSubView,
      brandingSubView: nextBrandingSubView,
      isProMode: shouldEnablePro,
    });
    if (sectionId && typeof window !== 'undefined') {
      let attempts = 0;
      const interval = setInterval(() => {
        attempts++;
        const el = document.getElementById(sectionId);
        if (el) {
          clearInterval(interval);
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          el.classList.add('studio-section-highlight');
          setTimeout(() => {
            el.classList.remove('studio-section-highlight');
          }, 1600);
        } else if (attempts >= 20) {
          clearInterval(interval);
        }
      }, 35);
    }
  },
  setExportModalOpen: (isExportModalOpen) => set({ isExportModalOpen }),
  setThumbnailModalOpen: (isThumbnailModalOpen) => set({ isThumbnailModalOpen }),
  commitThumbnailHistorySnapshot: () => {
    const { thumbnailConfig, pastThumbnailConfigs } = get();
    const nextPast = [...pastThumbnailConfigs, thumbnailConfig].slice(-30);
    set({
      pastThumbnailConfigs: nextPast,
      futureThumbnailConfigs: [],
      canUndoThumbnail: nextPast.length > 0,
      canRedoThumbnail: false,
    });
  },
  updateThumbnailConfig: (partial, options) => {
    set((state) => {
      const nextThumb = { ...state.thumbnailConfig, ...partial };
      if (options?.skipHistory) {
        return { thumbnailConfig: nextThumb };
      }
      const nextPast = [...state.pastThumbnailConfigs, state.thumbnailConfig].slice(-30);
      return {
        thumbnailConfig: nextThumb,
        pastThumbnailConfigs: nextPast,
        futureThumbnailConfigs: [],
        canUndoThumbnail: nextPast.length > 0,
        canRedoThumbnail: false,
      };
    });
  },
  undoThumbnailConfig: () => {
    const { pastThumbnailConfigs, thumbnailConfig, futureThumbnailConfigs } = get();
    if (pastThumbnailConfigs.length === 0) return;
    const prevThumb = pastThumbnailConfigs[pastThumbnailConfigs.length - 1];
    const nextPast = pastThumbnailConfigs.slice(0, -1);
    const nextFuture = [thumbnailConfig, ...futureThumbnailConfigs].slice(0, 30);
    set({
      thumbnailConfig: prevThumb,
      pastThumbnailConfigs: nextPast,
      futureThumbnailConfigs: nextFuture,
      canUndoThumbnail: nextPast.length > 0,
      canRedoThumbnail: nextFuture.length > 0,
    });
  },
  redoThumbnailConfig: () => {
    const { pastThumbnailConfigs, thumbnailConfig, futureThumbnailConfigs } = get();
    if (futureThumbnailConfigs.length === 0) return;
    const nextThumb = futureThumbnailConfigs[0];
    const nextFuture = futureThumbnailConfigs.slice(1);
    const nextPast = [...pastThumbnailConfigs, thumbnailConfig].slice(-30);
    set({
      thumbnailConfig: nextThumb,
      pastThumbnailConfigs: nextPast,
      futureThumbnailConfigs: nextFuture,
      canUndoThumbnail: nextPast.length > 0,
      canRedoThumbnail: nextFuture.length > 0,
    });
  },
  setSelectedThumbnailLayerId: (selectedThumbnailLayerId) => set({ selectedThumbnailLayerId }),
  setSidebarAutoFollowSelection: (sidebarAutoFollowSelection) => set({ sidebarAutoFollowSelection }),
  setThumbnailFocusField: (thumbnailFocusField) => set({ thumbnailFocusField }),
  showThumbnailActionToast: (message, undoable = false) => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    set({ thumbnailActionToast: { id, message, undoable } });
    setTimeout(() => {
      const cur = get().thumbnailActionToast;
      if (cur && cur.id === id) set({ thumbnailActionToast: null });
    }, 3600);
  },
  clearThumbnailActionToast: () => set({ thumbnailActionToast: null }),
  removeOrHideThumbnailLayer: (id) => {
    const { thumbnailConfig, pastThumbnailConfigs } = get();
    if (id.startsWith('layer_')) {
      const custom = (thumbnailConfig.customLayers || []).find((l) => l.id === id);
      const label = custom?.name || 'Custom Layer';
      get().removeThumbnailCustomLayer(id);
      get().showThumbnailActionToast(`Deleted "${label}"`, true);
      return;
    }
    const nextPast = [...pastThumbnailConfigs, thumbnailConfig].slice(-30);
    const prevT = thumbnailConfig.layerTransforms?.[id] || { offsetX: 0, offsetY: 0, scale: 1 };
    const patch: Partial<ThumbnailConfig> = {
      layerTransforms: {
        ...(thumbnailConfig.layerTransforms || {}),
        [id]: { ...prevT, hidden: true },
      },
    };
    if (id === 'calligraphy') patch.showSurahCalligraphy = false;
    else if (id === 'reciter-portrait') patch.showReciterPortrait = false;
    else if (id === 'hook-card') patch.showHookTitle = false;
    else if (id === 'ayah-quote') patch.showAyahQuote = false;
    else if (id === 'channel-logo') patch.showChannelLogo = false;
    else if (id === 'badge') {
      patch.activeBadge = 'none';
      patch.badgeCustomText = '';
    }
    set({
      thumbnailConfig: { ...thumbnailConfig, ...patch },
      selectedThumbnailLayerId: null,
      pastThumbnailConfigs: nextPast,
      futureThumbnailConfigs: [],
      canUndoThumbnail: nextPast.length > 0,
      canRedoThumbnail: false,
    });
    const nameMap: Record<string, string> = {
      'title-block': 'Surah Title',
      calligraphy: 'Arabic Calligraphy',
      'reciter-portrait': 'Reciter Portrait',
      badge: 'Status Badge',
      'hook-card': 'Reflection Banner',
      'ayah-quote': 'Ayah Quote',
      'channel-logo': 'Channel Logo',
    };
    get().showThumbnailActionToast(`Hidden ${nameMap[id] || id}`, true);
  },
  toggleThumbnailLayerVisibility: (id) => {
    const { thumbnailConfig, pastThumbnailConfigs } = get();
    const nextPast = [...pastThumbnailConfigs, thumbnailConfig].slice(-30);
    if (id.startsWith('layer_')) {
      const updated = (thumbnailConfig.customLayers || []).map((l) =>
        l.id === id ? { ...l, visible: !l.visible } : l
      );
      set({
        thumbnailConfig: { ...thumbnailConfig, customLayers: updated },
        pastThumbnailConfigs: nextPast,
        futureThumbnailConfigs: [],
        canUndoThumbnail: nextPast.length > 0,
        canRedoThumbnail: false,
      });
      return;
    }
    const prevT = thumbnailConfig.layerTransforms?.[id] || { offsetX: 0, offsetY: 0, scale: 1 };
    const nextHidden = !prevT.hidden;
    const patch: Partial<ThumbnailConfig> = {
      layerTransforms: {
        ...(thumbnailConfig.layerTransforms || {}),
        [id]: { ...prevT, hidden: nextHidden },
      },
    };
    if (id === 'calligraphy') patch.showSurahCalligraphy = !nextHidden;
    else if (id === 'reciter-portrait') patch.showReciterPortrait = !nextHidden;
    else if (id === 'hook-card') patch.showHookTitle = !nextHidden;
    else if (id === 'ayah-quote') patch.showAyahQuote = !nextHidden;
    else if (id === 'channel-logo') patch.showChannelLogo = !nextHidden;
    set({
      thumbnailConfig: { ...thumbnailConfig, ...patch },
      pastThumbnailConfigs: nextPast,
      futureThumbnailConfigs: [],
      canUndoThumbnail: nextPast.length > 0,
      canRedoThumbnail: false,
    });
  },
  toggleThumbnailLayerLock: (id) => {
    const { thumbnailConfig } = get();
    if (id.startsWith('layer_')) {
      const target = (thumbnailConfig.customLayers || []).find((l) => l.id === id);
      if (!target) return;
      const nextLocked = !target.locked;
      get().updateThumbnailCustomLayer(id, { locked: nextLocked });
      get().showThumbnailActionToast(nextLocked ? `Locked "${target.name}"` : `Unlocked "${target.name}"`);
      return;
    }
    const prevT = thumbnailConfig.layerTransforms?.[id] || { offsetX: 0, offsetY: 0, scale: 1 };
    const nextLocked = !prevT.locked;
    get().updateThumbnailConfig({
      layerTransforms: {
        ...(thumbnailConfig.layerTransforms || {}),
        [id]: { ...prevT, locked: nextLocked },
      },
    });
    get().showThumbnailActionToast(nextLocked ? 'Layer locked' : 'Layer unlocked');
  },
  duplicateThumbnailLayer: (id) => {
    const { thumbnailConfig } = get();
    if (id.startsWith('layer_')) {
      const src = (thumbnailConfig.customLayers || []).find((l) => l.id === id);
      if (!src) return null;
      const newId = `layer_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
      const cloned: ThumbnailCustomLayer = {
        ...src,
        id: newId,
        name: `${src.name || 'Layer'} Copy`,
        x: Math.min(0.94, (src.x ?? 0.5) + 0.025),
        y: Math.min(0.94, (src.y ?? 0.5) + 0.03),
        locked: false,
        visible: true,
        textStyle: src.textStyle ? cloneTextStyleConfig(src.textStyle) : undefined,
      };
      get().addThumbnailCustomLayer(cloned);
      get().showThumbnailActionToast(`Duplicated "${src.name}"`, true);
      return newId;
    }
    // Clone built-in text elements into an editable custom text layer
    if (id === 'title-block' || id === 'badge' || id === 'hook-card') {
      const textVal =
        id === 'badge'
          ? thumbnailConfig.badgeCustomText || 'New Badge'
          : id === 'hook-card'
          ? thumbnailConfig.hookTitleText || 'Reflection'
          : thumbnailConfig.bengaliSurahTitleText || thumbnailConfig.englishSurahNameText || 'Surah Title';
      const newId = `layer_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
      const cloned: ThumbnailCustomLayer = {
        id: newId,
        name: `${id === 'badge' ? 'Badge' : id === 'hook-card' ? 'Banner' : 'Title'} Copy`,
        kind: 'text',
        visible: true,
        x: 0.5,
        y: 0.54,
        scale: 1,
        opacity: 1,
        text: textVal,
        fontFamily: thumbnailConfig.titleFontFamily || 'Hind Siliguri',
        fontSize: id === 'title-block' ? 56 : 26,
        fontWeight: 700,
        color: '#FFFFFF',
        bgPill: id !== 'title-block',
        textStyle: thumbnailConfig.titleTextStyle && id === 'title-block'
          ? cloneTextStyleConfig(thumbnailConfig.titleTextStyle)
          : undefined,
      };
      get().addThumbnailCustomLayer(cloned);
      get().showThumbnailActionToast('Cloned to custom text layer', true);
      return newId;
    }
    get().showThumbnailActionToast('Built-in element cannot be duplicated');
    return null;
  },
  resetThumbnailLayerTransform: (id) => {
    const { thumbnailConfig } = get();
    if (id.startsWith('layer_')) {
      get().updateThumbnailCustomLayer(id, { x: 0.5, y: 0.5, scale: 1 });
      get().showThumbnailActionToast('Reset layer position & scale', true);
      return;
    }
    const prevT = thumbnailConfig.layerTransforms?.[id] || { offsetX: 0, offsetY: 0, scale: 1 };
    get().updateThumbnailConfig({
      layerTransforms: {
        ...(thumbnailConfig.layerTransforms || {}),
        [id]: { ...prevT, offsetX: 0, offsetY: 0, scale: 1 },
      },
    });
    get().showThumbnailActionToast('Reset position & scale', true);
  },
  centerThumbnailLayer: (id, axis = 'both') => {
    const { thumbnailConfig } = get();
    if (id.startsWith('layer_')) {
      const patch: Partial<ThumbnailCustomLayer> = {};
      if (axis === 'x' || axis === 'both') patch.x = 0.5;
      if (axis === 'y' || axis === 'both') patch.y = 0.5;
      get().updateThumbnailCustomLayer(id, patch);
      get().showThumbnailActionToast('Centered layer', true);
      return;
    }
    const prevT = thumbnailConfig.layerTransforms?.[id] || { offsetX: 0, offsetY: 0, scale: 1 };
    const patch = { ...prevT };
    if (axis === 'x' || axis === 'both') patch.offsetX = 0;
    if (axis === 'y' || axis === 'both') patch.offsetY = 0;
    get().updateThumbnailConfig({
      layerTransforms: {
        ...(thumbnailConfig.layerTransforms || {}),
        [id]: patch,
      },
    });
    get().showThumbnailActionToast('Reset offset to center anchor', true);
  },
  setThumbnailLayerZOrder: (id, action) => {
    if (!id.startsWith('layer_')) return;
    const { thumbnailConfig, pastThumbnailConfigs } = get();
    const list = [...(thumbnailConfig.customLayers || [])];
    const idx = list.findIndex((l) => l.id === id);
    if (idx === -1) return;
    let targetIdx = idx;
    if (action === 'forward') targetIdx = Math.min(list.length - 1, idx + 1);
    else if (action === 'backward') targetIdx = Math.max(0, idx - 1);
    else if (action === 'front') targetIdx = list.length - 1;
    else if (action === 'back') targetIdx = 0;
    if (targetIdx === idx) return;
    const [moved] = list.splice(idx, 1);
    list.splice(targetIdx, 0, moved);
    const nextPast = [...pastThumbnailConfigs, thumbnailConfig].slice(-30);
    set({
      thumbnailConfig: { ...thumbnailConfig, customLayers: list },
      pastThumbnailConfigs: nextPast,
      futureThumbnailConfigs: [],
      canUndoThumbnail: nextPast.length > 0,
      canRedoThumbnail: false,
    });
  },
  copyThumbnailLayer: (id) => {
    const { thumbnailConfig } = get();
    if (id.startsWith('layer_')) {
      const src = (thumbnailConfig.customLayers || []).find((l) => l.id === id);
      if (!src) return;
      set({
        copiedThumbnailLayer: {
          ...src,
          textStyle: src.textStyle ? cloneTextStyleConfig(src.textStyle) : undefined,
        },
      });
      get().showThumbnailActionToast(`Copied "${src.name}"`);
      return;
    }
    get().copyThumbnailTextStyle(id);
  },
  pasteThumbnailLayer: () => {
    const { copiedThumbnailLayer, copiedThumbnailTextStyle, selectedThumbnailLayerId } = get();
    if (copiedThumbnailLayer) {
      const newId = `layer_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
      get().addThumbnailCustomLayer({
        ...copiedThumbnailLayer,
        id: newId,
        name: `${copiedThumbnailLayer.name} Copy`,
        x: Math.min(0.94, copiedThumbnailLayer.x + 0.025),
        y: Math.min(0.94, copiedThumbnailLayer.y + 0.03),
        locked: false,
        textStyle: copiedThumbnailLayer.textStyle ? cloneTextStyleConfig(copiedThumbnailLayer.textStyle) : undefined,
      });
      get().showThumbnailActionToast('Pasted layer', true);
      return;
    }
    if (copiedThumbnailTextStyle && selectedThumbnailLayerId) {
      get().pasteThumbnailTextStyle(selectedThumbnailLayerId);
    }
  },
  copyThumbnailTextStyle: (id) => {
    const { thumbnailConfig } = get();
    let style: TextStyleConfig | undefined;
    if (id.startsWith('layer_')) {
      style = (thumbnailConfig.customLayers || []).find((l) => l.id === id)?.textStyle;
    } else if (id === 'calligraphy') {
      style = thumbnailConfig.calligraphyTextStyle || thumbnailConfig.titleTextStyle;
    } else {
      style = thumbnailConfig.titleTextStyle;
    }
    if (!style) {
      style = resolveLegacyFinishToTextStyle(thumbnailConfig.titleMaterialFinish || 'liquid-gold');
    }
    set({ copiedThumbnailTextStyle: cloneTextStyleConfig(style) });
    get().showThumbnailActionToast('Copied text PBR style');
  },
  pasteThumbnailTextStyle: (id) => {
    const { copiedThumbnailTextStyle } = get();
    if (!copiedThumbnailTextStyle) {
      get().showThumbnailActionToast('No copied style yet (Ctrl+Alt+C)');
      return;
    }
    const cloned = cloneTextStyleConfig(copiedThumbnailTextStyle);
    if (id.startsWith('layer_')) {
      get().updateThumbnailCustomLayer(id, { textStyle: cloned });
      get().showThumbnailActionToast('Applied PBR style to text layer', true);
    } else if (id === 'calligraphy') {
      get().updateThumbnailConfig({ calligraphyInheritTitleStyle: false, calligraphyTextStyle: cloned });
      get().showThumbnailActionToast('Applied PBR style to calligraphy', true);
    } else if (id === 'title-block') {
      get().updateThumbnailConfig({ titleTextStyle: cloned });
      get().showThumbnailActionToast('Applied PBR style to Surah title', true);
    }
  },
  syncThumbnailFromVideo: (mode = 'all') => {
    const { config, thumbnailConfig, pastThumbnailConfigs } = get();
    const nextPast = [...pastThumbnailConfigs, thumbnailConfig].slice(-30);
    const mappedBorder =
      config.mushafFrameStyle === 'corner-arabesque' || config.mushafFrameStyle === 'illuminated-arch'
        ? 'double-mushaf'
        : config.mushafFrameStyle === 'hairline-divider'
        ? 'hairline-gold'
        : 'none';

    const lookPatch: Partial<ThumbnailConfig> =
      mode === 'all' || mode === 'look'
        ? {
            aspectRatio: config.aspectRatio,
            width: config.aspectRatio === '9:16' ? 1080 : config.aspectRatio === '1:1' ? 1080 : 1280,
            height: config.aspectRatio === '9:16' ? 1920 : config.aspectRatio === '1:1' ? 1080 : 720,
            bgColorGrade: config.backgroundColorGrade || 'natural',
            bgBlur: Math.min(16, config.backgroundBlur ?? thumbnailConfig.bgBlur ?? 0),
            // Video backgroundFilmGrain is 0..10 (percent), thumbnail bgFilmGrain is 0..0.25 (fraction)
            bgFilmGrain: Math.min(0.25, Math.max(0, (config.backgroundFilmGrain ?? 0) / 100)),
            geometricLatticeOpacity: config.geometricWatermarkOpacity ?? 0,
            mushafBorderStyle: mappedBorder,
            accentThemeColor: config.titleCardThemeColor || config.arabicActiveColor || thumbnailConfig.accentThemeColor,
            showArabesqueCorners: config.mushafFrameStyle === 'corner-arabesque',
            showIslamicArchFrame: config.mushafFrameStyle === 'illuminated-arch',
            showChannelLogo: Boolean(config.logoPath || config.channelHandle?.trim()),
            channelLogoPosition:
              config.brandingPosition === 'top-right' || config.brandingPosition === 'bottom-left'
                ? config.brandingPosition
                : thumbnailConfig.channelLogoPosition || 'top-left',
            arabicFontFamily: config.selectedQuranFont || thumbnailConfig.arabicFontFamily || 'Amiri',
            ...(config.backgroundType === 'image' && config.backgroundPath
              ? { bgType: 'custom' as const, bgCustomUrl: config.backgroundPath }
              : config.backgroundType === 'preset' && config.backgroundPath
              ? { bgType: 'preset' as const, bgPresetUrl: config.backgroundPath }
              : {}),
          }
        : {};

    const mappedHeaderLang =
      config.headerLanguage === 'bn'
        ? 'bengali'
        : config.headerLanguage === 'ar'
        ? 'arabic'
        : config.headerLanguage === 'en'
        ? 'calligraphy-english'
        : undefined;

    const activePractice = getIslamicPracticeById(config.islamicPracticeId);
    const practiceThumbLang =
      (mappedHeaderLang || thumbnailConfig.titleLanguageMode) === 'bengali'
        ? 'bn'
        : (mappedHeaderLang || thumbnailConfig.titleLanguageMode) === 'arabic'
        ? 'ar'
        : 'en';
    const practiceBadgePreset = activePractice
      ? THUMBNAIL_BADGE_PRESETS.find((b) => b.id === activePractice.recommendedBadgeId)
      : undefined;

    const contentPatch: Partial<ThumbnailConfig> =
      mode === 'all' || mode === 'content'
        ? {
            bengaliSurahTitleText: undefined,
            englishSurahNameText: undefined,
            englishMeaningText: undefined,
            arabicCustomTitleText: undefined,
            surahCalligraphySurahNumber: undefined,
            surahCalligraphyCustomText: undefined,
            ayahRangeBadgeText: undefined,
            translationBadgeText: undefined,
            reciterNameText: undefined,
            bengaliReciterNameText: undefined,
            arabicReciterNameText: undefined,
            reciterStyleText: undefined,
            reciterPortraitSource: config.customReciterImagePath ? 'custom' : 'auto',
            reciterPortraitCustomUrl: config.customReciterImagePath || undefined,
            showChannelLogo: Boolean(config.logoPath || config.channelHandle?.trim()),
            ...(mappedHeaderLang ? { titleLanguageMode: mappedHeaderLang } : {}),
            ...(activePractice && activePractice.surah === config.surahNumber
              ? {
                  activeBadge: activePractice.recommendedBadgeId,
                  badgeCustomText:
                    practiceBadgePreset?.label || activePractice.occasionLabel[practiceThumbLang],
                  showHookTitle: true,
                  hookTitleText: activePractice.hookTitle[practiceThumbLang],
                  hookTitleSubtitle: activePractice.hookSubtitle[practiceThumbLang],
                }
              : config.introSubtitle?.trim()
              ? { hookTitleSubtitle: config.introSubtitle.trim() }
              : {}),
          }
        : {};

    set({
      thumbnailConfig: {
        ...thumbnailConfig,
        ...lookPatch,
        ...contentPatch,
      },
      pastThumbnailConfigs: nextPast,
      futureThumbnailConfigs: [],
      canUndoThumbnail: nextPast.length > 0,
      canRedoThumbnail: false,
      statusMessage:
        mode === 'look'
          ? 'Synced thumbnail atmosphere & colors from video studio'
          : mode === 'content'
          ? 'Synced Surah, custom names & reciter from video studio'
          : 'Synced look, Surah & custom names from video studio',
    });
  },
  addThumbnailCustomLayer: (layer) => {
    const { thumbnailConfig, pastThumbnailConfigs } = get();
    const nextPast = [...pastThumbnailConfigs, thumbnailConfig].slice(-30);
    set({
      thumbnailConfig: {
        ...thumbnailConfig,
        customLayers: [...(thumbnailConfig.customLayers || []), layer],
      },
      selectedThumbnailLayerId: layer.id,
      pastThumbnailConfigs: nextPast,
      futureThumbnailConfigs: [],
      canUndoThumbnail: nextPast.length > 0,
      canRedoThumbnail: false,
    });
  },
  updateThumbnailCustomLayer: (id, partial) => {
    const { thumbnailConfig, pastThumbnailConfigs } = get();
    const nextPast = [...pastThumbnailConfigs, thumbnailConfig].slice(-30);
    set({
      thumbnailConfig: {
        ...thumbnailConfig,
        customLayers: (thumbnailConfig.customLayers || []).map((l) =>
          l.id === id ? { ...l, ...partial } : l
        ),
      },
      pastThumbnailConfigs: nextPast,
      futureThumbnailConfigs: [],
      canUndoThumbnail: nextPast.length > 0,
      canRedoThumbnail: false,
    });
  },
  removeThumbnailCustomLayer: (id) => {
    const { thumbnailConfig, pastThumbnailConfigs, selectedThumbnailLayerId } = get();
    const nextPast = [...pastThumbnailConfigs, thumbnailConfig].slice(-30);
    set({
      thumbnailConfig: {
        ...thumbnailConfig,
        customLayers: (thumbnailConfig.customLayers || []).filter((l) => l.id !== id),
      },
      selectedThumbnailLayerId: selectedThumbnailLayerId === id ? null : selectedThumbnailLayerId,
      pastThumbnailConfigs: nextPast,
      futureThumbnailConfigs: [],
      canUndoThumbnail: nextPast.length > 0,
      canRedoThumbnail: false,
    });
  },
  reorderThumbnailCustomLayer: (id, direction) => {
    const { thumbnailConfig, pastThumbnailConfigs } = get();
    const list = [...(thumbnailConfig.customLayers || [])];
    const idx = list.findIndex((l) => l.id === id);
    if (idx === -1) return;
    const targetIdx = direction === 'up' ? idx + 1 : idx - 1;
    if (targetIdx < 0 || targetIdx >= list.length) return;
    const [moved] = list.splice(idx, 1);
    list.splice(targetIdx, 0, moved);
    const nextPast = [...pastThumbnailConfigs, thumbnailConfig].slice(-30);
    set({
      thumbnailConfig: { ...thumbnailConfig, customLayers: list },
      pastThumbnailConfigs: nextPast,
      futureThumbnailConfigs: [],
      canUndoThumbnail: nextPast.length > 0,
      canRedoThumbnail: false,
    });
  },
  switchThumbnailVariant: (slot) => {
    const {
      activeThumbnailVariantSlot,
      thumbnailConfig,
      thumbnailVariants,
      pastThumbnailConfigs,
      futureThumbnailConfigs,
    } = get();
    if (slot === activeThumbnailVariantSlot) return;
    variantHistoryStacks[activeThumbnailVariantSlot] = {
      past: pastThumbnailConfigs,
      future: futureThumbnailConfigs,
    };
    const updatedVariants: Partial<Record<ThumbnailVariantSlot, ThumbnailConfig>> = {
      ...thumbnailVariants,
      [activeThumbnailVariantSlot]: thumbnailConfig,
    };
    const nextConfig = updatedVariants[slot]
      ? updatedVariants[slot]!
      : { ...thumbnailConfig };
    updatedVariants[slot] = nextConfig;
    const nextHistory = variantHistoryStacks[slot] || { past: [], future: [] };
    set({
      activeThumbnailVariantSlot: slot,
      thumbnailVariants: updatedVariants,
      thumbnailConfig: nextConfig,
      pastThumbnailConfigs: nextHistory.past,
      futureThumbnailConfigs: nextHistory.future,
      canUndoThumbnail: nextHistory.past.length > 0,
      canRedoThumbnail: nextHistory.future.length > 0,
      selectedThumbnailLayerId: null,
    });
  },
  duplicateThumbnailToVariant: (targetSlot) => {
    const {
      activeThumbnailVariantSlot,
      thumbnailConfig,
      thumbnailVariants,
      pastThumbnailConfigs,
      futureThumbnailConfigs,
    } = get();
    variantHistoryStacks[activeThumbnailVariantSlot] = {
      past: pastThumbnailConfigs,
      future: futureThumbnailConfigs,
    };
    const cloned: ThumbnailConfig = {
      ...thumbnailConfig,
      customLayers: thumbnailConfig.customLayers ? thumbnailConfig.customLayers.map((l) => ({ ...l })) : [],
      titleTextStyle: thumbnailConfig.titleTextStyle ? cloneTextStyleConfig(thumbnailConfig.titleTextStyle) : undefined,
      calligraphyTextStyle: thumbnailConfig.calligraphyTextStyle ? cloneTextStyleConfig(thumbnailConfig.calligraphyTextStyle) : undefined,
      layerTransforms: thumbnailConfig.layerTransforms
        ? Object.fromEntries(Object.entries(thumbnailConfig.layerTransforms).map(([k, v]) => [k, { ...v }]))
        : {},
    };
    variantHistoryStacks[targetSlot] = { past: [], future: [] };
    set({
      activeThumbnailVariantSlot: targetSlot,
      thumbnailVariants: {
        ...thumbnailVariants,
        [activeThumbnailVariantSlot]: thumbnailConfig,
        [targetSlot]: cloned,
      },
      thumbnailConfig: cloned,
      pastThumbnailConfigs: [],
      futureThumbnailConfigs: [],
      canUndoThumbnail: false,
      canRedoThumbnail: false,
      selectedThumbnailLayerId: null,
      statusMessage: `Cloned Thumbnail ${activeThumbnailVariantSlot} to Variant ${targetSlot}`,
    });
  },
  deleteThumbnailVariant: (slot) => {
    const { activeThumbnailVariantSlot, thumbnailVariants } = get();
    const nextVariants = { ...thumbnailVariants };
    delete nextVariants[slot];
    delete variantHistoryStacks[slot];
    if (activeThumbnailVariantSlot === slot) {
      const fallbackSlot: ThumbnailVariantSlot = nextVariants.A
        ? 'A'
        : nextVariants.B
        ? 'B'
        : nextVariants.C
        ? 'C'
        : 'A';
      const nextActive = nextVariants[fallbackSlot]
        ? nextVariants[fallbackSlot]!
        : { ...DEFAULT_THUMBNAIL_CONFIG };
      if (!nextVariants[fallbackSlot]) {
        nextVariants[fallbackSlot] = nextActive;
      }
      const nextHistory = variantHistoryStacks[fallbackSlot] || { past: [], future: [] };
      set({
        activeThumbnailVariantSlot: fallbackSlot,
        thumbnailVariants: nextVariants,
        thumbnailConfig: nextActive,
        pastThumbnailConfigs: nextHistory.past,
        futureThumbnailConfigs: nextHistory.future,
        canUndoThumbnail: nextHistory.past.length > 0,
        canRedoThumbnail: nextHistory.future.length > 0,
        selectedThumbnailLayerId: null,
      });
    } else {
      set({ thumbnailVariants: nextVariants });
    }
  },
  setThumbnailExportResolution: (thumbnailExportResolution) => set({ thumbnailExportResolution }),
  saveCurrentThumbnailAsTemplate: (name) => {
    const clean = name.trim();
    if (!clean) return;
    const { thumbnailConfig, savedThumbnailTemplates } = get();
    const tpl: SavedThumbnailTemplate = {
      id: `tpl_${Date.now()}`,
      name: clean,
      createdAt: new Date().toISOString(),
      config: extractReusableTemplateConfig(thumbnailConfig),
    };
    const next = [tpl, ...savedThumbnailTemplates];
    set({
      savedThumbnailTemplates: next,
      statusMessage: `Saved thumbnail template: ${clean}`,
    });
    window.electronAPI?.saveSavedThumbnailTemplates?.(next).catch((err: any) =>
      console.warn('Failed to persist thumbnail template:', err)
    );
  },
  applySavedThumbnailTemplate: (templateId) => {
    const { savedThumbnailTemplates, thumbnailConfig, pastThumbnailConfigs } = get();
    const tpl = savedThumbnailTemplates.find((t) => t.id === templateId);
    if (!tpl) return;
    const nextPast = [...pastThumbnailConfigs, thumbnailConfig].slice(-30);
    set({
      thumbnailConfig: {
        ...thumbnailConfig,
        ...tpl.config,
      },
      pastThumbnailConfigs: nextPast,
      futureThumbnailConfigs: [],
      canUndoThumbnail: nextPast.length > 0,
      canRedoThumbnail: false,
      statusMessage: `Applied template: ${tpl.name}`,
    });
  },
  deleteSavedThumbnailTemplate: (templateId) => {
    const { savedThumbnailTemplates } = get();
    const next = savedThumbnailTemplates.filter((t) => t.id !== templateId);
    set({ savedThumbnailTemplates: next });
    window.electronAPI?.saveSavedThumbnailTemplates?.(next).catch((err: any) =>
      console.warn('Failed to persist thumbnail template deletion:', err)
    );
  },
  saveCurrentCustomReciterProfile: () => {
    const { config, savedCustomReciters } = get();
    const cleanName = config.customReciterName?.trim();
    if (!cleanName) return;
    const existingIdx = savedCustomReciters.findIndex(
      (r) => r.name.toLowerCase() === cleanName.toLowerCase()
    );
    const profile: SavedCustomReciter = {
      id: existingIdx >= 0 ? savedCustomReciters[existingIdx].id : `reciter_${Date.now()}`,
      name: cleanName,
      style: config.customReciterStyle?.trim() || undefined,
      nameBn: config.customReciterNameBn?.trim() || undefined,
      nameAr: config.customReciterNameAr?.trim() || undefined,
      imagePath: config.customReciterImagePath?.trim() || undefined,
      createdAt: Date.now(),
    };
    const next =
      existingIdx >= 0
        ? savedCustomReciters.map((r, i) => (i === existingIdx ? profile : r))
        : [profile, ...savedCustomReciters];
    set({
      savedCustomReciters: next,
      statusMessage: `Saved custom reciter profile: ${cleanName}`,
    });
    window.electronAPI?.saveSavedCustomReciters?.(next).catch((err: any) =>
      console.warn('Failed to persist custom reciter profile:', err)
    );
  },
  applySavedCustomReciterProfile: (profileId) => {
    const { savedCustomReciters } = get();
    const found = savedCustomReciters.find((r) => r.id === profileId);
    if (!found) return;
    get().updateConfig({
      customReciterEnabled: true,
      customReciterName: found.name,
      customReciterStyle: found.style || '',
      customReciterNameBn: found.nameBn || '',
      customReciterNameAr: found.nameAr || '',
      customReciterImagePath: found.imagePath || undefined,
    });
  },
  deleteSavedCustomReciterProfile: (profileId) => {
    const { savedCustomReciters } = get();
    const next = savedCustomReciters.filter((r) => r.id !== profileId);
    set({ savedCustomReciters: next });
    window.electronAPI?.saveSavedCustomReciters?.(next).catch((err: any) =>
      console.warn('Failed to persist custom reciter deletion:', err)
    );
  },
  applyThumbnailPreset: (presetId, opts) => {
    const preset = resolveThumbnailPresetOption(presetId);
    const scope: ThumbnailPresetScope = opts?.scope ?? 'design';
    set((state) => {
      const current = state.thumbnailConfig;
      const nextPast = [...state.pastThumbnailConfigs, current].slice(-30);

      // Preserve user hidden/locked states when resetting dragged positions for a new preset layout
      const preserveVisibilityOnlyTransforms = (
        existing?: Record<string, { offsetX: number; offsetY: number; scale: number; hidden?: boolean; locked?: boolean }>
      ) => {
        if (!existing) return {};
        const next: Record<string, { offsetX: number; offsetY: number; scale: number; hidden?: boolean; locked?: boolean }> = {};
        for (const [id, tr] of Object.entries(existing)) {
          if (tr?.hidden || tr?.locked) {
            next[id] = {
              offsetX: 0,
              offsetY: 0,
              scale: 1,
              ...(tr.hidden ? { hidden: true } : {}),
              ...(tr.locked ? { locked: true } : {}),
            };
          }
        }
        return next;
      };

      const stylePatch: Partial<ThumbnailConfig> = {
        preset: preset.id,
        accentThemeColor: preset.accentColor,
        surahCalligraphyColor: preset.accentColor,
        hookTitleColor: preset.secondaryColor,
        hookTitleBgStyle: preset.hookTitleBgStyle ?? 'glass-card',
        bgSceneStyle: preset.bgSceneStyle ?? 'mosque-bokeh',
        bgGradientFrom: preset.bgGradientFrom ?? '#060a14',
        bgGradientTo: preset.bgGradientTo ?? '#141a2b',
        bgGradientAngle: preset.bgGradientAngle ?? 135,
        bgOverlayOpacity: preset.bgOverlayOpacity,
        bgOverlayColor: preset.bgOverlayColor,
        bgBlur: preset.bgBlur ?? 0,
        bgColorGrade: preset.bgColorGrade ?? 'natural',
        bgFilmGrain: preset.bgFilmGrain ?? 0,
        geometricLatticeOpacity: preset.geometricLatticeOpacity ?? 0,
        mushafBorderStyle: preset.mushafBorderStyle ?? 'none',
        showIslamicArchFrame: preset.showArchFrame,
        showArabesqueCorners: preset.showArabesqueCorners,
        showSunRays: preset.showSunRays,
        showGoldenSparks: preset.showGoldenSparks,
        goldGradientText: preset.goldGradientText,
        titleMetallicGold: preset.goldGradientText,
        titleMaterialFinish:
          preset.titleMaterialFinish ?? (preset.goldGradientText ? 'liquid-gold' : 'pure-white'),
        titleTextStyle: preset.titleTextStyle
          ? cloneTextStyleConfig(preset.titleTextStyle)
          : resolveLegacyFinishToTextStyle(
              preset.titleMaterialFinish ?? (preset.goldGradientText ? 'liquid-gold' : 'pure-white')
            ),
        reciterPortraitGlow: preset.reciterPortraitGlow ?? false,
        reciterPortraitWarmth: preset.reciterPortraitWarmth ?? 0,
        reciterPortraitRimColor: preset.reciterPortraitRimColor,
        directionalShadowRamp:
          preset.directionalShadowRamp !== undefined ? preset.directionalShadowRamp : true,
        directionalShadowOpacity: preset.directionalShadowOpacity ?? 0.88,
        directionalShadowWidth: preset.directionalShadowWidth ?? 0.62,
        glassStyle: preset.glassStyle ?? 'deep-glass',
        glassBlur: preset.glassBlur ?? 22,
        glassOpacity: preset.glassOpacity ?? 0.42,
        glassTintColor: preset.glassTintColor ?? preset.accentColor,
        glassBorderOpacity: preset.glassBorderOpacity ?? 0.55,
        glassCornerRadius: preset.glassCornerRadius ?? 20,
        glassGrainIntensity: preset.glassGrainIntensity ?? 0.35,
        glassHeroFrame: preset.glassHeroFrame ?? false,
        showCornerCalligraphyWatermark: preset.showCornerCalligraphyWatermark ?? false,
        cornerWatermarkOpacity: preset.cornerWatermarkOpacity ?? 0.14,
      };

      // Only replace background photo source when user hasn't uploaded a custom photo
      // or captured a frame from the video.
      const hasUserBackground =
        current.bgType === 'custom' || current.bgType === 'captured-frame';

      if (scope === 'style') {
        return {
          pastThumbnailConfigs: nextPast,
          futureThumbnailConfigs: [],
          canUndoThumbnail: nextPast.length > 0,
          canRedoThumbnail: false,
          thumbnailConfig: {
            ...current,
            ...stylePatch,
            ...(hasUserBackground
              ? {}
              : {
                  bgType: preset.bgType ?? current.bgType,
                  bgPresetUrl: preset.bgPresetUrl,
                }),
          },
          statusMessage: `Applied ${preset.name} colors & finish (layout, alignment, text & photo kept)`,
        };
      }

      const preservedCustomLayers = (current.customLayers || []).filter(
        (l) => !l.id.startsWith('preset_ornament_')
      );
      const nextCustomLayers: ThumbnailCustomLayer[] = preset.calligraphyOrnament
        ? [
            ...preservedCustomLayers,
            {
              id: `preset_ornament_${preset.id}`,
              name: 'Bismillah Calligraphy',
              kind: 'calligraphy-svg',
              visible: true,
              x: preset.calligraphyOrnament.x,
              y: preset.calligraphyOrnament.y,
              scale: preset.calligraphyOrnament.scale,
              opacity: 0.94,
              svgAssetId: preset.calligraphyOrnament.svgAssetId,
              tintColor: preset.calligraphyOrnament.tintColor,
              glow: true,
            },
          ]
        : preservedCustomLayers;

      if (scope === 'design') {
        return {
          pastThumbnailConfigs: nextPast,
          futureThumbnailConfigs: [],
          canUndoThumbnail: nextPast.length > 0,
          canRedoThumbnail: false,
          thumbnailConfig: {
            ...current,
            ...stylePatch,
            ...(hasUserBackground
              ? {}
              : {
                  bgType: preset.bgType ?? 'gradient',
                  bgPresetUrl: preset.bgPresetUrl,
                }),
            layoutMode: preset.layoutMode,
            titleTextAlign: preset.titleTextAlign ?? 'auto',
            titleVerticalAlign: preset.titleVerticalAlign ?? 'center',
            layerTransforms: preserveVisibilityOnlyTransforms(current.layerTransforms),
            customLayers: nextCustomLayers,
            showSurahCalligraphy: preset.showSurahCalligraphy ?? current.showSurahCalligraphy,
            calligraphyMedallion: preset.calligraphyMedallion ?? false,
            showReciterPortrait:
              preset.showReciterPortrait ?? (preset.layoutMode === 'reciter-focus'),
            reciterPortraitPosition: preset.reciterPortraitPosition ?? current.reciterPortraitPosition,
            reciterPortraitFrameStyle:
              preset.reciterPortraitFrameStyle ?? current.reciterPortraitFrameStyle,
            reciterPortraitFeatherWidth:
              preset.reciterPortraitFeatherWidth ?? current.reciterPortraitFeatherWidth,
            reciterPortraitScale: preset.reciterPortraitScale ?? current.reciterPortraitScale,
            titleFontFamily: preset.titleFontFamily ?? current.titleFontFamily,
            arabicFontFamily: preset.arabicFontFamily ?? current.arabicFontFamily,
            titleFontSizeMultiplier: preset.titleFontSizeMultiplier ?? current.titleFontSizeMultiplier,
            ayahQuoteStyle: preset.ayahQuoteStyle ?? current.ayahQuoteStyle,
            channelLogoPosition: preset.channelLogoPosition ?? current.channelLogoPosition,
          },
          statusMessage: `Applied ${preset.name} layout & style (your text, ratio & custom photo kept)`,
        };
      }

      const nextAspect = preset.recommendedAspectRatio ?? current.aspectRatio;
      const nextDimensions =
        nextAspect === '9:16'
          ? { aspectRatio: '9:16' as const, width: 1080, height: 1920 }
          : nextAspect === '1:1'
          ? { aspectRatio: '1:1' as const, width: 1080, height: 1080 }
          : { aspectRatio: '16:9' as const, width: 1280, height: 720 };

      return {
        pastThumbnailConfigs: nextPast,
        futureThumbnailConfigs: [],
        canUndoThumbnail: nextPast.length > 0,
        canRedoThumbnail: false,
        thumbnailConfig: {
          ...current,
          ...nextDimensions,
          ...stylePatch,
          layoutMode: preset.layoutMode,
          titleTextAlign: preset.titleTextAlign ?? 'auto',
          titleVerticalAlign: preset.titleVerticalAlign ?? 'center',
          layerTransforms: {},
          customLayers: nextCustomLayers,
          showSurahCalligraphy: preset.showSurahCalligraphy ?? true,
          calligraphyMedallion: preset.calligraphyMedallion ?? true,
          hookTitleText: preset.hookTitle,
          hookTitleSubtitle: preset.hookSubtitle,
          bgType: preset.bgType ?? 'gradient',
          bgPresetUrl: preset.bgPresetUrl,
          bgExposure: 1.0,
          bgContrast: 1.0,
          bgSaturation: 1.0,
          badgeCustomText: preset.badgeText,
          titleFontFamily: preset.titleFontFamily ?? 'Hind Siliguri',
          arabicFontFamily: preset.arabicFontFamily ?? 'Amiri',
          titleFontSizeMultiplier: preset.titleFontSizeMultiplier ?? 1.0,
          titleLetterSpacing: 0,
          reciterPortraitPosition: preset.reciterPortraitPosition ?? 'right',
          reciterPortraitFrameStyle: preset.reciterPortraitFrameStyle ?? 'feathered-bleed',
          reciterPortraitFeatherWidth: preset.reciterPortraitFeatherWidth ?? 0.38,
          reciterPortraitScale: preset.reciterPortraitScale ?? 1.15,
          reciterPortraitOffsetX: 0,
          reciterPortraitOffsetY: 0,
          reciterPortraitExposure: 1.0,
          reciterPortraitContrast: 1.0,
          reciterPortraitSaturation: 1.0,
          titleLanguageMode:
            preset.titleLanguageMode ??
            (preset.layoutMode === 'reciter-focus' ? 'bengali' : 'calligraphy-english'),
          showHookTitle:
            preset.showHookTitle !== undefined
              ? preset.showHookTitle
              : preset.layoutMode !== 'reciter-focus',
          activeBadge: preset.activeBadge ?? 'none',
          showReciterPortrait:
            preset.showReciterPortrait ?? (preset.layoutMode === 'reciter-focus'),
          showAyahQuote: preset.showAyahQuote ?? false,
          ayahQuoteStyle: preset.ayahQuoteStyle ?? 'glass-plaque',
          ayahQuoteShowTranslation: preset.ayahQuoteShowTranslation ?? true,
          showChannelLogo: preset.showChannelLogo ?? false,
          channelLogoPosition: preset.channelLogoPosition ?? 'top-left',
          showAyahRangeBadge: preset.layoutMode !== 'reciter-focus',
          showTranslationBadge: preset.layoutMode !== 'reciter-focus',
        },
        statusMessage: `Applied full ${preset.name} thumbnail preset`,
      };
    });
  },
  setCurrentFrame: (currentFrame) => set({ currentFrame }),
  setIsPlaying: (isPlaying) => set({ isPlaying }),

  updateConfig: (partial, options) => {
    const activeScope = get().activeVideoPresetScope;
    const scopeKeys = getVideoPresetScopeKeys(activeScope);
    const touchesStylePreset =
      !options?.preservePreset && scopeKeys.some((k) => partial[k] !== undefined);

    const now = Date.now();
    const prevConfig = get().config;
    const prevHistory = get().pastConfigs;
    const shouldPushSnapshot = now - lastHistoryPushAt > 400;
    lastHistoryPushAt = now;

    set((state) => {
      const nextPast = shouldPushSnapshot
        ? [...prevHistory, prevConfig].slice(-30)
        : prevHistory;
      const touchesReciterIdentity =
        partial.customReciterEnabled !== undefined ||
        partial.customReciterName !== undefined ||
        partial.customReciterNameBn !== undefined ||
        partial.customReciterNameAr !== undefined ||
        partial.customReciterStyle !== undefined ||
        partial.customReciterImagePath !== undefined ||
        partial.reciterIndex !== undefined;
      const touchesSurahIdentity = partial.surahNumber !== undefined;
      const touchesAspectRatio = partial.aspectRatio !== undefined;

      let nextThumb = state.thumbnailConfig;
      if (state.thumbnailConfig.autoSyncWithVideo !== false && (touchesReciterIdentity || touchesSurahIdentity || touchesAspectRatio)) {
        nextThumb = {
          ...state.thumbnailConfig,
          ...(touchesAspectRatio && partial.aspectRatio
            ? {
                aspectRatio: partial.aspectRatio,
                width: partial.aspectRatio === '9:16' ? 1080 : partial.aspectRatio === '1:1' ? 1080 : 1280,
                height: partial.aspectRatio === '9:16' ? 1920 : partial.aspectRatio === '1:1' ? 1080 : 720,
              }
            : {}),
          ...(touchesReciterIdentity
            ? {
                reciterNameText: undefined,
                bengaliReciterNameText: undefined,
                arabicReciterNameText: undefined,
                reciterStyleText: undefined,
                ...(partial.customReciterImagePath !== undefined
                  ? {
                      reciterPortraitSource: partial.customReciterImagePath ? 'custom' : 'auto',
                      reciterPortraitCustomUrl: partial.customReciterImagePath || undefined,
                    }
                  : {}),
              }
            : {}),
          ...(touchesSurahIdentity
            ? {
                bengaliSurahTitleText: undefined,
                englishSurahNameText: undefined,
                englishMeaningText: undefined,
                arabicCustomTitleText: undefined,
                surahCalligraphySurahNumber: undefined,
                ayahRangeBadgeText: undefined,
              }
            : {}),
        };
      }

      return {
        config: { ...state.config, ...partial },
        thumbnailConfig: nextThumb,
        activeVideoPresetId: touchesStylePreset ? null : state.activeVideoPresetId,
        pastConfigs: nextPast,
        futureConfigs: [],
        canUndo: nextPast.length > 0,
        canRedo: false,
      };
    });

    // Determine whether this config update modifies the scripture verse content
    const requiresScriptureReload = doesDiffRequireScriptureReload(partial);

    if (requiresScriptureReload) {
      get().refreshAyahSequence();
    } else {
      const currentAyahs = get().ayahs;
      if (currentAyahs.length > 0 && doesDiffAffectBumperFrames(partial)) {
        const newTotal = computeTotalCompositionFrames(currentAyahs, get().config);
        set({ totalDurationInFrames: newTotal });
      }
    }
  },

  undoConfig: () => {
    const { pastConfigs, config, futureConfigs, ayahs } = get();
    if (pastConfigs.length === 0) return;
    const targetConfig = pastConfigs[pastConfigs.length - 1];
    const nextPast = pastConfigs.slice(0, -1);
    const nextFuture = [config, ...futureConfigs].slice(0, 30);

    set({
      config: targetConfig,
      pastConfigs: nextPast,
      futureConfigs: nextFuture,
      canUndo: nextPast.length > 0,
      canRedo: nextFuture.length > 0,
      statusMessage: 'Undid last configuration change',
    });

    const reloadNeeded = doesConfigsDiffRequireReload(config, targetConfig);
    if (reloadNeeded) {
      get().refreshAyahSequence();
    } else if (ayahs.length > 0) {
      set({ totalDurationInFrames: computeTotalCompositionFrames(ayahs, targetConfig) });
    }
  },

  redoConfig: () => {
    const { pastConfigs, config, futureConfigs, ayahs } = get();
    if (futureConfigs.length === 0) return;
    const targetConfig = futureConfigs[0];
    const nextFuture = futureConfigs.slice(1);
    const nextPast = [...pastConfigs, config].slice(-30);

    set({
      config: targetConfig,
      pastConfigs: nextPast,
      futureConfigs: nextFuture,
      canUndo: nextPast.length > 0,
      canRedo: nextFuture.length > 0,
      statusMessage: 'Redid configuration change',
    });

    const reloadNeeded = doesConfigsDiffRequireReload(config, targetConfig);
    if (reloadNeeded) {
      get().refreshAyahSequence();
    } else if (ayahs.length > 0) {
      set({ totalDurationInFrames: computeTotalCompositionFrames(ayahs, targetConfig) });
    }
  },

  saveProjectToFile: async () => {
    const api = (window as any).electronAPI;
    if (!api?.saveProjectFile) return false;
    const {
      config,
      thumbnailConfig,
      activeThumbnailVariantSlot,
      thumbnailVariants,
      seoTitle,
      seoTitleManuallyEdited,
      seoAltTitles,
      seoCustomDescription,
      seoCustomTags,
      seoChapterLabelOverrides,
      seoOptions,
      customTimestamp,
    } = get();
    const surah = getSurahByNumber(config.surahNumber);
    const defaultName = `Quran_${(surah?.nameTransliterated || `Surah_${config.surahNumber}`).replace(/[^a-zA-Z0-9_-]/g, '_')}_${config.fromAyah}-${config.toAyah}.qvc`;
    const effectiveVariants = {
      ...thumbnailVariants,
      [activeThumbnailVariantSlot]: thumbnailConfig,
    };
    const payload = JSON.stringify(
      {
        format: 'qvc-project',
        version: 3,
        savedAt: new Date().toISOString(),
        config,
        thumbnailConfig,
        activeThumbnailVariantSlot,
        thumbnailVariants: effectiveVariants,
        seoTitle,
        seoDraft: {
          seoTitle,
          seoTitleManuallyEdited,
          seoAltTitles,
          seoCustomDescription,
          seoCustomTags,
          seoChapterLabelOverrides,
          seoOptions,
        },
        customTimestamp,
      },
      null,
      2
    );
    const savedPath = await api.saveProjectFile(payload, defaultName);
    if (savedPath) {
      const name = savedPath.split(/[/\\]/).pop() || defaultName;
      set({ statusMessage: `Saved project: ${name}` });
      return true;
    }
    return false;
  },

  openProjectFromFile: async () => {
    const api = (window as any).electronAPI;
    if (!api?.openProjectFile) return false;
    const opened = await api.openProjectFile();
    if (!opened || !opened.data || !opened.data.config) return false;

    const mergedConfig: VideoTemplateConfig = {
      ...DEFAULT_TEMPLATE_CONFIG,
      ...opened.data.config,
    };
    if (
      !opened.data.config.recitationSourceMode &&
      (opened.data.config.customAudioPath || opened.data.customTimestamp)
    ) {
      mergedConfig.recitationSourceMode = 'custom-file';
    }
    const mergeThumbSafe = (raw?: Partial<ThumbnailConfig>): ThumbnailConfig => ({
      ...DEFAULT_THUMBNAIL_CONFIG,
      ...(raw || {}),
      customLayers: Array.isArray(raw?.customLayers) ? raw!.customLayers : [],
      layerTransforms: raw?.layerTransforms ? { ...raw.layerTransforms } : {},
      titleTextStyle: raw?.titleTextStyle ? cloneTextStyleConfig(raw.titleTextStyle) : undefined,
      calligraphyTextStyle: raw?.calligraphyTextStyle ? cloneTextStyleConfig(raw.calligraphyTextStyle) : undefined,
    });
    const mergedThumb = opened.data.thumbnailConfig
      ? mergeThumbSafe(opened.data.thumbnailConfig)
      : get().thumbnailConfig;
    const rawVariants = (opened.data.thumbnailVariants || {}) as Partial<Record<ThumbnailVariantSlot, Partial<ThumbnailConfig>>>;
    const mergedVariants: Partial<Record<ThumbnailVariantSlot, ThumbnailConfig>> = {};
    for (const slot of ['A', 'B', 'C'] as ThumbnailVariantSlot[]) {
      if (rawVariants[slot]) mergedVariants[slot] = mergeThumbSafe(rawVariants[slot]);
    }
    variantHistoryStacks.A = { past: [], future: [] };
    variantHistoryStacks.B = { past: [], future: [] };
    variantHistoryStacks.C = { past: [], future: [] };
    const seoDraft = opened.data.seoDraft;

    let validatedCustomTimestamp: UnifiedTimestampManifest | null = null;
    if (opened.data.customTimestamp) {
      const reParsed = validateAndParseTimestampJson(opened.data.customTimestamp);
      validatedCustomTimestamp = reParsed.success && reParsed.data ? reParsed.data : opened.data.customTimestamp;
    }
    if (validatedCustomTimestamp) {
      mergedConfig.hasCustomTimestamp = true;
      if (!isSalatJammatManifest(validatedCustomTimestamp)) {
        const pInfo = inspectManifestPreamble(validatedCustomTimestamp);
        if (pInfo.bismillahLocation === 'ayah-1' && mergedConfig.fromAyah === 1) {
          mergedConfig.includeBismillah = false;
        }
      }
    }

    set((state) => ({
      config: mergedConfig,
      thumbnailConfig: mergedThumb,
      activeThumbnailVariantSlot: opened.data.activeThumbnailVariantSlot || 'A',
      thumbnailVariants: mergedVariants,
      pastThumbnailConfigs: [],
      futureThumbnailConfigs: [],
      canUndoThumbnail: false,
      canRedoThumbnail: false,
      selectedThumbnailLayerId: null,
      seoTitle: seoDraft?.seoTitle ?? opened.data.seoTitle ?? state.seoTitle,
      seoTitleManuallyEdited: seoDraft?.seoTitleManuallyEdited ?? false,
      seoAltTitles: Array.isArray(seoDraft?.seoAltTitles) ? seoDraft.seoAltTitles.slice(0, 3) : [],
      seoCustomDescription: seoDraft?.seoCustomDescription ?? null,
      seoCustomTags: Array.isArray(seoDraft?.seoCustomTags) ? seoDraft.seoCustomTags : null,
      seoChapterLabelOverrides: seoDraft?.seoChapterLabelOverrides ?? {},
      seoOptions: seoDraft?.seoOptions
        ? { ...DEFAULT_DESCRIPTION_OPTIONS, ...seoDraft.seoOptions }
        : state.seoOptions,
      customTimestamp: validatedCustomTimestamp,
      pastConfigs: [...state.pastConfigs, state.config].slice(-30),
      futureConfigs: [],
      canUndo: true,
      canRedo: false,
      statusMessage: `Opened project: ${opened.fileName}`,
    }));

    await get().refreshAyahSequence();
    return true;
  },

  loadCustomTimestamp: async (content: string | unknown, filePath?: string) => {
    const result = validateAndParseTimestampJson(content);
    if (!result.success || !result.data) {
      const err = result.error || 'Failed to parse timestamp JSON';
      set({ customTimestampError: err, statusMessage: `Timestamp Error: ${err}` });
      return { success: false, message: err };
    }

    const manifest = result.data;
    const fileName = filePath ? filePath.split(/[/\\]/).pop() || 'custom_timestamps.json' : 'custom_timestamps.json';
    const contentString = typeof content === 'string' ? content : JSON.stringify(content);

    // Save to persistent SQLite storage so restart never loses it
    if (window.electronAPI?.saveCustomTimestamp) {
      window.electronAPI.saveCustomTimestamp(contentString).catch((err: any) =>
        console.warn('Failed to cache custom timestamp in SQLite:', err)
      );
    }

    if (isSalatJammatManifest(manifest)) {
      const firstSeg = manifest.segments[0];
      const lastSeg = manifest.segments[manifest.segments.length - 1];
      const totalAyahs = manifest.all_ayahs?.length || manifest.segments.reduce((acc, s) => acc + s.ayahs.length, 0);

      set((state) => ({
        customTimestamp: manifest,
        customTimestampPath: filePath || fileName,
        customTimestampError: null,
        config: {
          ...state.config,
          recitationMode: 'salat-jammat',
          recitationSourceMode: 'custom-file',
          recitationAudioMode: state.config.customAudioPath ? 'full-surah-file' : state.config.recitationAudioMode,
          salatSegments: manifest.segments,
          surahNumber: firstSeg ? firstSeg.surah_number : state.config.surahNumber,
          fromAyah: firstSeg ? firstSeg.start_ayah : state.config.fromAyah,
          toAyah: lastSeg ? lastSeg.end_ayah : state.config.toAyah,
          customTimestampPath: filePath || fileName,
          hasCustomTimestamp: true,
          includeTaawwudh: false,
          includeBismillah: false, // Salat recitations have Bismillah integrated or silent
          customAudioFileName: manifest.filename || state.config.customAudioFileName,
          recitationVideoFileName: manifest.filename || state.config.recitationVideoFileName,
        },
        statusMessage: `Loaded Salat Jama'ah Alignment (${manifest.segments.length} segments, ${totalAyahs} ayahs)`,
      }));

      await get().refreshAyahSequence();
      return {
        success: true,
        message: `Successfully loaded Salat Jama'ah (${manifest.segments.length} segments, ${totalAyahs} ayahs) from ${fileName}`,
      };
    } else {
      const preambleInfo = inspectManifestPreamble(manifest);
      const hasSeparateBasmala = preambleInfo.bismillahLocation === 'preamble';
      const isFatihahAyah1Bismillah =
        preambleInfo.bismillahLocation === 'ayah-1' && manifest.start_ayah === 1;
      const hasIstiadha = preambleInfo.hasIstiadha;
      set((state) => {
        const hasCustomBismillah =
          state.config.bismillahAudioSource === 'custom-audio' &&
          Boolean(state.config.bismillahCustomAudioPath);
        const nextBismillahSource = hasSeparateBasmala
          ? 'embedded'
          : state.config.bismillahAudioSource === 'embedded'
          ? 'main-qari'
          : state.config.bismillahAudioSource || 'main-qari';

        const hasCustomTaawwudh =
          state.config.taawwudhAudioSource === 'custom-audio' &&
          Boolean(state.config.taawwudhCustomAudioPath);
        const nextTaawwudhSource = hasIstiadha
          ? 'embedded'
          : state.config.taawwudhAudioSource === 'embedded'
          ? 'qari'
          : state.config.taawwudhAudioSource || 'qari';

        return {
          customTimestamp: manifest,
          customTimestampPath: filePath || fileName,
          customTimestampError: null,
          config: {
            ...state.config,
            recitationMode: 'single-surah',
            recitationSourceMode: 'custom-file',
            recitationAudioMode: state.config.customAudioPath
              ? 'full-surah-file'
              : state.config.recitationAudioMode,
            salatSegments: undefined,
            surahNumber: manifest.surah_number,
            fromAyah: manifest.start_ayah,
            toAyah: manifest.end_ayah,
            customTimestampPath: filePath || fileName,
            hasCustomTimestamp: true,
            includeBismillah: hasSeparateBasmala
              ? true
              : isFatihahAyah1Bismillah
              ? false
              : hasCustomBismillah
              ? state.config.includeBismillah
              : false,
            bismillahAudioSource: nextBismillahSource,
            includeTaawwudh: hasIstiadha ? true : hasCustomTaawwudh ? state.config.includeTaawwudh : false,
            taawwudhAudioSource: nextTaawwudhSource,
          },
          statusMessage: `Loaded Whisper alignment for Surah ${manifest.surah_name_en} (${manifest.start_ayah}–${manifest.end_ayah})${
            isFatihahAyah1Bismillah ? ' • Bismillah in Ayah 1' : ''
          }`,
        };
      });

      await get().refreshAyahSequence();
      return {
        success: true,
        message: `Successfully loaded ${manifest.ayahs.length} verses (${manifest.surah_name_en}) from ${fileName}`,
      };
    }
  },

  clearCustomTimestamp: async () => {
    if (window.electronAPI?.saveCustomTimestamp) {
      window.electronAPI.saveCustomTimestamp(null).catch((err: any) =>
        console.warn('Failed to clear cached custom timestamp in SQLite:', err)
      );
    }
    const prevConfig = get().config;
    const shouldStayCustomFile = prevConfig.recitationSourceMode === 'custom-file' && Boolean(prevConfig.customAudioPath);
    if (!shouldStayCustomFile && prevConfig.recitationSourceMode !== 'cdn-per-ayah') {
      set((state) => ({
        customTimestamp: null,
        customTimestampPath: null,
        customTimestampError: null,
        config: {
          ...state.config,
          recitationMode: 'single-surah',
          recitationSourceMode: 'auto-library',
          salatSegments: undefined,
          customTimestampPath: undefined,
          hasCustomTimestamp: false,
        },
      }));
      await get().setRecitationSourceMode('auto-library');
      return;
    }

    set((state) => ({
      customTimestamp: null,
      customTimestampPath: null,
      customTimestampError: null,
      config: {
        ...state.config,
        recitationMode: 'single-surah',
        salatSegments: undefined,
        customTimestampPath: undefined,
        hasCustomTimestamp: false,
        bismillahAudioSource:
          state.config.bismillahAudioSource === 'embedded'
            ? 'main-qari'
            : state.config.bismillahAudioSource,
        taawwudhAudioSource:
          state.config.taawwudhAudioSource === 'embedded'
            ? 'qari'
            : state.config.taawwudhAudioSource,
      },
      statusMessage: 'Reset to standard recitation timing',
    }));
    await get().refreshAyahSequence();
  },

  selectFullRecitationAudio: async (filePath: string) => {
    let probedDuration = 0;
    try {
      if (window.electronAPI?.probeMediaDuration) {
        probedDuration = await window.electronAPI.probeMediaDuration(filePath);
      }
    } catch (e) {
      console.warn('Failed to probe audio duration:', e);
    }

    const fileName = filePath.split(/[/\\]/).pop() || 'recitation.mp3';

    set((state) => {
      // Clear any auto-loaded Studio Library timestamp manifest when switching to a custom audio file
      // so the new file is never silently synced to the previous library reciter's JSON timestamps.
      const isLeavingAutoLibrary = state.config.recitationSourceMode !== 'custom-file';
      const shouldClearLibraryTimestamp = isLeavingAutoLibrary && Boolean(state.customTimestamp);

      return {
        ...(shouldClearLibraryTimestamp
          ? {
              customTimestamp: null,
              customTimestampPath: null,
              customTimestampError: null,
            }
          : {}),
        config: {
          ...state.config,
          customAudioPath: filePath,
          recitationSourceMode: 'custom-file',
          recitationAudioMode: 'full-surah-file',
          customAudioDurationSeconds: probedDuration > 0 ? probedDuration : undefined,
          customAudioFileName: fileName,
          ...(shouldClearLibraryTimestamp
            ? {
                recitationMode: 'single-surah',
                salatSegments: undefined,
                customTimestampPath: undefined,
                hasCustomTimestamp: false,
                bismillahAudioSource:
                  state.config.bismillahAudioSource === 'embedded'
                    ? 'main-qari'
                    : state.config.bismillahAudioSource,
                taawwudhAudioSource:
                  state.config.taawwudhAudioSource === 'embedded'
                    ? 'qari'
                    : state.config.taawwudhAudioSource,
                includeTaawwudh:
                  state.config.taawwudhAudioSource === 'embedded'
                    ? false
                    : state.config.includeTaawwudh,
              }
            : {}),
        },
        statusMessage: shouldClearLibraryTimestamp
          ? `Selected custom audio: ${fileName} (cleared Studio Library sync — import matching JSON)`
          : `Selected full recitation audio: ${fileName}`,
      };
    });

    await get().refreshAyahSequence();
  },

  clearFullRecitationAudio: async () => {
    set((state) => ({
      config: {
        ...state.config,
        recitationMode: 'single-surah',
        salatSegments: undefined,
        customAudioPath: undefined,
        recitationAudioMode: 'cdn-per-ayah',
        recitationSourceMode: 'auto-library',
        customAudioDurationSeconds: undefined,
        customAudioFileName: undefined,
      },
      statusMessage: 'Reverting to Studio Qari...',
    }));

    await get().setRecitationSourceMode('auto-library');
  },

  selectBismillahAudio: async (filePath: string) => {
    let probedDuration = 0;
    try {
      if (window.electronAPI?.probeMediaDuration) {
        probedDuration = await window.electronAPI.probeMediaDuration(filePath);
      }
    } catch (e) {
      console.warn('Failed to probe Bismillah audio duration:', e);
    }

    const fileName = filePath.split(/[/\\]/).pop() || 'bismillah.mp3';

    set((state) => ({
      config: {
        ...state.config,
        includeBismillah: true,
        bismillahAudioSource: 'custom-audio',
        bismillahCustomAudioPath: filePath,
        bismillahCustomAudioDurationSeconds: probedDuration > 0 ? probedDuration : undefined,
        bismillahCustomAudioFileName: fileName,
      },
      statusMessage: `Selected Bismillah audio: ${fileName}${probedDuration > 0 ? ` (${probedDuration.toFixed(2)}s)` : ''}`,
    }));

    await get().refreshAyahSequence();
  },

  clearBismillahAudio: async () => {
    set((state) => ({
      config: {
        ...state.config,
        bismillahAudioSource: 'main-qari',
        bismillahCustomAudioPath: undefined,
        bismillahCustomAudioDurationSeconds: undefined,
        bismillahCustomAudioFileName: undefined,
      },
      statusMessage: 'Reverted Bismillah to Qari audio',
    }));

    await get().refreshAyahSequence();
  },

  selectTaawwudhAudio: async (filePath: string) => {
    let probedDuration = 0;
    try {
      if (window.electronAPI?.probeMediaDuration) {
        probedDuration = await window.electronAPI.probeMediaDuration(filePath);
      }
    } catch (e) {
      console.warn("Failed to probe Ta'awwudh audio duration:", e);
    }

    const fileName = filePath.split(/[/\\]/).pop() || 'taawwudh.mp3';

    set((state) => ({
      config: {
        ...state.config,
        includeTaawwudh: true,
        taawwudhAudioSource: 'custom-audio',
        taawwudhCustomAudioPath: filePath,
        taawwudhCustomAudioDurationSeconds: probedDuration > 0 ? probedDuration : undefined,
        taawwudhCustomAudioFileName: fileName,
      },
      statusMessage: `Selected Ta'awwudh audio: ${fileName}${probedDuration > 0 ? ` (${probedDuration.toFixed(2)}s)` : ''}`,
    }));

    await get().refreshAyahSequence();
  },

  clearTaawwudhAudio: async () => {
    set((state) => ({
      config: {
        ...state.config,
        taawwudhAudioSource: 'qari',
        taawwudhCustomAudioPath: undefined,
        taawwudhCustomAudioDurationSeconds: undefined,
        taawwudhCustomAudioFileName: undefined,
      },
      statusMessage: "Reverted Ta'awwudh to Qari audio",
    }));

    await get().refreshAyahSequence();
  },

  selectRecitationVideo: async (filePath: string) => {
    let probedDuration = 0;
    try {
      if (window.electronAPI?.probeMediaDuration) {
        probedDuration = await window.electronAPI.probeMediaDuration(filePath);
      }
    } catch (e) {
      console.warn('Failed to probe recitation video duration:', e);
    }

    const fileName = filePath.split(/[/\\]/).pop() || 'recitation_video.mp4';

    set((state) => {
      const hasSeparateCustomAudio = Boolean(state.config.customAudioPath);
      return {
        config: {
          ...state.config,
          recitationVideoPath: filePath,
          useRecitationVideoAsBackground: true,
          useRecitationVideoAudio: hasSeparateCustomAudio
            ? Boolean(state.config.useRecitationVideoAudio)
            : true,
          recitationVideoDurationSeconds: probedDuration > 0 ? probedDuration : undefined,
          recitationVideoFileName: fileName,
        },
        statusMessage: `Loaded recitation video: ${fileName}`,
      };
    });

    await get().refreshAyahSequence();
  },

  clearRecitationVideo: async () => {
    set((state) => ({
      config: {
        ...state.config,
        recitationVideoPath: undefined,
        useRecitationVideoAsBackground: false,
        useRecitationVideoAudio: false,
        recitationVideoDurationSeconds: undefined,
        recitationVideoFileName: undefined,
      },
      statusMessage: 'Removed recitation video background',
    }));

    await get().refreshAyahSequence();
  },

  toggleRecitationVideoBackground: (enabled: boolean) => {
    set((state) => {
      const usingAudio = Boolean(
        state.config.useRecitationVideoAudio && state.config.recitationVideoPath
      );
      return {
        config: {
          ...state.config,
          useRecitationVideoAsBackground: enabled,
        },
        statusMessage: enabled
          ? usingAudio
            ? 'Recitation video & audio active'
            : 'Recitation video background enabled'
          : usingAudio
          ? 'Audio-only mode: playing recitation audio over Background Clips'
          : 'Recitation video background disabled',
      };
    });
  },

  toggleRecitationVideoAudio: async (enabled: boolean) => {
    set((state) => {
      const usingBg = Boolean(
        state.config.useRecitationVideoAsBackground && state.config.recitationVideoPath
      );
      return {
        config: {
          ...state.config,
          useRecitationVideoAudio: enabled,
        },
        statusMessage: enabled
          ? usingBg
            ? 'Using recitation video & audio'
            : 'Audio-only mode: using recitation video audio over Background Clips'
          : 'Recitation video audio muted',
      };
    });
    await get().refreshAyahSequence();
  },

  updateAyahFontOverride: (surah: number, ayah: number, overrides: Partial<AyahFontOverride>) => {
    const key = `${surah}:${ayah}`;
    set((state) => {
      const currentMap = state.config.ayahFontOverrides || {};
      const existing = currentMap[key] || {};
      const updated = { ...existing, ...overrides };
      return {
        config: {
          ...state.config,
          ayahFontOverrides: {
            ...currentMap,
            [key]: updated,
          },
        },
      };
    });
  },

  resetAyahFontOverride: (surah: number, ayah: number) => {
    const key = `${surah}:${ayah}`;
    set((state) => {
      const currentMap = { ...(state.config.ayahFontOverrides || {}) };
      delete currentMap[key];
      return {
        config: {
          ...state.config,
          ayahFontOverrides: currentMap,
        },
      };
    });
  },

  setRecitationSpeed: async (speed: number) => {
    const clamped = Math.max(0.5, Math.min(2.0, speed));
    set((state) => ({ config: { ...state.config, recitationSpeed: clamped } }));
    await get().refreshAyahSequence();
  },

  addBackgroundClips: async (clipsData: Array<Omit<BackgroundClip, 'id'>>) => {
    if (!clipsData || clipsData.length === 0) return;

    // Auto-probe natural duration for any video clips missing sourceDurationSeconds
    const preparedClips = await Promise.all(
      clipsData.map(async (clipData) => {
        let sourceDurationSeconds = clipData.sourceDurationSeconds;
        if (clipData.type === 'video' && !sourceDurationSeconds && window.electronAPI?.probeMediaDuration) {
          try {
            sourceDurationSeconds = await window.electronAPI.probeMediaDuration(clipData.source);
          } catch (e) {
            // ignore
          }
        }
        return {
          ...clipData,
          sourceDurationSeconds,
        };
      })
    );

    set((state) => {
      const currentClips = state.config.backgroundClips || [];
      const N = currentClips.length;
      const M = preparedClips.length;
      const totalCount = N + M;

      let updatedClips: BackgroundClip[];

      if (N === 0) {
        // All M clips share the timeline equally: 100 / M each
        const sharePerClip = 100 / M;
        updatedClips = preparedClips.map((clipData, idx) => ({
          id: `clip_${Date.now()}_${idx}_${Math.random().toString(36).substr(2, 5)}`,
          ...clipData,
          percentage: Number(sharePerClip.toFixed(2)),
          durationRatio: Number((sharePerClip / 100).toFixed(4)),
          autoFitSpeed: clipData.autoFitSpeed ?? true,
        }));
      } else {
        // Scale existing N clips proportionally down by scaleFactor (preserves all existing clips!)
        const scaleFactor = N / totalCount;
        const currentTotal = currentClips.reduce((sum, c) => sum + (c.percentage || 100 / N), 0);
        const normFactor = currentTotal > 0 ? 100 / currentTotal : 1;

        const scaledExisting = currentClips.map((c) => {
          const origPercent = (c.percentage || 100 / N) * normFactor;
          const scaledPercent = Number((origPercent * scaleFactor).toFixed(2));
          return {
            ...c,
            percentage: scaledPercent,
            durationRatio: Number((scaledPercent / 100).toFixed(4)),
          };
        });

        // Each of the M new clips gets 100 / totalCount
        const newClipShare = 100 / totalCount;
        const newClips: BackgroundClip[] = preparedClips.map((clipData, idx) => ({
          id: `clip_${Date.now()}_${idx}_${Math.random().toString(36).substr(2, 5)}`,
          ...clipData,
          percentage: Number(newClipShare.toFixed(2)),
          durationRatio: Number((newClipShare / 100).toFixed(4)),
          autoFitSpeed: clipData.autoFitSpeed ?? true,
        }));

        // Placed one after another at the right!
        updatedClips = [...scaledExisting, ...newClips];
      }

      // Reconcile rounding diff
      const sum = updatedClips.reduce((s, c) => s + (c.percentage || 0), 0);
      const diff = 100 - sum;
      if (Math.abs(diff) > 0.001 && updatedClips.length > 0) {
        const last = updatedClips[updatedClips.length - 1];
        last.percentage = Number((last.percentage! + diff).toFixed(2));
        last.durationRatio = Number((last.percentage! / 100).toFixed(4));
      }

      return {
        config: {
          ...state.config,
          backgroundClips: updatedClips,
          backgroundPath: updatedClips[0]?.source || state.config.backgroundPath,
          backgroundType: updatedClips[0]?.type || state.config.backgroundType,
        },
      };
    });
  },

  addBackgroundClip: async (clipData) => {
    return get().addBackgroundClips([clipData]);
  },

  removeBackgroundClip: (id: string) => {
    set((state) => {
      const currentClips = state.config.backgroundClips || [];
      if (currentClips.length <= 1) {
        return state; // Keep at least one clip
      }
      const remaining = currentClips.filter((c) => c.id !== id);
      const remainingSum = remaining.reduce((sum, c) => sum + (c.percentage || 100 / remaining.length), 0);
      const factor = remainingSum > 0 ? 100 / remainingSum : 1;

      const updatedClips = remaining.map((c) => {
        const scaled = Number(((c.percentage || 100 / remaining.length) * factor).toFixed(2));
        return {
          ...c,
          percentage: scaled,
          durationRatio: Number((scaled / 100).toFixed(4)),
        };
      });

      const sum = updatedClips.reduce((s, c) => s + (c.percentage || 0), 0);
      const diff = 100 - sum;
      if (Math.abs(diff) > 0.001 && updatedClips.length > 0) {
        const last = updatedClips[updatedClips.length - 1];
        last.percentage = Number((last.percentage! + diff).toFixed(2));
        last.durationRatio = Number((last.percentage! / 100).toFixed(4));
      }

      return {
        config: {
          ...state.config,
          backgroundClips: updatedClips,
          backgroundPath: updatedClips[0]?.source || state.config.backgroundPath,
          backgroundType: updatedClips[0]?.type || state.config.backgroundType,
        },
      };
    });
  },

  updateClipPercentage: (id: string, newPercentage: number) => {
    set((state) => {
      const currentClips = state.config.backgroundClips || [];
      const clipIndex = currentClips.findIndex((c) => c.id === id);
      if (clipIndex === -1 || currentClips.length <= 1) return state;

      const totalClips = currentClips.length;
      const minPercentage = Math.min(1.0, Math.max(0.01, Number((50 / totalClips).toFixed(3))));
      const maxPercentage = Math.max(minPercentage, 100 - (totalClips - 1) * minPercentage);
      const clampedTarget = Math.max(minPercentage, Math.min(maxPercentage, newPercentage));

      const oldClip = currentClips[clipIndex];
      const oldPercentage = oldClip.percentage || 100 / totalClips;
      const delta = clampedTarget - oldPercentage;

      // Other clips share the absorption of -delta proportionally
      const otherClips = currentClips.filter((c) => c.id !== id);
      const otherTotal = otherClips.reduce((sum, c) => sum + (c.percentage || 100 / totalClips), 0);

      const updatedClips = currentClips.map((c) => {
        if (c.id === id) {
          return {
            ...c,
            percentage: Number(clampedTarget.toFixed(2)),
            durationRatio: Number((clampedTarget / 100).toFixed(4)),
          };
        }
        const proportion = otherTotal > 0 ? (c.percentage || 100 / totalClips) / otherTotal : 1 / otherClips.length;
        const adjusted = Math.max(minPercentage, (c.percentage || 100 / totalClips) - delta * proportion);
        return {
          ...c,
          percentage: Number(adjusted.toFixed(2)),
          durationRatio: Number((adjusted / 100).toFixed(4)),
        };
      });

      const currentSum = updatedClips.reduce((s, c) => s + (c.percentage || 0), 0);
      const diff = 100 - currentSum;
      if (Math.abs(diff) > 0.001) {
        const adjustIdx = clipIndex === 0 ? 1 : 0;
        updatedClips[adjustIdx].percentage = Number((updatedClips[adjustIdx].percentage! + diff).toFixed(2));
        updatedClips[adjustIdx].durationRatio = Number((updatedClips[adjustIdx].percentage! / 100).toFixed(4));
      }

      return {
        config: {
          ...state.config,
          backgroundClips: updatedClips,
        },
      };
    });
  },

  updateBackgroundClip: (id: string, partial: Partial<BackgroundClip>) => {
    set((state) => {
      const currentClips = state.config.backgroundClips || [];
      const updatedClips = currentClips.map((c) => (c.id === id ? { ...c, ...partial } : c));
      return {
        config: {
          ...state.config,
          backgroundClips: updatedClips,
          backgroundPath: updatedClips[0]?.source || state.config.backgroundPath,
          backgroundType: updatedClips[0]?.type || state.config.backgroundType,
        },
      };
    });
  },

  reorderBackgroundClips: (fromIndex: number, toIndex: number) => {
    set((state) => {
      const currentClips = [...(state.config.backgroundClips || [])];
      if (
        fromIndex < 0 ||
        fromIndex >= currentClips.length ||
        toIndex < 0 ||
        toIndex >= currentClips.length
      ) {
        return state;
      }
      const [moved] = currentClips.splice(fromIndex, 1);
      currentClips.splice(toIndex, 0, moved);
      return {
        config: {
          ...state.config,
          backgroundClips: currentClips,
          backgroundPath: currentClips[0]?.source || state.config.backgroundPath,
          backgroundType: currentClips[0]?.type || state.config.backgroundType,
        },
      };
    });
  },

  resetBackgroundClips: () => {
    const defaultClips: BackgroundClip[] = DEFAULT_TEMPLATE_CONFIG.backgroundClips
      ? JSON.parse(JSON.stringify(DEFAULT_TEMPLATE_CONFIG.backgroundClips))
      : [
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
        ];

    set((state) => ({
      config: {
        ...state.config,
        backgroundClips: defaultClips,
        backgroundPath: defaultClips[0]?.source || BACKGROUND_PRESETS[0].url,
        backgroundType: defaultClips[0]?.type || 'preset',
      },
      statusMessage: 'Reset timeline media to default',
    }));
  },

  restoreBackgroundClips: (clips: BackgroundClip[]) => {
    if (!clips || clips.length === 0) return;
    set((state) => ({
      config: {
        ...state.config,
        backgroundClips: clips,
        backgroundPath: clips[0]?.source || state.config.backgroundPath,
        backgroundType: clips[0]?.type || state.config.backgroundType,
      },
      statusMessage: 'Restored timeline media clips',
    }));
  },

  setRecitationSourceMode: async (mode: 'auto-library' | 'cdn-per-ayah') => {
    const api = window.electronAPI;
    const { config } = get();
    if (api?.saveCustomTimestamp) {
      api.saveCustomTimestamp(null).catch(() => {});
    }

    if (mode === 'cdn-per-ayah') {
      set((state) => ({
        customTimestamp: null,
        customTimestampPath: null,
        customTimestampError: null,
        config: {
          ...state.config,
          recitationSourceMode: 'cdn-per-ayah',
          recitationMode: 'single-surah',
          salatSegments: undefined,
          recitationAudioMode: 'cdn-per-ayah',
          customAudioPath: undefined,
          customAudioDurationSeconds: undefined,
          customAudioFileName: undefined,
          customTimestampPath: undefined,
          hasCustomTimestamp: false,
          bismillahAudioSource:
            state.config.bismillahAudioSource === 'embedded'
              ? 'main-qari'
              : state.config.bismillahAudioSource,
          taawwudhAudioSource:
            state.config.taawwudhAudioSource === 'embedded'
              ? 'qari'
              : state.config.taawwudhAudioSource,
        },
        statusMessage: 'Switched to Online CDN Qari streaming',
      }));
      await get().refreshAyahSequence();
      return;
    }

    const nextConfig: VideoTemplateConfig = {
      ...config,
      recitationSourceMode: 'auto-library',
      recitationMode: 'single-surah',
      salatSegments: undefined,
    };
    const resolved = await resolveLocalLibraryBundleState(
      api,
      nextConfig.reciterIndex,
      nextConfig.surahNumber,
      nextConfig,
      get().reciters
    );
    set({
      config: resolved.config,
      customTimestamp: resolved.customTimestamp,
      customTimestampPath: resolved.customTimestampPath,
      customTimestampError: resolved.customTimestampError,
      statusMessage: resolved.statusMessage || get().statusMessage,
    });
    await get().refreshAyahSequence();
  },

  selectLocalLibraryDirectory: async () => {
    const api = window.electronAPI;
    if (!api?.selectRecitationLibraryDir) return;
    const status = await api.selectRecitationLibraryDir();
    if (!status) return;
    if (!status.rootPath) {
      set({
        statusMessage: 'Selected folder does not contain recitation timestamps/audio',
      });
      return;
    }

    const updatedReciters = api.getReciters
      ? await api.getReciters(status.rootPath)
      : get().reciters;
    const nextConfig: VideoTemplateConfig = {
      ...get().config,
      localLibraryRoot: status.rootPath || undefined,
      recitationSourceMode: 'auto-library',
    };
    const resolved = await resolveLocalLibraryBundleState(
      api,
      nextConfig.reciterIndex,
      nextConfig.surahNumber,
      nextConfig,
      updatedReciters
    );
    set({
      localLibraryStatus: status,
      reciters: updatedReciters,
      config: resolved.config,
      customTimestamp: resolved.customTimestamp,
      customTimestampPath: resolved.customTimestampPath,
      customTimestampError: resolved.customTimestampError,
      statusMessage: status.rootPath
        ? `Studio Library set (${status.totalAvailableReciters} Qaris ready)`
        : 'Selected folder does not contain recitation timestamps/audio',
    });
    await get().refreshAyahSequence();
  },

  resetLocalLibraryDirectory: async () => {
    const api = window.electronAPI;
    if (!api) return;
    if (api.saveSettings) {
      await api.saveSettings({ localLibraryRoot: null as any });
    }
    const [status, updatedReciters] = await Promise.all([
      api.getLocalLibraryStatus ? api.getLocalLibraryStatus(null) : Promise.resolve(null),
      api.getReciters ? api.getReciters(null) : Promise.resolve(get().reciters),
    ]);
    const nextConfig: VideoTemplateConfig = {
      ...get().config,
      localLibraryRoot: undefined,
      recitationSourceMode: 'auto-library',
    };
    const resolved = await resolveLocalLibraryBundleState(
      api,
      nextConfig.reciterIndex,
      nextConfig.surahNumber,
      nextConfig,
      updatedReciters
    );
    set({
      localLibraryStatus: status,
      reciters: updatedReciters,
      config: resolved.config,
      customTimestamp: resolved.customTimestamp,
      customTimestampPath: resolved.customTimestampPath,
      customTimestampError: resolved.customTimestampError,
      statusMessage: resolved.statusMessage || 'Auto-detected Studio Library',
    });
    await get().refreshAyahSequence();
  },

  changeSurah: async (surahNumber: number) => {
    const surah = getSurahByNumber(surahNumber);
    const { config, customTimestamp, reciters } = get();
    const api = window.electronAPI;
    const span = Math.max(1, config.toAyah - config.fromAyah + 1);
    const nextConfig: VideoTemplateConfig = {
      ...config,
      surahNumber,
      fromAyah: 1,
      toAyah: Math.min(span, surah.totalAyahs),
    };

    if (
      nextConfig.recitationSourceMode !== 'custom-file' &&
      nextConfig.recitationSourceMode !== 'cdn-per-ayah' &&
      nextConfig.recitationMode !== 'salat-jammat' &&
      !isSalatJammatManifest(customTimestamp) &&
      !(nextConfig.useRecitationVideoAudio && nextConfig.recitationVideoPath)
    ) {
      const resolved = await resolveLocalLibraryBundleState(
        api,
        nextConfig.reciterIndex,
        surahNumber,
        nextConfig,
        reciters
      );
      set({
        config: resolved.config,
        customTimestamp: resolved.customTimestamp,
        customTimestampPath: resolved.customTimestampPath,
        customTimestampError: resolved.customTimestampError,
        statusMessage: resolved.statusMessage || `Loaded Surah ${surah.nameTransliterated}`,
      });
    } else {
      set({ config: nextConfig });
    }
    if (get().thumbnailConfig.autoSyncWithVideo !== false) {
      set((state) => ({
        thumbnailConfig: {
          ...state.thumbnailConfig,
          bengaliSurahTitleText: undefined,
          englishSurahNameText: undefined,
          englishMeaningText: undefined,
          arabicCustomTitleText: undefined,
          surahCalligraphySurahNumber: undefined,
          ayahRangeBadgeText: undefined,
        },
      }));
    }
    await get().refreshAyahSequence();
  },

  changeAyahRange: async (fromAyah: number, toAyah: number) => {
    const surah = getSurahByNumber(get().config.surahNumber);
    const validFrom = Math.max(1, Math.min(fromAyah, surah.totalAyahs));
    const validTo = Math.max(validFrom, Math.min(toAyah, surah.totalAyahs));

    set((state) => ({
      config: {
        ...state.config,
        fromAyah: validFrom,
        toAyah: validTo,
      },
    }));
    await get().refreshAyahSequence();
  },

  changeScript: async (script: ScriptType) => {
    const defaultFont = SCRIPT_FONT_MAP[script] || 'KFGQPC Uthmanic Script HAFS';
    const defaultLineHeight = SCRIPT_LINE_HEIGHT_MAP[script] || 2.3;
    set((state) => ({
      config: {
        ...state.config,
        script,
        selectedQuranFont: defaultFont,
        arabicLineHeight: defaultLineHeight,
      },
    }));
    await get().refreshAyahSequence();
  },

  changeReciter: async (reciterIndex: number) => {
    const { config, customTimestamp, reciters } = get();
    const api = window.electronAPI;
    const nextConfig: VideoTemplateConfig = {
      ...config,
      reciterIndex,
    };

    if (
      nextConfig.recitationSourceMode !== 'custom-file' &&
      nextConfig.recitationSourceMode !== 'cdn-per-ayah' &&
      nextConfig.recitationMode !== 'salat-jammat' &&
      !isSalatJammatManifest(customTimestamp) &&
      !(nextConfig.useRecitationVideoAudio && nextConfig.recitationVideoPath)
    ) {
      const resolved = await resolveLocalLibraryBundleState(
        api,
        reciterIndex,
        nextConfig.surahNumber,
        nextConfig,
        reciters
      );
      set({
        config: resolved.config,
        customTimestamp: resolved.customTimestamp,
        customTimestampPath: resolved.customTimestampPath,
        customTimestampError: resolved.customTimestampError,
        statusMessage: resolved.statusMessage || get().statusMessage,
      });
    } else {
      set({ config: nextConfig });
    }
    if (get().thumbnailConfig.autoSyncWithVideo !== false) {
      set((state) => ({
        thumbnailConfig: {
          ...state.thumbnailConfig,
          reciterNameText: undefined,
          bengaliReciterNameText: undefined,
          arabicReciterNameText: undefined,
          reciterStyleText: undefined,
        },
      }));
    }
    await get().refreshAyahSequence();
  },

  refreshAyahSequence: async () => {
    const { config, customTimestamp } = get();
    const api = window.electronAPI;
    if (!api) return;

    set({ isLoading: true, statusMessage: 'Loading scripture and synchronization...' });

    try {
      if (isSalatJammatManifest(customTimestamp)) {
        const salatAyahs = customTimestamp.all_ayahs && customTimestamp.all_ayahs.length > 0
          ? customTimestamp.all_ayahs
          : customTimestamp.segments.flatMap((s) => s.ayahs);

        if (salatAyahs.length === 0) {
          set({ isLoading: false });
          return;
        }

        // 1. Identify all unique Surahs present in the Salat recording
        const uniqueSurahs = Array.from(new Set(salatAyahs.map((a) => a.surah_number)));

        // 2. Fetch words and translations for all unique Surahs in parallel
        const surahDataPromises = uniqueSurahs.map(async (sNum) => {
          const ayahsOfSurah = salatAyahs.filter((a) => a.surah_number === sNum);
          const minA = Math.min(...ayahsOfSurah.map((a) => a.ayah_number));
          const maxA = Math.max(...ayahsOfSurah.map((a) => a.ayah_number));

          const [words, primaryTrans, secondaryTrans] = await Promise.all([
            api.getAyahRangeWords(config.script, sNum, minA, maxA),
            config.showPrimaryTranslation
              ? api.getVerseRangeTranslations(
                  config.primaryTranslationLang,
                  config.primaryTranslationFile,
                  sNum,
                  minA,
                  maxA
                )
              : Promise.resolve({} as Record<number, string>),
            config.showSecondaryTranslation
              ? api.getVerseRangeTranslations(
                  config.secondaryTranslationLang,
                  config.secondaryTranslationFile,
                  sNum,
                  minA,
                  maxA
                )
              : Promise.resolve({} as Record<number, string>),
          ]);

          return { sNum, words, primaryTrans, secondaryTrans };
        });

        const surahResults = await Promise.all(surahDataPromises);
        const wordsBySurah: Record<number, Record<number, QuranWord[]>> = {};
        const primaryBySurah: Record<number, Record<number, string>> = {};
        const secondaryBySurah: Record<number, Record<number, string>> = {};

        surahResults.forEach((res) => {
          wordsBySurah[res.sNum] = res.words;
          primaryBySurah[res.sNum] = res.primaryTrans;
          secondaryBySurah[res.sNum] = res.secondaryTrans;
        });

        const sequence: AyahSequenceData[] = [];
        let totalFrames = 0;
        const speed = config.recitationSpeed || 1.0;
        const effectiveAudioUrl =
          (config.useRecitationVideoAudio && config.recitationVideoPath) ||
          config.customAudioPath ||
          '';

        // Pre-fetch Bismillah words & translations if any Salat segment has a Basmala preamble
        const anySegHasBasmala = Boolean(
          customTimestamp.segments?.some((s) => s.preamble?.has_basmala && s.preamble.basmala)
        );
        let salatBismillahRawWords: QuranWord[] = [];
        let salatBismillahPrimary = '';
        let salatBismillahSecondary = '';
        if (anySegHasBasmala) {
          try {
            const [bWords, bPrimary, bSecondary] = await Promise.all([
              api.getAyahWords(config.script, 1, 1),
              config.showPrimaryTranslation
                ? api.getVerseTranslation(
                    config.primaryTranslationLang,
                    config.primaryTranslationFile,
                    1,
                    1
                  )
                : Promise.resolve(''),
              config.showSecondaryTranslation
                ? api.getVerseTranslation(
                    config.secondaryTranslationLang,
                    config.secondaryTranslationFile,
                    1,
                    1
                  )
                : Promise.resolve(''),
            ]);
            salatBismillahRawWords = (bWords || []).slice(0, 4);
            salatBismillahPrimary = bPrimary || '';
            salatBismillahSecondary = bSecondary || '';
          } catch (e) {
            console.warn('Failed to load Bismillah data for Salat preambles:', e);
          }
        }

        const primaryLangCode = normalizeLanguageCode(config.primaryTranslationLang);
        const secondaryLangCode = normalizeLanguageCode(config.secondaryTranslationLang);

        const firstAyah = salatAyahs[0];
        const salatOriginMs =
          firstAyah && firstAyah.start_ms <= 350 ? firstAyah.start_ms : 0;
        let cumulativeSalatFrames = 0;

        const pushSalatInterstitial = (
          targetAyah: WhisperSalatAyahTiming,
          segMeta: WhisperSalatSegment | undefined,
          startMs: number,
          endMs: number,
          minFrames: number
        ) => {
          const alloc = allocateWallClockFrames(
            Math.max(startMs + 100, endMs),
            salatOriginMs,
            cumulativeSalatFrames,
            config.fps,
            speed,
            minFrames
          );
          cumulativeSalatFrames = alloc.nextCumulativeFrames;
          totalFrames += alloc.durationInFrames;
          sequence.push({
            surah: targetAyah.surah_number,
            ayah: 0,
            surahNameArabic: targetAyah.surah_name_ar,
            surahNameTransliterated: targetAyah.surah_name_en,
            words: [],
            audioUrl: effectiveAudioUrl,
            durationInFrames: alloc.durationInFrames,
            segments: [],
            audioStartMs: startMs,
            audioEndMs: endMs,
            isInterstitial: true,
            interstitialTitle: targetAyah.segment_label || `Surah ${targetAyah.surah_name_en}`,
            interstitialSubtitle: targetAyah.surah_name_ar,
            segmentId: targetAyah.segment_id,
            segmentLabel: targetAyah.segment_label,
            segmentStartAyah: segMeta?.start_ayah ?? targetAyah.ayah_number,
            segmentEndAyah: segMeta?.end_ayah ?? targetAyah.ayah_number,
          });
        };

        const appendSalatWindowWithPreambles = (
          targetAyah: WhisperSalatAyahTiming,
          segMeta: WhisperSalatSegment | undefined,
          windowStartMs: number,
          windowEndMs: number,
          interstitialThresholdMs: number,
          minInterstitialFrames: number
        ) => {
          if (windowEndMs <= windowStartMs) return;

          const istiadha =
            segMeta?.preamble?.has_istiadha &&
            segMeta.preamble.istiadha &&
            segMeta.preamble.istiadha.end_ms > windowStartMs &&
            segMeta.preamble.istiadha.start_ms < windowEndMs
              ? segMeta.preamble.istiadha
              : null;

          const basmala =
            segMeta?.preamble?.has_basmala &&
            segMeta.preamble.basmala &&
            segMeta.preamble.basmala.end_ms > windowStartMs &&
            segMeta.preamble.basmala.start_ms < windowEndMs
              ? segMeta.preamble.basmala
              : null;

          const firstPreambleStart = istiadha
            ? Math.max(windowStartMs, istiadha.start_ms)
            : basmala
            ? Math.max(windowStartMs, basmala.start_ms)
            : windowEndMs;

          let cursorMs = windowStartMs;
          const preGapMs = firstPreambleStart - windowStartMs;

          if (preGapMs > interstitialThresholdMs) {
            pushSalatInterstitial(
              targetAyah,
              segMeta,
              windowStartMs,
              firstPreambleStart,
              minInterstitialFrames
            );
            cursorMs = firstPreambleStart;
          } else if (!istiadha && !basmala) {
            if (windowEndMs - windowStartMs > 350) {
              pushSalatInterstitial(
                targetAyah,
                segMeta,
                windowStartMs,
                windowEndMs,
                minInterstitialFrames
              );
            }
            return;
          }

          if (istiadha) {
            const istAnchorEnd = basmala
              ? Math.max(cursorMs + 200, Math.min(windowEndMs, basmala.start_ms))
              : windowEndMs;
            const allocIst = allocateWallClockFrames(
              istAnchorEnd,
              salatOriginMs,
              cumulativeSalatFrames,
              config.fps,
              speed,
              1
            );
            cumulativeSalatFrames = allocIst.nextCumulativeFrames;
            totalFrames += allocIst.durationInFrames;

            const tWords: QuranWord[] = TA_AWWUDH_ARABIC_WORDS.map((text, wIdx) => ({
              id: -(1000 + targetAyah.surah_number * 10 + wIdx + 1),
              location: `${targetAyah.surah_number}:-1:${wIdx + 1}`,
              surah: targetAyah.surah_number,
              ayah: -1,
              word: wIdx + 1,
              text,
            }));
            const localizedIst = getLocalizedHeader(config, targetAyah.surah_number, -1);

            sequence.push({
              surah: targetAyah.surah_number,
              ayah: -1,
              surahNameArabic: targetAyah.surah_name_ar,
              surahNameTransliterated: targetAyah.surah_name_en,
              surahNameLocalized: localizedIst.surahName,
              ayahLabelLocalized: localizedIst.ayahLabel,
              words: tWords,
              primaryTranslation: config.showPrimaryTranslation
                ? TA_AWWUDH_TRANSLATIONS[primaryLangCode] || TA_AWWUDH_TRANSLATIONS.en
                : '',
              secondaryTranslation: config.showSecondaryTranslation
                ? TA_AWWUDH_TRANSLATIONS[secondaryLangCode] || TA_AWWUDH_TRANSLATIONS.en
                : '',
              audioUrl: effectiveAudioUrl,
              durationInFrames: allocIst.durationInFrames,
              segments: convertPreambleToRelativeSegments(
                istiadha,
                speed,
                allocIst.frameAlignedStartMs,
                'taawwudh'
              ),
              audioStartMs: cursorMs,
              audioEndMs: istAnchorEnd,
              preambleType: 'taawwudh',
              isSeparatePreambleAudio: false,
              preamblePlaybackRate: speed,
              segmentId: targetAyah.segment_id,
              segmentLabel: targetAyah.segment_label,
            });
            cursorMs = istAnchorEnd;
          }

          if (basmala) {
            const allocBas = allocateWallClockFrames(
              windowEndMs,
              salatOriginMs,
              cumulativeSalatFrames,
              config.fps,
              speed,
              1
            );
            cumulativeSalatFrames = allocBas.nextCumulativeFrames;
            totalFrames += allocBas.durationInFrames;

            const bWords: QuranWord[] = salatBismillahRawWords.map((w: QuranWord, wIdx: number) => ({
              id: -(2000 + targetAyah.surah_number * 10 + wIdx + 1),
              location: `${targetAyah.surah_number}:0:${w.word}`,
              surah: targetAyah.surah_number,
              ayah: 0,
              word: w.word,
              text: w.text,
            }));
            const localizedBas = getLocalizedHeader(config, targetAyah.surah_number, 0);

            sequence.push({
              surah: targetAyah.surah_number,
              ayah: 0,
              surahNameArabic: targetAyah.surah_name_ar,
              surahNameTransliterated: targetAyah.surah_name_en,
              surahNameLocalized: localizedBas.surahName,
              ayahLabelLocalized: localizedBas.ayahLabel,
              words: bWords,
              primaryTranslation: salatBismillahPrimary,
              secondaryTranslation: salatBismillahSecondary,
              audioUrl: effectiveAudioUrl,
              durationInFrames: allocBas.durationInFrames,
              segments: convertPreambleToRelativeSegments(
                basmala,
                speed,
                allocBas.frameAlignedStartMs,
                'bismillah'
              ),
              audioStartMs: cursorMs,
              audioEndMs: windowEndMs,
              preambleType: 'bismillah',
              isSeparatePreambleAudio: false,
              preamblePlaybackRate: speed,
              segmentId: targetAyah.segment_id,
              segmentLabel: targetAyah.segment_label,
            });
          }
        };

        // 3. Pre-recitation silence / opening Isti'adha & Basmala preamble (e.g. 0 to firstAyah.start_ms)
        if (firstAyah && firstAyah.start_ms > 350) {
          const firstSegment = customTimestamp.segments?.find((s) => s.segment_id === firstAyah.segment_id);
          appendSalatWindowWithPreambles(firstAyah, firstSegment, 0, firstAyah.start_ms, 350, 15);
        }

        // 4. Build sequence for all Salat Ayahs with Cumulative Wall-Clock Lockstep
        for (let idx = 0; idx < salatAyahs.length; idx++) {
          const ayah = salatAyahs[idx];
          const nextAyah = salatAyahs[idx + 1];
          const sWords = wordsBySurah[ayah.surah_number]?.[ayah.ayah_number] || [];
          const sPrimary = primaryBySurah[ayah.surah_number]?.[ayah.ayah_number] || '';
          const sSecondary = secondaryBySurah[ayah.surah_number]?.[ayah.ayah_number] || '';

          const isCrossSegment = nextAyah && nextAyah.segment_id !== ayah.segment_id;
          const nextSegment = isCrossSegment
            ? customTimestamp.segments?.find((s) => s.segment_id === nextAyah.segment_id)
            : undefined;
          const hasNextSegPreamble = Boolean(
            nextSegment?.preamble?.has_istiadha || nextSegment?.preamble?.has_basmala
          );
          const gapToNextMs = nextAyah ? nextAyah.start_ms - ayah.end_ms : 0;

          if (isCrossSegment && (gapToNextMs > 2500 || (hasNextSegPreamble && gapToNextMs > 500))) {
            const ayahEndMs =
              nextAyah.start_ms > ayah.start_ms
                ? Math.min(ayah.end_ms, nextAyah.start_ms)
                : ayah.end_ms;
            const allocAyah = allocateWallClockFrames(
              ayahEndMs,
              salatOriginMs,
              cumulativeSalatFrames,
              config.fps,
              speed,
              1
            );
            cumulativeSalatFrames = allocAyah.nextCumulativeFrames;
            totalFrames += allocAyah.durationInFrames;

            sequence.push({
              surah: ayah.surah_number,
              ayah: ayah.ayah_number,
              surahNameArabic: ayah.surah_name_ar,
              surahNameTransliterated: ayah.surah_name_en,
              words: sWords,
              primaryTranslation: sPrimary,
              secondaryTranslation: sSecondary,
              audioUrl: effectiveAudioUrl,
              durationInFrames: allocAyah.durationInFrames,
              segments: convertAyahToRelativeSegments(ayah, speed, allocAyah.frameAlignedStartMs, sWords),
              audioStartMs: ayah.start_ms,
              audioEndMs: ayahEndMs,
              segmentId: ayah.segment_id,
              segmentLabel: ayah.segment_label,
            });

            // B. Segment transition card & next segment Isti'adha / Basmala preamble
            appendSalatWindowWithPreambles(
              nextAyah,
              nextSegment,
              ayahEndMs,
              nextAyah.start_ms,
              800,
              1
            );
          } else {
            // Anchor directly to next verse start_ms to prevent cumulative drift across segment boundaries
            const ayahEndMs = nextAyah
              ? nextAyah.start_ms > ayah.start_ms
                ? nextAyah.start_ms
                : ayah.end_ms
              : customTimestamp.total_duration_ms && customTimestamp.total_duration_ms - ayah.end_ms <= 1500
              ? customTimestamp.total_duration_ms
              : ayah.end_ms;

            const allocAyah = allocateWallClockFrames(
              ayahEndMs,
              salatOriginMs,
              cumulativeSalatFrames,
              config.fps,
              speed,
              1
            );
            cumulativeSalatFrames = allocAyah.nextCumulativeFrames;
            totalFrames += allocAyah.durationInFrames;

            sequence.push({
              surah: ayah.surah_number,
              ayah: ayah.ayah_number,
              surahNameArabic: ayah.surah_name_ar,
              surahNameTransliterated: ayah.surah_name_en,
              words: sWords,
              primaryTranslation: sPrimary,
              secondaryTranslation: sSecondary,
              audioUrl: effectiveAudioUrl,
              durationInFrames: allocAyah.durationInFrames,
              segments: convertAyahToRelativeSegments(ayah, speed, allocAyah.frameAlignedStartMs, sWords),
              audioStartMs: ayah.start_ms,
              audioEndMs: ayahEndMs,
              segmentId: ayah.segment_id,
              segmentLabel: ayah.segment_label,
            });
          }
        }

        // 5. Post-recitation trailing silence or prayer completion spacer (e.g. Ruku / outro)
        const lastSalatAyah = salatAyahs[salatAyahs.length - 1];
        if (lastSalatAyah && customTimestamp.total_duration_ms > lastSalatAyah.end_ms) {
          const tailMs = customTimestamp.total_duration_ms - lastSalatAyah.end_ms;
          if (tailMs > 1500) {
            const allocTail = allocateWallClockFrames(
              customTimestamp.total_duration_ms,
              salatOriginMs,
              cumulativeSalatFrames,
              config.fps,
              speed,
              1
            );
            cumulativeSalatFrames = allocTail.nextCumulativeFrames;
            totalFrames += allocTail.durationInFrames;
            sequence.push({
              surah: lastSalatAyah.surah_number,
              ayah: 0,
              surahNameArabic: lastSalatAyah.surah_name_ar,
              surahNameTransliterated: lastSalatAyah.surah_name_en,
              words: [],
              audioUrl: effectiveAudioUrl,
              durationInFrames: allocTail.durationInFrames,
              segments: [],
              audioStartMs: lastSalatAyah.end_ms,
              audioEndMs: customTimestamp.total_duration_ms,
              isInterstitial: true,
              interstitialTitle: "Salat Jama'ah",
              interstitialSubtitle: 'رُكُوعٌ وَسُجُودٌ',
              segmentId: 'tail_ruku_sujood',
              segmentLabel: "Salat Jama'ah (Ruku & Sujood)",
            });
          }
        }

        // 6. Final sub-frame safety alignment with total_duration_ms
        if (customTimestamp.total_duration_ms && sequence.length > 0) {
          const targetFrames = Math.round(
            (((customTimestamp.total_duration_ms - salatOriginMs) / 1000) / speed) * config.fps
          );
          const drift = targetFrames - totalFrames;
          if (Math.abs(drift) > 0 && Math.abs(drift) <= 45) {
            sequence[sequence.length - 1].durationInFrames = Math.max(
              1,
              sequence[sequence.length - 1].durationInFrames + drift
            );
            totalFrames = targetFrames;
          }
        }

        const isIntroActive = Boolean(
          config.enableIntroVideo &&
          (config.introMode === 'custom-video' ? config.introVideoPath : true) &&
          !(Boolean(config.skipIntroForShorts) && config.aspectRatio === '9:16')
        );
        const introFrames = isIntroActive
          ? Math.max(1, Math.round((config.introVideoDurationSeconds || 4) * config.fps))
          : 0;

        const isTitleCardActive = Boolean(
          config.enableSurahTitleCard &&
          !(Boolean(config.skipTitleCardForShorts) && config.aspectRatio === '9:16')
        );
        const titleCardFrames = isTitleCardActive
          ? Math.max(1, Math.round((config.titleCardDurationSeconds || 3.5) * config.fps))
          : 0;

        const isOutroActive = Boolean(
          config.enableOutroVideo &&
          (config.outroMode === 'custom-video' ? config.outroVideoPath : true) &&
          !(Boolean(config.skipOutroForShorts) && config.aspectRatio === '9:16')
        );
        const outroFrames = isOutroActive
          ? Math.max(1, Math.round((config.outroVideoDurationSeconds || 4.5) * config.fps))
          : 0;

        set({
          ayahs: sequence,
          totalDurationInFrames: totalFrames + introFrames + titleCardFrames + outroFrames,
          isLoading: false,
          statusMessage: `Loaded Salat Jama'ah: ${salatAyahs.length} ayahs across ${uniqueSurahs.length} surahs`,
        });
        return;
      }

      const surahMeta = getSurahByNumber(config.surahNumber);
      const singleManifest = customTimestamp && !isSalatJammatManifest(customTimestamp)
        ? (customTimestamp as WhisperTimestampManifest)
        : null;
      const isCustomTimingActive = Boolean(
        singleManifest && singleManifest.surah_number === config.surahNumber
      );

      // Fetch Words, Translations, and Timing/Audio Data concurrently in parallel
      const [wordsMap, primaryTransMap, secondaryTransMap, audioMap] = await Promise.all([
        api.getAyahRangeWords(
          config.script,
          config.surahNumber,
          config.fromAyah,
          config.toAyah
        ),
        config.showPrimaryTranslation
          ? api.getVerseRangeTranslations(
              config.primaryTranslationLang,
              config.primaryTranslationFile,
              config.surahNumber,
              config.fromAyah,
              config.toAyah
            )
          : Promise.resolve({} as Record<number, string>),
        config.showSecondaryTranslation
          ? api.getVerseRangeTranslations(
              config.secondaryTranslationLang,
              config.secondaryTranslationFile,
              config.surahNumber,
              config.fromAyah,
              config.toAyah
            )
          : Promise.resolve({} as Record<number, string>),
        (isCustomTimingActive || config.recitationAudioMode === 'full-surah-file' || Boolean(config.customAudioPath))
          ? Promise.resolve({} as Record<number, AyahAudioData>)
          : api.getAyahRangeAudioData(
              config.reciterIndex,
              config.surahNumber,
              config.fromAyah,
              config.toAyah
            ),
      ]);

      // Build sequence
      const sequence: AyahSequenceData[] = [];
      let totalFrames = 0;
      let separatePreambleFrames = 0;
      let cumulativeMainFrames = 0;
      let mainOriginMs: number | null = null;
      let hasEmbeddedIstiadhaPreceding = false;
      let hasEmbeddedBasmalaPreceding = false;
      const speed = config.recitationSpeed || 1.0;
      const effectiveFullAudioUrl =
        (config.useRecitationVideoAudio && config.recitationVideoPath) ||
        config.customAudioPath ||
        '';
      const isFullAudioMode = Boolean(
        effectiveFullAudioUrl &&
          (config.recitationAudioMode === 'full-surah-file' ||
            config.hasCustomTimestamp ||
            (config.useRecitationVideoAudio && Boolean(config.recitationVideoPath)))
      );

      // 1. Optional Ta'awwudh (A'uzu Billah / Isti'adhah) Opening Preface (ayah = -1)
      const shouldAddTaawwudh = Boolean(config.includeTaawwudh);
      const manifestPreambleInfo =
        isCustomTimingActive && singleManifest ? inspectManifestPreamble(singleManifest) : null;
      const hasEmbeddedIstiadha = Boolean(
        manifestPreambleInfo?.hasIstiadha && manifestPreambleInfo.istiadha
      );
      const hasEmbeddedBasmala = Boolean(
        manifestPreambleInfo?.bismillahLocation === 'preamble' && manifestPreambleInfo.bismillah
      );
      const isAtRecordingStart =
        !isCustomTimingActive || config.fromAyah === (singleManifest?.start_ayah || 1);
      // Surah 1 starting display at Ayah 2 while JSON includes Ayah 1 (Bismillah):
      // allow reusing Ayah 1 timestamps as the embedded Bismillah preamble instead of CDN audio.
      const fatihahAyah1BismillahItem =
        isCustomTimingActive &&
        config.surahNumber === 1 &&
        config.fromAyah === 2 &&
        manifestPreambleInfo?.bismillahLocation === 'ayah-1' &&
        manifestPreambleInfo.bismillahAyah1
          ? ayahTimingToPreambleItem(manifestPreambleInfo.bismillahAyah1)
          : null;
      const hasFatihahAyah1Bismillah = Boolean(fatihahAyah1BismillahItem);
      const canUseEmbeddedBismillah = isAtRecordingStart || hasFatihahAyah1Bismillah;
      const canUseEmbeddedIstiadha =
        isAtRecordingStart ||
        (hasFatihahAyah1Bismillah &&
          config.includeBismillah !== false &&
          (config.bismillahAudioSource === 'embedded' || !config.bismillahAudioSource));

      if (shouldAddTaawwudh) {
        try {
          const taawwudhWords: QuranWord[] = TA_AWWUDH_ARABIC_WORDS.map((text, idx) => ({
            id: -(100 + idx + 1),
            location: `${config.surahNumber}:-1:${idx + 1}`,
            surah: config.surahNumber,
            ayah: -1,
            word: idx + 1,
            text,
          }));

          const primaryLangCode = normalizeLanguageCode(config.primaryTranslationLang);
          const secondaryLangCode = normalizeLanguageCode(config.secondaryTranslationLang);
          const tPrimaryTranslation = config.showPrimaryTranslation
            ? TA_AWWUDH_TRANSLATIONS[primaryLangCode] || TA_AWWUDH_TRANSLATIONS.en
            : '';
          const tSecondaryTranslation = config.showSecondaryTranslation
            ? TA_AWWUDH_TRANSLATIONS[secondaryLangCode] || TA_AWWUDH_TRANSLATIONS.en
            : '';

          let tDurationInSeconds = 4.5;
          let tScaledSegments: WordSegment[] = [];
          let tAudioUrl = '';
          let tIsSeparate = true;
          let tPlaybackRate = 1.0;
          let tStartMs: number | undefined;
          let tEndMs: number | undefined;
          let tShouldSkip = false;

          let tDurationInFrames = 0;
          if (
            canUseEmbeddedIstiadha &&
            config.taawwudhAudioSource === 'embedded' &&
            hasEmbeddedIstiadha &&
            manifestPreambleInfo?.istiadha
          ) {
            const istiadha = manifestPreambleInfo.istiadha;
            const firstAyahTiming = singleManifest?.ayahs.find(
              (item) => item.ayah_number === config.fromAyah
            );
            const nextAnchorMs =
              hasEmbeddedBasmala && config.includeBismillah !== false && manifestPreambleInfo.bismillah
                ? manifestPreambleInfo.bismillah.start_ms
                : hasFatihahAyah1Bismillah &&
                  config.includeBismillah !== false &&
                  (config.bismillahAudioSource === 'embedded' || !config.bismillahAudioSource) &&
                  fatihahAyah1BismillahItem
                ? fatihahAyah1BismillahItem.start_ms
                : firstAyahTiming?.start_ms;
            const absEndMs =
              nextAnchorMs && nextAnchorMs > 0
                ? nextAnchorMs
                : istiadha.duration_ms || Math.max(1000, istiadha.end_ms);

            mainOriginMs = 0;
            const allocT = allocateWallClockFrames(
              absEndMs,
              mainOriginMs,
              cumulativeMainFrames,
              config.fps,
              speed,
              15
            );
            tDurationInFrames = allocT.durationInFrames;
            cumulativeMainFrames = allocT.nextCumulativeFrames;
            tScaledSegments = convertPreambleToRelativeSegments(
              istiadha,
              speed,
              allocT.frameAlignedStartMs,
              'taawwudh'
            );
            tAudioUrl = effectiveFullAudioUrl;
            tIsSeparate = false;
            tPlaybackRate = speed;
            tStartMs = 0;
            tEndMs = absEndMs;
            hasEmbeddedIstiadhaPreceding = true;
          } else if (isAtRecordingStart && !isCustomTimingActive && config.taawwudhAudioSource === 'embedded' && isFullAudioMode) {
            const rawDurationSec = Math.max(1.0, config.taawwudhEmbeddedDurationSeconds || 4.5);
            mainOriginMs = 0;
            tEndMs = Math.round(rawDurationSec * 1000);
            const allocT = allocateWallClockFrames(
              tEndMs,
              mainOriginMs,
              cumulativeMainFrames,
              config.fps,
              speed,
              15
            );
            tDurationInFrames = allocT.durationInFrames;
            cumulativeMainFrames = allocT.nextCumulativeFrames;
            tScaledSegments = [];
            tAudioUrl = effectiveFullAudioUrl;
            tIsSeparate = false;
            tPlaybackRate = speed;
            tStartMs = 0;
            hasEmbeddedIstiadhaPreceding = true;
          } else if (config.taawwudhAudioSource === 'embedded' && isCustomTimingActive) {
            // Never silently fall back to downloading external CDN audio when user requested embedded Ta'awwudh
            tShouldSkip = true;
          } else if (config.taawwudhAudioSource === 'custom-audio' && config.taawwudhCustomAudioPath) {
            let probed = config.taawwudhCustomAudioDurationSeconds || 0;
            if ((!probed || probed <= 0) && api.probeMediaDuration) {
              try {
                probed = await api.probeMediaDuration(config.taawwudhCustomAudioPath);
              } catch {}
            }
            tDurationInSeconds = probed > 0.2 ? probed : 4.5;
            tDurationInFrames = Math.max(15, Math.round(tDurationInSeconds * config.fps));
            tAudioUrl = config.taawwudhCustomAudioPath;
            tIsSeparate = true;
            tPlaybackRate = 1.0;
          } else {
            const targetTaawwudhReciter =
              config.taawwudhReciterIndex !== undefined
                ? config.taawwudhReciterIndex
                : config.reciterIndex;
            const tAudio = await api.getTaawwudhAudioData(targetTaawwudhReciter);
            const tSpeed = !isFullAudioMode && config.taawwudhReciterIndex === undefined ? speed : 1.0;
            tDurationInSeconds = (tAudio.durationInSeconds || 4.5) / tSpeed;
            tDurationInFrames = Math.max(15, Math.round(tDurationInSeconds * config.fps));
            tAudioUrl = tAudio.audioUrl;
            tIsSeparate = true;
            tPlaybackRate = tSpeed;
          }

          if (!tShouldSkip && tDurationInFrames > 0) {
            totalFrames += tDurationInFrames;
            if (tIsSeparate) {
              separatePreambleFrames += tDurationInFrames;
            }

            const localizedTaawwudh = getLocalizedHeader(config, config.surahNumber, -1);
            sequence.push({
              surah: config.surahNumber,
              ayah: -1,
              surahNameArabic: surahMeta.nameArabic,
              surahNameTransliterated: surahMeta.nameTransliterated,
              surahNameLocalized: localizedTaawwudh.surahName,
              ayahLabelLocalized: localizedTaawwudh.ayahLabel,
              words: taawwudhWords,
              primaryTranslation: tPrimaryTranslation,
              secondaryTranslation: tSecondaryTranslation,
              audioUrl: tAudioUrl,
              durationInFrames: tDurationInFrames,
              segments: tScaledSegments,
              audioStartMs: tStartMs,
              audioEndMs: tEndMs,
              preambleType: 'taawwudh',
              isSeparatePreambleAudio: tIsSeparate,
              preamblePlaybackRate: tPlaybackRate,
            });
          }
        } catch (tErr) {
          console.warn("Failed to prepend Ta'awwudh:", tErr);
        }
      }

      // 2. Check if Bismillah preface should precede the sequence (ayah = 0)
      // Rules:
      // 1. Never add Bismillah to Surah 9 (At-Tawbah)
      // 2. Never duplicate Bismillah if Surah 1 (Al-Fatihah) begins with Ayah 1
      // 3. User must have enabled it (config.includeBismillah !== false)
      // 4. Supports embedded Basmala, Main Qari, Specific Bismillah Qari, or Custom Bismillah Audio
      const shouldAddBismillah =
        config.includeBismillah !== false &&
        config.surahNumber !== 9 &&
        !(config.surahNumber === 1 && config.fromAyah === 1);

      if (shouldAddBismillah) {
        try {
          const [bismillahRawWords, bismillahPrimaryTranslation, bismillahSecondaryTranslation] =
            await Promise.all([
              api.getAyahWords(config.script, 1, 1),
              config.showPrimaryTranslation
                ? api.getVerseTranslation(
                    config.primaryTranslationLang,
                    config.primaryTranslationFile,
                    1,
                    1
                  )
                : Promise.resolve(''),
              config.showSecondaryTranslation
                ? api.getVerseTranslation(
                    config.secondaryTranslationLang,
                    config.secondaryTranslationFile,
                    1,
                    1
                  )
                : Promise.resolve(''),
            ]);

          const bismillahWords: QuranWord[] = (bismillahRawWords || []).slice(0, 4).map((w: QuranWord, idx: number) => ({
            id: -(idx + 1),
            location: `${config.surahNumber}:0:${w.word}`,
            surah: config.surahNumber,
            ayah: 0,
            word: w.word,
            text: w.text,
          }));

          let bDurationInSeconds = 5.0;
          let scaledBismillahSegments: WordSegment[] = [];
          let bStartMs: number | undefined;
          let bEndMs: number | undefined;
          let bAudioUrl = '';
          let bIsSeparate = true;
          let bPlaybackRate = 1.0;

          let bDurationInFrames = 0;
          let bShouldSkip = false;
          const embeddedBasmalaItem = hasEmbeddedBasmala
            ? manifestPreambleInfo?.bismillah || null
            : fatihahAyah1BismillahItem;
          const hasAnyEmbeddedBasmala = Boolean(embeddedBasmalaItem);
          const wantsEmbeddedBasmala =
            canUseEmbeddedBismillah &&
            ((hasAnyEmbeddedBasmala &&
              (config.bismillahAudioSource === 'embedded' || !config.bismillahAudioSource)) ||
              (isAtRecordingStart && isFullAudioMode && config.bismillahAudioSource === 'embedded'));

          if (wantsEmbeddedBasmala && hasAnyEmbeddedBasmala && embeddedBasmalaItem) {
            const basmala = embeddedBasmalaItem;
            const firstAyahTiming = singleManifest?.ayahs.find((item) => item.ayah_number === config.fromAyah);
            const startBismillahAtPreambleMs =
              hasEmbeddedIstiadhaPreceding || hasEmbeddedIstiadha || hasFatihahAyah1Bismillah;
            const baseOffsetMs = startBismillahAtPreambleMs ? basmala.start_ms : 0;
            const endAnchorMs =
              firstAyahTiming && firstAyahTiming.start_ms > baseOffsetMs
                ? firstAyahTiming.start_ms
                : basmala.end_ms;
            if (mainOriginMs === null) {
              mainOriginMs = baseOffsetMs;
            }
            const allocB = allocateWallClockFrames(
              Math.max(baseOffsetMs + 300, endAnchorMs),
              mainOriginMs,
              cumulativeMainFrames,
              config.fps,
              speed,
              15
            );
            bDurationInFrames = allocB.durationInFrames;
            cumulativeMainFrames = allocB.nextCumulativeFrames;
            scaledBismillahSegments = convertPreambleToRelativeSegments(
              basmala,
              speed,
              startBismillahAtPreambleMs ? allocB.frameAlignedStartMs : 0,
              'bismillah'
            );
            bStartMs = baseOffsetMs;
            bEndMs = endAnchorMs;
            bAudioUrl = effectiveFullAudioUrl;
            bIsSeparate = false;
            bPlaybackRate = speed;
            hasEmbeddedBasmalaPreceding = true;
          } else if (isAtRecordingStart && !isCustomTimingActive && wantsEmbeddedBasmala && isFullAudioMode) {
            const rawDurationSec = Math.max(1.0, config.bismillahEmbeddedDurationSeconds || 5.0);
            if (mainOriginMs === null) {
              mainOriginMs = 0;
            }
            const absBasEndMs = Math.round(rawDurationSec * 1000) + Math.round((cumulativeMainFrames / config.fps) * 1000 * speed);
            const allocB = allocateWallClockFrames(
              absBasEndMs,
              mainOriginMs,
              cumulativeMainFrames,
              config.fps,
              speed,
              15
            );
            bDurationInFrames = allocB.durationInFrames;
            cumulativeMainFrames = allocB.nextCumulativeFrames;
            scaledBismillahSegments = [];
            bStartMs = 0;
            bEndMs = Math.round(rawDurationSec * 1000);
            bAudioUrl = effectiveFullAudioUrl;
            bIsSeparate = false;
            bPlaybackRate = speed;
            hasEmbeddedBasmalaPreceding = true;
          } else if (config.bismillahAudioSource === 'embedded' && isCustomTimingActive) {
            // Never silently fall back to downloading external CDN Bismillah when user requested embedded Bismillah
            bShouldSkip = true;
          } else if (config.bismillahAudioSource === 'custom-audio' && config.bismillahCustomAudioPath) {
            let probed = config.bismillahCustomAudioDurationSeconds || 0;
            if ((!probed || probed <= 0) && api.probeMediaDuration) {
              try {
                probed = await api.probeMediaDuration(config.bismillahCustomAudioPath);
              } catch {}
            }
            bDurationInSeconds = probed > 0.2 ? probed : 5.0;
            bDurationInFrames = Math.max(15, Math.round(bDurationInSeconds * config.fps));
            bAudioUrl = config.bismillahCustomAudioPath;
            bIsSeparate = true;
            bPlaybackRate = 1.0;
          } else {
            const targetBismillahReciter =
              config.bismillahAudioSource === 'specific-qari' &&
              config.bismillahReciterIndex !== undefined
                ? config.bismillahReciterIndex
                : config.reciterIndex;
            const bismillahAudio = await api.getAyahAudioData(targetBismillahReciter, 1, 1);
            const bSpeed =
              !isFullAudioMode && config.bismillahAudioSource !== 'specific-qari'
                ? speed
                : 1.0;

            bDurationInSeconds = (bismillahAudio.durationInSeconds || 5) / bSpeed;
            bDurationInFrames = Math.max(15, Math.round(bDurationInSeconds * config.fps));
            scaledBismillahSegments = (bismillahAudio.segments || [])
              .filter((seg: WordSegment) => seg.wordIndex <= 4)
              .map((seg: WordSegment) => ({
                wordIndex: seg.wordIndex,
                startMs: Math.round(seg.startMs / bSpeed),
                endMs: Math.round(seg.endMs / bSpeed),
              }));
            bAudioUrl = bismillahAudio.audioUrl;
            bIsSeparate = true;
            bPlaybackRate = bSpeed;
          }

          if (!bShouldSkip && bDurationInFrames > 0) {
            totalFrames += bDurationInFrames;
            if (bIsSeparate) {
              separatePreambleFrames += bDurationInFrames;
            }

            const localizedBismillah = getLocalizedHeader(config, config.surahNumber, 0);
            sequence.push({
              surah: config.surahNumber,
              ayah: 0,
              surahNameArabic: surahMeta.nameArabic,
              surahNameTransliterated: surahMeta.nameTransliterated,
              surahNameLocalized: localizedBismillah.surahName,
              ayahLabelLocalized: localizedBismillah.ayahLabel,
              words: bismillahWords,
              primaryTranslation: bismillahPrimaryTranslation,
              secondaryTranslation: bismillahSecondaryTranslation,
              audioUrl: bAudioUrl,
              durationInFrames: bDurationInFrames,
              segments: scaledBismillahSegments,
              audioStartMs: bStartMs,
              audioEndMs: bEndMs,
              preambleType: 'bismillah',
              isSeparatePreambleAudio: bIsSeparate,
              preamblePlaybackRate: bPlaybackRate,
            });
          }
        } catch (bErr) {
          console.warn('Failed to prepend Bismillah:', bErr);
        }
      }

      for (let a = config.fromAyah; a <= config.toAyah; a++) {
        const words = wordsMap[a] || [];
        const customAyahTiming = isCustomTimingActive
          ? singleManifest?.ayahs.find((item) => item.ayah_number === a)
          : undefined;

        let durationInFrames: number;
        let scaledSegments: WordSegment[];
        let audioStartMs: number | undefined;
        let audioEndMs: number | undefined;

        if (customAyahTiming) {
          // If starting from frame 0 of a continuous recording without an embedded preamble,
          // keep opening silence/Madd bridged from 0ms so nothing is truncated.
          const isSequenceStart = a === config.fromAyah;
          const isRecordingBeginning = config.fromAyah === (singleManifest?.start_ayah || 1);
          const hasPrecedingEmbeddedPreamble = hasEmbeddedBasmalaPreceding || hasEmbeddedIstiadhaPreceding;
          const hasAudioBeforeAyah1InFile =
            isRecordingBeginning &&
            !hasPrecedingEmbeddedPreamble &&
            Boolean(hasEmbeddedIstiadha || hasEmbeddedBasmala);
          const effectiveStartMs =
            isSequenceStart &&
            isRecordingBeginning &&
            !hasPrecedingEmbeddedPreamble &&
            !hasAudioBeforeAyah1InFile
              ? 0
              : customAyahTiming.start_ms;

          if (mainOriginMs === null) {
            mainOriginMs = effectiveStartMs;
          }

          // CRITICAL SYNC FIX: Anchor intermediate verses directly to nextCustomAyah.start_ms
          // rather than Math.max(end_ms, next.start_ms) so overlapping Whisper chunk boundaries
          // (like Surah 3 Ayah 67 -> 68) cannot push all remaining verses behind continuous audio.
          const nextCustomAyah = singleManifest?.ayahs.find((item) => item.ayah_number === a + 1);
          let absEndMs: number;
          if (nextCustomAyah) {
            if (a < config.toAyah) {
              absEndMs =
                nextCustomAyah.start_ms > effectiveStartMs
                  ? nextCustomAyah.start_ms
                  : Math.max(effectiveStartMs + 200, customAyahTiming.end_ms);
            } else {
              absEndMs =
                nextCustomAyah.start_ms > customAyahTiming.end_ms
                  ? Math.min(nextCustomAyah.start_ms, customAyahTiming.end_ms + 500)
                  : Math.max(effectiveStartMs + 250, customAyahTiming.end_ms);
            }
          } else {
            absEndMs =
              singleManifest?.total_duration_ms &&
              singleManifest.total_duration_ms > effectiveStartMs &&
              a === (singleManifest.end_ayah || surahMeta.totalAyahs)
                ? singleManifest.total_duration_ms
                : Math.max(effectiveStartMs + 250, customAyahTiming.end_ms);
          }

          const alloc = allocateWallClockFrames(
            absEndMs,
            mainOriginMs,
            cumulativeMainFrames,
            config.fps,
            speed,
            1
          );
          durationInFrames = alloc.durationInFrames;
          cumulativeMainFrames = alloc.nextCumulativeFrames;

          const relativeBaseMs =
            isSequenceStart && effectiveStartMs === 0 ? 0 : alloc.frameAlignedStartMs;

          // If the verse has only 1 spoken word (like Muqatta'at "الٓمٓ"), stretch single word segment to verse span.
          const spokenCount = words.filter((w) => !w.isAyahEnd).length;
          if (customAyahTiming.words && customAyahTiming.words.length === 1 && spokenCount === 1) {
            scaledSegments = [
              {
                wordIndex: 1,
                startMs: 0,
                endMs: Math.max(1, Math.round((absEndMs - relativeBaseMs) / speed)),
              },
            ];
          } else {
            scaledSegments = convertAyahToRelativeSegments(
              customAyahTiming,
              speed,
              relativeBaseMs,
              words
            );
          }

          audioStartMs = effectiveStartMs;
          audioEndMs = absEndMs;
        } else {
          const audioData = audioMap[a] || {
            audioUrl: '',
            durationInSeconds: 5,
            segments: [],
          };
          const durationInSeconds = (audioData.durationInSeconds || 5) / speed;
          durationInFrames = Math.max(30, Math.round(durationInSeconds * config.fps));
          scaledSegments = (audioData.segments || []).map((seg: WordSegment) => ({
            wordIndex: seg.wordIndex,
            startMs: Math.round(seg.startMs / speed),
            endMs: Math.round(seg.endMs / speed),
          }));
        }

        totalFrames += durationInFrames;

        const localizedAyah = getLocalizedHeader(config, config.surahNumber, a);
        sequence.push({
          surah: config.surahNumber,
          ayah: a,
          surahNameArabic: surahMeta.nameArabic,
          surahNameTransliterated: surahMeta.nameTransliterated,
          surahNameLocalized: localizedAyah.surahName,
          ayahLabelLocalized: localizedAyah.ayahLabel,
          words,
          primaryTranslation: primaryTransMap[a] || '',
          secondaryTranslation: secondaryTransMap[a] || '',
          audioUrl: (config.useRecitationVideoAudio && config.recitationVideoPath) || config.customAudioPath || audioMap[a]?.audioUrl || '',
          durationInFrames,
          segments: scaledSegments,
          audioStartMs,
          audioEndMs,
        });
      }

      // Sub-frame alignment safety guard against trailing drift on full-surah custom recordings
      if (
        isCustomTimingActive &&
        singleManifest?.total_duration_ms &&
        mainOriginMs !== null &&
        config.fromAyah === (singleManifest.start_ayah || 1) &&
        config.toAyah === (singleManifest.end_ayah || surahMeta.totalAyahs) &&
        sequence.length > 0
      ) {
        const targetMainFrames = Math.round(
          (((singleManifest.total_duration_ms - mainOriginMs) / 1000) / speed) * config.fps
        );
        const currentMainFrames = totalFrames - separatePreambleFrames;
        const drift = targetMainFrames - currentMainFrames;
        if (Math.abs(drift) > 0 && Math.abs(drift) <= 45) {
          sequence[sequence.length - 1].durationInFrames = Math.max(
            1,
            sequence[sequence.length - 1].durationInFrames + drift
          );
          totalFrames = targetMainFrames + separatePreambleFrames;
        }
      }

      const isIntroActive = Boolean(
        config.enableIntroVideo &&
        (config.introMode === 'custom-video' ? config.introVideoPath : true) &&
        !(Boolean(config.skipIntroForShorts) && config.aspectRatio === '9:16')
      );
      const introFrames = isIntroActive
        ? Math.max(1, Math.round((config.introVideoDurationSeconds || 4) * config.fps))
        : 0;

      const isTitleCardActive = Boolean(
        config.enableSurahTitleCard &&
        !(Boolean(config.skipTitleCardForShorts) && config.aspectRatio === '9:16')
      );
      const titleCardFrames = isTitleCardActive
        ? Math.max(1, Math.round((config.titleCardDurationSeconds || 3.5) * config.fps))
        : 0;

      const isOutroActive = Boolean(
        config.enableOutroVideo &&
        (config.outroMode === 'custom-video' ? config.outroVideoPath : true) &&
        !(Boolean(config.skipOutroForShorts) && config.aspectRatio === '9:16')
      );
      const outroFrames = isOutroActive
        ? Math.max(1, Math.round((config.outroVideoDurationSeconds || 4.5) * config.fps))
        : 0;

      const grandTotalFrames = Math.max(30, totalFrames + introFrames + titleCardFrames + outroFrames);

      set({
        ayahs: sequence,
        totalDurationInFrames: grandTotalFrames,
        isLoading: false,
        statusMessage: `Loaded ${sequence.length} Ayah(s)`,
      });
    } catch (err) {
      console.error('Failed to load Ayah sequence:', err);
      set({ isLoading: false, statusMessage: 'Failed to load scripture data' });
    }
  },

  initializeStudio: async () => {
    const api = window.electronAPI;
    if (!api) return;

    isHydratingOrResetting = true;
    try {
      // 1. Load saved preferences from local database
      let savedSettings: Partial<VideoTemplateConfig> = {};
      if (api.loadSettings) {
        try {
          savedSettings = await api.loadSettings();
        } catch (err) {
          console.error('Failed to load saved settings:', err);
        }
      }

      let savedThumbnailSettings: Partial<ThumbnailConfig> = {};
      if (api.loadThumbnailSettings) {
        try {
          savedThumbnailSettings = await api.loadThumbnailSettings();
        } catch (err) {
          console.error('Failed to load saved thumbnail settings:', err);
        }
      }

      let savedChannelSeoProfile: Partial<ChannelSeoProfile> = {};
      if (api.loadChannelSeoProfile) {
        try {
          savedChannelSeoProfile = await api.loadChannelSeoProfile();
        } catch (err) {
          console.error('Failed to load channel SEO profile:', err);
        }
      }

      let savedSeoOptions: Partial<YouTubeDescriptionOptions> = {};
      if (api.loadSeoOptions) {
        try {
          savedSeoOptions = await api.loadSeoOptions();
        } catch (err) {
          console.error('Failed to load saved SEO options:', err);
        }
      }

      let savedTemplates: SavedThumbnailTemplate[] = [];
      if (api.loadSavedThumbnailTemplates) {
        try {
          savedTemplates = await api.loadSavedThumbnailTemplates();
        } catch (err) {
          console.error('Failed to load saved thumbnail templates:', err);
        }
      }

      let savedVariantState: {
        activeSlot?: ThumbnailVariantSlot;
        variants?: Partial<Record<ThumbnailVariantSlot, Partial<ThumbnailConfig>>>;
      } = {};
      if (api.loadThumbnailVariants) {
        try {
          savedVariantState = await api.loadThumbnailVariants();
        } catch (err) {
          console.error('Failed to load saved thumbnail variants:', err);
        }
      }

      let savedCustomReciters: SavedCustomReciter[] = [];
      if (api.loadSavedCustomReciters) {
        try {
          savedCustomReciters = await api.loadSavedCustomReciters();
        } catch (err) {
          console.error('Failed to load saved custom reciters:', err);
        }
      }

      if (savedSettings.channelHandle === '@AnNafee_Official') {
        savedSettings.channelHandle = '';
      }
      if (!savedSettings.logoPath && (!savedSettings.channelHandle || savedSettings.channelHandle === '')) {
        savedSettings.showBranding = false;
      }

      // Verify files still exist on disk if specified
      if (savedSettings.customAudioPath && api.fileExists) {
        const exists = await api.fileExists(savedSettings.customAudioPath);
        if (!exists) {
          console.warn(`Saved custom audio file not found: ${savedSettings.customAudioPath}`);
          savedSettings.customAudioPath = undefined;
          savedSettings.recitationAudioMode = 'cdn-per-ayah';
          savedSettings.customAudioDurationSeconds = undefined;
          savedSettings.customAudioFileName = undefined;
        }
      }

      if (savedSettings.bismillahCustomAudioPath && api.fileExists) {
        const exists = await api.fileExists(savedSettings.bismillahCustomAudioPath);
        if (!exists) {
          savedSettings.bismillahCustomAudioPath = undefined;
          savedSettings.bismillahCustomAudioDurationSeconds = undefined;
          savedSettings.bismillahCustomAudioFileName = undefined;
          if (savedSettings.bismillahAudioSource === 'custom-audio') {
            savedSettings.bismillahAudioSource = 'main-qari';
          }
        }
      }

      if (savedSettings.taawwudhCustomAudioPath && api.fileExists) {
        const exists = await api.fileExists(savedSettings.taawwudhCustomAudioPath);
        if (!exists) {
          savedSettings.taawwudhCustomAudioPath = undefined;
          savedSettings.taawwudhCustomAudioDurationSeconds = undefined;
          savedSettings.taawwudhCustomAudioFileName = undefined;
          if (savedSettings.taawwudhAudioSource === 'custom-audio') {
            savedSettings.taawwudhAudioSource = 'qari';
          }
        }
      }

      if (savedSettings.recitationVideoPath && api.fileExists) {
        const exists = await api.fileExists(savedSettings.recitationVideoPath);
        if (!exists) {
          console.warn(`Saved recitation video file not found: ${savedSettings.recitationVideoPath}`);
          savedSettings.recitationVideoPath = undefined;
          savedSettings.useRecitationVideoAsBackground = false;
          savedSettings.useRecitationVideoAudio = false;
          savedSettings.recitationVideoDurationSeconds = undefined;
          savedSettings.recitationVideoFileName = undefined;
        }
      }

      if (savedSettings.logoPath && api.fileExists) {
        const exists = await api.fileExists(savedSettings.logoPath);
        if (!exists) {
          savedSettings.logoPath = undefined;
        }
      }

      if (savedSettings.introVideoPath && api.fileExists) {
        const exists = await api.fileExists(savedSettings.introVideoPath);
        if (!exists) {
          savedSettings.introVideoPath = undefined;
        }
      }

      if (savedSettings.outroVideoPath && api.fileExists) {
        const exists = await api.fileExists(savedSettings.outroVideoPath);
        if (!exists) {
          savedSettings.outroVideoPath = undefined;
        }
      }

      const initialConfig: VideoTemplateConfig = {
        ...DEFAULT_TEMPLATE_CONFIG,
        ...savedSettings,
      };

      // Validate surah and ayah bounds
      if (!initialConfig.surahNumber || initialConfig.surahNumber < 1 || initialConfig.surahNumber > 114) {
        initialConfig.surahNumber = 1;
      }
      const surahMeta = getSurahByNumber(initialConfig.surahNumber);
      if (surahMeta) {
        initialConfig.fromAyah = Math.max(1, Math.min(initialConfig.fromAyah || 1, surahMeta.totalAyahs));
        initialConfig.toAyah = Math.max(
          initialConfig.fromAyah,
          Math.min(initialConfig.toAyah || surahMeta.totalAyahs, surahMeta.totalAyahs)
        );
      }

      // 2. Restore custom timestamp manifest if present
      let restoredManifest: UnifiedTimestampManifest | null = null;
      let restoredTimestampPath: string | null = null;

      // Check if file exists on disk and read fresh content
      if (initialConfig.customTimestampPath && api.fileExists && api.readFileText) {
        try {
          const exists = await api.fileExists(initialConfig.customTimestampPath);
          if (exists) {
            const fileContent = await api.readFileText(initialConfig.customTimestampPath);
            if (fileContent) {
              const parsed = validateAndParseTimestampJson(fileContent);
              if (parsed.success && parsed.data) {
                restoredManifest = parsed.data;
                restoredTimestampPath = initialConfig.customTimestampPath;
              }
            }
          }
        } catch (e) {
          console.warn('Failed to read saved custom timestamp file:', e);
        }
      }

      // Fallback to SQLite cached timestamp content if file was moved or path was not on disk
      if (!restoredManifest && api.getSavedCustomTimestamp) {
        try {
          const cachedJson = await api.getSavedCustomTimestamp();
          if (cachedJson) {
            const parsed = validateAndParseTimestampJson(cachedJson);
            if (parsed.success && parsed.data) {
              restoredManifest = parsed.data;
              restoredTimestampPath = initialConfig.customTimestampPath || 'custom_timestamps.json';
            }
          }
        } catch (e) {
          console.warn('Failed to restore cached custom timestamp JSON:', e);
        }
      }

      if (restoredManifest) {
        if (isSalatJammatManifest(restoredManifest)) {
          initialConfig.recitationMode = 'salat-jammat';
          initialConfig.salatSegments = restoredManifest.segments;
          initialConfig.hasCustomTimestamp = true;
          initialConfig.customTimestampPath = restoredTimestampPath || initialConfig.customTimestampPath;
          if (restoredManifest.filename) {
            initialConfig.customAudioFileName = initialConfig.customAudioFileName || restoredManifest.filename;
            initialConfig.recitationVideoFileName = initialConfig.recitationVideoFileName || restoredManifest.filename;
          }
        } else {
          initialConfig.recitationMode = 'single-surah';
          initialConfig.salatSegments = undefined;
          initialConfig.hasCustomTimestamp = true;
          initialConfig.customTimestampPath = restoredTimestampPath || initialConfig.customTimestampPath;
          const preambleInfo = inspectManifestPreamble(restoredManifest);
          const hasCustomBismillah =
            initialConfig.bismillahAudioSource === 'custom-audio' &&
            Boolean(initialConfig.bismillahCustomAudioPath);
          const hasCustomTaawwudh =
            initialConfig.taawwudhAudioSource === 'custom-audio' &&
            Boolean(initialConfig.taawwudhCustomAudioPath);

          if (preambleInfo.bismillahLocation === 'preamble') {
            initialConfig.includeBismillah = true;
            if (!hasCustomBismillah && initialConfig.bismillahAudioSource !== 'specific-qari') {
              initialConfig.bismillahAudioSource = 'embedded';
            }
          } else if (
            preambleInfo.bismillahLocation === 'ayah-1' &&
            restoredManifest.start_ayah === 1
          ) {
            initialConfig.includeBismillah = false;
            if (initialConfig.bismillahAudioSource === 'embedded') {
              initialConfig.bismillahAudioSource = 'main-qari';
            }
          } else if (initialConfig.bismillahAudioSource === 'embedded') {
            initialConfig.bismillahAudioSource = 'main-qari';
          }

          if (preambleInfo.hasIstiadha) {
            initialConfig.includeTaawwudh = true;
            if (!hasCustomTaawwudh) {
              initialConfig.taawwudhAudioSource = 'embedded';
            }
          } else if (initialConfig.taawwudhAudioSource === 'embedded') {
            initialConfig.taawwudhAudioSource = 'qari';
            initialConfig.includeTaawwudh = false;
          }
        }
      }

      // 3. Load available languages, reciters, and local library status
      const [languages, reciters, libraryStatus] = await Promise.all([
        api.getAvailableLanguages(),
        api.getReciters(initialConfig.localLibraryRoot),
        api.getLocalLibraryStatus
          ? api.getLocalLibraryStatus(initialConfig.localLibraryRoot)
          : Promise.resolve(null),
      ]);

      // Ensure valid reciterIndex
      if (
        typeof initialConfig.reciterIndex !== 'number' ||
        initialConfig.reciterIndex < 0 ||
        initialConfig.reciterIndex >= reciters.length
      ) {
        initialConfig.reciterIndex = 0;
      }

      // Preserve explicit custom-file projects loaded on older app versions,
      // while defaulting clean or auto-library workspaces to instant Pick & Go local library.
      if (!savedSettings.recitationSourceMode) {
        if (savedSettings.customAudioPath || restoredManifest) {
          initialConfig.recitationSourceMode = 'custom-file';
        } else {
          initialConfig.recitationSourceMode = 'auto-library';
        }
      }

      let resolvedConfig = initialConfig;
      let finalManifest = restoredManifest;
      let finalTimestampPath = restoredTimestampPath;
      let finalTimestampError: string | null = null;
      let initialStatusMessage = 'Ready';

      if (
        initialConfig.recitationSourceMode === 'auto-library' &&
        initialConfig.recitationMode !== 'salat-jammat' &&
        !isSalatJammatManifest(restoredManifest) &&
        !(initialConfig.useRecitationVideoAudio && initialConfig.recitationVideoPath)
      ) {
        const resolved = await resolveLocalLibraryBundleState(
          api,
          initialConfig.reciterIndex,
          initialConfig.surahNumber,
          initialConfig,
          reciters
        );
        resolvedConfig = resolved.config;
        finalManifest = resolved.customTimestamp;
        finalTimestampPath = resolved.customTimestampPath;
        finalTimestampError = resolved.customTimestampError;
        if (resolved.statusMessage) initialStatusMessage = resolved.statusMessage;
      }

      // 4. Load translators for configured primary & secondary languages
      const primaryTranslators = await api.getTranslatorsForLanguage(resolvedConfig.primaryTranslationLang);
      const secondaryTranslators = await api.getTranslatorsForLanguage(resolvedConfig.secondaryTranslationLang);

      // Verify that selected translation files are available
      if (primaryTranslators.length > 0 && !primaryTranslators.includes(resolvedConfig.primaryTranslationFile)) {
        resolvedConfig.primaryTranslationFile = primaryTranslators[0];
      }
      if (secondaryTranslators.length > 0 && !secondaryTranslators.includes(resolvedConfig.secondaryTranslationFile)) {
        resolvedConfig.secondaryTranslationFile = secondaryTranslators[0];
      }

      const sanitizeThumbPaths = async (cfg: Partial<ThumbnailConfig>): Promise<Partial<ThumbnailConfig>> => {
        if (!api.fileExists) return cfg;
        const out = { ...cfg };
        const isLocalAbsPath = (p?: string) =>
          Boolean(p && (/^[a-zA-Z]:[\\/]/.test(p) || (p.startsWith('/') && !p.startsWith('/reciter_images/') && !p.startsWith('/calligraphy/') && !p.startsWith('/icon'))));
        if (isLocalAbsPath(out.bgCustomUrl)) {
          try {
            if (!(await api.fileExists(out.bgCustomUrl!))) {
              out.bgCustomUrl = undefined;
              if (out.bgType === 'custom') out.bgType = out.bgPresetUrl ? 'preset' : 'gradient';
            }
          } catch {}
        }
        if (isLocalAbsPath(out.reciterPortraitCustomUrl)) {
          try {
            if (!(await api.fileExists(out.reciterPortraitCustomUrl!))) {
              out.reciterPortraitCustomUrl = undefined;
              if (out.reciterPortraitSource === 'custom') out.reciterPortraitSource = 'auto';
            }
          } catch {}
        }
        return out;
      };

      const cleanSavedThumb = await sanitizeThumbPaths(savedThumbnailSettings);
      const initialThumbnailConfig: ThumbnailConfig = {
        ...DEFAULT_THUMBNAIL_CONFIG,
        ...cleanSavedThumb,
        customLayers: Array.isArray(cleanSavedThumb.customLayers) ? cleanSavedThumb.customLayers : [],
        layerTransforms: cleanSavedThumb.layerTransforms ? { ...cleanSavedThumb.layerTransforms } : {},
        titleTextStyle: cleanSavedThumb.titleTextStyle ? cloneTextStyleConfig(cleanSavedThumb.titleTextStyle) : undefined,
        calligraphyTextStyle: cleanSavedThumb.calligraphyTextStyle ? cloneTextStyleConfig(cleanSavedThumb.calligraphyTextStyle) : undefined,
      };
      const initialVariants: Partial<Record<ThumbnailVariantSlot, ThumbnailConfig>> = {};
      if (savedVariantState.variants) {
        for (const slot of ['A', 'B', 'C'] as ThumbnailVariantSlot[]) {
          const rawV = savedVariantState.variants[slot];
          if (rawV) {
            const cleanV = await sanitizeThumbPaths(rawV);
            initialVariants[slot] = {
              ...DEFAULT_THUMBNAIL_CONFIG,
              ...cleanV,
              customLayers: Array.isArray(cleanV.customLayers) ? cleanV.customLayers : [],
              layerTransforms: cleanV.layerTransforms ? { ...cleanV.layerTransforms } : {},
              titleTextStyle: cleanV.titleTextStyle ? cloneTextStyleConfig(cleanV.titleTextStyle) : undefined,
              calligraphyTextStyle: cleanV.calligraphyTextStyle ? cloneTextStyleConfig(cleanV.calligraphyTextStyle) : undefined,
            };
          }
        }
      }
      const initialActiveSlot: ThumbnailVariantSlot =
        savedVariantState.activeSlot && ['A', 'B', 'C'].includes(savedVariantState.activeSlot)
          ? savedVariantState.activeSlot
          : 'A';

      const initialChannelSeoProfile: ChannelSeoProfile = {
        ...DEFAULT_CHANNEL_SEO_PROFILE,
        ...savedChannelSeoProfile,
        channelHandle:
          savedChannelSeoProfile.channelHandle || initialConfig.channelHandle || '',
      };

      const initialSeoOptions: YouTubeDescriptionOptions = {
        ...DEFAULT_DESCRIPTION_OPTIONS,
        ...savedSeoOptions,
      };

      set({
        config: resolvedConfig,
        thumbnailConfig: initialThumbnailConfig,
        activeThumbnailVariantSlot: initialActiveSlot,
        thumbnailVariants: initialVariants,
        savedThumbnailTemplates: savedTemplates,
        savedCustomReciters,
        channelSeoProfile: initialChannelSeoProfile,
        seoOptions: initialSeoOptions,
        customTimestamp: finalManifest,
        customTimestampPath: finalTimestampPath,
        customTimestampError: finalTimestampError,
        availableLanguages: languages,
        reciters,
        localLibraryStatus: libraryStatus,
        translatorsPrimary: primaryTranslators,
        translatorsSecondary: secondaryTranslators,
        statusMessage: initialStatusMessage,
      });

      // 5. Load initial sequence
      await get().refreshAyahSequence();
    } catch (err) {
      console.error('Failed to initialize studio:', err);
    } finally {
      setTimeout(() => {
        isHydratingOrResetting = false;
      }, 300);
    }
  },

  resetToDefault: async () => {
    const api = window.electronAPI;
    set({ isLoading: true, statusMessage: 'Resetting settings to default...' });
    isHydratingOrResetting = true;
    if (autoSaveTimer) {
      clearTimeout(autoSaveTimer);
      autoSaveTimer = null;
    }
    if (autoSaveThumbnailTimer) {
      clearTimeout(autoSaveThumbnailTimer);
      autoSaveThumbnailTimer = null;
    }

    try {
      if (api?.resetSettings) {
        await api.resetSettings();
      }

      let primaryTranslators = get().translatorsPrimary;
      let secondaryTranslators = get().translatorsSecondary;

      if (api) {
        primaryTranslators = await api.getTranslatorsForLanguage(DEFAULT_TEMPLATE_CONFIG.primaryTranslationLang);
        secondaryTranslators = await api.getTranslatorsForLanguage(DEFAULT_TEMPLATE_CONFIG.secondaryTranslationLang);
      }

      let resolvedDefault = { ...DEFAULT_TEMPLATE_CONFIG };
      let defaultManifest: UnifiedTimestampManifest | null = null;
      let defaultTimestampPath: string | null = null;
      let defaultStatus = 'Reset all settings to default';

      const [refreshedReciters, refreshedLibStatus] = await Promise.all([
        api?.getReciters ? api.getReciters(null) : Promise.resolve(get().reciters),
        api?.getLocalLibraryStatus ? api.getLocalLibraryStatus(null) : Promise.resolve(get().localLibraryStatus),
      ]);

      const resolved = await resolveLocalLibraryBundleState(
        api,
        resolvedDefault.reciterIndex,
        resolvedDefault.surahNumber,
        resolvedDefault,
        refreshedReciters
      );
      resolvedDefault = resolved.config;
      defaultManifest = resolved.customTimestamp;
      defaultTimestampPath = resolved.customTimestampPath;
      if (resolved.statusMessage) defaultStatus = resolved.statusMessage;

      variantHistoryStacks.A = { past: [], future: [] };
      variantHistoryStacks.B = { past: [], future: [] };
      variantHistoryStacks.C = { past: [], future: [] };

      set({
        config: resolvedDefault,
        thumbnailConfig: { ...DEFAULT_THUMBNAIL_CONFIG },
        activeThumbnailVariantSlot: 'A',
        thumbnailVariants: {},
        pastThumbnailConfigs: [],
        futureThumbnailConfigs: [],
        canUndoThumbnail: false,
        canRedoThumbnail: false,
        selectedThumbnailLayerId: null,
        seoOptions: { ...DEFAULT_DESCRIPTION_OPTIONS },
        seoTitle: '',
        seoTitleManuallyEdited: false,
        seoAltTitles: [],
        seoCustomDescription: null,
        seoCustomTags: null,
        seoChapterLabelOverrides: {},
        customTimestamp: defaultManifest,
        customTimestampPath: defaultTimestampPath,
        customTimestampError: resolved.customTimestampError,
        reciters: refreshedReciters,
        localLibraryStatus: refreshedLibStatus,
        translatorsPrimary: primaryTranslators,
        translatorsSecondary: secondaryTranslators,
        isLoading: false,
        statusMessage: defaultStatus,
      });

      await get().refreshAyahSequence();
    } catch (err) {
      console.error('Failed to reset settings to default:', err);
    } finally {
      setTimeout(() => {
        isHydratingOrResetting = false;
      }, 300);
    }
  },
}));

let autoSaveTimer: ReturnType<typeof setTimeout> | null = null;
let autoSaveThumbnailTimer: ReturnType<typeof setTimeout> | null = null;
let autoSaveSeoTimer: ReturnType<typeof setTimeout> | null = null;
let isHydratingOrResetting = false;
const variantHistoryStacks: Record<ThumbnailVariantSlot, { past: ThumbnailConfig[]; future: ThumbnailConfig[] }> = {
  A: { past: [], future: [] },
  B: { past: [], future: [] },
  C: { past: [], future: [] },
};

export const triggerAutoSave = (config: VideoTemplateConfig) => {
  if (isHydratingOrResetting) return;
  if (autoSaveTimer) clearTimeout(autoSaveTimer);
  autoSaveTimer = setTimeout(async () => {
    try {
      if (window.electronAPI?.saveSettings) {
        await window.electronAPI.saveSettings(config);
      }
    } catch (err) {
      console.error('Failed to auto-save settings:', err);
    }
  }, 400);
};

export const triggerAutoSaveThumbnail = (
  thumbnailConfig: ThumbnailConfig,
  activeSlot?: ThumbnailVariantSlot,
  variants?: Partial<Record<ThumbnailVariantSlot, ThumbnailConfig>>
) => {
  if (isHydratingOrResetting) return;
  if (autoSaveThumbnailTimer) clearTimeout(autoSaveThumbnailTimer);
  autoSaveThumbnailTimer = setTimeout(async () => {
    try {
      if (window.electronAPI?.saveThumbnailSettings) {
        await window.electronAPI.saveThumbnailSettings(thumbnailConfig);
      }
      if (window.electronAPI?.saveThumbnailVariants && activeSlot && variants) {
        await window.electronAPI.saveThumbnailVariants({ activeSlot, variants });
      }
    } catch (err) {
      console.error('Failed to auto-save thumbnail settings:', err);
    }
  }, 500);
};

export const triggerAutoSaveSeo = (
  channelSeoProfile: ChannelSeoProfile,
  seoOptions: YouTubeDescriptionOptions
) => {
  if (isHydratingOrResetting) return;
  if (autoSaveSeoTimer) clearTimeout(autoSaveSeoTimer);
  autoSaveSeoTimer = setTimeout(async () => {
    try {
      if (window.electronAPI?.saveChannelSeoProfile) {
        await window.electronAPI.saveChannelSeoProfile(channelSeoProfile);
      }
      if (window.electronAPI?.saveSeoOptions) {
        await window.electronAPI.saveSeoOptions(seoOptions);
      }
    } catch (err) {
      console.error('Failed to auto-save SEO profile & options:', err);
    }
  }, 500);
};

export const flushPendingAutoSaves = () => {
  if (isHydratingOrResetting) return;
  const s = useStudioStore.getState();
  if (autoSaveTimer) {
    clearTimeout(autoSaveTimer);
    autoSaveTimer = null;
    window.electronAPI?.saveSettings?.(s.config);
  }
  if (autoSaveThumbnailTimer) {
    clearTimeout(autoSaveThumbnailTimer);
    autoSaveThumbnailTimer = null;
    window.electronAPI?.saveThumbnailSettings?.(s.thumbnailConfig);
    window.electronAPI?.saveThumbnailVariants?.({
      activeSlot: s.activeThumbnailVariantSlot,
      variants: s.thumbnailVariants,
    });
  }
  if (autoSaveSeoTimer) {
    clearTimeout(autoSaveSeoTimer);
    autoSaveSeoTimer = null;
    window.electronAPI?.saveChannelSeoProfile?.(s.channelSeoProfile);
    window.electronAPI?.saveSeoOptions?.(s.seoOptions);
  }
};

if (typeof window !== 'undefined') {
  window.addEventListener('beforeunload', flushPendingAutoSaves);
}

useStudioStore.subscribe((state, prevState) => {
  if (state.config !== prevState.config) {
    triggerAutoSave(state.config);
  }
  if (
    state.thumbnailConfig !== prevState.thumbnailConfig ||
    state.thumbnailVariants !== prevState.thumbnailVariants ||
    state.activeThumbnailVariantSlot !== prevState.activeThumbnailVariantSlot
  ) {
    triggerAutoSaveThumbnail(
      state.thumbnailConfig,
      state.activeThumbnailVariantSlot,
      state.thumbnailVariants
    );
  }
  if (state.channelSeoProfile !== prevState.channelSeoProfile || state.seoOptions !== prevState.seoOptions) {
    triggerAutoSaveSeo(state.channelSeoProfile, state.seoOptions);
  }
});
