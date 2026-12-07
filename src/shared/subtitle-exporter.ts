import { VideoTemplateConfig, AyahSequenceData } from './types';
import { getSurahByNumber } from './surahs';

export type SubtitleFormat = 'srt' | 'vtt';

export type SubtitleTrackMode =
  | 'arabic'
  | 'primary'
  | 'secondary'
  | 'bilingual-arabic-primary'
  | 'bilingual-arabic-secondary';

export interface SubtitleCue {
  index: number;
  startMs: number;
  endMs: number;
  text: string;
  surah: number;
  ayah: number;
}

export interface SubtitleExportOptions {
  format?: SubtitleFormat;
  track?: SubtitleTrackMode;
  includeAyahNumber?: boolean;
  includePreamble?: boolean;
}

export interface SubtitleExportResult {
  content: string;
  format: SubtitleFormat;
  track: SubtitleTrackMode;
  cueCount: number;
  totalDurationMs: number;
  cues: SubtitleCue[];
  suggestedFileName: string;
}

/**
 * Formats milliseconds into SubRip timestamp: HH:MM:SS,mmm
 */
export function formatSrtTimestamp(ms: number): string {
  const clamped = Math.max(0, Math.round(ms));
  const hours = Math.floor(clamped / 3600000);
  const minutes = Math.floor((clamped % 3600000) / 60000);
  const seconds = Math.floor((clamped % 60000) / 1000);
  const millis = clamped % 1000;
  return (
    String(hours).padStart(2, '0') +
    ':' +
    String(minutes).padStart(2, '0') +
    ':' +
    String(seconds).padStart(2, '0') +
    ',' +
    String(millis).padStart(3, '0')
  );
}

/**
 * Formats milliseconds into WebVTT timestamp: HH:MM:SS.mmm
 */
export function formatVttTimestamp(ms: number): string {
  const clamped = Math.max(0, Math.round(ms));
  const hours = Math.floor(clamped / 3600000);
  const minutes = Math.floor((clamped % 3600000) / 60000);
  const seconds = Math.floor((clamped % 60000) / 1000);
  const millis = clamped % 1000;
  return (
    String(hours).padStart(2, '0') +
    ':' +
    String(minutes).padStart(2, '0') +
    ':' +
    String(seconds).padStart(2, '0') +
    '.' +
    String(millis).padStart(3, '0')
  );
}

/**
 * Generates frame-accurate, monotonic .srt or .vtt closed captions matching the Remotion video timeline.
 */
export function generateSubtitlesFromTimeline(
  config: VideoTemplateConfig,
  ayahs: AyahSequenceData[],
  options: SubtitleExportOptions = {}
): SubtitleExportResult {
  const format: SubtitleFormat = options.format || 'srt';
  const track: SubtitleTrackMode = options.track || 'primary';
  const includeAyahNumber = options.includeAyahNumber ?? true;
  const includePreamble = options.includePreamble ?? true;
  const fps = config.fps || 30;

  // Match exact Intro + Title Card timeline offsets used by Remotion & YouTube chapters
  const isIntroActive = Boolean(
    config.enableIntroVideo &&
      (config.introMode === 'custom-video' ? config.introVideoPath : true) &&
      !(Boolean(config.skipIntroForShorts) && config.aspectRatio === '9:16')
  );
  const introDurationInFrames = isIntroActive
    ? Math.max(1, Math.round((config.introVideoDurationSeconds || 4) * fps))
    : 0;

  const isTitleCardActive = Boolean(
    config.enableSurahTitleCard &&
      !(Boolean(config.skipTitleCardForShorts) && config.aspectRatio === '9:16')
  );
  const titleCardDurationInFrames = isTitleCardActive
    ? Math.max(1, Math.round((config.titleCardDurationSeconds || 3.5) * fps))
    : 0;

  let currentFrame = introDurationInFrames + titleCardDurationInFrames;
  let lastEndMs = 0;
  const cues: SubtitleCue[] = [];

  for (let i = 0; i < ayahs.length; i++) {
    const ayah = ayahs[i];
    const durationFrames = ayah.durationInFrames || Math.round(5 * fps);
    const startFrame = currentFrame;
    const endFrame = currentFrame + durationFrames;
    currentFrame = endFrame;

    if (ayah.isInterstitial) continue;
    if (!includePreamble && ayah.ayah <= 0) continue;

    const arabicText = (ayah.words || [])
      .filter((w) => !w.isAyahEnd)
      .map((w) => w.text)
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();
    const primaryText = (ayah.primaryTranslation || '').replace(/\s+/g, ' ').trim();
    const secondaryText = (ayah.secondaryTranslation || '').replace(/\s+/g, ' ').trim();

    let cueText = '';
    if (track === 'arabic') {
      cueText = arabicText;
    } else if (track === 'primary') {
      cueText = primaryText;
    } else if (track === 'secondary') {
      cueText = secondaryText;
    } else if (track === 'bilingual-arabic-primary') {
      if (arabicText && primaryText) cueText = `${arabicText}\n${primaryText}`;
      else cueText = arabicText || primaryText;
    } else if (track === 'bilingual-arabic-secondary') {
      if (arabicText && secondaryText) cueText = `${arabicText}\n${secondaryText}`;
      else cueText = arabicText || secondaryText;
    }

    if (!cueText) continue;

    if (includeAyahNumber && ayah.ayah > 0) {
      cueText = `${cueText} (${ayah.surah}:${ayah.ayah})`;
    }

    const startMs = Math.max(lastEndMs, Math.round((startFrame / fps) * 1000));
    const endMs = Math.max(startMs + 100, Math.round((endFrame / fps) * 1000));
    lastEndMs = endMs;

    cues.push({
      index: cues.length + 1,
      startMs,
      endMs,
      text: cueText,
      surah: ayah.surah,
      ayah: ayah.ayah,
    });
  }

  let content = '';
  if (format === 'vtt') {
    const blocks = cues.map(
      (cue) => `${formatVttTimestamp(cue.startMs)} --> ${formatVttTimestamp(cue.endMs)}\n${cue.text}`
    );
    content = blocks.length > 0 ? `WEBVTT\n\n${blocks.join('\n\n')}\n` : 'WEBVTT\n';
  } else {
    const blocks = cues.map(
      (cue) =>
        `${cue.index}\n${formatSrtTimestamp(cue.startMs)} --> ${formatSrtTimestamp(cue.endMs)}\n${cue.text}`
    );
    content = blocks.length > 0 ? `${blocks.join('\n\n')}\n` : '';
  }

  const surahMeta = getSurahByNumber(config.surahNumber);
  const safeSurah = (surahMeta?.nameTransliterated || `Surah_${config.surahNumber}`).replace(/[^a-zA-Z0-9_-]/g, '_');
  const trackSlug =
    track === 'arabic'
      ? 'ar'
      : track === 'primary'
      ? 'primary'
      : track === 'secondary'
      ? 'secondary'
      : track === 'bilingual-arabic-primary'
      ? 'ar_primary'
      : 'ar_secondary';

  return {
    content,
    format,
    track,
    cueCount: cues.length,
    totalDurationMs: Math.round((currentFrame / fps) * 1000),
    cues,
    suggestedFileName: `Surah_${config.surahNumber}_${safeSurah}_${trackSlug}.${format}`,
  };
}
