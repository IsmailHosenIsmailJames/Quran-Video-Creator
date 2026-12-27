import {
  AyahChunk,
  AyahSequenceData,
  BackgroundClip,
  TextAnimationIn,
  TextAnimationOut,
  VideoTemplateConfig,
} from './types';
import { computeAyahChunks, computeWordHighlightStrength } from './typography-utils';

const VIDEO_EXT_RE = /\.(mp4|webm|mov|mkv|m4v)(\?.*)?$/i;

export interface FrameDedupEligibility {
  eligible: boolean;
  reason?: string;
}

export interface ChunkFrameDedupPlan {
  chunkStartFrame: number;
  chunkEndFrame: number;
  totalFrames: number;
  uniqueFrames: number[];
  frameToSource: Int32Array;
  runLengths: Map<number, number>;
  skippedFrames: number;
  savingsPercent: number;
}

export interface TimelineDedupSummary {
  eligible: boolean;
  reason?: string;
  totalFrames: number;
  renderedFrames: number;
  skippedFrames: number;
  savingsPercent: number;
}

export function checkForegroundDedupEligibility(
  config: VideoTemplateConfig,
  isHybridVideoBackground: boolean
): FrameDedupEligibility {
  if (config.showWaveform) {
    return { eligible: false, reason: 'Waveform animates every frame' };
  }

  if (
    config.showBranding &&
    (Boolean(config.logoPath) || Boolean(config.channelHandle && config.channelHandle.trim()))
  ) {
    return { eligible: false, reason: 'Branding watermark pulse animates every frame' };
  }

  if (config.ambientEffect && config.ambientEffect !== 'none') {
    return { eligible: false, reason: `Ambient effect "${config.ambientEffect}" animates every frame` };
  }

  if (config.bgBreathPulse) {
    return { eligible: false, reason: 'Breathing light pulse animates every frame' };
  }

  if (config.readingProgressBar && config.readingProgressBar !== 'none') {
    return { eligible: false, reason: 'Reading progress bar animates every frame' };
  }

  if (
    config.arabicSurfaceEffect === 'gilded-luster' ||
    config.arabicSurfaceEffect === 'soft-breathe'
  ) {
    return { eligible: false, reason: `Arabic surface effect "${config.arabicSurfaceEffect}" animates every frame` };
  }

  if (isHybridVideoBackground) {
    return { eligible: true };
  }

  if (config.useRecitationVideoAsBackground && config.recitationVideoPath) {
    return { eligible: false, reason: 'Recitation video background animates every frame' };
  }

  const clips: BackgroundClip[] =
    config.backgroundClips && config.backgroundClips.length > 0
      ? config.backgroundClips
      : config.backgroundPath
      ? [
          {
            id: 'single',
            type: config.backgroundType,
            source: config.backgroundPath,
            name: 'Single Background',
            percentage: 100,
            durationRatio: 1,
            speed: 1,
            autoFitSpeed: true,
            trimStartSeconds: 0,
            kenBurns: config.kenBurnsEffect,
            transition: 'cut',
            transitionDurationFrames: 0,
          },
        ]
      : [];

  for (const clip of clips) {
    const isVideo = clip.type === 'video' || VIDEO_EXT_RE.test(clip.source);
    if (isVideo) {
      return { eligible: false, reason: 'Background video without hybrid compositor animates every frame' };
    }
    const shouldKenBurns = clip.kenBurns !== undefined ? clip.kenBurns : config.kenBurnsEffect;
    if (shouldKenBurns) {
      return { eligible: false, reason: 'Ken Burns zoom animates every frame' };
    }
  }

  return { eligible: true };
}

interface StaticBgSlot {
  index: number;
  startFrame: number;
  rawEndFrame: number;
  transitionFrames: number;
  isFirst: boolean;
}

function computeStaticBgSlots(
  config: VideoTemplateConfig,
  scriptureDurationInFrames: number
): StaticBgSlot[] {
  const clips = config.backgroundClips && config.backgroundClips.length > 0 ? config.backgroundClips : [];
  if (clips.length === 0 || scriptureDurationInFrames <= 0) return [];

  const totalWeight = clips.reduce(
    (sum, c) =>
      sum +
      (c.percentage !== undefined && c.percentage > 0
        ? c.percentage
        : (c.durationRatio || 1.0) * 100),
    0
  );
  const validTotalWeight = totalWeight > 0 ? totalWeight : clips.length;

  let accumulatedWeight = 0;
  const slots: StaticBgSlot[] = [];

  clips.forEach((clip, index) => {
    const isLast = index === clips.length - 1;
    const weight =
      clip.percentage !== undefined && clip.percentage > 0
        ? clip.percentage
        : clip.durationRatio && clip.durationRatio > 0
        ? clip.durationRatio * 100
        : 100 / clips.length;

    const startFrame = Math.min(
      scriptureDurationInFrames - 1,
      Math.round((accumulatedWeight / validTotalWeight) * scriptureDurationInFrames)
    );
    accumulatedWeight += weight;

    const endFrame = isLast
      ? scriptureDurationInFrames
      : Math.min(
          scriptureDurationInFrames,
          Math.round((accumulatedWeight / validTotalWeight) * scriptureDurationInFrames)
        );

    const rawDuration = Math.max(1, endFrame - startFrame);
    if (startFrame < scriptureDurationInFrames && rawDuration > 0) {
      const maxTrans = Math.max(0, Math.floor(rawDuration / 2));
      const transFrames =
        index === 0 || rawDuration <= 2 || clip.transition === 'cut'
          ? 0
          : Math.min(maxTrans, clip.transitionDurationFrames || 24);
      slots.push({
        index,
        startFrame,
        rawEndFrame: endFrame,
        transitionFrames: transFrames,
        isFirst: index === 0,
      });
    }
  });

  return slots;
}

function getStaticBgSignature(slots: StaticBgSlot[], relFrame: number): string {
  if (slots.length === 0) return '0';
  let activeSlot = slots[slots.length - 1];
  for (let i = 0; i < slots.length; i++) {
    if (relFrame >= slots[i].startFrame && relFrame < slots[i].rawEndFrame) {
      activeSlot = slots[i];
      break;
    }
  }
  const localInSlot = relFrame - activeSlot.startFrame;
  if (!activeSlot.isFirst && activeSlot.transitionFrames > 0 && localInSlot <= activeSlot.transitionFrames) {
    return `u:${relFrame}`;
  }
  return `s:${activeSlot.index}`;
}

interface AyahRangeEntry {
  ayahData: AyahSequenceData;
  ayahIdx: number;
  startRel: number;
  endRel: number;
  durationFrames: number;
  chunks: AyahChunk[];
  isDedicatedPreamble: boolean;
  isHiddenInterstitial: boolean;
}

interface TimelineDedupContext {
  config: VideoTemplateConfig;
  fps: number;
  scriptureStartFrame: number;
  outroStartFrame: number;
  hasPrecedingFadeIn: boolean;
  ayahEntries: AyahRangeEntry[];
  staticBgSlots: StaticBgSlot[];
  isHybridVideoBackground: boolean;
  pauseBridgeMs: number;
  highlightTransitionMs: number;
  chunkTransitionType: string;
}

function buildTimelineDedupContext({
  config,
  ayahs,
  totalDurationInFrames,
  isHybridVideoBackground,
}: {
  config: VideoTemplateConfig;
  ayahs: AyahSequenceData[];
  totalDurationInFrames: number;
  isHybridVideoBackground: boolean;
}): TimelineDedupContext {
  const fps = config.fps || 30;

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

  const isOutroActive = Boolean(
    config.enableOutroVideo &&
      (config.outroMode === 'custom-video' ? config.outroVideoPath : true) &&
      !(Boolean(config.skipOutroForShorts) && config.aspectRatio === '9:16')
  );
  const outroDurationInFrames = isOutroActive
    ? Math.max(1, Math.round((config.outroVideoDurationSeconds || 4.5) * fps))
    : 0;

  const nonScriptureFrames = introDurationInFrames + titleCardDurationInFrames + outroDurationInFrames;
  const scriptureDurationInFrames = Math.max(1, totalDurationInFrames - nonScriptureFrames);
  const scriptureStartFrame = introDurationInFrames + titleCardDurationInFrames;
  const outroStartFrame = scriptureStartFrame + scriptureDurationInFrames;

  const precedingTransition = isTitleCardActive
    ? config.titleCardTransition || 'dip-black'
    : config.introTransition || 'dip-black';
  const hasPrecedingFadeIn =
    (isIntroActive || isTitleCardActive) &&
    (precedingTransition === 'dip-black' || precedingTransition === 'crossfade');

  const ayahEntries: AyahRangeEntry[] = [];
  let cursor = 0;
  for (let idx = 0; idx < (ayahs || []).length; idx++) {
    const ayahData = ayahs[idx];
    const dur = Math.max(1, ayahData.durationInFrames);
    const isPreamble = Boolean(
      !ayahData.isInterstitial &&
        (ayahData.preambleType || ayahData.ayah === -1 || ayahData.ayah === 0)
    );
    const isDedicatedPreamble =
      isPreamble && (config.preambleAnimationStyle || 'calligraphy-reveal') !== 'classic-verse';
    const isHiddenInterstitial = Boolean(
      ayahData.isInterstitial &&
        (config.showSalatInterstitialCards === false ||
          (ayahData.segmentId !== undefined &&
            config.hiddenSalatSegmentCards?.includes(ayahData.segmentId)))
    );

    ayahEntries.push({
      ayahData,
      ayahIdx: idx,
      startRel: cursor,
      endRel: cursor + dur,
      durationFrames: dur,
      chunks:
        ayahData.isInterstitial || isDedicatedPreamble ? [] : computeAyahChunks(ayahData, config),
      isDedicatedPreamble,
      isHiddenInterstitial,
    });
    cursor += dur;
  }

  const staticBgSlots = isHybridVideoBackground
    ? []
    : computeStaticBgSlots(config, scriptureDurationInFrames);

  return {
    config,
    fps,
    scriptureStartFrame,
    outroStartFrame,
    hasPrecedingFadeIn,
    ayahEntries,
    staticBgSlots,
    isHybridVideoBackground,
    pauseBridgeMs: config.arabicPauseBridgeMs ?? 650,
    highlightTransitionMs: config.arabicHighlightTransitionMs ?? 110,
    chunkTransitionType: config.chunkTransition || 'fade',
  };
}

function evaluateFrameSignature(
  ctx: TimelineDedupContext,
  globalFrame: number,
  searchState: { ayahIdx: number }
): string {
  const {
    config,
    fps,
    scriptureStartFrame,
    outroStartFrame,
    hasPrecedingFadeIn,
    ayahEntries,
    staticBgSlots,
    isHybridVideoBackground,
    pauseBridgeMs,
    highlightTransitionMs,
    chunkTransitionType,
  } = ctx;

  if (globalFrame < scriptureStartFrame || globalFrame >= outroStartFrame) {
    return `u:${globalFrame}`;
  }

  const relFrame = globalFrame - scriptureStartFrame;
  if (hasPrecedingFadeIn && relFrame <= 12) {
    return `u:${globalFrame}`;
  }

  let bgSuffix = '';
  if (!isHybridVideoBackground && staticBgSlots.length > 0) {
    const bgSig = getStaticBgSignature(staticBgSlots, relFrame);
    if (bgSig.startsWith('u:')) {
      return `u:${globalFrame}`;
    }
    bgSuffix = `|bg:${bgSig}`;
  }

  // Advance search hint monotonically when scanning ascending frames
  while (
    searchState.ayahIdx < ayahEntries.length &&
    relFrame >= ayahEntries[searchState.ayahIdx].endRel
  ) {
    searchState.ayahIdx++;
  }

  if (searchState.ayahIdx >= ayahEntries.length) {
    return `empty${bgSuffix}`;
  }

  const entry = ayahEntries[searchState.ayahIdx];
  const ayahData = entry.ayahData;
  const localFrame = relFrame - entry.startRel;

  if (entry.isDedicatedPreamble) {
    return `u:${globalFrame}`;
  }

  if (ayahData.isInterstitial) {
    if (entry.isHiddenInterstitial) {
      return `empty${bgSuffix}`;
    }
    const fadeFrames = Math.min(15, Math.floor(entry.durationFrames / 3));
    if (localFrame < fadeFrames || localFrame > entry.durationFrames - fadeFrames) {
      return `u:${globalFrame}`;
    }
    return `int:${entry.ayahIdx}${bgSuffix}`;
  }

  const ayahKey = `${ayahData.surah}:${ayahData.ayah}`;
  const override = config.ayahFontOverrides?.[ayahKey];
  const animIn: TextAnimationIn =
    override?.animationIn && override.animationIn !== 'inherit'
      ? override.animationIn
      : config.animationIn || 'float-up';
  const animOut: TextAnimationOut =
    override?.animationOut && override.animationOut !== 'inherit'
      ? override.animationOut
      : config.animationOut || 'fade';

  const maxAnimFrames = Math.max(4, Math.floor(entry.durationFrames / 2.5));
  const configuredAnimFrames = config.animationDurationFrames || 18;
  const inDuration = Math.min(configuredAnimFrames, maxAnimFrames);
  const outDuration = Math.min(configuredAnimFrames, maxAnimFrames);
  const exitStartFrame = Math.max(inDuration, entry.durationFrames - outDuration);
  const staggerFrames =
    config.staggerSubtitles !== false && animIn !== 'none'
      ? Math.min(5, Math.floor(inDuration / 3))
      : 0;

  if (
    localFrame <= staggerFrames + inDuration ||
    (animOut !== 'none' && localFrame >= exitStartFrame)
  ) {
    return `u:${globalFrame}`;
  }

  const currentMs = (localFrame / fps) * 1000;
  const segments = ayahData.segments || [];

  let activeSegment = segments.find(
    (seg) => currentMs >= seg.startMs && currentMs <= seg.endMs
  );
  if (!activeSegment && pauseBridgeMs > 0 && segments.length > 0) {
    const bridged = segments.filter(
      (s) => s.endMs <= currentMs && currentMs - s.endMs <= pauseBridgeMs
    );
    if (bridged.length > 0) {
      activeSegment = bridged[bridged.length - 1];
    }
  }
  const activeWordIndex = activeSegment ? activeSegment.wordIndex : -1;

  const chunks = entry.chunks;
  const isChunked = chunks.length > 1;
  const chunkWithActiveWord =
    isChunked && activeWordIndex !== -1
      ? chunks.find((ch) => ch.words.some((w) => w.word === activeWordIndex))
      : null;
  const activeChunk =
    chunkWithActiveWord ||
    chunks.find((ch) => currentMs >= ch.startMs && currentMs < ch.endMs) ||
    chunks[chunks.length - 1] ||
    chunks[0];

  const chunkStartFrame = Math.floor((activeChunk.startMs / 1000) * fps);
  const chunkRelFrame = localFrame - chunkStartFrame;
  const isChunkAnimating =
    activeChunk.chunkIndex > 0 &&
    chunkTransitionType !== 'none' &&
    chunkRelFrame > 0 &&
    chunkRelFrame < 7;

  if (isChunkAnimating) {
    return `u:${globalFrame}`;
  }

  const chunkPKey =
    activeChunk.chunkIndex > 0 &&
    chunkTransitionType !== 'none' &&
    chunkRelFrame <= 0
      ? 'ct:0'
      : 'ct:1';

  const displayWords = isChunked ? activeChunk.words : ayahData.words;
  let strengthVec = '';
  if (segments.length > 0) {
    const parts: string[] = [];
    for (let wIdx = 0; wIdx < displayWords.length; wIdx++) {
      const w = displayWords[wIdx];
      parts.push(
        computeWordHighlightStrength(
          w.word,
          segments,
          currentMs,
          activeWordIndex,
          highlightTransitionMs
        ).toFixed(4)
      );
    }
    strengthVec = parts.join(',');
  }

  return `ayah:${entry.ayahIdx}|c:${activeChunk.chunkIndex}|${chunkPKey}|aw:${activeWordIndex}|w:${strengthVec}${bgSuffix}`;
}

export function planChunkForegroundFrames({
  config,
  ayahs,
  totalDurationInFrames,
  chunkStartFrame,
  chunkEndFrame,
  isHybridVideoBackground,
}: {
  config: VideoTemplateConfig;
  ayahs: AyahSequenceData[];
  totalDurationInFrames: number;
  chunkStartFrame: number;
  chunkEndFrame: number;
  isHybridVideoBackground: boolean;
}): ChunkFrameDedupPlan {
  const totalFrames = Math.max(1, chunkEndFrame - chunkStartFrame + 1);
  const ctx = buildTimelineDedupContext({
    config,
    ayahs,
    totalDurationInFrames,
    isHybridVideoBackground,
  });

  const uniqueFrames: number[] = [];
  const frameToSource = new Int32Array(totalFrames);
  const runLengths = new Map<number, number>();

  let prevSig = '';
  let prevSourceFrame = chunkStartFrame;
  const searchState = { ayahIdx: 0 };

  for (let i = 0; i < totalFrames; i++) {
    const globalFrame = chunkStartFrame + i;
    const sig = evaluateFrameSignature(ctx, globalFrame, searchState);

    if (!sig.startsWith('u:') && sig === prevSig && i > 0) {
      frameToSource[i] = prevSourceFrame;
      runLengths.set(prevSourceFrame, (runLengths.get(prevSourceFrame) || 1) + 1);
    } else {
      uniqueFrames.push(globalFrame);
      prevSig = sig;
      prevSourceFrame = globalFrame;
      frameToSource[i] = globalFrame;
      runLengths.set(globalFrame, 1);
    }
  }

  const skippedFrames = Math.max(0, totalFrames - uniqueFrames.length);
  const savingsPercent =
    totalFrames > 0 ? Math.round((skippedFrames / totalFrames) * 100) : 0;

  return {
    chunkStartFrame,
    chunkEndFrame,
    totalFrames,
    uniqueFrames,
    frameToSource,
    runLengths,
    skippedFrames,
    savingsPercent,
  };
}

/**
 * Computes exact unique Chromium frame counts per chunk in a single timeline pass
 * with zero per-chunk array allocations. Matches planChunkForegroundFrames exactly
 * (including forcing the first frame of every chunk to be unique).
 */
export function computeChunkUniqueFrameCounts({
  config,
  ayahs,
  totalDurationInFrames,
  isHybridVideoBackground,
  chunks,
}: {
  config: VideoTemplateConfig;
  ayahs: AyahSequenceData[];
  totalDurationInFrames: number;
  isHybridVideoBackground: boolean;
  chunks: Array<{ startFrame: number; endFrame: number }>;
}): number[] {
  const ctx = buildTimelineDedupContext({
    config,
    ayahs,
    totalDurationInFrames,
    isHybridVideoBackground,
  });

  const searchState = { ayahIdx: 0 };
  const counts: number[] = new Array(chunks.length);
  let lastGlobalFrame = -1;

  for (let c = 0; c < chunks.length; c++) {
    const startFrame = chunks[c].startFrame;
    const endFrame = chunks[c].endFrame;
    if (startFrame < lastGlobalFrame) {
      searchState.ayahIdx = 0;
    }

    let prevSig = '';
    let uniqueCount = 0;
    const chunkLen = Math.max(1, endFrame - startFrame + 1);

    for (let i = 0; i < chunkLen; i++) {
      const globalFrame = startFrame + i;
      lastGlobalFrame = globalFrame;
      const sig = evaluateFrameSignature(ctx, globalFrame, searchState);
      if (!sig.startsWith('u:') && sig === prevSig && i > 0) {
        continue;
      }
      uniqueCount++;
      prevSig = sig;
    }

    counts[c] = uniqueCount;
  }

  return counts;
}

export function estimateTimelineDedupSummary({
  config,
  ayahs,
  totalDurationInFrames,
  isHybridVideoBackground,
}: {
  config: VideoTemplateConfig;
  ayahs: AyahSequenceData[];
  totalDurationInFrames: number;
  isHybridVideoBackground: boolean;
}): TimelineDedupSummary {
  const eligibility = checkForegroundDedupEligibility(config, isHybridVideoBackground);
  const totalFrames = Math.max(1, totalDurationInFrames);

  if (!eligibility.eligible) {
    return {
      eligible: false,
      reason: eligibility.reason,
      totalFrames,
      renderedFrames: totalFrames,
      skippedFrames: 0,
      savingsPercent: 0,
    };
  }

  const plan = planChunkForegroundFrames({
    config,
    ayahs,
    totalDurationInFrames: totalFrames,
    chunkStartFrame: 0,
    chunkEndFrame: totalFrames - 1,
    isHybridVideoBackground,
  });

  return {
    eligible: true,
    totalFrames,
    renderedFrames: plan.uniqueFrames.length,
    skippedFrames: plan.skippedFrames,
    savingsPercent: plan.savingsPercent,
  };
}
