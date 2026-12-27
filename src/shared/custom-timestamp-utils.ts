import {
  WhisperTimestampManifest,
  WhisperAyahTiming,
  WhisperWordTiming,
  WhisperTimelineSegment,
  WhisperPreambleItem,
  WhisperPreamble,
  WordSegment,
  SalatJammatManifest,
  WhisperSalatSegment,
  WhisperSalatAyahTiming,
  UnifiedTimestampManifest,
} from './types';

export interface ParseResult {
  success: boolean;
  data?: UnifiedTimestampManifest;
  error?: string;
}

function parseTimelineSegments(rawSegments: any): WhisperTimelineSegment[] | undefined {
  if (!Array.isArray(rawSegments) || rawSegments.length === 0) return undefined;
  const parsed = rawSegments
    .map((seg: any) => ({
      word_index: Number(seg.word_index || 1),
      text_uthmani: seg.text_uthmani ? String(seg.text_uthmani).trim() : undefined,
      start_ms: Number(seg.start_ms || 0),
      end_ms: Number(seg.end_ms || 0),
      is_repeat: Boolean(seg.is_repeat),
    }))
    .filter((seg: any) => !isNaN(seg.start_ms) && !isNaN(seg.end_ms) && seg.end_ms >= seg.start_ms);
  return parsed.length > 0 ? parsed : undefined;
}

function parsePreambleWords(rawWords: any): WhisperWordTiming[] | undefined {
  if (!Array.isArray(rawWords) || rawWords.length === 0) return undefined;
  const parsed: WhisperWordTiming[] = [];
  for (let w = 0; w < rawWords.length; w++) {
    const rawWord = rawWords[w];
    const wStartMs = Number(rawWord.start_ms);
    const wEndMs = Number(rawWord.end_ms);
    if (isNaN(wStartMs) || isNaN(wEndMs)) continue;

    let intervals: WhisperWordTiming['intervals'] = undefined;
    if (Array.isArray(rawWord.intervals) && rawWord.intervals.length > 0) {
      intervals = rawWord.intervals
        .map((intv: any) => ({
          start_ms: Number(intv.start_ms || 0),
          end_ms: Number(intv.end_ms || 0),
          is_repeat: Boolean(intv.is_repeat),
        }))
        .filter((intv: any) => !isNaN(intv.start_ms) && !isNaN(intv.end_ms) && intv.end_ms >= intv.start_ms);
    }

    parsed.push({
      word_index: Number(rawWord.word_index ?? w + 1),
      text_uthmani: String(rawWord.text_uthmani || '').trim(),
      start_ms: wStartMs,
      end_ms: wEndMs,
      matched: typeof rawWord.matched === 'boolean' ? rawWord.matched : undefined,
      intervals,
    });
  }
  return parsed.length > 0 ? parsed : undefined;
}

function parsePreambleItem(rawItem: any): WhisperPreambleItem | null {
  if (!rawItem || typeof rawItem !== 'object') return null;
  const words = parsePreambleWords(rawItem.words);
  const timelineSegments = parseTimelineSegments(rawItem.timeline_segments);
  const startMs = Number(rawItem.start_ms || 0);
  const endMs = Number(rawItem.end_ms || 0);
  const durationMs = Number(rawItem.duration_ms) || Math.max(0, endMs - startMs);

  return {
    text: String(rawItem.text || ''),
    start_ms: startMs,
    end_ms: endMs,
    duration_ms: durationMs,
    word_count: words?.length || (rawItem.word_count ? Number(rawItem.word_count) : undefined),
    words,
    timeline_segments: timelineSegments,
  };
}

function parseOptionalUrl(raw: unknown): string | null | undefined {
  if (raw === null) return null;
  if (typeof raw === 'string' && raw.trim()) return raw.trim();
  return undefined;
}

function parsePreambleMeta(rawPreamble: any): WhisperPreamble | undefined {
  if (!rawPreamble || typeof rawPreamble !== 'object') return undefined;
  return {
    has_istiadha: Boolean(rawPreamble.has_istiadha),
    istiadha: parsePreambleItem(rawPreamble.istiadha),
    has_basmala: Boolean(rawPreamble.has_basmala),
    basmala: parsePreambleItem(rawPreamble.basmala),
  };
}

/**
 * Validates and parses a raw JSON string or object into a strongly typed UnifiedTimestampManifest
 * (supporting both single-surah manifests and multi-segment Salat Jama'ah manifests).
 */
export function validateAndParseTimestampJson(rawInput: string | unknown): ParseResult {
  let parsed: any;

  if (typeof rawInput === 'string') {
    try {
      parsed = JSON.parse(rawInput);
    } catch (err: any) {
      return {
        success: false,
        error: `JSON syntax error: ${err?.message || 'Invalid JSON format'}`,
      };
    }
  } else if (typeof rawInput === 'object' && rawInput !== null) {
    parsed = rawInput;
  } else {
    return {
      success: false,
      error: 'Input data must be a JSON string or object',
    };
  }

  // Detect Salat Jama'ah / Multi-Segment Mode
  const isSalat =
    parsed.mode === 'salat_jammat' ||
    (Array.isArray(parsed.segments) && parsed.segments.length > 0 && !parsed.surah_number);

  if (isSalat) {
    return validateSalatJammatManifest(parsed);
  }

  // Otherwise, validate as single-surah manifest
  // 1. Validate Surah Number
  const surahNumber = Number(parsed.surah_number);
  if (!Number.isInteger(surahNumber) || surahNumber < 1 || surahNumber > 114) {
    return {
      success: false,
      error: `Invalid surah_number: "${parsed.surah_number}". Must be an integer between 1 and 114.`,
    };
  }

  // 2. Validate Ayahs Array
  if (!Array.isArray(parsed.ayahs) || parsed.ayahs.length === 0) {
    return {
      success: false,
      error: 'JSON must contain a non-empty "ayahs" array.',
    };
  }

  // 3. Validate Ayah Range
  const startAyah = Number(parsed.start_ayah ?? parsed.ayahs[0]?.ayah_number ?? 1);
  const endAyah = Number(parsed.end_ayah ?? parsed.ayahs[parsed.ayahs.length - 1]?.ayah_number ?? startAyah);

  if (!Number.isInteger(startAyah) || !Number.isInteger(endAyah) || startAyah > endAyah || startAyah < 1) {
    return {
      success: false,
      error: `Invalid ayah range: from Ayah ${startAyah} to Ayah ${endAyah}.`,
    };
  }

  // 4. Validate Total Duration
  const totalDurationMs = Number(parsed.total_duration_ms);
  if (isNaN(totalDurationMs) || totalDurationMs <= 0) {
    return {
      success: false,
      error: `Invalid total_duration_ms: "${parsed.total_duration_ms}". Must be a positive millisecond duration.`,
    };
  }

  // 5. Validate Ayah Timings & Word Segments
  const validatedAyahs: WhisperAyahTiming[] = [];

  for (let i = 0; i < parsed.ayahs.length; i++) {
    const rawAyah = parsed.ayahs[i];
    const ayahNumber = Number(rawAyah.ayah_number);

    if (!Number.isInteger(ayahNumber)) {
      return {
        success: false,
        error: `Ayah item at index ${i} is missing a valid "ayah_number".`,
      };
    }

    const startMs = Number(rawAyah.start_ms);
    const endMs = Number(rawAyah.end_ms);

    if (isNaN(startMs) || isNaN(endMs) || startMs < 0 || endMs < startMs) {
      return {
        success: false,
        error: `Ayah ${ayahNumber} has invalid start/end timestamps (start: ${rawAyah.start_ms}, end: ${rawAyah.end_ms}).`,
      };
    }

    const durationMs = Number(rawAyah.duration_ms) || (endMs - startMs);

    // Validate words
    const validatedWords: WhisperAyahTiming['words'] = [];
    if (Array.isArray(rawAyah.words)) {
      for (let w = 0; w < rawAyah.words.length; w++) {
        const rawWord = rawAyah.words[w];
        const wordIndex = Number(rawWord.word_index ?? w + 1);
        const wStartMs = Number(rawWord.start_ms);
        const wEndMs = Number(rawWord.end_ms);

        if (isNaN(wStartMs) || isNaN(wEndMs)) {
          return {
            success: false,
            error: `Word at index ${w} in Ayah ${ayahNumber} has invalid timestamps.`,
          };
        }

        let intervals: WhisperWordTiming['intervals'] = undefined;
        if (Array.isArray(rawWord.intervals) && rawWord.intervals.length > 0) {
          intervals = rawWord.intervals
            .map((intv: any) => ({
              start_ms: Number(intv.start_ms || 0),
              end_ms: Number(intv.end_ms || 0),
              is_repeat: Boolean(intv.is_repeat),
            }))
            .filter((intv: any) => !isNaN(intv.start_ms) && !isNaN(intv.end_ms) && intv.end_ms >= intv.start_ms);
        }

        validatedWords.push({
          word_index: wordIndex,
          text_uthmani: String(rawWord.text_uthmani || '').trim(),
          start_ms: wStartMs,
          end_ms: wEndMs,
          matched: typeof rawWord.matched === 'boolean' ? rawWord.matched : undefined,
          intervals,
        });
      }
    }

    let timelineSegments: WhisperAyahTiming['timeline_segments'] = undefined;
    if (Array.isArray(rawAyah.timeline_segments) && rawAyah.timeline_segments.length > 0) {
      timelineSegments = rawAyah.timeline_segments
        .map((seg: any) => ({
          word_index: Number(seg.word_index || 1),
          text_uthmani: seg.text_uthmani ? String(seg.text_uthmani).trim() : undefined,
          start_ms: Number(seg.start_ms || 0),
          end_ms: Number(seg.end_ms || 0),
          is_repeat: Boolean(seg.is_repeat),
        }))
        .filter((seg: any) => !isNaN(seg.start_ms) && !isNaN(seg.end_ms) && seg.end_ms >= seg.start_ms);
    }

    validatedAyahs.push({
      ayah_number: ayahNumber,
      text_uthmani: String(rawAyah.text_uthmani || ''),
      start_ms: startMs,
      end_ms: endMs,
      duration_ms: durationMs,
      word_count: validatedWords.length || Number(rawAyah.word_count || 0),
      words: validatedWords,
      timeline_segments: timelineSegments,
    });
  }

  // 6. Build Manifest
  const manifest: WhisperTimestampManifest = {
    surah_number: surahNumber,
    surah_name_ar: String(parsed.surah_name_ar || ''),
    surah_name_en: String(parsed.surah_name_en || ''),
    start_ayah: startAyah,
    end_ayah: endAyah,
    is_partial: Boolean(parsed.is_partial),
    total_duration_ms: totalDurationMs,
    parts_processed: parsed.parts_processed !== undefined ? Number(parsed.parts_processed) : undefined,
    model_used: parsed.model_used ? String(parsed.model_used) : undefined,
    model_choice: parsed.model_choice ? String(parsed.model_choice) : undefined,
    requested_model_choice: parsed.requested_model_choice ? String(parsed.requested_model_choice) : undefined,
    fallback_used: typeof parsed.fallback_used === 'boolean' ? parsed.fallback_used : undefined,
    device: parsed.device ? String(parsed.device) : undefined,
    compute_type: parsed.compute_type ? String(parsed.compute_type) : undefined,
    preamble: parsePreambleMeta(parsed.preamble),
    ayahs: validatedAyahs,
    is_video: parsed.is_video !== undefined ? Boolean(parsed.is_video) : undefined,
    video_url: parseOptionalUrl(parsed.video_url),
    audio_url: parseOptionalUrl(parsed.audio_url),
    filename: typeof parsed.filename === 'string' && parsed.filename.trim() ? parsed.filename.trim() : undefined,
  };

  return {
    success: true,
    data: manifest,
  };
}

/**
 * Validates a multi-segment Salat Jama'ah prayer manifest.
 */
function validateSalatJammatManifest(parsed: any): ParseResult {
  const totalDurationMs = Number(parsed.total_duration_ms);
  if (isNaN(totalDurationMs) || totalDurationMs <= 0) {
    return {
      success: false,
      error: `Invalid total_duration_ms: "${parsed.total_duration_ms}". Must be a positive millisecond duration.`,
    };
  }

  if (!Array.isArray(parsed.segments) || parsed.segments.length === 0) {
    return {
      success: false,
      error: 'Salat Jama\'ah JSON must contain a non-empty "segments" array.',
    };
  }

  const validatedSegments: WhisperSalatSegment[] = [];
  const allAyahsCollected: WhisperSalatAyahTiming[] = [];

  for (let s = 0; s < parsed.segments.length; s++) {
    const rawSeg = parsed.segments[s];
    const segmentId = Number(rawSeg.segment_id ?? s + 1);
    const surahNumber = Number(rawSeg.surah_number);

    if (!Number.isInteger(surahNumber) || surahNumber < 1 || surahNumber > 114) {
      return {
        success: false,
        error: `Segment ${segmentId} ("${rawSeg.label}") has invalid surah_number: "${rawSeg.surah_number}". Must be 1 to 114.`,
      };
    }

    if (!Array.isArray(rawSeg.ayahs) || rawSeg.ayahs.length === 0) {
      return {
        success: false,
        error: `Segment ${segmentId} ("${rawSeg.label}") must contain a non-empty "ayahs" array.`,
      };
    }

    const startAyah = Number(rawSeg.start_ayah ?? rawSeg.ayahs[0]?.ayah_number ?? 1);
    const endAyah = Number(rawSeg.end_ayah ?? rawSeg.ayahs[rawSeg.ayahs.length - 1]?.ayah_number ?? startAyah);
    const label = String(rawSeg.label || `Segment ${segmentId}`);
    const surahNameAr = String(rawSeg.surah_name_ar || '');
    const surahNameEn = String(rawSeg.surah_name_en || '');

    const validatedAyahs: WhisperSalatAyahTiming[] = [];
    for (let i = 0; i < rawSeg.ayahs.length; i++) {
      const rawAyah = rawSeg.ayahs[i];
      const ayahNumber = Number(rawAyah.ayah_number);
      if (!Number.isInteger(ayahNumber)) {
        return {
          success: false,
          error: `Ayah item at index ${i} in segment ${segmentId} is missing a valid "ayah_number".`,
        };
      }

      const startMs = Number(rawAyah.start_ms);
      const endMs = Number(rawAyah.end_ms);
      if (isNaN(startMs) || isNaN(endMs) || startMs < 0 || endMs < startMs) {
        return {
          success: false,
          error: `Ayah ${ayahNumber} in segment ${segmentId} has invalid start/end timestamps.`,
        };
      }

      const durationMs = Number(rawAyah.duration_ms) || (endMs - startMs);

      const validatedWords: WhisperAyahTiming['words'] = [];
      if (Array.isArray(rawAyah.words)) {
        for (let w = 0; w < rawAyah.words.length; w++) {
          const rawWord = rawAyah.words[w];
          const wordIndex = Number(rawWord.word_index ?? w + 1);
          const wStartMs = Number(rawWord.start_ms);
          const wEndMs = Number(rawWord.end_ms);
          if (isNaN(wStartMs) || isNaN(wEndMs)) {
            return {
              success: false,
              error: `Word at index ${w} in Ayah ${ayahNumber} has invalid timestamps.`,
            };
          }

          let intervals: WhisperWordTiming['intervals'] = undefined;
          if (Array.isArray(rawWord.intervals) && rawWord.intervals.length > 0) {
            intervals = rawWord.intervals
              .map((intv: any) => ({
                start_ms: Number(intv.start_ms || 0),
                end_ms: Number(intv.end_ms || 0),
                is_repeat: Boolean(intv.is_repeat),
              }))
              .filter((intv: any) => !isNaN(intv.start_ms) && !isNaN(intv.end_ms) && intv.end_ms >= intv.start_ms);
          }

          validatedWords.push({
            word_index: wordIndex,
            text_uthmani: String(rawWord.text_uthmani || '').trim(),
            start_ms: wStartMs,
            end_ms: wEndMs,
            matched: typeof rawWord.matched === 'boolean' ? rawWord.matched : undefined,
            intervals,
          });
        }
      }

      let timelineSegments: WhisperAyahTiming['timeline_segments'] = undefined;
      if (Array.isArray(rawAyah.timeline_segments) && rawAyah.timeline_segments.length > 0) {
        timelineSegments = rawAyah.timeline_segments
          .map((seg: any) => ({
            word_index: Number(seg.word_index || 1),
            text_uthmani: seg.text_uthmani ? String(seg.text_uthmani).trim() : undefined,
            start_ms: Number(seg.start_ms || 0),
            end_ms: Number(seg.end_ms || 0),
            is_repeat: Boolean(seg.is_repeat),
          }))
          .filter((seg: any) => !isNaN(seg.start_ms) && !isNaN(seg.end_ms) && seg.end_ms >= seg.start_ms);
      }

      const salatAyah: WhisperSalatAyahTiming = {
        ayah_number: ayahNumber,
        text_uthmani: String(rawAyah.text_uthmani || ''),
        start_ms: startMs,
        end_ms: endMs,
        duration_ms: durationMs,
        word_count: validatedWords.length || Number(rawAyah.word_count || 0),
        words: validatedWords,
        timeline_segments: timelineSegments,
        segment_id: segmentId,
        segment_label: label,
        surah_number: surahNumber,
        surah_name_en: surahNameEn,
        surah_name_ar: surahNameAr,
      };

      validatedAyahs.push(salatAyah);
      allAyahsCollected.push(salatAyah);
    }

    const startMs = Number(rawSeg.start_ms ?? rawSeg.ayahs[0]?.start_ms ?? 0);
    const endMs = Number(rawSeg.end_ms ?? rawSeg.ayahs[rawSeg.ayahs.length - 1]?.end_ms ?? 0);
    const durationMs = Number(rawSeg.duration_ms ?? (endMs - startMs));

    validatedSegments.push({
      segment_id: segmentId,
      label,
      surah_number: surahNumber,
      surah_name_ar: surahNameAr,
      surah_name_en: surahNameEn,
      start_ayah: startAyah,
      end_ayah: endAyah,
      is_partial: Boolean(rawSeg.is_partial),
      start_sec: Number(rawSeg.start_sec ?? startMs / 1000),
      end_sec: Number(rawSeg.end_sec ?? endMs / 1000),
      start_ms: startMs,
      end_ms: endMs,
      duration_ms: durationMs,
      preamble: parsePreambleMeta(rawSeg.preamble),
      ayahs: validatedAyahs,
    });
  }

  const manifest: SalatJammatManifest = {
    mode: 'salat_jammat',
    total_duration_ms: totalDurationMs,
    segments_count: validatedSegments.length,
    model_used: parsed.model_used ? String(parsed.model_used) : undefined,
    model_choice: parsed.model_choice ? String(parsed.model_choice) : undefined,
    requested_model_choice: parsed.requested_model_choice ? String(parsed.requested_model_choice) : undefined,
    fallback_used: typeof parsed.fallback_used === 'boolean' ? parsed.fallback_used : undefined,
    device: parsed.device ? String(parsed.device) : undefined,
    compute_type: parsed.compute_type ? String(parsed.compute_type) : undefined,
    segments: validatedSegments,
    all_ayahs: allAyahsCollected,
    is_video: parsed.is_video !== undefined ? Boolean(parsed.is_video) : undefined,
    video_url: parseOptionalUrl(parsed.video_url),
    audio_url: parseOptionalUrl(parsed.audio_url),
    filename: typeof parsed.filename === 'string' && parsed.filename.trim() ? parsed.filename.trim() : undefined,
  };

  return {
    success: true,
    data: manifest,
  };
}

const BASMALA_SKELETONS = ['بسم', 'الله', 'الرحمن', 'الرحيم'];

export type ManifestBismillahLocation = 'ayah-1' | 'preamble' | 'none';

export interface ManifestPreambleInfo {
  hasIstiadha: boolean;
  istiadha: WhisperPreambleItem | null;
  /** True when Bismillah exists in the JSON (either as a separate preamble or as Ayah 1 of Al-Fatihah). */
  hasBismillah: boolean;
  /** Distinguishes separate preamble Basmala vs Surah 1 Ayah 1 Bismillah vs absent. */
  bismillahLocation: ManifestBismillahLocation;
  /** Separate preamble Basmala item (only populated when bismillahLocation === 'preamble'). */
  bismillah: WhisperPreambleItem | null;
  /** Ayah 1 timing when Surah 1 includes Bismillah as verse 1 (bismillahLocation === 'ayah-1'). */
  bismillahAyah1: WhisperAyahTiming | null;
}

function isUsablePreambleItem(item: WhisperPreambleItem | null | undefined): item is WhisperPreambleItem {
  if (!item) return false;
  return item.end_ms > item.start_ms || item.duration_ms > 0;
}

/**
 * Single source of truth for inspecting Isti'adha and Bismillah presence in a single-surah manifest.
 * Explicitly detects Surah Al-Fatihah (1) where Ayah 1 IS Bismillah, preventing double Bismillah
 * even if an aligner emits `preamble.has_basmala: true` alongside Ayah 1.
 */
export function inspectManifestPreamble(
  manifest: WhisperTimestampManifest | null | undefined
): ManifestPreambleInfo {
  if (!manifest) {
    return {
      hasIstiadha: false,
      istiadha: null,
      hasBismillah: false,
      bismillahLocation: 'none',
      bismillah: null,
      bismillahAyah1: null,
    };
  }

  const rawIstiadha = manifest.preamble?.istiadha || null;
  const hasIstiadha = Boolean(manifest.preamble?.has_istiadha && isUsablePreambleItem(rawIstiadha));
  const istiadha = hasIstiadha ? rawIstiadha : null;

  // Surah 9 (At-Tawbah) never has Bismillah
  if (manifest.surah_number === 9) {
    return {
      hasIstiadha,
      istiadha,
      hasBismillah: false,
      bismillahLocation: 'none',
      bismillah: null,
      bismillahAyah1: null,
    };
  }

  // Surah 1 (Al-Fatihah): if Ayah 1 is present in ayahs[], Bismillah IS Ayah 1 (never add a second preamble)
  if (manifest.surah_number === 1) {
    const ayah1 = (manifest.ayahs || []).find((a) => a.ayah_number === 1) || null;
    if (ayah1) {
      return {
        hasIstiadha,
        istiadha,
        hasBismillah: true,
        bismillahLocation: 'ayah-1',
        bismillah: null,
        bismillahAyah1: ayah1,
      };
    }
  }

  const rawBasmala = manifest.preamble?.basmala || null;
  if (manifest.preamble?.has_basmala && isUsablePreambleItem(rawBasmala)) {
    return {
      hasIstiadha,
      istiadha,
      hasBismillah: true,
      bismillahLocation: 'preamble',
      bismillah: rawBasmala,
      bismillahAyah1: null,
    };
  }

  return {
    hasIstiadha,
    istiadha,
    hasBismillah: false,
    bismillahLocation: 'none',
    bismillah: null,
    bismillahAyah1: null,
  };
}

/**
 * Adapts a Surah 1 Ayah 1 timing entry into a WhisperPreambleItem so it can drive
 * the Bismillah opening animation when a user starts display from Ayah 2.
 */
export function ayahTimingToPreambleItem(ayah: WhisperAyahTiming): WhisperPreambleItem {
  return {
    text: ayah.text_uthmani,
    start_ms: ayah.start_ms,
    end_ms: ayah.end_ms,
    duration_ms: ayah.duration_ms || Math.max(0, ayah.end_ms - ayah.start_ms),
    word_count: ayah.word_count || ayah.words?.length,
    words: ayah.words,
    timeline_segments: ayah.timeline_segments,
  };
}

function normalizeArabicSkeleton(text: string): string {
  return (text || '')
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u06DF-\u06E8\u06EA-\u06FC\uFD3E\uFD3F\u06DD\u06DE\u06E9\u200C-\u200F]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[^\u0621-\u064A]/g, '');
}

/**
 * Reconciles Uthmani timestamp word indices against the displayed Quran script's spoken words
 * (handling Sajdah markers, rare Uthmani/QPC compound splits like 2:181 or 37:130, and
 * phantom leading Basmala words injected in certain surah manifests like 95:1 / 97:1).
 */
export function reconcileSegmentsToSpokenWords(
  segments: WordSegment[],
  ayahTiming: WhisperAyahTiming,
  spokenWords?: Array<{ word: number; text: string; isAyahEnd?: boolean }>
): WordSegment[] {
  if (!segments || segments.length === 0 || !spokenWords) return segments;
  const activeSpoken = spokenWords.filter((w) => !w.isAyahEnd);
  if (activeSpoken.length === 0) return segments;

  const jsonWords = ayahTiming.words || [];
  const N = activeSpoken.length;
  const M = jsonWords.length;

  // Fast path: exact word-count match and no out-of-range wordIndex
  if (M === N && segments.every((s) => s.wordIndex >= 1 && s.wordIndex <= N)) {
    return segments;
  }

  let working = segments.map((s) => ({ ...s }));
  let workingJson = jsonWords;

  // Handle phantom leading Basmala 4-word prefix inside Ayah 1 (e.g. Surahs 95 & 97 Uthmani source)
  if (
    ayahTiming.ayah_number === 1 &&
    M === N + 4 &&
    workingJson.length >= 4 &&
    workingJson
      .slice(0, 4)
      .every((jw, idx) => normalizeArabicSkeleton(jw.text_uthmani).includes(BASMALA_SKELETONS[idx]))
  ) {
    working = working.map((seg) => ({
      ...seg,
      wordIndex: seg.wordIndex <= 4 ? 1 : seg.wordIndex - 4,
    }));
    workingJson = workingJson.slice(4);
  }

  const W = workingJson.length;
  if (W === N) {
    return mergeContiguousSameWord(
      working.map((s) => ({ ...s, wordIndex: Math.max(1, Math.min(N, s.wordIndex)) }))
    );
  }

  // Handle trailing standalone Sajdah / stop glyph token (e.g. "۩") when M === N + 1
  if (
    W === N + 1 &&
    workingJson.length > 0 &&
    normalizeArabicSkeleton(workingJson[workingJson.length - 1].text_uthmani) === ''
  ) {
    return mergeContiguousSameWord(
      working.map((s) => ({ ...s, wordIndex: Math.max(1, Math.min(N, s.wordIndex)) }))
    );
  }

  // Skeleton alignment map between jsonIndex (1..W) -> target spoken wordIndex array (1..N)
  const mapping = new Map<number, number[]>();
  let j = 0;
  let i = 0;

  while (j < W && i < N) {
    const jSkel = normalizeArabicSkeleton(workingJson[j].text_uthmani);
    const iSkel = normalizeArabicSkeleton(activeSpoken[i].text);

    if (!jSkel) {
      // Non-letter symbol token (like standalone Sajdah sign): attach to closest active word
      mapping.set(j + 1, [Math.min(N, i > 0 ? i : 1)]);
      j++;
      continue;
    }

    if (!iSkel) {
      i++;
      continue;
    }

    if (jSkel === iSkel) {
      mapping.set(j + 1, [i + 1]);
      j++;
      i++;
      continue;
    }

    // 1 JSON word split across 2 displayed DB words (e.g. بَعْدَمَا -> بَعْدَ + مَا)
    if (i + 1 < N) {
      const iNextSkel = normalizeArabicSkeleton(activeSpoken[i + 1].text);
      if (jSkel === iSkel + iNextSkel || (jSkel.startsWith(iSkel) && (iSkel + iNextSkel).length >= 3 && jSkel.includes(iNextSkel))) {
        mapping.set(j + 1, [i + 1, i + 2]);
        j++;
        i += 2;
        continue;
      }
    }

    // 2 JSON words merged into 1 displayed DB word (e.g. إِلْ + يَاسِينَ -> إِلْيَاسِينَ)
    if (j + 1 < W) {
      const jNextSkel = normalizeArabicSkeleton(workingJson[j + 1].text_uthmani);
      if (jSkel + jNextSkel === iSkel || (iSkel.startsWith(jSkel) && (jSkel + jNextSkel).length >= 3 && iSkel.includes(jNextSkel))) {
        mapping.set(j + 1, [i + 1]);
        mapping.set(j + 2, [i + 1]);
        j += 2;
        i++;
        continue;
      }
    }

    // Fallback advance one pair proportionally
    mapping.set(j + 1, [i + 1]);
    j++;
    i++;
  }

  while (j < W) {
    mapping.set(j + 1, [N]);
    j++;
  }

  const mapped: WordSegment[] = [];
  for (const seg of working) {
    const jsonIdx = Math.max(1, Math.min(Math.max(1, W), seg.wordIndex));
    const targets = mapping.get(jsonIdx) || [
      W > 0 ? Math.max(1, Math.min(N, 1 + Math.floor(((jsonIdx - 1) * N) / W))) : 1,
    ];
    if (targets.length === 1) {
      mapped.push({
        wordIndex: targets[0],
        startMs: seg.startMs,
        endMs: seg.endMs,
      });
    } else {
      const dur = Math.max(20, seg.endMs - seg.startMs);
      const step = dur / targets.length;
      targets.forEach((targetWordIdx, tIdx) => {
        const sMs = Math.round(seg.startMs + tIdx * step);
        const eMs = tIdx === targets.length - 1 ? seg.endMs : Math.round(seg.startMs + (tIdx + 1) * step);
        mapped.push({
          wordIndex: targetWordIdx,
          startMs: sMs,
          endMs: Math.max(sMs + 10, eMs),
        });
      });
    }
  }

  return mergeContiguousSameWord(mapped);
}

function mergeContiguousSameWord(segments: WordSegment[]): WordSegment[] {
  if (segments.length <= 1) return segments;
  const sorted = [...segments].sort((a, b) => a.startMs - b.startMs);
  const out: WordSegment[] = [sorted[0]];
  for (let idx = 1; idx < sorted.length; idx++) {
    const prev = out[out.length - 1];
    const curr = sorted[idx];
    if (prev.wordIndex === curr.wordIndex && curr.startMs - prev.endMs <= 200) {
      prev.endMs = Math.max(prev.endMs, curr.endMs);
    } else {
      out.push(curr);
    }
  }
  return out;
}

/**
 * Converts global absolute word timestamps of an Ayah into relative WordSegment timestamps
 * where segment.startMs is measured from 0 to ayahDurationMs.
 */
export function convertAyahToRelativeSegments(
  ayahTiming: WhisperAyahTiming,
  speed: number = 1.0,
  baseOffsetMs?: number,
  spokenWords?: Array<{ word: number; text: string; isAyahEnd?: boolean }>
): WordSegment[] {
  const safeSpeed = Math.max(0.5, Math.min(2.0, speed));
  const baseStartMs = baseOffsetMs !== undefined ? baseOffsetMs : ayahTiming.start_ms;

  const rawSegments: WordSegment[] = [];

  // 1. If explicit timeline_segments is present (contains full chronological stream including repeats)
  if (Array.isArray(ayahTiming.timeline_segments) && ayahTiming.timeline_segments.length > 0) {
    for (const seg of ayahTiming.timeline_segments) {
      rawSegments.push({
        wordIndex: seg.word_index,
        startMs: Math.max(0, Math.round((seg.start_ms - baseStartMs) / safeSpeed)),
        endMs: Math.max(0, Math.round((seg.end_ms - baseStartMs) / safeSpeed)),
      });
    }
  } else if (Array.isArray(ayahTiming.words)) {
    // 2. Otherwise expand words, unpacking multiple intervals for repeated words if present
    for (const w of ayahTiming.words) {
      if (Array.isArray(w.intervals) && w.intervals.length > 0) {
        for (const intv of w.intervals) {
          rawSegments.push({
            wordIndex: w.word_index,
            startMs: Math.max(0, Math.round((intv.start_ms - baseStartMs) / safeSpeed)),
            endMs: Math.max(0, Math.round((intv.end_ms - baseStartMs) / safeSpeed)),
          });
        }
      } else {
        rawSegments.push({
          wordIndex: w.word_index,
          startMs: Math.max(0, Math.round((w.start_ms - baseStartMs) / safeSpeed)),
          endMs: Math.max(0, Math.round((w.end_ms - baseStartMs) / safeSpeed)),
        });
      }
    }
  }

  // Strictly sort chronological sequence so repeats naturally trigger at their exact spoken frames
  rawSegments.sort((a, b) => a.startMs - b.startMs);

  return reconcileSegmentsToSpokenWords(rawSegments, ayahTiming, spokenWords);
}

/**
 * Creates relative word segments for a preamble phrase (Isti'adha or Basmala) from preamble data.
 * Prioritizes chronological timeline_segments (including repeats) or word-level acoustic timestamps
 * from recitation_processor, falling back to syllabic weighting when word timestamps are absent.
 */
export function convertPreambleToRelativeSegments(
  preamble: WhisperPreambleItem,
  speed: number = 1.0,
  baseOffsetMs: number = 0,
  kind: 'bismillah' | 'taawwudh' = 'bismillah'
): WordSegment[] {
  const safeSpeed = Math.max(0.5, Math.min(2.0, speed));
  const rawSegments: WordSegment[] = [];

  // 1. Chronological timeline_segments (supports exact acoustic timing + repetitions)
  if (Array.isArray(preamble.timeline_segments) && preamble.timeline_segments.length > 0) {
    for (const seg of preamble.timeline_segments) {
      rawSegments.push({
        wordIndex: seg.word_index,
        startMs: Math.max(0, Math.round((seg.start_ms - baseOffsetMs) / safeSpeed)),
        endMs: Math.max(0, Math.round((seg.end_ms - baseOffsetMs) / safeSpeed)),
      });
    }
    rawSegments.sort((a, b) => a.startMs - b.startMs);
    return rawSegments;
  }

  // 2. Word-level intervals / timestamps
  if (Array.isArray(preamble.words) && preamble.words.length > 0) {
    for (const w of preamble.words) {
      if (Array.isArray(w.intervals) && w.intervals.length > 0) {
        for (const intv of w.intervals) {
          rawSegments.push({
            wordIndex: w.word_index,
            startMs: Math.max(0, Math.round((intv.start_ms - baseOffsetMs) / safeSpeed)),
            endMs: Math.max(0, Math.round((intv.end_ms - baseOffsetMs) / safeSpeed)),
          });
        }
      } else {
        rawSegments.push({
          wordIndex: w.word_index,
          startMs: Math.max(0, Math.round((w.start_ms - baseOffsetMs) / safeSpeed)),
          endMs: Math.max(0, Math.round((w.end_ms - baseOffsetMs) / safeSpeed)),
        });
      }
    }
    rawSegments.sort((a, b) => a.startMs - b.startMs);
    return rawSegments;
  }

  // 3. Phonetic interpolation fallback
  const startOffsetMs = Math.max(0, Math.round(((preamble.start_ms || 0) - baseOffsetMs) / safeSpeed));
  const endOffsetMs = Math.max(
    startOffsetMs + 100,
    Math.round(((preamble.end_ms || preamble.duration_ms || 0) - baseOffsetMs) / safeSpeed)
  );
  const recitationDurationMs = endOffsetMs - startOffsetMs;

  const weights =
    kind === 'taawwudh'
      ? [0.18, 0.20, 0.12, 0.25, 0.25] // A'uzu (18%), Billahi (20%), mina (12%), ash-Shaytani (25%), ar-Rajeem (25%)
      : [0.15, 0.25, 0.30, 0.30]; // Bism (15%), Allahi (25%), Al-Rahmani (30%), Al-Rahim (30%)

  const segments: WordSegment[] = [];
  let cursor = startOffsetMs;
  for (let i = 0; i < weights.length; i++) {
    const nextCursor =
      i === weights.length - 1
        ? endOffsetMs
        : Math.min(endOffsetMs, cursor + Math.round(recitationDurationMs * weights[i]));
    segments.push({
      wordIndex: i + 1,
      startMs: cursor,
      endMs: Math.max(cursor + 40, nextCursor),
    });
    cursor = segments[segments.length - 1].endMs;
  }
  return segments;
}

/**
 * Backward-compatible alias for Bismillah preface word segments.
 */
export function convertBasmalaToRelativeSegments(
  basmala: WhisperPreambleItem,
  speed: number = 1.0,
  baseOffsetMs: number = 0
): WordSegment[] {
  return convertPreambleToRelativeSegments(basmala, speed, baseOffsetMs, 'bismillah');
}

/**
 * Formats milliseconds into human-readable minutes:seconds.milliseconds or minutes:seconds.
 */
export function formatDurationMs(ms: number): string {
  if (isNaN(ms) || ms < 0) return '00:00';
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  const millis = Math.floor(ms % 1000);

  const mm = String(minutes).padStart(2, '0');
  const ss = String(seconds).padStart(2, '0');
  const mmm = String(millis).padStart(3, '0');

  return `${mm}:${ss}.${mmm}`;
}

/**
 * Format total seconds into MM:SS or HH:MM:SS.
 */
export function formatTimeCode(seconds: number): string {
  const totalSec = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;

  const pad = (n: number) => String(n).padStart(2, '0');

  if (hrs > 0) {
    return `${hrs}:${pad(mins)}:${pad(secs)}`;
  }
  return `${pad(mins)}:${pad(secs)}`;
}

/**
 * Allocates integer composition frames using cumulative wall-clock targets rather than
 * independent per-item round(), eliminating cumulative frame drift over hour-long recordings.
 */
export function allocateWallClockFrames(
  absEndMs: number,
  originMs: number,
  cumulativeFrames: number,
  fps: number,
  speed: number = 1.0,
  minFrames: number = 1
): { durationInFrames: number; nextCumulativeFrames: number; frameAlignedStartMs: number } {
  const safeSpeed = Math.max(0.5, Math.min(2.0, speed));
  const safeFps = Math.max(1, fps);
  const frameAlignedStartMs = originMs + (cumulativeFrames / safeFps) * 1000 * safeSpeed;
  const targetEndFrame = Math.round(((absEndMs - originMs) / 1000 / safeSpeed) * safeFps);
  const durationInFrames = Math.max(minFrames, targetEndFrame - cumulativeFrames);
  return {
    durationInFrames,
    nextCumulativeFrames: cumulativeFrames + durationInFrames,
    frameAlignedStartMs,
  };
}
