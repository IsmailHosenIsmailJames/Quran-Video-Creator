import { contextBridge, ipcRenderer } from 'electron';
import {
  QuranWord,
  ReciterInfo,
  AyahAudioData,
  VideoTemplateConfig,
  AyahSequenceData,
  RenderProgressPayload,
  RenderSessionCheckResult,
  ScriptType,
  AudioWaveformEnvelope,
  HardwareEncoderInfo,
  LocalLibraryStatus,
  LocalSurahBundle,
  SavedCustomReciter,
} from '../shared/types';
import { ThumbnailConfig, SavedThumbnailTemplate } from '../shared/thumbnail-types';
import { ChannelSeoProfile, YouTubeDescriptionOptions } from '../shared/youtube-seo-generator';

const api = {
  // Scripture
  getAyahWords: (script: ScriptType, surah: number, ayah: number): Promise<QuranWord[]> =>
    ipcRenderer.invoke('quran:get-ayah-words', script, surah, ayah),
  getAyahRangeWords: (
    script: ScriptType,
    surah: number,
    fromAyah: number,
    toAyah: number
  ): Promise<Record<number, QuranWord[]>> =>
    ipcRenderer.invoke('quran:get-ayah-range-words', script, surah, fromAyah, toAyah),

  // Translations
  getAvailableLanguages: (): Promise<string[]> =>
    ipcRenderer.invoke('translation:get-languages'),
  getTranslatorsForLanguage: (language: string): Promise<string[]> =>
    ipcRenderer.invoke('translation:get-translators', language),
  getVerseTranslation: (
    language: string,
    translatorFile: string,
    surah: number,
    ayah: number
  ): Promise<string> =>
    ipcRenderer.invoke('translation:get-verse', language, translatorFile, surah, ayah),
  getVerseRangeTranslations: (
    language: string,
    translatorFile: string,
    surah: number,
    fromAyah: number,
    toAyah: number
  ): Promise<Record<number, string>> =>
    ipcRenderer.invoke('translation:get-range', language, translatorFile, surah, fromAyah, toAyah),

  // Recitations
  getReciters: (overrideRoot?: string | null): Promise<ReciterInfo[]> =>
    ipcRenderer.invoke('recitation:get-reciters', overrideRoot),
  getLocalLibraryStatus: (overrideRoot?: string | null): Promise<LocalLibraryStatus> =>
    ipcRenderer.invoke('recitation:get-library-status', overrideRoot),
  getLocalSurahBundle: (
    reciterIndex: number,
    surah: number,
    overrideRoot?: string | null
  ): Promise<LocalSurahBundle | null> =>
    ipcRenderer.invoke('recitation:get-local-surah-bundle', reciterIndex, surah, overrideRoot),
  selectRecitationLibraryDir: (): Promise<LocalLibraryStatus | null> =>
    ipcRenderer.invoke('dialog:select-library-dir'),
  getAyahAudioData: (
    reciterIndex: number,
    surah: number,
    ayah: number
  ): Promise<AyahAudioData> =>
    ipcRenderer.invoke('recitation:get-ayah-audio', reciterIndex, surah, ayah),
  getTaawwudhAudioData: (reciterIndex: number): Promise<AyahAudioData> =>
    ipcRenderer.invoke('recitation:get-taawwudh-audio', reciterIndex),
  getAyahRangeAudioData: (
    reciterIndex: number,
    surah: number,
    fromAyah: number,
    toAyah: number
  ): Promise<Record<number, AyahAudioData>> =>
    ipcRenderer.invoke('recitation:get-ayah-range-audio', reciterIndex, surah, fromAyah, toAyah),

  // File Dialogs
  selectMediaFile: (type: 'video' | 'audio' | 'image'): Promise<string | null> =>
    ipcRenderer.invoke('dialog:select-media-file', type),
  selectMediaFiles: (type: 'video' | 'audio' | 'image' | 'media'): Promise<string[]> =>
    ipcRenderer.invoke('dialog:select-media-files', type),
  selectTimestampJsonFile: (): Promise<{ filePath: string; fileName: string; content: string } | null> =>
    ipcRenderer.invoke('dialog:select-json-file'),
  selectSavePath: (defaultFileName: string): Promise<string | null> =>
    ipcRenderer.invoke('dialog:select-save-path', defaultFileName),
  saveProjectFile: (projectJson: string, defaultFileName: string): Promise<string | null> =>
    ipcRenderer.invoke('dialog:save-project', projectJson, defaultFileName),
  openProjectFile: (): Promise<{ filePath: string; fileName: string; data: any } | null> =>
    ipcRenderer.invoke('dialog:open-project'),
  showInFolder: (filePath: string): Promise<void> =>
    ipcRenderer.invoke('file:show-in-folder', filePath),
  fileExists: (filePath: string): Promise<boolean> =>
    ipcRenderer.invoke('file:exists', filePath),
  readFileText: (filePath: string): Promise<string | null> =>
    ipcRenderer.invoke('file:read-text', filePath),
  saveTextFile: (
    content: string,
    defaultFileName: string,
    filters?: Array<{ name: string; extensions: string[] }>
  ): Promise<string | null> =>
    ipcRenderer.invoke('file:save-text', content, defaultFileName, filters),
  exportSeoBundle: (
    bundleFolderName: string,
    files: Array<{ fileName: string; content: string; encoding?: 'utf8' | 'dataUrl' }>
  ): Promise<{ folderPath: string; filesWritten: string[] } | null> =>
    ipcRenderer.invoke('seo:export-bundle', bundleFolderName, files),
  probeMediaDuration: (filePath: string): Promise<number> =>
    ipcRenderer.invoke('media:probe-duration', filePath),
  getAudioWaveformEnvelope: (filePath: string): Promise<AudioWaveformEnvelope | null> =>
    ipcRenderer.invoke('audio:waveform-envelope', filePath),
  saveThumbnailImage: (dataUrl: string, defaultFileName: string): Promise<string | null> =>
    ipcRenderer.invoke('thumbnail:save-image', dataUrl, defaultFileName),
  copyImageToClipboard: (dataUrl: string): Promise<{ success: boolean; error?: string }> =>
    ipcRenderer.invoke('clipboard:write-image', dataUrl),

  // Video Rendering & Session Checkpointing
  getHardwareEncoderInfo: (): Promise<HardwareEncoderInfo> =>
    ipcRenderer.invoke('render:get-hardware-info'),
  checkRenderSession: (
    config: VideoTemplateConfig,
    totalDurationInFrames: number,
    outputPath: string
  ): Promise<RenderSessionCheckResult | null> =>
    ipcRenderer.invoke('render:check-session', config, totalDurationInFrames, outputPath),
  discardRenderSession: (
    config: VideoTemplateConfig,
    totalDurationInFrames: number,
    outputPath: string
  ): Promise<{ success: boolean }> =>
    ipcRenderer.invoke('render:discard-session', config, totalDurationInFrames, outputPath),
  startRender: (
    config: VideoTemplateConfig,
    ayahs: AyahSequenceData[],
    totalDurationInFrames: number,
    outputPath: string,
    options?: { forceFresh?: boolean }
  ): Promise<{ jobId: string }> =>
    ipcRenderer.invoke('render:start', config, ayahs, totalDurationInFrames, outputPath, options),
  cancelRender: (jobId: string): Promise<void> =>
    ipcRenderer.invoke('render:cancel', jobId),
  onRenderProgress: (callback: (payload: RenderProgressPayload) => void): (() => void) => {
    const handler = (_: any, payload: RenderProgressPayload) => callback(payload);
    ipcRenderer.on('render:progress', handler);
    return () => {
      ipcRenderer.removeListener('render:progress', handler);
    };
  },
  onMenuAction: (callback: (action: string, payload?: any) => void): (() => void) => {
    const handler = (_: any, action: string, payload?: any) => callback(action, payload);
    ipcRenderer.on('menu:action', handler);
    return () => {
      ipcRenderer.removeListener('menu:action', handler);
    };
  },

  // Settings Persistence
  loadSettings: (): Promise<Partial<VideoTemplateConfig>> =>
    ipcRenderer.invoke('settings:load'),
  saveSettings: (settings: Partial<VideoTemplateConfig>): Promise<{ success: boolean }> =>
    ipcRenderer.invoke('settings:save', settings),
  resetSettings: (): Promise<{ success: boolean }> =>
    ipcRenderer.invoke('settings:reset'),
  getSavedCustomTimestamp: (): Promise<string | null> =>
    ipcRenderer.invoke('settings:get-custom-timestamp'),
  saveCustomTimestamp: (content: string | null): Promise<{ success: boolean }> =>
    ipcRenderer.invoke('settings:save-custom-timestamp', content),
  loadThumbnailSettings: (): Promise<Partial<ThumbnailConfig>> =>
    ipcRenderer.invoke('settings:load-thumbnail'),
  saveThumbnailSettings: (settings: Partial<ThumbnailConfig>): Promise<{ success: boolean }> =>
    ipcRenderer.invoke('settings:save-thumbnail', settings),
  loadThumbnailVariants: (): Promise<{
    activeSlot?: 'A' | 'B' | 'C';
    variants?: Partial<Record<'A' | 'B' | 'C', Partial<ThumbnailConfig>>>;
  }> => ipcRenderer.invoke('settings:load-thumbnail-variants'),
  saveThumbnailVariants: (payload: {
    activeSlot: 'A' | 'B' | 'C';
    variants: Partial<Record<'A' | 'B' | 'C', Partial<ThumbnailConfig>>>;
  }): Promise<{ success: boolean }> =>
    ipcRenderer.invoke('settings:save-thumbnail-variants', payload),
  loadChannelSeoProfile: (): Promise<Partial<ChannelSeoProfile>> =>
    ipcRenderer.invoke('settings:load-channel-seo-profile'),
  saveChannelSeoProfile: (profile: Partial<ChannelSeoProfile>): Promise<{ success: boolean }> =>
    ipcRenderer.invoke('settings:save-channel-seo-profile', profile),
  loadSeoOptions: (): Promise<Partial<YouTubeDescriptionOptions>> =>
    ipcRenderer.invoke('settings:load-seo-options'),
  saveSeoOptions: (options: Partial<YouTubeDescriptionOptions>): Promise<{ success: boolean }> =>
    ipcRenderer.invoke('settings:save-seo-options', options),
  loadSavedThumbnailTemplates: (): Promise<SavedThumbnailTemplate[]> =>
    ipcRenderer.invoke('settings:load-thumbnail-templates'),
  saveSavedThumbnailTemplates: (templates: SavedThumbnailTemplate[]): Promise<{ success: boolean }> =>
    ipcRenderer.invoke('settings:save-thumbnail-templates', templates),
  loadSavedCustomReciters: (): Promise<SavedCustomReciter[]> =>
    ipcRenderer.invoke('settings:load-custom-reciters'),
  saveSavedCustomReciters: (reciters: SavedCustomReciter[]): Promise<{ success: boolean }> =>
    ipcRenderer.invoke('settings:save-custom-reciters', reciters),
};

contextBridge.exposeInMainWorld('electronAPI', api);

const portArg = process.argv.find((arg) => arg.startsWith('--media-server-port='));
const mediaServerPort = portArg ? parseInt(portArg.split('=')[1], 10) : 0;
contextBridge.exposeInMainWorld('__MEDIA_SERVER_PORT__', mediaServerPort);

export type ElectronAPI = typeof api;
