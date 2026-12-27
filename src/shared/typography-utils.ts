import {
  VideoTemplateConfig,
  AyahFontOverride,
  QuranWord,
  AyahSequenceData,
  AyahChunk,
  WordSegment,
  ArabicShadowStrength,
} from './types';

function parseHexRgb(hex: string): [number, number, number] | null {
  if (!hex || typeof hex !== 'string') return null;
  const clean = hex.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    return [
      parseInt(clean[0] + clean[0], 16),
      parseInt(clean[1] + clean[1], 16),
      parseInt(clean[2] + clean[2], 16),
    ];
  }
  if (/^[0-9a-fA-F]{6}$/.test(clean)) {
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16),
    ];
  }
  return null;
}

/** Smoothly mixes two hex colors by t in [0, 1]. */
export function mixHexColors(fromHex: string, toHex: string, t: number): string {
  const ratio = Math.max(0, Math.min(1, t));
  if (ratio <= 0.005) return fromHex;
  if (ratio >= 0.995) return toHex;
  const a = parseHexRgb(fromHex);
  const b = parseHexRgb(toHex);
  if (!a || !b) return ratio >= 0.5 ? toHex : fromHex;
  const r = Math.round(a[0] + (b[0] - a[0]) * ratio);
  const g = Math.round(a[1] + (b[1] - a[1]) * ratio);
  const bl = Math.round(a[2] + (b[2] - a[2]) * ratio);
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${bl.toString(16).padStart(2, '0')}`;
}

/** Separates clean Arabic word glyphs from trailing Waqf stop marks for collision-free RTL spacing. */
export function splitWordAndWaqf(word: QuranWord): { wordBody: string; waqfMark?: string } {
  const baseText = (word.text || '')
    .replace(/\uFDF0/g, 'ۖ')
    .replace(/\uFDF1/g, 'ۚ')
    .replace(/[\uFD00-\uFDFF]/g, '')
    .trim();

  if (word.waqfMark) {
    return { wordBody: baseText, waqfMark: word.waqfMark };
  }

  const waqfMatch = baseText.match(/[\s\u200C\u200D]*([\u0615\u06D6-\u06DC\u06EC]+)$/);
  if (waqfMatch && waqfMatch.index !== undefined && waqfMatch.index > 0) {
    const wordBody = baseText.slice(0, waqfMatch.index).trim();
    if (wordBody) {
      return { wordBody, waqfMark: waqfMatch[1] };
    }
  }
  return { wordBody: baseText, waqfMark: undefined };
}

/** Computes active word transition weight [0..1] for smooth multi-frame highlight fades. */
export function computeWordHighlightStrength(
  wordIndex: number,
  segments: WordSegment[] | undefined,
  currentMs: number,
  activeWordIndex: number,
  transitionMs: number = 110
): number {
  if (!segments || segments.length === 0) return 0;
  if (transitionMs <= 5) {
    return wordIndex === activeWordIndex ? 1 : 0;
  }

  if (wordIndex === activeWordIndex) {
    const activeSeg =
      segments.find(
        (s) => s.wordIndex === wordIndex && currentMs >= s.startMs && currentMs <= s.endMs
      ) ||
      segments
        .filter((s) => s.wordIndex === wordIndex && s.endMs <= currentMs)
        .pop();
    if (!activeSeg) return 1;
    const dur = Math.max(40, activeSeg.endMs - activeSeg.startMs);
    const fadeIn = Math.min(transitionMs, dur * 0.45);
    const elapsed = Math.max(0, currentMs - activeSeg.startMs);
    return Math.max(0.2, Math.min(1, elapsed / Math.max(16, fadeIn)));
  }

  // Smooth cool-down tail when word just finished speaking
  const justEnded = segments
    .filter(
      (s) =>
        s.wordIndex === wordIndex &&
        s.endMs <= currentMs &&
        currentMs - s.endMs < transitionMs
    )
    .pop();
  if (!justEnded) return 0;
  return Math.max(0, Math.min(1, 1 - (currentMs - justEnded.endMs) / transitionMs));
}

/** Builds clean multi-layer drop shadow CSS paired with optional active neon glow. */
export function getArabicShadowCss(
  strength: ArabicShadowStrength | undefined,
  activeColor: string,
  highlightStrength: number,
  enableGlow: boolean
): string {
  const baseShadow =
    strength === 'soft'
      ? '0 2px 8px rgba(0,0,0,0.55)'
      : strength === 'deep'
      ? '0 2px 4px rgba(0,0,0,0.92), 0 4px 16px rgba(0,0,0,0.78), 0 0 28px rgba(0,0,0,0.55)'
      : '0 2px 10px rgba(0,0,0,0.75), 0 0 18px rgba(0,0,0,0.45)';

  if (!enableGlow || highlightStrength <= 0.05) {
    return baseShadow;
  }

  const outerBlur = Math.round(24 * highlightStrength);
  const innerBlur = Math.round(10 * highlightStrength);
  return `0 0 ${outerBlur}px ${activeColor}, 0 0 ${innerBlur}px ${activeColor}, ${baseShadow}`;
}

export interface ComputedFontSizes {
  arabicFontSize: number;
  primaryFontSize: number;
  secondaryFontSize: number;
  isAutoScaled: boolean;
}

/**
 * Dynamically computes optimal font sizes for Arabic scripture, primary translation,
 * and secondary translation based on ayah/chunk length, global textScaleMultiplier,
 * and canvas aspect ratio.
 * Ensures long verses fit comfortably without screen clipping, while keeping short verses prominent.
 */
export function computeAdaptiveFontSizes(
  config: Partial<VideoTemplateConfig>,
  ayahData?: {
    words?: QuranWord[];
    primaryTranslation?: string;
    secondaryTranslation?: string;
  } | null,
  override?: AyahFontOverride
): ComputedFontSizes {
  // Global text scale multiplier (default 1.0, recommended 1.45x - 1.5x for mobile)
  const scaleMultiplier = Math.max(0.6, Math.min(2.5, config.textScaleMultiplier ?? 1.0));

  const baseArabic = Math.round((config.arabicFontSize || 56) * scaleMultiplier * 100) / 100;
  const basePrimary = Math.round((config.primaryFontSize || 26) * scaleMultiplier * 100) / 100;
  const baseSecondary = Math.round((config.secondaryFontSize || 21) * scaleMultiplier * 100) / 100;

  // If auto-adjust is disabled by user config, use explicit base or override values
  if (config.autoAdjustFontSizeByLength === false) {
    return {
      arabicFontSize: override?.arabicFontSize ?? baseArabic,
      primaryFontSize: override?.primaryFontSize ?? basePrimary,
      secondaryFontSize: override?.secondaryFontSize ?? baseSecondary,
      isAutoScaled: false,
    };
  }

  // Count words and characters
  const words = ayahData?.words || [];
  const wordCount = words.length;

  const primaryText = (ayahData?.primaryTranslation || '').trim();
  const secondaryText = (ayahData?.secondaryTranslation || '').trim();
  const primaryCharCount = primaryText.length;
  const secondaryCharCount = secondaryText.length;

  // Active translations
  const showPrimary = config.showPrimaryTranslation !== false && Boolean(primaryText);
  const showSecondary = config.showSecondaryTranslation !== false && Boolean(secondaryText);
  const activeTranslations = (showPrimary ? 1 : 0) + (showSecondary ? 1 : 0);

  // 1. Arabic scale factor based on word count
  // 1-6 words: 1.0 (e.g. 56px * 1.5 = 84px)
  // 7-12 words: ~0.94 - 0.88
  // 13-22 words: ~0.88 - 0.76
  // 23-35 words: ~0.76 - 0.65
  // 36-55 words: ~0.65 - 0.54
  // 56-85 words: ~0.54 - 0.44
  // > 85 words: down to 0.38 min
  let arabicScale = 1.0;
  if (wordCount <= 6) {
    arabicScale = 1.0;
  } else if (wordCount <= 12) {
    arabicScale = 1.0 - ((wordCount - 6) / 6) * 0.10;
  } else if (wordCount <= 22) {
    arabicScale = 0.90 - ((wordCount - 12) / 10) * 0.14;
  } else if (wordCount <= 35) {
    arabicScale = 0.76 - ((wordCount - 22) / 13) * 0.12;
  } else if (wordCount <= 55) {
    arabicScale = 0.64 - ((wordCount - 35) / 20) * 0.12;
  } else if (wordCount <= 85) {
    arabicScale = 0.52 - ((wordCount - 55) / 30) * 0.10;
  } else {
    arabicScale = Math.max(0.38, 0.42 - ((wordCount - 85) / 50) * 0.06);
  }

  // 2. Primary translation (Subtitle) scale factor based on character length
  // 0-60 chars: 1.0
  // 61-120 chars: ~0.90
  // 121-200 chars: ~0.80
  // 201-320 chars: ~0.70
  // 321-480 chars: ~0.60
  // > 480 chars: down to ~0.48 min
  let primaryScale = 1.0;
  if (primaryCharCount <= 60) {
    primaryScale = 1.0;
  } else if (primaryCharCount <= 120) {
    primaryScale = 1.0 - ((primaryCharCount - 60) / 60) * 0.10;
  } else if (primaryCharCount <= 200) {
    primaryScale = 0.90 - ((primaryCharCount - 120) / 80) * 0.12;
  } else if (primaryCharCount <= 320) {
    primaryScale = 0.78 - ((primaryCharCount - 200) / 120) * 0.12;
  } else if (primaryCharCount <= 480) {
    primaryScale = 0.66 - ((primaryCharCount - 320) / 160) * 0.12;
  } else {
    primaryScale = Math.max(0.48, 0.54 - ((primaryCharCount - 480) / 300) * 0.08);
  }

  // 3. Secondary translation (English) scale factor based on character length
  // 0-70 chars: 1.0
  // 71-140 chars: ~0.90
  // 141-240 chars: ~0.80
  // 241-380 chars: ~0.70
  // 381-560 chars: ~0.60
  // > 560 chars: down to ~0.48 min
  let secondaryScale = 1.0;
  if (secondaryCharCount <= 70) {
    secondaryScale = 1.0;
  } else if (secondaryCharCount <= 140) {
    secondaryScale = 1.0 - ((secondaryCharCount - 70) / 70) * 0.10;
  } else if (secondaryCharCount <= 240) {
    secondaryScale = 0.90 - ((secondaryCharCount - 140) / 100) * 0.12;
  } else if (secondaryCharCount <= 380) {
    secondaryScale = 0.78 - ((secondaryCharCount - 240) / 140) * 0.12;
  } else if (secondaryCharCount <= 560) {
    secondaryScale = 0.66 - ((secondaryCharCount - 380) / 180) * 0.12;
  } else {
    secondaryScale = Math.max(0.48, 0.54 - ((secondaryCharCount - 560) / 300) * 0.08);
  }

  // 4. Combined vertical layout adjustment:
  // In 16:9 widescreen, height is constrained (1080px). If both translations are active and
  // text is substantial, add a gentle 8% proportional squeeze to prevent edge clipping.
  if (activeTranslations === 2 && (wordCount > 16 || primaryCharCount > 130)) {
    if (config.aspectRatio === '16:9') {
      arabicScale *= 0.92;
      primaryScale *= 0.92;
      secondaryScale *= 0.92;
    }
  }

  // Mobile / high-scale floor protection: ensure minimum bounds scale up with scaleMultiplier
  const isMobile = config.aspectRatio === '9:16' || scaleMultiplier >= 1.35;
  const floorArabic = isMobile ? Math.round(28 * Math.min(1.4, scaleMultiplier)) : 20;
  const floorPrimary = isMobile ? Math.round(16 * Math.min(1.4, scaleMultiplier)) : 12;
  const floorSecondary = isMobile ? Math.round(14 * Math.min(1.4, scaleMultiplier)) : 11;

  const autoArabic = Math.max(floorArabic, Math.round(baseArabic * arabicScale * 100) / 100);
  const autoPrimary = Math.max(floorPrimary, Math.round(basePrimary * primaryScale * 100) / 100);
  const autoSecondary = Math.max(floorSecondary, Math.round(baseSecondary * secondaryScale * 100) / 100);

  return {
    arabicFontSize: override?.arabicFontSize ?? autoArabic,
    primaryFontSize: override?.primaryFontSize ?? autoPrimary,
    secondaryFontSize: override?.secondaryFontSize ?? autoSecondary,
    isAutoScaled:
      override?.arabicFontSize === undefined ||
      override?.primaryFontSize === undefined ||
      override?.secondaryFontSize === undefined,
  };
}

export interface TranslationChunkOptions {
  /** 'sentence-hold' keeps complete sentences intact across Arabic chunks (splitting only oversized sentences).
   *  'weighted-clause' always targets one balanced clause per Arabic chunk using weighted DP. */
  mode?: 'sentence-hold' | 'weighted-clause';
  /** Maximum characters allowed for a held sentence before DP splits it at safe sub-clauses. */
  maxCharsBeforeSplit?: number;
  /** Minimum preferred word count for any split clause (blocks lonely openers like "বল," / "Say,"). */
  minWordsPerChunk?: number;
  /** Minimum preferred character length for any split clause. */
  minCharsPerChunk?: number;
}

interface TextSpan {
  start: number;
  end: number;
}

interface BreakCandidate {
  /** Character offset in the original string where the left side ends / right side starts. */
  pos: number;
  /** Lower penalty = preferred linguistic break (0 = sentence end, 0.08 = ;/—/:, 0.22 = safe comma, 0.9 = space, 100 = blocked). */
  penalty: number;
  tier: 'sentence' | 'major' | 'comma' | 'word';
}

const CLOSING_PUNCT_SET = new Set(["'", '’', '"', '”', ')', ']', '»', '›']);
const OPENING_QUOTE_SET = new Set(['‘', '“', '«', '‹']);
const SENTENCE_END_SET = new Set(['।', '॥', '?', '!', '؟']);
const MAJOR_CLAUSE_SET = new Set([';', '؛', '—', '–']);

const ABBREVIATION_RE =
  /(?:^|[\s(‘"“(\[])(?:Dr|Mr|Mrs|Ms|St|Prof|No|Sr|Jr|vs|etc|e\.g|i\.e|a\.s|r\.a|s\.a\.w|আ|রা|সা|রহ|নং|মো|ড|ই)$/i;

/** Common short discourse / vocative openers (Bengali & English) that must not stand alone as a chunk. */
const DISCOURSE_OPENER_RE =
  /^(?:[‘"“(\[]\s*)?(?:বল|বলো|বলুন|বলেন|হে(?:\s+[^\s,،:;!]+){1,2}|ওহে(?:\s+[^\s,،:;!]+){1,2}|নিশ্চয়|নিশ্চয়ই|নিশ্চয়|নিশ্চয়ই|অবশ্যই|হ্যাঁ|না|সুতরাং|অতএব|আর|কিন্তু|তবে|এবং|তাছাড়া|তাছাড়া|তখন|অতঃপর|জেনে\s+রাখ|জেনে\s+রাখো|স্মরণ\s+কর|স্মরণ\s+করো|শোন|শোনো|দেখ|দেখো|এসো|কসম\s+আল্লাহর|say|indeed|surely|verily|o(?:\s+[^\s,،:;!]+){1,2}|yes|no|so|and|but|then|remember|listen|behold|come)$/i;

/** Conjunctions / clause starters where a last-resort space break reads most naturally. */
const CONJUNCTION_START_RE =
  /^(?:এবং|আর|অথবা|কিন্তু|তবে|যাতে|কারণ|কেননা|তখন|অতঃপর|সুতরাং|অতএব|যে|যারা|যা|যখন|যদি|তাছাড়া|তাছাড়া|যদিও|অথচ|and|but|or|because|so|that|which|who|when|if|then|while|although|yet|for)$/i;

function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

function normalizeWeights(weights: number[]): number[] {
  const safe = weights.map((w) => (Number.isFinite(w) && w > 0 ? w : 1));
  const sum = safe.reduce((acc, w) => acc + w, 0);
  if (sum <= 0) return weights.map(() => 1 / Math.max(1, weights.length));
  return safe.map((w) => w / sum);
}

function isSentencePeriod(text: string, idx: number): boolean {
  const prev = idx > 0 ? text[idx - 1] : '';
  const next = idx + 1 < text.length ? text[idx + 1] : '';

  // Skip decimals like 2.5
  if (/\d/.test(prev) && /\d/.test(next)) return false;

  // Skip ellipsis dots until the last dot of the run
  if (next === '.') return false;

  // Skip common abbreviations / single-letter initials
  const before = text.slice(Math.max(0, idx - 14), idx);
  if (ABBREVIATION_RE.test(before)) return false;

  // Must be followed by end-of-string, closing quote/bracket, or whitespace
  let j = idx + 1;
  while (j < text.length && (text[j] === '.' || CLOSING_PUNCT_SET.has(text[j]))) {
    j++;
  }
  return j >= text.length || /\s/.test(text[j]);
}

function isSpacedDash(text: string, idx: number): boolean {
  if (text[idx] !== '-') return false;
  const prev = idx > 0 ? text[idx - 1] : '';
  const next = idx + 1 < text.length ? text[idx + 1] : '';
  // Never break inside hyphenated words like পিতা-মাতা or চিন্তা-ভাবনা
  return /\s/.test(prev) && /\s/.test(next);
}

/**
 * Splits text into contiguous, zero-loss sentence spans using exact character offsets.
 * Handles Bengali danda (।/॥), Arabic question mark (؟), ?, !, non-abbreviation periods,
 * ellipses, quotes, and parenthetical depth.
 */
function splitIntoSentenceSpans(text: string): TextSpan[] {
  const spans: TextSpan[] = [];
  let spanStart = 0;
  let parenDepth = 0;
  let i = 0;

  while (i < text.length) {
    const ch = text[i];
    if (ch === '(' || ch === '[') {
      parenDepth++;
      i++;
      continue;
    }
    if (ch === ')' || ch === ']') {
      parenDepth = Math.max(0, parenDepth - 1);
      i++;
      continue;
    }

    const isEnd =
      parenDepth === 0 &&
      (SENTENCE_END_SET.has(ch) || (ch === '.' && isSentencePeriod(text, i)));

    if (isEnd) {
      let end = i + 1;
      // Consume consecutive terminators (?!, ..., ।) and attached closing quotes/brackets
      while (
        end < text.length &&
        (SENTENCE_END_SET.has(text[end]) ||
          text[end] === '.' ||
          CLOSING_PUNCT_SET.has(text[end]))
      ) {
        end++;
      }

      // Only commit break if followed by whitespace or end of string
      if (end >= text.length || /\s/.test(text[end])) {
        if (text.slice(spanStart, end).trim()) {
          spans.push({ start: spanStart, end });
        }
        let nextStart = end;
        while (nextStart < text.length && /\s/.test(text[nextStart])) {
          nextStart++;
        }
        spanStart = nextStart;
        i = nextStart;
        continue;
      }
    }
    i++;
  }

  if (spanStart < text.length && text.slice(spanStart).trim()) {
    spans.push({ start: spanStart, end: text.length });
  }

  if (spans.length === 0) {
    return [{ start: 0, end: text.length }];
  }

  // Merge tiny vocative / exclamation openers (e.g. "হে মানুষ!", "হে মু’মিনগণ!", "O believers!")
  // forward into the following sentence so they never stand alone as a 1–2 word subtitle chunk.
  const merged: TextSpan[] = [];
  let iSpan = 0;
  while (iSpan < spans.length) {
    let current = { ...spans[iSpan] };
    while (iSpan < spans.length - 1) {
      const seg = getSegmentText(text, current.start, current.end);
      const segWords = countWords(seg);
      const isTinyOpenerSentence =
        (isShortDiscourseOpener(seg.replace(/[।॥?!؟.]+$/, '').trim()) && segWords <= 3) ||
        (seg.endsWith('!') && segWords <= 3 && seg.length < 28) ||
        (segWords <= 2 && seg.length < 18);
      if (!isTinyOpenerSentence) break;
      iSpan++;
      current.end = spans[iSpan].end;
    }
    merged.push(current);
    iSpan++;
  }

  // Also fold a tiny trailing sentence into the previous sentence if one exists
  if (merged.length >= 2) {
    const last = merged[merged.length - 1];
    const lastSeg = getSegmentText(text, last.start, last.end);
    if (countWords(lastSeg) <= 2 && lastSeg.length < 18) {
      merged[merged.length - 2].end = last.end;
      merged.pop();
    }
  }

  return merged;
}

function getSegmentText(text: string, start: number, end: number): string {
  return text.slice(start, end).trim();
}

function stripLeadingOpenPunct(segment: string): string {
  return segment.replace(/^[‘“"'«‹(\[]+\s*/, '').trim();
}

function isShortDiscourseOpener(leftSegment: string): boolean {
  const withoutTrailingPunct = leftSegment
    .replace(/[,،:;—–\-\s]+$/, '')
    .trim();
  if (!withoutTrailingPunct) return true;
  if (DISCOURSE_OPENER_RE.test(withoutTrailingPunct)) return true;
  return false;
}

/**
 * Collects ranked linguistic break candidates inside [spanStart, spanEnd).
 * Blocks tiny discourse openers (e.g. "বল,", "হে নবী,", "Say,"), protects hyphenated words,
 * and avoids breaking inside short parenthetical glosses or quotations.
 */
function findBreakCandidates(
  text: string,
  spanStart: number,
  spanEnd: number,
  opts: Required<Pick<TranslationChunkOptions, 'minWordsPerChunk' | 'minCharsPerChunk'>>
): BreakCandidate[] {
  const candidates: BreakCandidate[] = [];
  const sentenceSpans = splitIntoSentenceSpans(text.slice(spanStart, spanEnd)).map((s) => ({
    start: spanStart + s.start,
    end: spanStart + s.end,
  }));

  // 1. Add Tier-1 sentence boundaries (zero penalty)
  const sentenceBreakSet = new Set<number>();
  for (let si = 0; si < sentenceSpans.length - 1; si++) {
    const pos = sentenceSpans[si].end;
    sentenceBreakSet.add(pos);
    candidates.push({ pos, penalty: 0, tier: 'sentence' });
  }

  // 2. Scan each sentence for Tier-2 (major clause) and Tier-3 (comma) breaks
  let lastClauseBreakPos = spanStart;
  for (const sSpan of sentenceSpans) {
    let parenDepth = 0;
    let curlyQuoteDepth = 0;
    let inStraightDoubleQuote = false;
    lastClauseBreakPos = sSpan.start;

    const sentenceTrimmed = getSegmentText(text, sSpan.start, sSpan.end);
    const sentenceWordCount = countWords(sentenceTrimmed);

    for (let i = sSpan.start; i < sSpan.end; i++) {
      const ch = text[i];
      if (ch === '(' || ch === '[') {
        parenDepth++;
        continue;
      }
      if (ch === ')' || ch === ']') {
        parenDepth = Math.max(0, parenDepth - 1);
        continue;
      }
      if (OPENING_QUOTE_SET.has(ch)) {
        curlyQuoteDepth++;
        continue;
      }
      if (ch === '’' || ch === '”' || ch === '»' || ch === '›') {
        curlyQuoteDepth = Math.max(0, curlyQuoteDepth - 1);
        continue;
      }
      if (ch === '"') {
        inStraightDoubleQuote = !inStraightDoubleQuote;
        continue;
      }

      const isMajor =
        MAJOR_CLAUSE_SET.has(ch) ||
        isSpacedDash(text, i) ||
        (ch === ':' && (i + 1 >= sSpan.end || /\s/.test(text[i + 1])));
      const isComma =
        (ch === ',' || ch === '\u060C') &&
        (i + 1 >= sSpan.end || /\s/.test(text[i + 1]) || CLOSING_PUNCT_SET.has(text[i + 1]));

      if (!isMajor && !isComma) continue;

      let end = i + 1;
      while (end < sSpan.end && CLOSING_PUNCT_SET.has(text[end])) {
        if (text[end] === '’' || text[end] === '”' || text[end] === '»' || text[end] === '›') {
          curlyQuoteDepth = Math.max(0, curlyQuoteDepth - 1);
        } else if (text[end] === '"') {
          inStraightDoubleQuote = !inStraightDoubleQuote;
        }
        end++;
      }

      // Skip trailing break right at the end of sentence/span
      if (end >= sSpan.end || sentenceBreakSet.has(end)) continue;
      if (!/\s/.test(text[end])) continue;

      const leftFromSentence = getSegmentText(text, sSpan.start, end);
      const rightToSentenceEnd = getSegmentText(text, end, sSpan.end);
      const leftFromPrevClause = getSegmentText(text, lastClauseBreakPos, end);
      const leftWords = countWords(leftFromSentence);
      const rightWords = countWords(rightToSentenceEnd);
      const clauseWords = countWords(leftFromPrevClause);

      let penalty = isMajor ? 0.08 : 0.22;

      // Never isolate short discourse / vocative openers like "বল,", "হে নবী,", "Say," or tiny ";"/":" fragments
      const openerBlocked =
        isShortDiscourseOpener(leftFromSentence) ||
        leftWords < opts.minWordsPerChunk ||
        (isComma && leftFromSentence.length < opts.minCharsPerChunk) ||
        ((isMajor || ch === ':') && leftFromSentence.length < Math.min(18, opts.minCharsPerChunk) && sentenceWordCount >= 8);

      if (openerBlocked) {
        penalty += 100.0;
      } else if (isComma && clauseWords <= 2) {
        // Avoid isolating tiny mid-sentence comma interjections like ", না,"
        penalty += 2.5;
      }

      // Avoid stranding a tiny tail at the end of a sentence
      if (rightWords < Math.min(3, opts.minWordsPerChunk) || rightToSentenceEnd.length < 12) {
        penalty += 4.0;
      }

      // Avoid splitting inside parenthetical glosses like (সে রাগে মরে যাক)
      if (parenDepth > 0) {
        penalty += 2.0;
      }

      // Lightly prefer staying outside quotations, without blocking long quoted speeches (e.g. 2:97)
      if (curlyQuoteDepth > 0 || inStraightDoubleQuote) {
        penalty += 0.18;
      }

      candidates.push({ pos: end, penalty, tier: isMajor ? 'major' : 'comma' });
      lastClauseBreakPos = end;
      i = end - 1;
    }
  }

  // Deduplicate by position (keep lowest penalty)
  const byPos = new Map<number, BreakCandidate>();
  for (const cand of candidates) {
    const existing = byPos.get(cand.pos);
    if (!existing || cand.penalty < existing.penalty) {
      byPos.set(cand.pos, cand);
    }
  }
  return Array.from(byPos.values()).sort((a, b) => a.pos - b.pos);
}

/** Collects last-resort whitespace word break candidates inside [spanStart, spanEnd). */
function findWordBreakCandidates(
  text: string,
  spanStart: number,
  spanEnd: number,
  opts: Required<Pick<TranslationChunkOptions, 'minWordsPerChunk'>>
): BreakCandidate[] {
  const candidates: BreakCandidate[] = [];
  let parenDepth = 0;

  for (let i = spanStart; i < spanEnd; i++) {
    const ch = text[i];
    if (ch === '(' || ch === '[') {
      parenDepth++;
      continue;
    }
    if (ch === ')' || ch === ']') {
      parenDepth = Math.max(0, parenDepth - 1);
      continue;
    }
    if (!/\s/.test(ch)) continue;
    // Skip duplicate spaces
    if (i > spanStart && /\s/.test(text[i - 1])) continue;

    const leftText = getSegmentText(text, spanStart, i);
    const rightText = getSegmentText(text, i, spanEnd);
    const leftWords = countWords(leftText);
    const rightWords = countWords(rightText);

    if (leftWords < Math.min(3, opts.minWordsPerChunk) || rightWords < 2) continue;

    let nextWordStart = i;
    while (nextWordStart < spanEnd && /\s/.test(text[nextWordStart])) nextWordStart++;
    const nextWordMatch = stripLeadingOpenPunct(text.slice(nextWordStart, spanEnd)).match(/^[^\s,;।?!\.\u060C]+/);
    const nextWord = nextWordMatch ? nextWordMatch[0] : '';

    let penalty = 0.95;
    if (CONJUNCTION_START_RE.test(nextWord)) {
      penalty = 0.62;
    }
    if (parenDepth > 0) {
      penalty += 1.5;
    }
    // Avoid breaking immediately after an opening quote
    const prevNonSpace = leftText.slice(-1);
    if (OPENING_QUOTE_SET.has(prevNonSpace) || prevNonSpace === '"' || prevNonSpace === '“') {
      penalty += 3.0;
    }

    candidates.push({ pos: i, penalty, tier: 'word' });
  }

  return candidates;
}

/**
 * Optimal DP partition of a text span [spanStart, spanEnd) into exactly `partCount` contiguous pieces
 * matching normalized `weights` while minimizing linguistic break penalties and tiny-chunk penalties.
 */
function partitionSpanWithDP(
  text: string,
  spanStart: number,
  spanEnd: number,
  partCount: number,
  weights: number[],
  opts: Required<Pick<TranslationChunkOptions, 'minWordsPerChunk' | 'minCharsPerChunk'>>,
  allowedCandidates?: BreakCandidate[]
): string[] {
  const fullSegment = getSegmentText(text, spanStart, spanEnd);
  if (partCount <= 1 || !fullSegment) {
    return Array(Math.max(1, partCount)).fill(fullSegment);
  }

  const normW = normalizeWeights(weights.slice(0, partCount));

  let candidates: BreakCandidate[];
  if (allowedCandidates) {
    candidates = allowedCandidates;
  } else {
    const clauseCands = findBreakCandidates(text, spanStart, spanEnd, opts);
    const usableCount = clauseCands.filter((c) => c.penalty < 50).length;
    if (usableCount >= partCount - 1) {
      candidates = clauseCands;
    } else {
      // Merge word breaks only as a fallback when natural clause breaks are insufficient
      const wordCands = findWordBreakCandidates(text, spanStart, spanEnd, opts);
      const merged = new Map<number, BreakCandidate>();
      for (const c of [...clauseCands, ...wordCands]) {
        const ex = merged.get(c.pos);
        if (!ex || c.penalty < ex.penalty) merged.set(c.pos, c);
      }
      candidates = Array.from(merged.values()).sort((a, b) => a.pos - b.pos);
    }
  }

  // Filter out strictly blocked boundaries if enough non-blocked candidates exist
  const nonBlocked = candidates.filter((c) => c.penalty < 50);
  if (nonBlocked.length >= partCount - 1) {
    candidates = nonBlocked;
  }

  if (candidates.length < partCount - 1) {
    // Extremely short text with too few break points: hold full text rather than fabricating garbage splits
    return Array(partCount).fill(fullSegment);
  }

  // Points array: 0 = spanStart, 1..M = candidate positions, M+1 = spanEnd
  const points: number[] = [spanStart, ...candidates.map((c) => c.pos), spanEnd];
  const pointPenalties: number[] = [0, ...candidates.map((c) => c.penalty), 0];
  const numPoints = points.length;

  // Prefix length estimates (non-whitespace-collapsed trimmed length)
  const totalLen = Math.max(1, fullSegment.length);
  const segLenCache = (a: number, b: number) => getSegmentText(text, points[a], points[b]).length;
  const segWordsCache = (a: number, b: number) => countWords(getSegmentText(text, points[a], points[b]));

  const INF = 1e12;
  // dp[k][p] = min cost to form k segments ending at point index p
  const dp: number[][] = Array.from({ length: partCount + 1 }, () =>
    Array(numPoints).fill(INF)
  );
  const prev: number[][] = Array.from({ length: partCount + 1 }, () =>
    Array(numPoints).fill(-1)
  );
  dp[0][0] = 0;

  for (let k = 1; k <= partCount; k++) {
    const targetShare = normW[k - 1];
    const minP = k;
    const maxP = k === partCount ? numPoints - 1 : numPoints - 1 - (partCount - k);

    for (let p = minP; p <= maxP; p++) {
      if (k === partCount && p !== numPoints - 1) continue;
      const breakPenalty = k === partCount ? 0 : pointPenalties[p];

      for (let q = k - 1; q < p; q++) {
        if (dp[k - 1][q] >= INF) continue;
        const len = segLenCache(q, p);
        const words = segWordsCache(q, p);
        if (len === 0) continue;

        const actualShare = len / totalLen;
        const ratioErr = actualShare - targetShare;
        let segCost = ratioErr * ratioErr * 10.0;

        // Strong guard against tiny 1–3 word / < minChars chunks
        if (words < opts.minWordsPerChunk) {
          segCost += (opts.minWordsPerChunk - words) * 1.4;
        }
        if (len < opts.minCharsPerChunk) {
          segCost += ((opts.minCharsPerChunk - len) / opts.minCharsPerChunk) * 2.2;
        }

        const totalCost = dp[k - 1][q] + segCost + breakPenalty;
        if (totalCost < dp[k][p]) {
          dp[k][p] = totalCost;
          prev[k][p] = q;
        }
      }
    }
  }

  if (dp[partCount][numPoints - 1] >= INF) {
    return Array(partCount).fill(fullSegment);
  }

  // Reconstruct exact contiguous slices
  const slices: string[] = Array(partCount);
  let curP = numPoints - 1;
  for (let k = partCount; k >= 1; k--) {
    const prevP = prev[k][curP];
    slices[k - 1] = getSegmentText(text, points[prevP], points[curP]);
    curP = prevP;
  }
  return slices;
}

/**
 * Assigns `groupCount` ordered complete sentences/units monotonically across `chunkCount`
 * Arabic chunks (groupCount <= chunkCount), returning how many Arabic chunks each unit holds.
 */
function allocateChunksToGroups(groupLengths: number[], chunkWeights: number[]): number[] {
  const S = groupLengths.length;
  const K = chunkWeights.length;
  if (S <= 0 || K <= 0) return [];
  if (S === 1) return [K];
  if (S >= K) return Array(S).fill(1);

  const normG = normalizeWeights(groupLengths);
  const normW = normalizeWeights(chunkWeights);
  const prefixW: number[] = [0];
  for (let i = 0; i < K; i++) prefixW.push(prefixW[i] + normW[i]);

  const INF = 1e12;
  // dp[s][c] = min cost covering first s groups with first c chunks
  const dp: number[][] = Array.from({ length: S + 1 }, () => Array(K + 1).fill(INF));
  const prevC: number[][] = Array.from({ length: S + 1 }, () => Array(K + 1).fill(0));
  dp[0][0] = 0;

  for (let s = 1; s <= S; s++) {
    for (let c = s; c <= K - (S - s); c++) {
      for (let q = s - 1; q < c; q++) {
        if (dp[s - 1][q] >= INF) continue;
        const share = prefixW[c] - prefixW[q];
        const diff = share - normG[s - 1];
        const cost = dp[s - 1][q] + diff * diff;
        if (cost < dp[s][c]) {
          dp[s][c] = cost;
          prevC[s][c] = q;
        }
      }
    }
  }

  const counts: number[] = Array(S).fill(1);
  let curC = K;
  for (let s = S; s >= 1; s--) {
    const startC = prevC[s][curC];
    counts[s - 1] = curC - startC;
    curC = startC;
  }
  return counts;
}

/**
 * Splits a translation across Arabic chunks using weighted Dynamic Programming,
 * zero-loss exact spans, discourse/vocative opener guards (never isolates "বল," or "Say,"),
 * hyphen protection, and optional Sentence-Hold mode for maximum viewer comprehension.
 */
export function splitTranslationForChunks(
  text: string,
  chunkWeights: number[],
  options: TranslationChunkOptions = {}
): string[] {
  const targetCount = chunkWeights.length;
  if (targetCount <= 1 || !text || !text.trim()) {
    return Array(Math.max(1, targetCount)).fill((text || '').trim());
  }

  const cleaned = text.trim();
  const mode = options.mode || 'sentence-hold';
  const maxCharsBeforeSplit = options.maxCharsBeforeSplit ?? 190;
  const opts = {
    minWordsPerChunk: options.minWordsPerChunk ?? 4,
    minCharsPerChunk: options.minCharsPerChunk ?? 22,
  };

  // Weighted clause mode: directly partition the full verse using ranked DP boundaries
  if (mode === 'weighted-clause') {
    return partitionSpanWithDP(cleaned, 0, cleaned.length, targetCount, chunkWeights, opts);
  }

  // Sentence-Hold mode (default): preserve complete grammatical sentences wherever possible
  const sentenceSpans = splitIntoSentenceSpans(cleaned);

  // Case A: More or equal complete sentences than Arabic chunks -> group whole sentences by weight
  if (sentenceSpans.length >= targetCount) {
    const sentenceBreaks: BreakCandidate[] = sentenceSpans
      .slice(0, -1)
      .map((sp) => ({ pos: sp.end, penalty: 0, tier: 'sentence' as const }));
    return partitionSpanWithDP(
      cleaned,
      0,
      cleaned.length,
      targetCount,
      chunkWeights,
      opts,
      sentenceBreaks
    );
  }

  // Case B: Fewer complete sentences than Arabic chunks -> hold each sentence across matching Arabic chunks
  const sentenceLengths = sentenceSpans.map((sp) => getSegmentText(cleaned, sp.start, sp.end).length);
  const allocation = allocateChunksToGroups(sentenceLengths, chunkWeights);

  const result: string[] = [];
  let weightCursor = 0;

  for (let si = 0; si < sentenceSpans.length; si++) {
    const sp = sentenceSpans[si];
    const spanText = getSegmentText(cleaned, sp.start, sp.end);
    const assignedChunkCount = allocation[si];
    const subWeights = chunkWeights.slice(weightCursor, weightCursor + assignedChunkCount);
    weightCursor += assignedChunkCount;

    // Split a single held sentence ONLY when it genuinely spans multiple chunks AND is oversized for screen
    if (assignedChunkCount >= 2 && spanText.length > maxCharsBeforeSplit) {
      const desiredParts = Math.min(
        assignedChunkCount,
        Math.max(2, Math.ceil(spanText.length / (maxCharsBeforeSplit * 0.72)))
      );
      const subWeightsForParts =
        desiredParts === assignedChunkCount
          ? subWeights
          : Array.from({ length: desiredParts }, (_, idx) => {
              const start = Math.floor((idx * subWeights.length) / desiredParts);
              const end = Math.floor(((idx + 1) * subWeights.length) / desiredParts);
              return Math.max(0.1, subWeights.slice(start, end).reduce((a, b) => a + b, 0));
            });

      const subClauses = partitionSpanWithDP(
        cleaned,
        sp.start,
        sp.end,
        desiredParts,
        subWeightsForParts,
        opts
      );

      // If DP fell back to holding the whole sentence unchanged, simply repeat it cleanly
      const allIdentical = subClauses.every((c) => c === subClauses[0]);
      if (allIdentical || desiredParts === assignedChunkCount) {
        if (allIdentical) {
          for (let j = 0; j < assignedChunkCount; j++) result.push(subClauses[0]);
        } else {
          result.push(...subClauses);
        }
      } else {
        const subCounts = allocateChunksToGroups(
          subClauses.map((c) => c.length),
          subWeights
        );
        for (let ci = 0; ci < subClauses.length; ci++) {
          for (let j = 0; j < subCounts[ci]; j++) {
            result.push(subClauses[ci]);
          }
        }
      }
    } else {
      for (let j = 0; j < assignedChunkCount; j++) {
        result.push(spanText);
      }
    }
  }

  return result;
}

/**
 * Splits a translation text into a target number of clauses corresponding to Ayah chunks.
 * Backwards-compatible wrapper around `splitTranslationForChunks` with uniform or custom weights.
 */
export function splitTranslationIntoClauses(
  text: string,
  targetCountOrWeights: number | number[],
  options?: TranslationChunkOptions
): string[] {
  const weights = Array.isArray(targetCountOrWeights)
    ? targetCountOrWeights
    : Array(Math.max(1, targetCountOrWeights)).fill(1);
  return splitTranslationForChunks(text, weights, {
    mode: options?.mode ?? 'weighted-clause',
    ...options,
  });
}

/**
 * Computes logical phrasing chunks for an Ayah based on Waqf pause marks,
 * reciter acoustic breath pauses, and maximum words per chunk.
 * Guarantees zero blank screen gaps across the entire recitation timeline.
 */
export function computeAyahChunks(
  ayahData: AyahSequenceData,
  config?: Partial<VideoTemplateConfig>
): AyahChunk[] {
  const words = ayahData.words || [];
  const segments = ayahData.segments || [];
  const totalDurationMs = ((ayahData.durationInFrames || 180) / (config?.fps || 30)) * 1000;

  const enableChunking = config?.enableAyahChunking === true;
  const maxWords = Math.max(6, Math.min(24, config?.maxWordsPerChunk || 10));

  // If chunking is disabled or the Ayah is already short enough, return single chunk
  if (!enableChunking || words.length <= maxWords) {
    return [
      {
        id: `${ayahData.surah}:${ayahData.ayah}_chunk_0`,
        chunkIndex: 0,
        totalChunks: 1,
        startWordIndex: words.length > 0 ? words[0].word : 1,
        endWordIndex: words.length > 0 ? words[words.length - 1].word : 1,
        startMs: 0,
        endMs: totalDurationMs,
        words,
        primaryTranslation: ayahData.primaryTranslation,
        secondaryTranslation: ayahData.secondaryTranslation,
      },
    ];
  }

  // Detect split points (word indexes after which a chunk boundary occurs)
  const splitAfterIndices: number[] = [];
  let chunkWordCount = 0;

  for (let i = 0; i < words.length - 1; i++) {
    const w = words[i];
    chunkWordCount++;

    // Don't split if only 2 or fewer words remain in the entire verse (prevent dangling words)
    if (words.length - 1 - i <= 2) {
      continue;
    }

    // Check 1: Quranic Waqf Sign in word
    const hasWaqf = Boolean(
      w.hasWaqf ||
      w.waqfMark ||
      /[\u06D6-\u06DC\u06EC\u0615\u06D5]/.test(w.text) ||
      /[\uFD00-\uFDFF]/.test(w.text)
    );

    // Check 2: Audio breath pause from reciter segments (>= 350ms gap), repeat-aware across intervals
    let maxPauseGap = 0;
    const curSegs = segments.filter((s) => s.wordIndex === w.word);
    const nextSegs = segments.filter((s) => s.wordIndex === w.word + 1);
    if (curSegs.length > 0 && nextSegs.length > 0) {
      for (const curSeg of curSegs) {
        const followingNext = nextSegs.find((ns) => ns.startMs >= curSeg.endMs);
        if (followingNext) {
          maxPauseGap = Math.max(maxPauseGap, followingNext.startMs - curSeg.endMs);
        }
      }
    }
    const isAudioPause = maxPauseGap >= 350;

    // Conditions to split:
    // A) At least 4 words in current chunk AND (has Waqf or audio pause)
    // B) Or if reached maxWords
    const shouldSplit =
      (chunkWordCount >= 4 && (hasWaqf || isAudioPause)) ||
      chunkWordCount >= maxWords;

    if (shouldSplit) {
      splitAfterIndices.push(i);
      chunkWordCount = 0;
    }
  }

  // Build the word groups
  const chunkWordGroups: QuranWord[][] = [];
  let lastIndex = 0;
  for (const splitIdx of splitAfterIndices) {
    chunkWordGroups.push(words.slice(lastIndex, splitIdx + 1));
    lastIndex = splitIdx + 1;
  }
  if (lastIndex < words.length) {
    chunkWordGroups.push(words.slice(lastIndex));
  }

  // If for any reason chunkWordGroups is 1, return single chunk
  if (chunkWordGroups.length <= 1) {
    return [
      {
        id: `${ayahData.surah}:${ayahData.ayah}_chunk_0`,
        chunkIndex: 0,
        totalChunks: 1,
        startWordIndex: words.length > 0 ? words[0].word : 1,
        endWordIndex: words.length > 0 ? words[words.length - 1].word : 1,
        startMs: 0,
        endMs: totalDurationMs,
        words,
        primaryTranslation: ayahData.primaryTranslation,
        secondaryTranslation: ayahData.secondaryTranslation,
      },
    ];
  }

  // Calculate repeat-aware timestamps sequentially for each chunk FIRST
  // so translation splitting can weight chunks by spoken duration and Arabic word count.
  const findChronologicalSegment = (wordIndex: number, minStartMs: number) => {
    const matches = segments.filter((s) => s.wordIndex === wordIndex);
    if (matches.length === 0) return undefined;
    return (
      matches.find((s) => s.startMs >= minStartMs - 150) ||
      matches[matches.length - 1]
    );
  };

  const chunkTimings: Array<{ startMs: number; endMs: number; spokenDurationMs: number }> = [];
  for (let c = 0; c < chunkWordGroups.length; c++) {
    const group = chunkWordGroups[c];
    const firstWord = group[0];
    const lastWord = group[group.length - 1];

    // Determine start timestamp chronologically after previous chunk
    let chunkStartMs = 0;
    let firstSegStartMs: number | undefined;
    if (c === 0) {
      chunkStartMs = 0;
      firstSegStartMs = findChronologicalSegment(firstWord.word, 0)?.startMs ?? 0;
    } else {
      const prevEnd = chunkTimings[c - 1].endMs;
      const firstSeg = findChronologicalSegment(firstWord.word, prevEnd);
      firstSegStartMs = firstSeg?.startMs;
      chunkStartMs = firstSeg ? Math.max(prevEnd, firstSeg.startMs) : prevEnd;
    }

    // Determine end timestamp (extends to next chunk start, or end of Ayah)
    let chunkEndMs = totalDurationMs;
    const lastSeg = findChronologicalSegment(lastWord.word, chunkStartMs);
    if (c < chunkWordGroups.length - 1) {
      const nextGroup = chunkWordGroups[c + 1];
      const nextFirstWord = nextGroup[0];
      const nextFirstSeg = findChronologicalSegment(nextFirstWord.word, chunkStartMs);
      if (nextFirstSeg) {
        chunkEndMs = Math.max(chunkStartMs + 250, nextFirstSeg.startMs);
      } else {
        chunkEndMs = lastSeg ? lastSeg.endMs + 300 : chunkStartMs + 3000;
      }
    } else {
      // Last chunk extends to total duration
      chunkEndMs = Math.max(chunkStartMs + 1000, totalDurationMs);
    }

    // Track actual spoken duration (excluding trailing silence on the final chunk)
    const spokenEndMs = lastSeg ? Math.max(chunkStartMs + 250, lastSeg.endMs) : chunkEndMs;
    const spokenStartMs = firstSegStartMs !== undefined ? firstSegStartMs : chunkStartMs;
    const spokenDurationMs = Math.max(250, spokenEndMs - spokenStartMs);

    chunkTimings.push({ startMs: chunkStartMs, endMs: chunkEndMs, spokenDurationMs });
  }

  // Blend spoken duration (65%) and non-marker Arabic word count (35%) when timestamps exist
  const hasTimings = segments.length > 0;
  const chunkWeights = chunkWordGroups.map((group, idx) => {
    const wordCount = Math.max(1, group.filter((w) => !w.isAyahEnd).length);
    if (hasTimings) {
      return (chunkTimings[idx].spokenDurationMs / 1000) * 0.65 + wordCount * 0.35;
    }
    return wordCount;
  });

  // Aspect-aware comfortable character budget for holding a single sentence before DP clause split
  const maxCharsBeforeSplit =
    config?.aspectRatio === '9:16'
      ? 165
      : config?.aspectRatio === '1:1'
      ? 190
      : 220;

  const translationOpts: TranslationChunkOptions = {
    mode: config?.translationChunkMode || 'sentence-hold',
    maxCharsBeforeSplit,
  };

  // Split translations if enabled
  const splitTrans = config?.splitTranslationsWithChunks !== false;
  const primaryClauses = splitTrans && ayahData.primaryTranslation
    ? splitTranslationForChunks(ayahData.primaryTranslation, chunkWeights, translationOpts)
    : Array(chunkWordGroups.length).fill(ayahData.primaryTranslation || '');

  const secondaryClauses = splitTrans && ayahData.secondaryTranslation
    ? splitTranslationForChunks(ayahData.secondaryTranslation, chunkWeights, translationOpts)
    : Array(chunkWordGroups.length).fill(ayahData.secondaryTranslation || '');

  const chunks: AyahChunk[] = chunkWordGroups.map((group, c) => ({
    id: `${ayahData.surah}:${ayahData.ayah}_chunk_${c}`,
    chunkIndex: c,
    totalChunks: chunkWordGroups.length,
    startWordIndex: group[0].word,
    endWordIndex: group[group.length - 1].word,
    startMs: chunkTimings[c].startMs,
    endMs: chunkTimings[c].endMs,
    words: group,
    primaryTranslation: primaryClauses[c],
    secondaryTranslation: secondaryClauses[c],
  }));

  return chunks;
}
