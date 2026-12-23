import { ipcMain, dialog, BrowserWindow, shell, clipboard, nativeImage } from 'electron';
import path from 'path';
import fs from 'fs';
import { quranDbService } from './services/quran-db';
import { translationService } from './services/translation-service';
import { recitationService } from './services/recitation-service';
import { remotionRunner } from './services/remotion-runner';
import { settingsService } from './services/settings-service';
import { renderSessionManager } from './services/render-session-manager';
import { hwAccelService } from './services/hw-accel-service';
import { ScriptType, VideoTemplateConfig, AyahSequenceData, SavedCustomReciter } from '../shared/types';
import { ThumbnailConfig, SavedThumbnailTemplate } from '../shared/thumbnail-types';
import { ChannelSeoProfile, YouTubeDescriptionOptions } from '../shared/youtube-seo-generator';

export function registerIpcHandlers(mainWindow: BrowserWindow): void {
  // 1. Scripture lookups
  ipcMain.handle('quran:get-ayah-words', async (_, script: ScriptType, surah: number, ayah: number) => {
    return quranDbService.getAyahWords(script, surah, ayah);
  });

  ipcMain.handle('quran:get-ayah-range-words', async (_, script: ScriptType, surah: number, fromAyah: number, toAyah: number) => {
    return quranDbService.getAyahRangeWords(script, surah, fromAyah, toAyah);
  });

  // 2. Translations
  ipcMain.handle('translation:get-languages', async () => {
    return translationService.getAvailableLanguages();
  });

  ipcMain.handle('translation:get-translators', async (_, language: string) => {
    return translationService.getTranslatorsForLanguage(language);
  });

  ipcMain.handle('translation:get-verse', async (_, language: string, translatorFile: string, surah: number, ayah: number) => {
    return translationService.getVerseTranslation(language, translatorFile, surah, ayah);
  });

  ipcMain.handle('translation:get-range', async (_, language: string, translatorFile: string, surah: number, fromAyah: number, toAyah: number) => {
    return translationService.getVerseRangeTranslations(language, translatorFile, surah, fromAyah, toAyah);
  });

  // Sync initial configured local recitation library path from saved settings
  try {
    const saved = settingsService.loadSettings();
    recitationService.setConfiguredLibraryRoot(saved.localLibraryRoot);
  } catch {}

  // 3. Recitations
  ipcMain.handle('recitation:get-reciters', async (_, overrideRoot?: string | null) => {
    return recitationService.getReciters(overrideRoot);
  });

  ipcMain.handle('recitation:get-library-status', async (_, overrideRoot?: string | null) => {
    return recitationService.getLocalLibraryStatus(overrideRoot);
  });

  ipcMain.handle(
    'recitation:get-local-surah-bundle',
    async (_, reciterIndex: number, surah: number, overrideRoot?: string | null) => {
      return recitationService.getLocalSurahBundle(reciterIndex, surah, overrideRoot);
    }
  );

  ipcMain.handle('recitation:get-ayah-audio', async (_, reciterIndex: number, surah: number, ayah: number) => {
    return recitationService.getAyahAudioData(reciterIndex, surah, ayah);
  });

  ipcMain.handle('recitation:get-taawwudh-audio', async (_, reciterIndex: number) => {
    return recitationService.getTaawwudhAudioData(reciterIndex);
  });

  ipcMain.handle('recitation:get-ayah-range-audio', async (_, reciterIndex: number, surah: number, fromAyah: number, toAyah: number) => {
    return recitationService.getAyahRangeAudioData(reciterIndex, surah, fromAyah, toAyah);
  });

  // 4. File dialogs
  const resolveDefaultMediaDir = (type: string): string | undefined => {
    let defaultDir = settingsService.getLastDirectory(type);
    if (!defaultDir && (type === 'video' || type === 'image' || type === 'media')) {
      defaultDir =
        settingsService.getLastDirectory('media') ||
        settingsService.getLastDirectory('video') ||
        settingsService.getLastDirectory('image');
    }
    return defaultDir || undefined;
  };

  const rememberMediaDir = (type: string, filePath: string) => {
    if (!filePath) return;
    const dir = path.dirname(filePath);
    if (dir && fs.existsSync(dir)) {
      settingsService.setLastDirectory(type, dir);
      if (type === 'video' || type === 'image' || type === 'media') {
        settingsService.setLastDirectory('media', dir);
      }
    }
  };

  ipcMain.handle('dialog:select-media-file', async (_, type: 'video' | 'audio' | 'image') => {
    const filters = {
      video: [
        { name: 'Video Files', extensions: ['mp4', 'webm', 'mov', 'mkv', 'm4v'] },
        { name: 'All Files', extensions: ['*'] },
      ],
      audio: [
        { name: 'Audio Files', extensions: ['mp3', 'wav', 'ogg', 'm4a', 'aac', 'flac'] },
        { name: 'All Files', extensions: ['*'] },
      ],
      image: [
        { name: 'Image Files', extensions: ['png', 'jpg', 'jpeg', 'webp', 'svg', 'gif', 'bmp'] },
        { name: 'All Files', extensions: ['*'] },
      ],
    }[type];

    const defaultPath = resolveDefaultMediaDir(type);

    const result = await dialog.showOpenDialog(mainWindow, {
      title: `Select ${type.toUpperCase()} File`,
      properties: ['openFile'],
      filters,
      defaultPath,
    });

    if (result.canceled || result.filePaths.length === 0) {
      return null;
    }
    const chosen = result.filePaths[0];
    rememberMediaDir(type, chosen);
    return chosen;
  });

  ipcMain.handle(
    'dialog:select-media-files',
    async (_, type: 'video' | 'audio' | 'image' | 'media') => {
      const filters = {
        video: [
          { name: 'Video Files', extensions: ['mp4', 'webm', 'mov', 'mkv', 'm4v'] },
          { name: 'All Files', extensions: ['*'] },
        ],
        audio: [
          { name: 'Audio Files', extensions: ['mp3', 'wav', 'ogg', 'm4a', 'aac', 'flac'] },
          { name: 'All Files', extensions: ['*'] },
        ],
        image: [
          { name: 'Image Files', extensions: ['png', 'jpg', 'jpeg', 'webp', 'svg', 'gif', 'bmp'] },
          { name: 'All Files', extensions: ['*'] },
        ],
        media: [
          {
            name: 'Media Files (Videos & Images)',
            extensions: ['mp4', 'webm', 'mov', 'mkv', 'png', 'jpg', 'jpeg', 'webp', 'svg', 'gif'],
          },
          { name: 'All Files', extensions: ['*'] },
        ],
      }[type];

      const defaultPath = resolveDefaultMediaDir(type);

      const result = await dialog.showOpenDialog(mainWindow, {
        title: `Select ${type.toUpperCase()} Files (Multiple Allowed)`,
        properties: ['openFile', 'multiSelections'],
        filters,
        defaultPath,
      });

      if (result.canceled || !result.filePaths || result.filePaths.length === 0) {
        return [];
      }
      rememberMediaDir(type, result.filePaths[0]);
      return result.filePaths;
    }
  );

  ipcMain.handle('dialog:select-json-file', async () => {
    const defaultPath = settingsService.getLastDirectory('json') || undefined;

    const result = await dialog.showOpenDialog(mainWindow, {
      title: 'Select Recitation Timestamp JSON File',
      properties: ['openFile'],
      filters: [
        { name: 'JSON Timestamp Files', extensions: ['json'] },
        { name: 'All Files', extensions: ['*'] },
      ],
      defaultPath,
    });

    if (result.canceled || !result.filePaths || result.filePaths.length === 0) {
      return null;
    }

    const chosen = result.filePaths[0];
    const dir = path.dirname(chosen);
    if (dir && fs.existsSync(dir)) {
      settingsService.setLastDirectory('json', dir);
    }

    const content = await fs.promises.readFile(chosen, 'utf-8');
    return {
      filePath: chosen,
      fileName: path.basename(chosen),
      content,
    };
  });

  ipcMain.handle('dialog:select-save-path', async (_, defaultFileName: string) => {
    const lastExportDir = settingsService.getLastDirectory('export');
    let defaultPath = defaultFileName || 'Quran_Video_Export.mp4';
    if (lastExportDir && fs.existsSync(lastExportDir)) {
      defaultPath = path.join(lastExportDir, path.basename(defaultPath));
    }

    const result = await dialog.showSaveDialog(mainWindow, {
      title: 'Save Video Export',
      defaultPath,
      filters: [{ name: 'MP4 Video', extensions: ['mp4'] }],
    });

    if (result.canceled || !result.filePath) {
      return null;
    }
    const chosenDir = path.dirname(result.filePath);
    if (chosenDir && fs.existsSync(chosenDir)) {
      settingsService.setLastDirectory('export', chosenDir);
    }
    return result.filePath;
  });

  ipcMain.handle('dialog:save-project', async (_, projectJson: string, defaultFileName: string) => {
    try {
      const lastProjectDir = settingsService.getLastDirectory('export');
      let defaultPath = defaultFileName || 'Quran_Project.qvc';
      if (lastProjectDir && fs.existsSync(lastProjectDir)) {
        defaultPath = path.join(lastProjectDir, path.basename(defaultPath));
      }

      const result = await dialog.showSaveDialog(mainWindow, {
        title: 'Save Studio Project (.qvc)',
        defaultPath,
        filters: [
          { name: 'Quran Video Creator Project', extensions: ['qvc'] },
          { name: 'JSON File', extensions: ['json'] },
        ],
      });

      if (result.canceled || !result.filePath) return null;
      await fs.promises.writeFile(result.filePath, projectJson, 'utf-8');
      const dir = path.dirname(result.filePath);
      if (dir && fs.existsSync(dir)) {
        settingsService.setLastDirectory('export', dir);
      }
      return result.filePath;
    } catch (err) {
      console.error('Failed to save project file:', err);
      return null;
    }
  });

  ipcMain.handle('dialog:open-project', async () => {
    try {
      const defaultPath = settingsService.getLastDirectory('export') || undefined;
      const result = await dialog.showOpenDialog(mainWindow, {
        title: 'Open Studio Project (.qvc)',
        properties: ['openFile'],
        filters: [
          { name: 'Quran Video Creator Project', extensions: ['qvc', 'json'] },
          { name: 'All Files', extensions: ['*'] },
        ],
        defaultPath,
      });

      if (result.canceled || !result.filePaths || result.filePaths.length === 0) {
        return null;
      }

      const chosen = result.filePaths[0];
      const dir = path.dirname(chosen);
      if (dir && fs.existsSync(dir)) {
        settingsService.setLastDirectory('export', dir);
      }

      const content = await fs.promises.readFile(chosen, 'utf-8');
      return {
        filePath: chosen,
        fileName: path.basename(chosen),
        data: JSON.parse(content),
      };
    } catch (err) {
      console.error('Failed to open project file:', err);
      return null;
    }
  });

  ipcMain.handle('thumbnail:save-image', async (_, dataUrl: string, defaultFileName: string) => {
    if (
      typeof dataUrl !== 'string' ||
      !/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/.test(dataUrl)
    ) {
      throw new Error('Thumbnail image data is empty or corrupted (canvas export failed).');
    }

    const lastExportDir = settingsService.getLastDirectory('export');
    let defaultPath = defaultFileName || 'Quran_Thumbnail.png';
    if (lastExportDir && fs.existsSync(lastExportDir)) {
      defaultPath = path.join(lastExportDir, path.basename(defaultPath));
    }

    const isJpg = defaultFileName.toLowerCase().endsWith('.jpg') || defaultFileName.toLowerCase().endsWith('.jpeg');
    const filters = isJpg
      ? [{ name: 'JPEG Image', extensions: ['jpg', 'jpeg'] }]
      : [{ name: 'PNG Image', extensions: ['png'] }];

    const result = await dialog.showSaveDialog(mainWindow, {
      title: 'Save YouTube Thumbnail',
      defaultPath,
      filters,
    });

    if (result.canceled || !result.filePath) {
      return null;
    }

    const base64Data = dataUrl.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '');
    const buffer = Buffer.from(base64Data, 'base64');
    if (buffer.length < 64) {
      throw new Error('Generated thumbnail image buffer is empty.');
    }
    await fs.promises.writeFile(result.filePath, buffer);

    const chosenDir = path.dirname(result.filePath);
    if (chosenDir && fs.existsSync(chosenDir)) {
      settingsService.setLastDirectory('export', chosenDir);
    }

    return result.filePath;
  });

  ipcMain.handle('clipboard:write-image', async (_, dataUrl: string) => {
    try {
      if (
        typeof dataUrl !== 'string' ||
        !/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/.test(dataUrl)
      ) {
        return { success: false, error: 'Image data is empty or invalid.' };
      }
      const img = nativeImage.createFromDataURL(dataUrl);
      if (img.isEmpty()) {
        return { success: false, error: 'Could not decode rendered thumbnail image.' };
      }
      clipboard.writeImage(img);
      return { success: true };
    } catch (err: any) {
      console.error('Failed to copy thumbnail image to clipboard:', err);
      return { success: false, error: err?.message || 'Clipboard write failed' };
    }
  });

  ipcMain.handle('file:show-in-folder', async (_, filePath: string) => {
    if (filePath) {
      shell.showItemInFolder(filePath);
    }
  });

  ipcMain.handle('file:exists', async (_, filePath: string) => {
    try {
      if (!filePath) return false;
      return fs.existsSync(filePath);
    } catch {
      return false;
    }
  });

  ipcMain.handle('file:read-text', async (_, filePath: string) => {
    try {
      if (!filePath || !fs.existsSync(filePath)) return null;
      return await fs.promises.readFile(filePath, 'utf-8');
    } catch (err) {
      console.warn(`Failed to read file text for ${filePath}:`, err);
      return null;
    }
  });

  ipcMain.handle(
    'file:save-text',
    async (
      _,
      content: string,
      defaultFileName: string,
      filters?: Array<{ name: string; extensions: string[] }>
    ) => {
      try {
        const lastExportDir = settingsService.getLastDirectory('export');
        let defaultPath = defaultFileName || 'export.txt';
        if (lastExportDir && fs.existsSync(lastExportDir)) {
          defaultPath = path.join(lastExportDir, path.basename(defaultPath));
        }

        const result = await dialog.showSaveDialog(mainWindow, {
          title: 'Save File',
          defaultPath,
          filters: filters && filters.length > 0 ? filters : [{ name: 'Text Files', extensions: ['txt'] }],
        });

        if (result.canceled || !result.filePath) {
          return null;
        }

        await fs.promises.writeFile(result.filePath, content, 'utf-8');
        const chosenDir = path.dirname(result.filePath);
        if (chosenDir && fs.existsSync(chosenDir)) {
          settingsService.setLastDirectory('export', chosenDir);
        }
        return result.filePath;
      } catch (err) {
        console.error('Failed to save text file:', err);
        return null;
      }
    }
  );

  ipcMain.handle(
    'seo:export-bundle',
    async (
      _,
      bundleFolderName: string,
      files: Array<{ fileName: string; content: string; encoding?: 'utf8' | 'dataUrl' }>
    ) => {
      const lastExportDir = settingsService.getLastDirectory('export');
      const result = await dialog.showOpenDialog(mainWindow, {
        title: 'Choose Folder for YouTube Publish Bundle',
        defaultPath: lastExportDir && fs.existsSync(lastExportDir) ? lastExportDir : undefined,
        properties: ['openDirectory', 'createDirectory'],
      });

      if (result.canceled || !result.filePaths || result.filePaths.length === 0) {
        return null;
      }

      const parentDir = result.filePaths[0];
      const safeFolderName = (bundleFolderName || 'YouTube_SEO_Bundle')
        .replace(/[<>:"/\\|?*\x00-\x1f]/g, '_')
        .trim() || 'YouTube_SEO_Bundle';
      const targetFolder = path.join(parentDir, safeFolderName);
      await fs.promises.mkdir(targetFolder, { recursive: true });

      const filesWritten: string[] = [];
      for (const f of files || []) {
        const safeName = path.basename(f.fileName || '').trim();
        if (!safeName) continue;
        const destPath = path.join(targetFolder, safeName);
        if (f.encoding === 'dataUrl') {
          if (
            typeof f.content !== 'string' ||
            !/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/.test(f.content)
          ) {
            throw new Error(`Invalid image data for bundle file "${safeName}".`);
          }
          const base64Data = f.content.replace(/^data:[^;]+;base64,/, '');
          const buffer = Buffer.from(base64Data, 'base64');
          if (buffer.length < 64) {
            throw new Error(`Empty image buffer for bundle file "${safeName}".`);
          }
          await fs.promises.writeFile(destPath, buffer);
        } else {
          await fs.promises.writeFile(destPath, f.content ?? '', 'utf-8');
        }
        filesWritten.push(destPath);
      }

      settingsService.setLastDirectory('export', parentDir);
      return { folderPath: targetFolder, filesWritten };
    }
  );

  ipcMain.handle('media:probe-duration', async (_, filePath: string) => {
    try {
      const { Input, FilePathSource, ALL_FORMATS } = require('mediabunny');
      const input = new Input({
        formats: ALL_FORMATS,
        source: new FilePathSource(filePath),
      });
      const duration = await input.computeDuration();
      return typeof duration === 'number' && !isNaN(duration) ? duration : 0;
    } catch (err) {
      console.error('Failed to probe media duration:', err);
      return 0;
    }
  });

  ipcMain.handle('audio:waveform-envelope', async (_, filePath: string) => {
    return recitationService.getWaveformEnvelope(filePath);
  });

  // 5. Video Rendering
  ipcMain.handle('render:get-hardware-info', async () => {
    return hwAccelService.detectHardwareEncoder();
  });

  ipcMain.handle(
    'render:check-session',
    async (
      _,
      config: VideoTemplateConfig,
      totalDurationInFrames: number,
      outputPath: string
    ) => {
      return renderSessionManager.checkExistingSession(config, totalDurationInFrames, outputPath);
    }
  );

  ipcMain.handle(
    'render:discard-session',
    async (
      _,
      config: VideoTemplateConfig,
      totalDurationInFrames: number,
      outputPath: string
    ) => {
      const discarded = renderSessionManager.discardSession(config, totalDurationInFrames, outputPath);
      return { success: discarded };
    }
  );

  ipcMain.handle(
    'render:start',
    async (
      _,
      config: VideoTemplateConfig,
      ayahs: AyahSequenceData[],
      totalDurationInFrames: number,
      outputPath: string,
      options?: { forceFresh?: boolean }
    ) => {
      const jobId = `job_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      // Run rendering asynchronously so IPC returns immediately with jobId
      remotionRunner
        .renderVideo(jobId, config, ayahs, totalDurationInFrames, outputPath, mainWindow, options)
        .catch((err) => {
          console.error('Render error:', err);
        });

      return { jobId };
    }
  );

  ipcMain.handle('render:cancel', async (_, jobId: string) => {
    remotionRunner.cancelRender(jobId);
  });

  // 5. Settings Persistence
  ipcMain.handle('settings:load', async () => {
    return settingsService.loadSettings();
  });

  ipcMain.handle('settings:save', async (_, settings: Partial<VideoTemplateConfig>) => {
    if ('localLibraryRoot' in settings) {
      recitationService.setConfiguredLibraryRoot(settings.localLibraryRoot);
    }
    settingsService.saveSettings(settings);
    return { success: true };
  });

  ipcMain.handle('dialog:select-library-dir', async () => {
    const currentStatus = recitationService.getLocalLibraryStatus();
    const defaultPath = currentStatus.rootPath || undefined;
    const result = await dialog.showOpenDialog(mainWindow, {
      title: 'Select Recitation Library Folder (contains timestamps & audio_compressed)',
      properties: ['openDirectory'],
      defaultPath,
    });
    if (result.canceled || !result.filePaths || result.filePaths.length === 0) {
      return null;
    }
    const chosen = result.filePaths[0];
    const validRoot = recitationService.normalizeLibraryRootCandidate(chosen);
    if (!validRoot) {
      return {
        rootPath: null,
        configuredRootPath: chosen,
        availableSlugs: [],
        surahCountsBySlug: {},
        totalAvailableReciters: 0,
      };
    }
    recitationService.setConfiguredLibraryRoot(validRoot);
    return recitationService.getLocalLibraryStatus(validRoot);
  });

  ipcMain.handle('settings:reset', async () => {
    settingsService.resetSettings();
    return { success: true };
  });

  ipcMain.handle('settings:get-custom-timestamp', async () => {
    return settingsService.getCustomTimestampContent();
  });

  ipcMain.handle('settings:save-custom-timestamp', async (_, content: string | null) => {
    settingsService.setCustomTimestampContent(content);
    return { success: true };
  });

  ipcMain.handle('settings:load-thumbnail', async () => {
    return settingsService.loadThumbnailSettings();
  });

  ipcMain.handle('settings:save-thumbnail', async (_, settings: Partial<ThumbnailConfig>) => {
    settingsService.saveThumbnailSettings(settings);
    return { success: true };
  });

  ipcMain.handle('settings:load-thumbnail-variants', async () => {
    return settingsService.loadThumbnailVariants();
  });

  ipcMain.handle(
    'settings:save-thumbnail-variants',
    async (
      _,
      payload: {
        activeSlot: 'A' | 'B' | 'C';
        variants: Partial<Record<'A' | 'B' | 'C', Partial<ThumbnailConfig>>>;
      }
    ) => {
      settingsService.saveThumbnailVariants(payload);
      return { success: true };
    }
  );

  ipcMain.handle('settings:load-channel-seo-profile', async () => {
    return settingsService.loadChannelSeoProfile();
  });

  ipcMain.handle('settings:save-channel-seo-profile', async (_, profile: Partial<ChannelSeoProfile>) => {
    settingsService.saveChannelSeoProfile(profile);
    return { success: true };
  });

  ipcMain.handle('settings:load-seo-options', async () => {
    return settingsService.loadSeoOptions();
  });

  ipcMain.handle('settings:save-seo-options', async (_, options: Partial<YouTubeDescriptionOptions>) => {
    settingsService.saveSeoOptions(options);
    return { success: true };
  });

  ipcMain.handle('settings:load-thumbnail-templates', async () => {
    return settingsService.loadSavedThumbnailTemplates();
  });

  ipcMain.handle('settings:save-thumbnail-templates', async (_, templates: SavedThumbnailTemplate[]) => {
    settingsService.saveSavedThumbnailTemplates(templates);
    return { success: true };
  });

  ipcMain.handle('settings:load-custom-reciters', async () => {
    return settingsService.loadSavedCustomReciters();
  });

  ipcMain.handle('settings:save-custom-reciters', async (_, reciters: SavedCustomReciter[]) => {
    settingsService.saveSavedCustomReciters(reciters);
    return { success: true };
  });
}
