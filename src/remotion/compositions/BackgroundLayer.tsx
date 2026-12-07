import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, OffthreadVideo, Img, Sequence, Loop } from 'remotion';
import { BackgroundClip, ColorGradePresetId, TransitionType } from '../../shared/types';
import { getMediaUrl } from '../../shared/media-url';
import { getColorGradePreset } from '../../shared/visual-effects-utils';

interface BackgroundLayerProps {
  type: 'video' | 'image' | 'preset';
  source: string;
  clips?: BackgroundClip[];
  overlayOpacity: number;
  vignetteIntensity: number;
  kenBurnsEffect: boolean;
  totalDurationInFrames: number;
  fps?: number;
  recitationVideoPath?: string;
  recitationVideoStartFromFrame?: number;
  colorGrade?: ColorGradePresetId;
  backgroundBlur?: number;
  backgroundFilmGrain?: number;
}

interface ClipItemProps {
  clip: BackgroundClip;
  durationInFrames: number;
  isFirst: boolean;
  fps: number;
  globalKenBurns: boolean;
  baseCssFilter: string;
  blurPx: number;
}

const ClipItem: React.FC<ClipItemProps> = ({
  clip,
  durationInFrames,
  isFirst,
  fps,
  globalKenBurns,
  baseCssFilter,
  blurPx,
}) => {
  const frame = useCurrentFrame();
  const mediaSrc = getMediaUrl(clip.source);

  const isVideo =
    clip.type === 'video' ||
    /\.(mp4|webm|mov|mkv)(\?.*)?$/i.test(clip.source) ||
    /\.(mp4|webm|mov|mkv)(\?.*)?$/i.test(mediaSrc);

  const transitionFrames = Math.max(
    1,
    Math.min(Math.floor(durationInFrames / 2), clip.transitionDurationFrames || 24)
  );

  const transition: TransitionType = (isFirst || durationInFrames <= 2) ? 'cut' : clip.transition || 'crossfade';

  // Transition In Progress (0 to 1)
  const inProgress = transition === 'cut' || transitionFrames <= 0
    ? 1
    : interpolate(frame, [0, Math.max(1, transitionFrames)], [0, 1], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });

  // Calculate transition styling
  let opacity = 1;
  let transform = '';
  const clampedBlur = Math.max(0, Math.min(14, blurPx || 0));
  const blurEdgeScale = clampedBlur > 0.2 ? 1 + clampedBlur * 0.008 : 1.0;
  let filter = baseCssFilter + (clampedBlur > 0.2 ? ` blur(${clampedBlur.toFixed(1)}px)` : '');

  // Ken Burns subtle zoom for images
  const shouldKenBurns = clip.kenBurns !== undefined ? clip.kenBurns : globalKenBurns;
  const kbScale = (!isVideo && shouldKenBurns)
    ? interpolate(frame, [0, Math.max(1, durationInFrames)], [1.0, 1.08], {
        extrapolateRight: 'clamp',
      }) * blurEdgeScale
    : blurEdgeScale;

  switch (transition) {
    case 'zoom-fade': {
      opacity = inProgress;
      const zoomScale = interpolate(inProgress, [0, 1], [1.12, 1.0]);
      transform = `scale(${zoomScale * kbScale})`;
      break;
    }
    case 'blur-fade': {
      opacity = inProgress;
      const blurAmount = interpolate(inProgress, [0, 1], [14, 0]);
      filter += ` blur(${blurAmount}px)`;
      transform = `scale(${kbScale})`;
      break;
    }
    case 'slide-left': {
      opacity = inProgress;
      const translateX = interpolate(inProgress, [0, 1], [60, 0]);
      transform = `translateX(${translateX}px) scale(${kbScale})`;
      break;
    }
    case 'dip-black': {
      opacity = inProgress < 0.4 ? 0 : interpolate(inProgress, [0.4, 1], [0, 1]);
      transform = `scale(${kbScale})`;
      break;
    }
    case 'crossfade': {
      opacity = inProgress;
      transform = `scale(${kbScale})`;
      break;
    }
    case 'cut':
    default: {
      opacity = 1;
      transform = `scale(${kbScale})`;
      break;
    }
  }

  const startFromFrame = Math.max(0, Math.round((clip.trimStartSeconds || 0) * fps));
  const slotDurationSeconds = Math.max(0.1, durationInFrames / fps);

  // Deterministic playback rate calculated purely from clip props
  const naturalDuration = clip.sourceDurationSeconds;
  const isLoop = Boolean(isVideo && clip.loopVideo);

  // Calculate playback rate:
  // If loopVideo is enabled, play at `speed` and loop seamlessly across the slot.
  // Otherwise, if autoFitSpeed is enabled (default true) and slotDurationSeconds > available source duration,
  // slow down the video so it stretches across the entire slot without repeating.
  let effectivePlaybackRate = clip.speed && clip.speed > 0 ? clip.speed : 1.0;
  let loopFrames: number | undefined = undefined;

  if (isVideo) {
    const trimStart = clip.trimStartSeconds || 0;
    let availableSource: number | undefined = undefined;

    if (naturalDuration && naturalDuration > trimStart) {
      availableSource = naturalDuration - trimStart;
      if (clip.trimEndSeconds && clip.trimEndSeconds > trimStart) {
        availableSource = Math.min(availableSource, clip.trimEndSeconds - trimStart);
      }
      availableSource = Math.max(0.1, availableSource);
    }

    if (isLoop) {
      effectivePlaybackRate = clip.speed && clip.speed > 0 ? clip.speed : 1.0;
      if (availableSource !== undefined) {
        loopFrames = Math.max(1, Math.round((availableSource / effectivePlaybackRate) * fps));
      }
    } else {
      const shouldAutoFit = clip.autoFitSpeed !== false;

      if (shouldAutoFit && availableSource !== undefined && slotDurationSeconds > availableSource) {
        // Calculate slow down rate: source duration / slot duration
        effectivePlaybackRate = Math.max(0.05, Math.min(1.0, availableSource / slotDurationSeconds));
      } else if (clip.speed && clip.speed > 0) {
        effectivePlaybackRate = clip.speed;
      }
    }
  }

  const videoElement = (
    <OffthreadVideo
      src={mediaSrc}
      startFrom={startFromFrame}
      playbackRate={effectivePlaybackRate}
      pauseWhenBuffering
      muted
      toneMapped={false}
      transparent={false}
      style={{
        width: '100%',
        height: '100%',
        objectFit: 'cover',
        objectPosition: 'center center',
      }}
    />
  );

  return (
    <div
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        opacity,
        transform,
        filter,
        overflow: 'hidden',
      }}
    >
      {mediaSrc ? (
        isVideo ? (
          isLoop && loopFrames && loopFrames < durationInFrames ? (
            <Loop durationInFrames={loopFrames}>{videoElement}</Loop>
          ) : (
            videoElement
          )
        ) : (
          <Img
            src={mediaSrc}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
            }}
          />
        )
      ) : (
        <div
          style={{
            width: '100%',
            height: '100%',
            background: 'linear-gradient(to bottom, #0f172a, #030712, #000000)',
          }}
        />
      )}
    </div>
  );
};

export const BackgroundLayer: React.FC<BackgroundLayerProps> = ({
  type,
  source,
  clips,
  overlayOpacity,
  vignetteIntensity,
  kenBurnsEffect,
  totalDurationInFrames,
  fps = 30,
  recitationVideoPath,
  recitationVideoStartFromFrame = 0,
  colorGrade = 'natural',
  backgroundBlur = 0,
  backgroundFilmGrain = 0,
}) => {
  const gradePreset = getColorGradePreset(colorGrade);
  const clampedBlur = Math.max(0, Math.min(14, backgroundBlur || 0));
  const clampedGrain = Math.max(0, Math.min(10, backgroundFilmGrain || 0));
  const recitationCssFilter =
    gradePreset.cssFilter + (clampedBlur > 0.2 ? ` blur(${clampedBlur.toFixed(1)}px)` : '');
  const recitationBlurScale = clampedBlur > 0.2 ? 1 + clampedBlur * 0.008 : 1.0;
  const activeClips = clips && clips.length > 0 ? clips : null;

  // Calculate mathematically robust proportional frame distribution for multi-media clips
  const clipSequences = React.useMemo(() => {
    if (!activeClips || activeClips.length === 0 || totalDurationInFrames <= 0) return [];

    const totalWeight = activeClips.reduce(
      (sum, c) => sum + (c.percentage !== undefined && c.percentage > 0 ? c.percentage : (c.durationRatio || 1.0) * 100),
      0
    );
    const validTotalWeight = totalWeight > 0 ? totalWeight : activeClips.length;

    let accumulatedWeight = 0;
    const items: Array<{ clip: BackgroundClip; startFrame: number; durationFrames: number }> = [];

    activeClips.forEach((clip, index) => {
      const isLast = index === activeClips.length - 1;
      const weight = clip.percentage !== undefined && clip.percentage > 0
        ? clip.percentage
        : (clip.durationRatio && clip.durationRatio > 0 ? clip.durationRatio * 100 : 100 / activeClips.length);

      const startFrame = Math.min(
        totalDurationInFrames - 1,
        Math.round((accumulatedWeight / validTotalWeight) * totalDurationInFrames)
      );

      accumulatedWeight += weight;

      const endFrame = isLast
        ? totalDurationInFrames
        : Math.min(
            totalDurationInFrames,
            Math.round((accumulatedWeight / validTotalWeight) * totalDurationInFrames)
          );

      const rawDuration = Math.max(1, endFrame - startFrame);

      // Only schedule if startFrame is strictly within totalDurationInFrames
      if (startFrame < totalDurationInFrames && rawDuration > 0) {
        // Allow clips to overlap slightly during transition window so the underlying clip remains visible during fades
        // Cap transition duration to at most half of the clip's duration
        const maxTransitionAllowed = Math.max(0, Math.floor(rawDuration / 2));
        const transFrames = Math.min(maxTransitionAllowed, clip.transitionDurationFrames || 24);
        const extendedDuration = isLast ? rawDuration : rawDuration + transFrames;
        const finalDuration = Math.max(1, Math.min(totalDurationInFrames - startFrame, extendedDuration));

        items.push({
          clip,
          startFrame,
          durationFrames: finalDuration,
        });
      }
    });

    return items;
  }, [activeClips, totalDurationInFrames]);

  return (
    <AbsoluteFill
      style={{
        overflow: 'hidden',
        backgroundColor: '#000000',
        userSelect: 'none',
        pointerEvents: 'none',
        width: '100%',
        height: '100%',
      }}
    >
      {/* Background Media: Continuous Recitation Video, Multi-Clip Sequence, or Single Fallback */}
      <div style={{ width: '100%', height: '100%', position: 'relative' }}>
        {recitationVideoPath ? (
          <OffthreadVideo
            src={getMediaUrl(recitationVideoPath)}
            startFrom={recitationVideoStartFromFrame}
            playbackRate={1.0}
            pauseWhenBuffering
            muted
            toneMapped={false}
            transparent={false}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              objectPosition: 'center center',
              filter: recitationCssFilter,
              transform: recitationBlurScale > 1.0 ? `scale(${recitationBlurScale})` : undefined,
            }}
          />
        ) : clipSequences.length > 0 ? (
          clipSequences.map(({ clip, startFrame, durationFrames }, index) => (
            <Sequence
              key={`${clip.id}_${index}`}
              from={startFrame}
              durationInFrames={durationFrames}
            >
              <ClipItem
                clip={clip}
                durationInFrames={durationFrames}
                isFirst={index === 0}
                fps={fps}
                globalKenBurns={kenBurnsEffect}
                baseCssFilter={gradePreset.cssFilter}
                blurPx={clampedBlur}
              />
            </Sequence>
          ))
        ) : (
          <ClipItem
            clip={{
              id: 'single',
              type,
              source,
              name: 'Single Background',
              percentage: 100,
              durationRatio: 1,
              speed: 1,
              autoFitSpeed: true,
              sourceDurationSeconds: clips?.[0]?.sourceDurationSeconds,
              trimStartSeconds: 0,
              kenBurns: kenBurnsEffect,
              transition: 'cut',
              transitionDurationFrames: 0,
            }}
            durationInFrames={totalDurationInFrames}
            isFirst={true}
            fps={fps}
            globalKenBurns={kenBurnsEffect}
            baseCssFilter={gradePreset.cssFilter}
            blurPx={clampedBlur}
          />
        )}
      </div>

      {/* Color Grade Mood Tint */}
      {gradePreset.cssTintRgba && (
        <AbsoluteFill
          style={{
            backgroundColor: gradePreset.cssTintRgba,
            width: '100%',
            height: '100%',
          }}
        />
      )}

      {/* Subtle Cinema Film Grain */}
      {clampedGrain > 0.2 && (
        <AbsoluteFill
          style={{
            opacity: Math.min(0.18, clampedGrain * 0.015),
            mixBlendMode: 'overlay',
            backgroundImage:
              "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.82' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='1'/%3E%3C/svg%3E\")",
            backgroundRepeat: 'repeat',
          }}
        />
      )}

      {/* Dark Dimming Overlay */}
      <AbsoluteFill
        style={{
          backgroundColor: `rgba(0, 0, 0, ${overlayOpacity})`,
          width: '100%',
          height: '100%',
        }}
      />

      {/* Multi-Stop Cinematic Vignette */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse at center, transparent 35%, rgba(0,0,0,${
            0.5 * vignetteIntensity
          }) 75%, rgba(0,0,0,${0.95 * vignetteIntensity}) 100%)`,
          width: '100%',
          height: '100%',
        }}
      />
    </AbsoluteFill>
  );
};
