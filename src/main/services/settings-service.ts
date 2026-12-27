import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import { app } from 'electron';
import { VideoTemplateConfig, SavedCustomReciter } from '../../shared/types';
import { ThumbnailConfig, SavedThumbnailTemplate } from '../../shared/thumbnail-types';
import { ChannelSeoProfile, YouTubeDescriptionOptions } from '../../shared/youtube-seo-generator';

export const PERSISTABLE_CONFIG_KEYS: Array<keyof VideoTemplateConfig> = [
  // Scripture Selection & Preferences
  'surahNumber',
  'fromAyah',
  'toAyah',
  'includeTaawwudh',
  'taawwudhAudioSource',
  'taawwudhReciterIndex',
  'taawwudhCustomAudioPath',
  'taawwudhCustomAudioDurationSeconds',
  'taawwudhCustomAudioFileName',
  'taawwudhEmbeddedDurationSeconds',
  'includeBismillah',
  'bismillahAudioSource',
  'bismillahReciterIndex',
  'bismillahCustomAudioPath',
  'bismillahCustomAudioDurationSeconds',
  'bismillahCustomAudioFileName',
  'bismillahEmbeddedDurationSeconds',
  'preambleAnimationStyle',
  'preambleThemeColor',
  'preambleShowTranslation',
  'preambleShowKaraoke',
  'recitationMode',
  'salatSegments',
  'islamicPracticeId',
  'showPracticeBadgeInTitleCard',

  // Scripture Typography & Styling
  'script',
  'selectedQuranFont',
  'arabicFontSize',
  'arabicLineHeight',
  'arabicTextColor',
  'arabicActiveColor',
  'arabicActiveGlow',
  'arabicHighlightStyle',
  'arabicActiveScale',
  'arabicHighlightTransitionMs',
  'arabicPauseBridgeMs',
  'arabicShadowStrength',
  'arabicTextScrim',
  'arabicSurfaceEffect',
  'arabicPlateStyle',
  'ayahEndMarkerStyle',
  'enableRecitedWordTrail',
  'mushafFrameStyle',
  'ayahFontOverrides',
  'autoAdjustFontSizeByLength',
  'textScaleMultiplier',
  'enableAyahChunking',
  'maxWordsPerChunk',
  'chunkTransition',
  'splitTranslationsWithChunks',
  'translationChunkMode',

  // Subtitles
  'showPrimaryTranslation',
  'primaryTranslationLang',
  'primaryTranslationFile',
  'primaryFontSize',
  'primaryTextColor',
  'showSecondaryTranslation',
  'secondaryTranslationLang',
  'secondaryTranslationFile',
  'secondaryFontSize',
  'secondaryTextColor',

  // Layout, Reordering, Alignment & Container
  'scriptLayoutOrder',
  'showTranslationContainer',
  'subtitleTextEffect',
  'textAlignment',
  'verticalAlignment',
  'verticalCustomOffset',
  'contentWidthPercent',
  'showSurahHeader',
  'headerLanguage',
  'showSalatInterstitialCards',
  'hiddenSalatSegmentCards',

  // Scripture & Subtitle In/Out Motion Animations
  'animationIn',
  'animationOut',
  'animationDurationFrames',
  'staggerSubtitles',

  // Layout & Background
  'aspectRatio',
  'backgroundType',
  'backgroundPath',
  'backgroundClips',
  'defaultTransition',
  'overlayOpacity',
  'vignetteIntensity',
  'kenBurnsEffect',
  'kenBurnsMotion',
  'kenBurnsIntensity',
  'ambientEffect',
  'ambientEffectIntensity',
  'ambientEffectSpeed',
  'ambientEffectColor',
  'bgBreathPulse',
  'readingProgressBar',
  'backgroundColorGrade',
  'backgroundBlur',
  'backgroundFilmGrain',
  'backgroundGradientScrim',
  'enableLetterbox',
  'geometricWatermarkOpacity',
  'recitationVideoPath',
  'useRecitationVideoAsBackground',
  'useRecitationVideoAudio',
  'recitationVideoDurationSeconds',
  'recitationVideoFileName',

  // Audio & Waveform
  'reciterIndex',
  'customReciterEnabled',
  'customReciterName',
  'customReciterStyle',
  'customReciterNameBn',
  'customReciterNameAr',
  'customReciterImagePath',
  'recitationSpeed',
  'recitationSourceMode',
  'localLibraryRoot',
  'recitationAudioMode',
  'audioLoudnessNorm',
  'audioVoiceWarmth',
  'audioReverbPreset',
  'audioFadeOutSeconds',
  'customAudioPath',
  'customAudioDurationSeconds',
  'customAudioFileName',
  'customTimestampPath',
  'hasCustomTimestamp',
  'showWaveform',
  'waveformType',
  'waveformColor',
  'waveformColorSecondary',
  'waveformHeight',
  'waveformWidth',
  'waveformAmplitude',
  'waveformPositionY',
  'waveformGlow',
  'waveformGlowIntensity',
  'waveformFillArea',
  'waveformBarWidth',
  'waveformSampleCount',
  'waveformCircularRadius',
  'waveformOpacity',

  // Branding
  'showBranding',
  'logoPath',
  'channelHandle',
  'brandingPosition',
  'brandingScale',

  // Channel Intro Video Bumper
  'enableIntroVideo',
  'introMode',
  'introPreset',
  'introTitle',
  'introSubtitle',
  'introCustomLogo',
  'introThemeColor',
  'introVideoPath',
  'introVideoDurationSeconds',
  'skipIntroForShorts',
  'introMuted',
  'introTransition',

  // Surah Title & Reciter Info Transition Screen
  'enableSurahTitleCard',
  'titleCardDurationSeconds',
  'titleCardPreset',
  'titleCardThemeColor',
  'titleCardScale',
  'titleCardWidthPercent',
  'showReciterInTitleCard',
  'showStyleInTitleCard',
  'showVerseRangeInTitleCard',
  'showTranslationInTitleCard',
  'titleCardTransition',
  'skipTitleCardForShorts',

  // Channel Ending / Outro Video Bumper
  'enableOutroVideo',
  'outroMode',
  'outroPreset',
  'outroTitle',
  'outroSubtitle',
  'outroCustomLogo',
  'outroThemeColor',
  'outroVideoPath',
  'outroVideoDurationSeconds',
  'skipOutroForShorts',
  'outroMuted',
  'outroTransition',

  // Video Output
  'fps',
  'resolution',
  'exportQuality',
  'exportPerformanceMode',
  'useGpuRasterization',
  'useHardwareEncoder',
  'customExportFileName',
];

export class SettingsService {
  private db: Database.Database | null = null;

  private getDatabasePath(): string {
    const userDataPath = app ? app.getPath('userData') : process.cwd();
    if (!fs.existsSync(userDataPath)) {
      try {
        fs.mkdirSync(userDataPath, { recursive: true });
      } catch (err) {
        console.error('Failed to create userData directory:', err);
      }
    }
    return path.join(userDataPath, 'user-settings.db');
  }

  private getDb(): Database.Database {
    if (!this.db) {
      const dbPath = this.getDatabasePath();
      this.db = new Database(dbPath);
      this.db.pragma('journal_mode = WAL');
      this.initSchema();
    }
    return this.db;
  }

  private initSchema(): void {
    if (!this.db) return;
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL,
        updated_at INTEGER NOT NULL
      );
    `);
  }

  public loadSettings(): Partial<VideoTemplateConfig> {
    try {
      const db = this.getDb();
      const rows = db.prepare('SELECT key, value FROM settings').all() as Array<{
        key: string;
        value: string;
      }>;

      const result: Partial<VideoTemplateConfig> = {};
      const persistableSet = new Set<string>(PERSISTABLE_CONFIG_KEYS);

      for (const row of rows) {
        if (!persistableSet.has(row.key)) continue;
        try {
          (result as any)[row.key] = JSON.parse(row.value);
        } catch (parseErr) {
          console.warn(`Failed to parse setting value for key: ${row.key}`, parseErr);
        }
      }
      return result;
    } catch (err) {
      console.error('Failed to load settings from database:', err);
      return {};
    }
  }

  public saveSettings(settings: Partial<VideoTemplateConfig>): void {
    if (!settings || typeof settings !== 'object') return;

    try {
      const db = this.getDb();
      const now = Date.now();
      const upsertStmt = db.prepare(`
        INSERT OR REPLACE INTO settings (key, value, updated_at)
        VALUES (?, ?, ?)
      `);
      const deleteStmt = db.prepare(`
        DELETE FROM settings WHERE key = ?
      `);

      const saveTx = db.transaction((entries: Array<{ key: string; value: any }>) => {
        for (const entry of entries) {
          if (entry.value === undefined || entry.value === null) {
            deleteStmt.run(entry.key);
          } else {
            upsertStmt.run(entry.key, JSON.stringify(entry.value), now);
          }
        }
      });

      const entries: Array<{ key: string; value: any }> = [];
      for (const key of PERSISTABLE_CONFIG_KEYS) {
        if (key in settings) {
          entries.push({ key, value: settings[key] });
        }
      }

      if (entries.length > 0) {
        saveTx(entries);
      }
    } catch (err) {
      console.error('Failed to save settings to database:', err);
    }
  }

  public resetSettings(): void {
    try {
      const db = this.getDb();
      const placeholders = PERSISTABLE_CONFIG_KEYS.map(() => '?').join(',');
      db.prepare(`DELETE FROM settings WHERE key IN (${placeholders})`).run(...PERSISTABLE_CONFIG_KEYS);
      db.prepare(`DELETE FROM settings WHERE key IN ('__active_custom_timestamp_content', '__thumbnail_config', '__thumbnail_variants', '__seo_options')`).run();
    } catch (err) {
      console.error('Failed to reset settings in database:', err);
    }
  }

  public getCustomTimestampContent(): string | null {
    try {
      const db = this.getDb();
      const row = db.prepare("SELECT value FROM settings WHERE key = '__active_custom_timestamp_content'").get() as
        | { value: string }
        | undefined;
      return row ? JSON.parse(row.value) : null;
    } catch (err) {
      console.warn('Failed to load active custom timestamp content:', err);
      return null;
    }
  }

  public setCustomTimestampContent(content: string | null): void {
    try {
      const db = this.getDb();
      const now = Date.now();
      if (!content) {
        db.prepare("DELETE FROM settings WHERE key = '__active_custom_timestamp_content'").run();
      } else {
        db.prepare(`
          INSERT OR REPLACE INTO settings (key, value, updated_at)
          VALUES ('__active_custom_timestamp_content', ?, ?)
        `).run(JSON.stringify(content), now);
      }
    } catch (err) {
      console.error('Failed to save active custom timestamp content:', err);
    }
  }

  public loadThumbnailSettings(): Partial<ThumbnailConfig> {
    try {
      const db = this.getDb();
      const row = db.prepare("SELECT value FROM settings WHERE key = '__thumbnail_config'").get() as
        | { value: string }
        | undefined;
      return row ? JSON.parse(row.value) : {};
    } catch (err) {
      console.warn('Failed to load thumbnail settings:', err);
      return {};
    }
  }

  public saveThumbnailSettings(settings: Partial<ThumbnailConfig>): void {
    if (!settings || typeof settings !== 'object') return;
    try {
      const db = this.getDb();
      const now = Date.now();
      db.prepare(`
        INSERT OR REPLACE INTO settings (key, value, updated_at)
        VALUES ('__thumbnail_config', ?, ?)
      `).run(JSON.stringify(settings), now);
    } catch (err) {
      console.error('Failed to save thumbnail settings:', err);
    }
  }

  public loadThumbnailVariants(): {
    activeSlot?: 'A' | 'B' | 'C';
    variants?: Partial<Record<'A' | 'B' | 'C', Partial<ThumbnailConfig>>>;
  } {
    try {
      const db = this.getDb();
      const row = db.prepare("SELECT value FROM settings WHERE key = '__thumbnail_variants'").get() as
        | { value: string }
        | undefined;
      return row ? JSON.parse(row.value) : {};
    } catch (err) {
      console.warn('Failed to load thumbnail variants:', err);
      return {};
    }
  }

  public saveThumbnailVariants(payload: {
    activeSlot: 'A' | 'B' | 'C';
    variants: Partial<Record<'A' | 'B' | 'C', Partial<ThumbnailConfig>>>;
  }): void {
    if (!payload || typeof payload !== 'object') return;
    try {
      const db = this.getDb();
      const now = Date.now();
      db.prepare(`
        INSERT OR REPLACE INTO settings (key, value, updated_at)
        VALUES ('__thumbnail_variants', ?, ?)
      `).run(JSON.stringify(payload), now);
    } catch (err) {
      console.error('Failed to save thumbnail variants:', err);
    }
  }

  public loadChannelSeoProfile(): Partial<ChannelSeoProfile> {
    try {
      const db = this.getDb();
      const row = db.prepare("SELECT value FROM settings WHERE key = '__channel_seo_profile'").get() as
        | { value: string }
        | undefined;
      return row ? JSON.parse(row.value) : {};
    } catch (err) {
      console.warn('Failed to load channel SEO profile:', err);
      return {};
    }
  }

  public saveChannelSeoProfile(profile: Partial<ChannelSeoProfile>): void {
    if (!profile || typeof profile !== 'object') return;
    try {
      const db = this.getDb();
      const now = Date.now();
      db.prepare(`
        INSERT OR REPLACE INTO settings (key, value, updated_at)
        VALUES ('__channel_seo_profile', ?, ?)
      `).run(JSON.stringify(profile), now);
    } catch (err) {
      console.error('Failed to save channel SEO profile:', err);
    }
  }

  public loadSeoOptions(): Partial<YouTubeDescriptionOptions> {
    try {
      const db = this.getDb();
      const row = db.prepare("SELECT value FROM settings WHERE key = '__seo_options'").get() as
        | { value: string }
        | undefined;
      return row ? JSON.parse(row.value) : {};
    } catch (err) {
      console.warn('Failed to load SEO options:', err);
      return {};
    }
  }

  public saveSeoOptions(options: Partial<YouTubeDescriptionOptions>): void {
    if (!options || typeof options !== 'object') return;
    try {
      const db = this.getDb();
      const now = Date.now();
      db.prepare(`
        INSERT OR REPLACE INTO settings (key, value, updated_at)
        VALUES ('__seo_options', ?, ?)
      `).run(JSON.stringify(options), now);
    } catch (err) {
      console.error('Failed to save SEO options:', err);
    }
  }

  public loadSavedThumbnailTemplates(): SavedThumbnailTemplate[] {
    try {
      const db = this.getDb();
      const row = db.prepare("SELECT value FROM settings WHERE key = '__saved_thumbnail_templates'").get() as
        | { value: string }
        | undefined;
      const parsed = row ? JSON.parse(row.value) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (err) {
      console.warn('Failed to load saved thumbnail templates:', err);
      return [];
    }
  }

  public saveSavedThumbnailTemplates(templates: SavedThumbnailTemplate[]): void {
    if (!Array.isArray(templates)) return;
    try {
      const db = this.getDb();
      const now = Date.now();
      db.prepare(`
        INSERT OR REPLACE INTO settings (key, value, updated_at)
        VALUES ('__saved_thumbnail_templates', ?, ?)
      `).run(JSON.stringify(templates), now);
    } catch (err) {
      console.error('Failed to save thumbnail templates:', err);
    }
  }

  public loadSavedCustomReciters(): SavedCustomReciter[] {
    try {
      const db = this.getDb();
      const row = db.prepare("SELECT value FROM settings WHERE key = '__saved_custom_reciters'").get() as
        | { value: string }
        | undefined;
      const parsed = row ? JSON.parse(row.value) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (err) {
      console.warn('Failed to load saved custom reciters:', err);
      return [];
    }
  }

  public saveSavedCustomReciters(reciters: SavedCustomReciter[]): void {
    if (!Array.isArray(reciters)) return;
    try {
      const db = this.getDb();
      const now = Date.now();
      db.prepare(`
        INSERT OR REPLACE INTO settings (key, value, updated_at)
        VALUES ('__saved_custom_reciters', ?, ?)
      `).run(JSON.stringify(reciters), now);
    } catch (err) {
      console.error('Failed to save custom reciters:', err);
    }
  }

  public getLastDirectory(category: string): string | null {
    try {
      const db = this.getDb();
      const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(`last_dir_${category}`) as
        | { value: string }
        | undefined;
      if (row && row.value) {
        const parsed = JSON.parse(row.value);
        if (typeof parsed === 'string' && fs.existsSync(parsed)) {
          return parsed;
        }
      }
    } catch (err) {
      console.error(`Failed to get last directory for ${category}:`, err);
    }
    return null;
  }

  public setLastDirectory(category: string, dirPath: string): void {
    try {
      if (!dirPath || typeof dirPath !== 'string') return;
      const db = this.getDb();
      const now = Date.now();
      db.prepare(`
        INSERT OR REPLACE INTO settings (key, value, updated_at)
        VALUES (?, ?, ?)
      `).run(`last_dir_${category}`, JSON.stringify(dirPath), now);
    } catch (err) {
      console.error(`Failed to set last directory for ${category}:`, err);
    }
  }

  public close(): void {
    if (this.db) {
      try {
        this.db.close();
      } catch (err) {
        console.error('Failed to close settings database:', err);
      }
      this.db = null;
    }
  }
}

export const settingsService = new SettingsService();
