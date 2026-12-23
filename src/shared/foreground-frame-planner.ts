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
  const fps = config.fps || 30;
  const totalFrames = Math.max(1, chunkEndFrame - chunkStartFrame + 1);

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

  // Pre-compute Ayah sequence ranges and chunks once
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

  const pauseBridgeMs = config.arabicPauseBridgeMs ?? 650;
  const highlightTransitionMs = config.arabicHighlightTransitionMs ?? 110;
  const chunkTransitionType = config.chunkTransition || 'fade';

  const uniqueFrames: number[] = [];
  const frameToSource = new Int32Array(totalFrames);
  const runLengths = new Map<number, number>();

  let prevSig = '';
  let prevSourceFrame = chunkStartFrame;
  let ayahSearchHint = 0;

  for (let i = 0; i < totalFrames; i++) {
    const globalFrame = chunkStartFrame + i;
    let sig: string;

    if (globalFrame < scriptureStartFrame || globalFrame >= outroStartFrame) {
      sig = `u:${globalFrame}`;
    } else {
      const relFrame = globalFrame - scriptureStartFrame;

      if (hasPrecedingFadeIn && relFrame <= 12) {
        sig = `u:${globalFrame}`;
      } else {
        let bgSuffix = '';
        let forceUnique = false;
        if (!isHybridVideoBackground && staticBgSlots.length > 0) {
          const bgSig = getStaticBgSignature(staticBgSlots, relFrame);
          if (bgSig.startsWith('u:')) {
            forceUnique = true;
          } else {
            bgSuffix = `|bg:${bgSig}`;
          }
        }

        if (forceUnique) {
          sig = `u:${globalFrame}`;
        } else {
          // Advance ayahSearchHint monotonically
          while (
            ayahSearchHint < ayahEntries.length &&
            relFrame >= ayahEntries[ayahSearchHint].endRel
          ) {
            ayahSearchHint++;
          }

          if (ayahSearchHint >= ayahEntries.length) {
            sig = `empty${bgSuffix}`;
          } else {
            const entry = ayahEntries[ayahSearchHint];
            const ayahData = entry.ayahData;
            const localFrame = relFrame - entry.startRel;

            if (entry.isDedicatedPreamble) {
              sig = `u:${globalFrame}`;
            } else if (ayahData.isInterstitial) {
              if (entry.isHiddenInterstitial) {
                sig = `empty${bgSuffix}`;
              } else {
                const fadeFrames = Math.min(15, Math.floor(entry.durationFrames / 3));
                if (localFrame < fadeFrames || localFrame > entry.durationFrames - fadeFrames) {
                  sig = `u:${globalFrame}`;
                } else {
                  sig = `int:${entry.ayahIdx}${bgSuffix}`;
                }
              }
            } else {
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
                sig = `u:${globalFrame}`;
              } else {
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
                  sig = `u:${globalFrame}`;
                } else {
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

                  sig = `ayah:${entry.ayahIdx}|c:${activeChunk.chunkIndex}|${chunkPKey}|aw:${activeWordIndex}|w:${strengthVec}${bgSuffix}`;
                }
              }
            }
          }
        }
      }
    }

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
