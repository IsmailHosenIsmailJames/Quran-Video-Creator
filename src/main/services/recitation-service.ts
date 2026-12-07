import fs from 'fs';
import os from 'os';
import path from 'path';
import dns from 'dns';
import crypto from 'crypto';
import { spawn } from 'child_process';
import { app } from 'electron';
import axios from 'axios';
import seekBzip from 'seek-bzip';
import {
  ReciterInfo,
  AyahTimingManifest,
  AyahAudioData,
  WordSegment,
  AudioWaveformEnvelope,
  LocalLibraryStatus,
  LocalSurahBundle,
} from '../../shared/types';

// Enforce IPv4 lookups first to eliminate IPv6 ENETUNREACH stalls on networks lacking IPv6 routes
try {
  dns.setDefaultResultOrder('ipv4first');
} catch {}

class RecitationService {
  private recitersList: ReciterInfo[] = [];
  private manifestCache = new Map<string, AyahTimingManifest>();
  private inFlightDownloads = new Map<string, Promise<string>>();
  private pathToRemoteUrlMap = new Map<string, string>();
  private backgroundQueue: Array<{ remoteUrl: string; destPath: string }> = [];
  private queuedDestinations = new Set<string>();
  private isProcessingQueue = false;
  private missingRemoteUrls = new Set<string>();
  private configuredLibraryRoot: string | null = null;
  private libraryStatusCache: { cacheKey: string; fetchedAt: number; status: LocalLibraryStatus } | null = null;

  private async probeLocalAudioDuration(filePath: string): Promise<number | null> {
    try {
      if (!filePath || !fs.existsSync(filePath)) return null;
      const stat = fs.statSync(filePath);
      if (stat.size <= 512) return null;
      const { Input, FilePathSource, ALL_FORMATS } = require('mediabunny');
      const input = new Input({
        formats: ALL_FORMATS,
        source: new FilePathSource(filePath),
      });
      const duration = await input.computeDuration();
      return typeof duration === 'number' && !isNaN(duration) && duration > 0 ? duration : null;
    } catch {
      return null;
    }
  }

  private getRecitationsJsonPath(): string {
    const isPackaged = app ? app.isPackaged : false;
    return isPackaged
      ? path.join(process.resourcesPath, 'recitations.json')
      : path.join(process.cwd(), 'recitations.json');
  }

  private getDiskCacheDir(): string {
    const basePath = app ? app.getPath('userData') : path.join(process.cwd(), '.cache');
    const cacheDir = path.join(basePath, 'segments_cache');
    if (!fs.existsSync(cacheDir)) {
      fs.mkdirSync(cacheDir, { recursive: true });
    }
    return cacheDir;
  }

  public getAudioCacheDir(reciter?: ReciterInfo | null): string {
    const basePath = app ? app.getPath('userData') : path.join(process.cwd(), '.cache');
    const safeName = reciter
      ? (reciter.name + '_' + (reciter.style || '')).replace(/[^a-zA-Z0-9_-]/g, '_')
      : 'common';
    const cacheDir = path.join(basePath, 'audio_cache', safeName);
    if (!fs.existsSync(cacheDir)) {
      fs.mkdirSync(cacheDir, { recursive: true });
    }
    return cacheDir;
  }

  public getRemoteUrlForPath(cachedPath: string): string | undefined {
    return this.pathToRemoteUrlMap.get(cachedPath);
  }

  public registerRemoteUrlForPath(cachedPath: string, remoteUrl: string): void {
    if (cachedPath && remoteUrl) {
      this.pathToRemoteUrlMap.set(cachedPath, remoteUrl);
    }
  }

  public enqueueBackgroundDownload(remoteUrl: string, destPath: string): void {
    this.enqueueBackgroundDownloads([{ remoteUrl, destPath }]);
  }

  public enqueueBackgroundDownloads(items: Array<{ remoteUrl: string; destPath: string }>): void {
    for (const item of items) {
      if (!item.remoteUrl || !item.destPath) continue;
      try {
        if (fs.existsSync(item.destPath) && fs.statSync(item.destPath).size > 512) {
          continue;
        }
      } catch {}

      if (!this.queuedDestinations.has(item.destPath)) {
        this.queuedDestinations.add(item.destPath);
        this.backgroundQueue.push(item);
      }
    }
    this.startBackgroundQueueProcessing();
  }

  private startBackgroundQueueProcessing(): void {
    if (this.isProcessingQueue || this.backgroundQueue.length === 0) return;
    this.isProcessingQueue = true;

    // Controlled concurrency (3 parallel workers) with gentle spacing to avoid CDN rate limiting
    const CONCURRENCY = 3;
    const worker = async () => {
      while (this.backgroundQueue.length > 0) {
        const item = this.backgroundQueue.shift();
        if (!item) break;
        this.queuedDestinations.delete(item.destPath);
        try {
          await this.ensureAudioCached(item.remoteUrl, item.destPath);
        } catch (err: any) {
          console.warn(`[RecitationService] Background fetch error for ${item.destPath}:`, err?.message);
        }
        await new Promise((resolve) => setTimeout(resolve, 50));
      }
    };

    const workers = Array.from({ length: CONCURRENCY }, () => worker());
    Promise.all(workers)
      .catch((err) => console.warn('[RecitationService] Queue processing error:', err))
      .finally(() => {
        this.isProcessingQueue = false;
        if (this.backgroundQueue.length > 0) {
          this.startBackgroundQueueProcessing();
        }
      });
  }

  public setConfiguredLibraryRoot(dirPath: string | null | undefined): void {
    const normalized = dirPath && dirPath.trim() ? dirPath.trim() : null;
    if (this.configuredLibraryRoot !== normalized) {
      this.configuredLibraryRoot = normalized;
      this.libraryStatusCache = null;
    }
  }

  public normalizeLibraryRootCandidate(candidate: string | null | undefined): string | null {
    if (!candidate || typeof candidate !== 'string') return null;
    const trimmed = candidate.trim();
    if (!trimmed) return null;

    const checks = [trimmed, path.join(trimmed, 'recitation')];
    for (const dir of checks) {
      try {
        if (
          fs.existsSync(path.join(dir, 'timestamps')) &&
          (fs.existsSync(path.join(dir, 'audio_compressed', 'aac_48k')) ||
            fs.existsSync(path.join(dir, 'audio_original')))
        ) {
          return dir;
        }
      } catch {}
    }
    return null;
  }

  public getRecitationLibraryRoot(overrideRoot?: string | null): string | null {
    const candidates: Array<string | null | undefined> = [
      overrideRoot,
      this.configuredLibraryRoot,
      process.env.QURAN_RECITATION_LIBRARY_DIR,
      path.resolve(process.cwd(), '..', 'recitation_proccesor', 'recitation'),
      path.resolve(process.cwd(), '..', 'recitation_processor', 'recitation'),
      path.resolve(__dirname, '..', '..', '..', '..', 'recitation_proccesor', 'recitation'),
      path.join(os.homedir(), 'dev', 'recitation_proccesor', 'recitation'),
      app ? path.join(app.getPath('userData'), 'recitation_library') : null,
      process.resourcesPath ? path.join(process.resourcesPath, 'recitation') : null,
    ];

    for (const raw of candidates) {
      const resolved = this.normalizeLibraryRootCandidate(raw);
      if (resolved) return resolved;
    }
    return null;
  }

  public getLocalLibraryStatus(overrideRoot?: string | null): LocalLibraryStatus {
    const configured = overrideRoot ?? this.configuredLibraryRoot ?? null;
    const cacheKey = configured || '__auto__';
    if (
      this.libraryStatusCache &&
      this.libraryStatusCache.cacheKey === cacheKey &&
      Date.now() - this.libraryStatusCache.fetchedAt < 5000
    ) {
      return this.libraryStatusCache.status;
    }

    const rootPath = this.getRecitationLibraryRoot(configured);
    const surahCountsBySlug: Record<string, number> = {};
    const availableSlugs: string[] = [];

    if (rootPath) {
      const tsRoot = path.join(rootPath, 'timestamps');
      const aacRoot = path.join(rootPath, 'audio_compressed', 'aac_48k');
      const origRoot = path.join(rootPath, 'audio_original');
      try {
        const entries = fs.readdirSync(tsRoot, { withFileTypes: true });
        for (const entry of entries) {
          if (!entry.isDirectory()) continue;
          const slug = entry.name;
          const surahTsDir = path.join(tsRoot, slug, 'surahs');
          if (!fs.existsSync(surahTsDir)) continue;

          const slugAacDir = path.join(aacRoot, slug);
          const slugOrigDir = path.join(origRoot, slug);
          const hasAudioDir = fs.existsSync(slugAacDir) || fs.existsSync(slugOrigDir);
          if (!hasAudioDir) continue;

          let count = 0;
          try {
            const files = fs.readdirSync(surahTsDir);
            for (const f of files) {
              const m = /^surah_(\d{3})\.json$/.exec(f);
              if (!m) continue;
              const num = m[1];
              if (
                fs.existsSync(path.join(slugAacDir, `${num}.m4a`)) ||
                fs.existsSync(path.join(slugOrigDir, `${num}.mp3`))
              ) {
                count++;
              }
            }
          } catch {}

          if (count > 0) {
            surahCountsBySlug[slug] = count;
            availableSlugs.push(slug);
          }
        }
      } catch {}
    }

    const status: LocalLibraryStatus = {
      rootPath,
      configuredRootPath: configured,
      availableSlugs,
      surahCountsBySlug,
      totalAvailableReciters: availableSlugs.length,
    };

    this.libraryStatusCache = { cacheKey, fetchedAt: Date.now(), status };
    return status;
  }

  public getReciters(overrideRoot?: string | null): ReciterInfo[] {
    if (this.recitersList.length === 0) {
      try {
        const jsonPath = this.getRecitationsJsonPath();
        const raw = fs.readFileSync(jsonPath, 'utf-8');
        this.recitersList = JSON.parse(raw);
      } catch (err) {
        console.error('Failed to load recitations.json:', err);
        this.recitersList = [];
      }
    }

    const libStatus = this.getLocalLibraryStatus(overrideRoot);
    return this.recitersList.map((reciter) => {
      const slug = reciter.slug;
      const count = slug ? libStatus.surahCountsBySlug[slug] || 0 : 0;
      return {
        ...reciter,
        hasLocalLibrary: count > 0,
        localSurahCount: count,
      };
    });
  }

  private resolveReciterSlug(reciter: ReciterInfo, rootPath: string): string | null {
    if (reciter.slug) return reciter.slug;
    const libManifestPath = path.join(rootPath, 'audio_compressed', 'aac_48k', 'reciter.json');
    if (!fs.existsSync(libManifestPath)) return null;
    try {
      const libReciters = JSON.parse(fs.readFileSync(libManifestPath, 'utf-8')) as Array<{
        slug: string;
        name: string;
        style?: string;
        link?: string;
      }>;
      const norm = (s: string) => (s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
      const recLink = (reciter.link || '').replace(/\/+$/, '');
      const match = libReciters.find(
        (l) =>
          (l.link && recLink && l.link.replace(/\/+$/, '') === recLink) ||
          (norm(l.name) === norm(reciter.name) && norm(l.style || '') === norm(reciter.style))
      );
      return match?.slug || null;
    } catch {
      return null;
    }
  }

  public async getLocalSurahBundle(
    reciterIndex: number,
    surahNumber: number,
    overrideRoot?: string | null
  ): Promise<LocalSurahBundle | null> {
    const rootPath = this.getRecitationLibraryRoot(overrideRoot);
    if (!rootPath) return null;

    const reciters = this.getReciters(overrideRoot);
    const reciter = reciters[reciterIndex] || reciters[0];
    if (!reciter) return null;

    const slug = this.resolveReciterSlug(reciter, rootPath);
    if (!slug) return null;

    const padded = String(Math.max(1, Math.min(114, Math.floor(surahNumber)))).padStart(3, '0');
    const aacAudioPath = path.join(rootPath, 'audio_compressed', 'aac_48k', slug, `${padded}.m4a`);
    const origAudioPath = path.join(rootPath, 'audio_original', slug, `${padded}.mp3`);
    const audioPath = fs.existsSync(aacAudioPath)
      ? aacAudioPath
      : fs.existsSync(origAudioPath)
      ? origAudioPath
      : null;

    const timestampPath = path.join(rootPath, 'timestamps', slug, 'surahs', `surah_${padded}.json`);
    if (!audioPath || !fs.existsSync(timestampPath)) {
      return null;
    }

    try {
      const timestampJson = fs.readFileSync(timestampPath, 'utf-8');
      const audioDurationSeconds = await this.probeLocalAudioDuration(audioPath);
      return {
        reciterSlug: slug,
        surahNumber,
        audioPath,
        audioFileName: path.basename(audioPath),
        audioDurationSeconds,
        timestampPath,
        timestampJson,
      };
    } catch (err) {
      console.warn(`[RecitationService] Failed to load local surah bundle (${slug}, surah ${surahNumber}):`, err);
      return null;
    }
  }

  public async getTimingManifest(reciter: ReciterInfo): Promise<AyahTimingManifest | null> {
    if (!reciter.segments_url) return null;

    const cacheKey = `${reciter.name}_${reciter.style}`;
    if (this.manifestCache.has(cacheKey)) {
      return this.manifestCache.get(cacheKey)!;
    }

    try {
      const fileName = path.basename(reciter.segments_url.split('?')[0]);
      const diskPath = path.join(this.getDiskCacheDir(), fileName);

      let rawCompressedBase64 = '';
      if (fs.existsSync(diskPath)) {
        rawCompressedBase64 = fs.readFileSync(diskPath, 'utf-8');
      } else {
        const response = await axios.get<string>(reciter.segments_url, {
          responseType: 'text',
          timeout: 15000,
        });
        rawCompressedBase64 = response.data;
        fs.writeFileSync(diskPath, rawCompressedBase64, 'utf-8');
      }

      // Decode Base64 + BZip2
      const compressedBuffer = Buffer.from(rawCompressedBase64.trim(), 'base64');
      const decompressed = seekBzip.decode(compressedBuffer);
      const manifest: AyahTimingManifest = JSON.parse(decompressed.toString('utf-8'));

      this.manifestCache.set(cacheKey, manifest);
      return manifest;
    } catch (err) {
      console.warn(`Failed to retrieve timing manifest for ${reciter.name}:`, err);
      return null;
    }
  }

  public async ensureAudioCached(remoteUrl: string, destinationPath: string): Promise<string> {
    if (!remoteUrl) return destinationPath || '';

    if (destinationPath) {
      this.pathToRemoteUrlMap.set(destinationPath, remoteUrl);
    }

    // If destination already exists with valid size, reuse immediately!
    if (destinationPath && fs.existsSync(destinationPath)) {
      try {
        const stat = fs.statSync(destinationPath);
        if (stat.size > 512) {
          return destinationPath;
        }
      } catch {}
    }

    // If remoteUrl is already a local file path
    if (fs.existsSync(remoteUrl)) {
      try {
        const stat = fs.statSync(remoteUrl);
        if (stat.size > 512) return remoteUrl;
      } catch {}
    }

    // Only download if it's an HTTP/HTTPS remote URL
    if (!remoteUrl.startsWith('http://') && !remoteUrl.startsWith('https://')) {
      return remoteUrl;
    }

    // Check if a download is already in flight
    const inFlight = this.inFlightDownloads.get(destinationPath);
    if (inFlight) {
      return inFlight;
    }

    const downloadTask = (async () => {
      const dir = path.dirname(destinationPath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }

      const tempPath = `${destinationPath}.tmp.${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
      let retries = 1;
      let lastErr: any = null;

      while (retries >= 0) {
        try {
          const response = await axios.get(remoteUrl, {
            responseType: 'arraybuffer',
            timeout: 10000,
            headers: {
              'User-Agent':
                'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
              Accept: '*/*',
            },
          });

          const buffer = Buffer.from(response.data);
          if (buffer.length > 512) {
            fs.writeFileSync(tempPath, buffer);
            fs.renameSync(tempPath, destinationPath);
            return destinationPath;
          } else {
            throw new Error(`Audio payload too small: ${buffer.length} bytes`);
          }
        } catch (err: any) {
          lastErr = err;
          if (fs.existsSync(tempPath)) {
            try { fs.unlinkSync(tempPath); } catch {}
          }
          retries--;
          if (retries >= 0) {
            await new Promise((resolve) => setTimeout(resolve, 400));
          }
        }
      }

      console.warn(`[RecitationService] Audio download failed for ${remoteUrl}:`, lastErr?.message);
      return remoteUrl;
    })();

    this.inFlightDownloads.set(destinationPath, downloadTask);
    try {
      return await downloadTask;
    } finally {
      this.inFlightDownloads.delete(destinationPath);
    }
  }

  public async getAyahAudioData(
    reciterIndex: number,
    surah: number,
    ayah: number
  ): Promise<AyahAudioData> {
    const reciters = this.getReciters();
    const reciter = reciters[reciterIndex] || reciters[0];
    const verseKey = `${surah}:${ayah}`;

    let remoteAudioUrl = '';
    let segments: WordSegment[] = [];
    let durationInSeconds = 5.0; // fallback default

    if (reciter) {
      const manifest = await this.getTimingManifest(reciter);
      if (manifest && manifest[verseKey]) {
        const item = manifest[verseKey];
        remoteAudioUrl = item.audio_url;
        segments = (item.segments || []).map(([wordIndex, startMs, endMs]) => ({
          wordIndex,
          startMs,
          endMs,
        }));

        if (item.duration) {
          durationInSeconds = item.duration;
        } else if (segments.length > 0) {
          const lastSegment = segments[segments.length - 1];
          durationInSeconds = (lastSegment.endMs + 600) / 1000;
        }
      }

      // Fallback: Direct CDN URL if no audioUrl found in manifest or manifest unavailable
      if (!remoteAudioUrl && reciter.link) {
        const surahPadded = String(surah).padStart(3, '0');
        const ayahPadded = String(ayah).padStart(3, '0');
        const base = reciter.link.replace(/\/$/, '');
        remoteAudioUrl = `${base}/${surahPadded}${ayahPadded}.mp3`;
      }

      // Local Cache Path
      const surahPadded = String(surah).padStart(3, '0');
      const ayahPadded = String(ayah).padStart(3, '0');
      const cacheDir = this.getAudioCacheDir(reciter);
      const cachedFilePath = path.join(cacheDir, `${surahPadded}${ayahPadded}.mp3`);

      if (remoteAudioUrl) {
        this.pathToRemoteUrlMap.set(cachedFilePath, remoteAudioUrl);
      }

      let isCached = false;
      try {
        isCached = fs.existsSync(cachedFilePath) && fs.statSync(cachedFilePath).size > 512;
      } catch {}

      const isBismillah = surah === 1 && ayah === 1;
      if (!isCached && remoteAudioUrl) {
        if (isBismillah) {
          // Download Bismillah immediately so we can probe its exact duration
          await this.ensureAudioCached(remoteAudioUrl, cachedFilePath);
          try {
            isCached = fs.existsSync(cachedFilePath) && fs.statSync(cachedFilePath).size > 512;
          } catch {}
        } else {
          this.enqueueBackgroundDownload(remoteAudioUrl, cachedFilePath);
        }
      }

      if (isBismillah && isCached) {
        const exactDuration = await this.probeLocalAudioDuration(cachedFilePath);
        if (exactDuration && exactDuration > 0.2) {
          durationInSeconds = exactDuration;
        }
      }

      return {
        audioUrl: isCached ? cachedFilePath : (remoteAudioUrl || cachedFilePath),
        durationInSeconds: Math.max(isBismillah ? 0.5 : 2, durationInSeconds),
        segments,
      };
    }

    return {
      audioUrl: '',
      durationInSeconds: 5,
      segments: [],
    };
  }

  public async getTaawwudhAudioData(reciterIndex: number): Promise<AyahAudioData> {
    const reciters = this.getReciters();
    const reciter = reciters[reciterIndex] || reciters[0];

    const candidates: Array<{ remoteUrl: string; destPath: string }> = [];

    if (reciter?.link && reciter.link.includes('everyayah.com') && !reciter.link.includes('/warsh/')) {
      const base = reciter.link.replace(/\/$/, '');
      const remoteUrl = `${base}/audhubillah.mp3`;
      if (!this.missingRemoteUrls.has(remoteUrl)) {
        candidates.push({
          remoteUrl,
          destPath: path.join(this.getAudioCacheDir(reciter), 'audhubillah.mp3'),
        });
      }
    }

    // Universal reliable fallback on EveryAyah (Mishary Rashid Alafasy Ta'awwudh)
    const fallbackUrl = 'https://everyayah.com/data/Alafasy_128kbps/audhubillah.mp3';
    candidates.push({
      remoteUrl: fallbackUrl,
      destPath: path.join(this.getAudioCacheDir(null), 'audhubillah_alafasy.mp3'),
    });

    for (const candidate of candidates) {
      this.pathToRemoteUrlMap.set(candidate.destPath, candidate.remoteUrl);
      const resolved = await this.ensureAudioCached(candidate.remoteUrl, candidate.destPath);
      const existsOnDisk =
        resolved === candidate.destPath &&
        fs.existsSync(candidate.destPath) &&
        fs.statSync(candidate.destPath).size > 512;

      if (existsOnDisk) {
        const probed = await this.probeLocalAudioDuration(candidate.destPath);
        return {
          audioUrl: candidate.destPath,
          durationInSeconds: probed && probed > 0.2 ? probed : 4.5,
          segments: [],
        };
      } else {
        this.missingRemoteUrls.add(candidate.remoteUrl);
      }
    }

    return {
      audioUrl: fallbackUrl,
      durationInSeconds: 4.5,
      segments: [],
    };
  }

  public async getAyahRangeAudioData(
    reciterIndex: number,
    surah: number,
    fromAyah: number,
    toAyah: number
  ): Promise<Record<number, AyahAudioData>> {
    const results: Record<number, AyahAudioData> = {};
    const reciters = this.getReciters();
    const reciter = reciters[reciterIndex] || reciters[0];
    if (!reciter) return results;

    const manifest = await this.getTimingManifest(reciter);
    const cacheDir = this.getAudioCacheDir(reciter);
    const base = reciter.link ? reciter.link.replace(/\/$/, '') : '';

    const missingDownloads: Array<{ remoteUrl: string; destPath: string }> = [];

    for (let ayah = fromAyah; ayah <= toAyah; ayah++) {
      const verseKey = `${surah}:${ayah}`;
      const surahPadded = String(surah).padStart(3, '0');
      const ayahPadded = String(ayah).padStart(3, '0');
      const cachedFilePath = path.join(cacheDir, `${surahPadded}${ayahPadded}.mp3`);

      let remoteAudioUrl = '';
      let segments: WordSegment[] = [];
      let durationInSeconds = 5.0;

      if (manifest && manifest[verseKey]) {
        const item = manifest[verseKey];
        remoteAudioUrl = item.audio_url;
        segments = (item.segments || []).map(([wordIndex, startMs, endMs]) => ({
          wordIndex,
          startMs,
          endMs,
        }));

        if (item.duration) {
          durationInSeconds = item.duration;
        } else if (segments.length > 0) {
          const lastSegment = segments[segments.length - 1];
          durationInSeconds = (lastSegment.endMs + 600) / 1000;
        }
      }

      if (!remoteAudioUrl && base) {
        remoteAudioUrl = `${base}/${surahPadded}${ayahPadded}.mp3`;
      }

      if (remoteAudioUrl) {
        this.pathToRemoteUrlMap.set(cachedFilePath, remoteAudioUrl);
      }

      let isCached = false;
      try {
        isCached = fs.existsSync(cachedFilePath) && fs.statSync(cachedFilePath).size > 512;
      } catch {}

      const hasManifestTiming = Boolean(
        manifest &&
          manifest[verseKey] &&
          (manifest[verseKey].duration || segments.length > 0)
      );

      if (isCached && !hasManifestTiming) {
        const probedDuration = await this.probeLocalAudioDuration(cachedFilePath);
        if (probedDuration && probedDuration > 0.4) {
          durationInSeconds = probedDuration;
        }
      }

      if (!isCached && remoteAudioUrl) {
        missingDownloads.push({ remoteUrl: remoteAudioUrl, destPath: cachedFilePath });
      }

      results[ayah] = {
        audioUrl: cachedFilePath,
        durationInSeconds: Math.max(0.8, durationInSeconds),
        segments,
      };
    }

    // Launch background downloads for uncached files without blocking the caller!
    if (missingDownloads.length > 0) {
      this.enqueueBackgroundDownloads(missingDownloads);
    }

    return results;
  }

  private resolveFfmpegExecutable(): string {
    const exeName = process.platform === 'win32' ? 'ffmpeg.exe' : 'ffmpeg';
    const platformArch =
      process.platform === 'darwin'
        ? process.arch === 'arm64'
          ? 'compositor-darwin-arm64'
          : 'compositor-darwin-x64'
        : process.platform === 'win32'
        ? 'compositor-win32-x64-msvc'
        : process.arch === 'arm64'
        ? 'compositor-linux-arm64-gnu'
        : 'compositor-linux-x64-gnu';

    const candidates = [
      process.resourcesPath
        ? path.join(
            process.resourcesPath,
            'app.asar.unpacked',
            'node_modules',
            '@remotion',
            platformArch,
            exeName
          )
        : '',
      path.join(process.cwd(), 'node_modules', '@remotion', platformArch, exeName),
      ...(process.platform === 'darwin'
        ? ['/opt/homebrew/bin/ffmpeg', '/usr/local/bin/ffmpeg', '/opt/local/bin/ffmpeg']
        : []),
    ].filter(Boolean);

    for (const candidate of candidates) {
      if (fs.existsSync(candidate)) {
        if (process.platform !== 'win32') {
          try {
            fs.chmodSync(candidate, 0o755);
          } catch {}
        }
        return candidate;
      }
    }
    return 'ffmpeg';
  }

  private getWaveformCacheDir(): string {
    const basePath = app ? app.getPath('userData') : path.join(process.cwd(), '.cache');
    const dir = path.join(basePath, 'waveform_cache');
    if (!fs.existsSync(dir)) {
      try {
        fs.mkdirSync(dir, { recursive: true });
      } catch {}
    }
    return dir;
  }

  /**
   * Extracts a lightweight 20 Hz RMS amplitude envelope from local audio/video via FFmpeg.
   * Avoids Chromium WebAudio full-file PCM OOM crashes on long recordings while enabling real-time wave reactivity.
   */
  public async getWaveformEnvelope(filePath: string): Promise<AudioWaveformEnvelope | null> {
    try {
      if (!filePath) return null;
      const cleanPath = filePath.replace(/^file:\/\//i, '');
      if (!fs.existsSync(cleanPath)) return null;
      const stat = fs.statSync(cleanPath);
      if (stat.size <= 256) return null;

      const cacheKey = crypto
        .createHash('sha256')
        .update(`${cleanPath}|${stat.size}|${Math.round(stat.mtimeMs)}|v1`)
        .digest('hex')
        .substring(0, 24);
      const cacheFile = path.join(this.getWaveformCacheDir(), `${cacheKey}.json`);

      if (fs.existsSync(cacheFile)) {
        try {
          const cached = JSON.parse(fs.readFileSync(cacheFile, 'utf-8'));
          if (cached?.amplitudesB64 && typeof cached.sampleRateHz === 'number') {
            return cached as AudioWaveformEnvelope;
          }
        } catch {}
      }

      const PCM_RATE = 4000; // 4 kHz captures human vocal fundamentals & formants (up to 2 kHz Nyquist)
      const BUCKET_SAMPLES = 200; // 200 samples = 50ms window -> 20 Hz envelope
      const SAMPLE_RATE_HZ = PCM_RATE / BUCKET_SAMPLES;

      const ffmpegBin = this.resolveFfmpegExecutable();
      const ffmpegDir = ffmpegBin !== 'ffmpeg' ? path.dirname(ffmpegBin) : undefined;
      const spawnEnv =
        ffmpegDir && process.platform === 'darwin'
          ? { ...process.env, DYLD_LIBRARY_PATH: ffmpegDir }
          : process.env;

      const { rmsValues, totalSamples } = await new Promise<{
        rmsValues: number[];
        totalSamples: number;
      }>((resolve, reject) => {
        const errChunks: Buffer[] = [];
        const headerBuffers: Buffer[] = [];
        let headerBytesCollected = 0;
        let headerParsed = false;
        let carryByte: number | null = null;
        let sampleSumSq = 0;
        let samplesInBucket = 0;
        let processedSamples = 0;
        const collectedRms: number[] = [];

        const pushPcmSlice = (slice: Buffer) => {
          let idx = 0;
          if (carryByte !== null && slice.length > 0) {
            const combined = (slice[0] << 8) | carryByte;
            const signed = combined >= 0x8000 ? combined - 0x10000 : combined;
            const norm = signed / 32768;
            sampleSumSq += norm * norm;
            samplesInBucket++;
            processedSamples++;
            if (samplesInBucket >= BUCKET_SAMPLES) {
              collectedRms.push(Math.sqrt(sampleSumSq / samplesInBucket));
              sampleSumSq = 0;
              samplesInBucket = 0;
            }
            carryByte = null;
            idx = 1;
          }

          for (; idx + 1 < slice.length; idx += 2) {
            const norm = slice.readInt16LE(idx) / 32768;
            sampleSumSq += norm * norm;
            samplesInBucket++;
            processedSamples++;
            if (samplesInBucket >= BUCKET_SAMPLES) {
              collectedRms.push(Math.sqrt(sampleSumSq / samplesInBucket));
              sampleSumSq = 0;
              samplesInBucket = 0;
            }
          }

          if (idx < slice.length) {
            carryByte = slice[idx];
          }
        };

        const proc = spawn(
          ffmpegBin,
          [
            '-hide_banner',
            '-loglevel',
            'error',
            '-i',
            cleanPath,
            '-vn',
            '-ac',
            '1',
            '-ar',
            String(PCM_RATE),
            '-c:a',
            'pcm_s16le',
            '-f',
            'wav',
            'pipe:1',
          ],
          {
            cwd: ffmpegDir,
            env: spawnEnv,
            stdio: ['ignore', 'pipe', 'pipe'],
          }
        );

        const timeout = setTimeout(() => {
          try {
            proc.kill('SIGKILL');
          } catch {}
          reject(new Error('Waveform extraction timed out'));
        }, 45000);

        proc.stdout.on('data', (chunk: Buffer) => {
          if (headerParsed) {
            pushPcmSlice(chunk);
            return;
          }
          headerBuffers.push(chunk);
          headerBytesCollected += chunk.length;
          if (headerBytesCollected < 44) return;

          const head = Buffer.concat(headerBuffers);
          let pcmStart = 44;
          if (head.toString('ascii', 0, 4) === 'RIFF') {
            let pos = 12;
            const limit = head.length - 8;
            while (pos <= limit) {
              const cid = head.toString('ascii', pos, pos + 4);
              const csize = head.readUInt32LE(pos + 4);
              if (cid === 'data') {
                pcmStart = pos + 8;
                break;
              }
              pos += 8 + csize + (csize % 2);
            }
            // Wait if header hasn't reached pcmStart yet
            if (head.length < pcmStart && head.length < 4096) {
              return;
            }
          }
          headerParsed = true;
          headerBuffers.length = 0;
          if (head.length > pcmStart) {
            pushPcmSlice(head.subarray(pcmStart));
          }
        });

        proc.stderr.on('data', (chunk: Buffer) => errChunks.push(chunk));
        proc.on('error', (err) => {
          clearTimeout(timeout);
          reject(err);
        });
        proc.on('close', (code) => {
          clearTimeout(timeout);
          if (samplesInBucket > 0) {
            collectedRms.push(Math.sqrt(sampleSumSq / samplesInBucket));
          }
          if (code === 0 && collectedRms.length > 0) {
            resolve({ rmsValues: collectedRms, totalSamples: processedSamples });
          } else {
            const errMsg = Buffer.concat(errChunks).toString('utf8').trim();
            reject(
              new Error(`ffmpeg waveform exited with code ${code}${errMsg ? `: ${errMsg}` : ''}`)
            );
          }
        });
      });

      if (totalSamples < BUCKET_SAMPLES || rmsValues.length === 0) return null;
      const bucketCount = rmsValues.length;

      // Normalize cleanly against 98th percentile so quiet Qaris fill dynamics naturally
      const sorted = [...rmsValues].sort((a, b) => a - b);
      const p98 = Math.max(0.025, sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.98))] || 0.25);

      const quantized = new Uint8Array(bucketCount);
      for (let b = 0; b < bucketCount; b++) {
        const normalized = Math.min(1, Math.max(0, rmsValues[b] / p98));
        const perceptual = Math.pow(normalized, 0.74);
        quantized[b] = Math.min(255, Math.max(0, Math.round(perceptual * 255)));
      }

      const envelope: AudioWaveformEnvelope = {
        sampleRateHz: SAMPLE_RATE_HZ,
        durationSeconds: Number((totalSamples / PCM_RATE).toFixed(3)),
        amplitudesB64: Buffer.from(quantized).toString('base64'),
      };

      try {
        fs.writeFileSync(cacheFile, JSON.stringify(envelope), 'utf-8');
      } catch {}

      return envelope;
    } catch (err: any) {
      console.warn('[RecitationService] Waveform envelope extraction notice:', err?.message);
      return null;
    }
  }
}

export const recitationService = new RecitationService();
