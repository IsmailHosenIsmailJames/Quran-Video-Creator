import React from 'react';
import { AbsoluteFill, interpolate, Easing, useCurrentFrame, OffthreadVideo, Img, Sequence, Loop } from 'remotion';
import {
  BackgroundClip,
  ColorGradePresetId,
  KenBurnsIntensity,
  KenBurnsMotionType,
  TransitionType,
} from '../../shared/types';
import { getMediaUrl } from '../../shared/media-url';
import { getColorGradePreset, resolveVideoClipPlayback } from '../../shared/visual-effects-utils';

interface BackgroundLayerProps {
  type: 'video' | 'image' | 'preset';
  source: string;
  clips?: BackgroundClip[];
  overlayOpacity: number;
  vignetteIntensity: number;
  kenBurnsEffect: boolean;
  kenBurnsMotion?: KenBurnsMotionType;
  kenBurnsIntensity?: KenBurnsIntensity;
  bgBreathPulse?: boolean;
  totalDurationInFrames: number;
  fps?: number;
  recitationVideoPath?: string;
  recitationVideoStartFromFrame?: number;
  recitationVideoPlaybackRate?: number;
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
  kenBurnsMotion: KenBurnsMotionType;
  kenBurnsIntensity: KenBurnsIntensity;
  baseCssFilter: string;
  blurPx: number;
}

function computePhotoCameraTransform(
  frame: number,
  durationInFrames: number,
  fps: number,
  motion: KenBurnsMotionType,
  intensity: KenBurnsIntensity,
  blurEdgeScale: number
): { scale: number; txPct: number; tyPct: number } {
  const safeDur = Math.max(1, durationInFrames);
  const t = frame / Math.max(1, fps);

  const preset =
    intensity === 'subtle'
      ? { zoomAmp: 0.06, panPct: 1.5, basePanScale: 1.05 }
      : intensity === 'dramatic'
      ? { zoomAmp: 0.16, panPct: 4.2, basePanScale: 1.11 }
      : { zoomAmp: 0.11, panPct: 2.8, basePanScale: 1.08 };

  const progress = interpolate(frame, [0, safeDur], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.sin),
  });

  let scale = 1.0;
  let txPct = 0;
  let tyPct = 0;

  switch (motion) {
    case 'zoom-out':
      scale = 1.0 + preset.zoomAmp * (1 - progress);
      break;
    case 'pan-left':
      scale = preset.basePanScale;
      txPct = preset.panPct * (1 - 2 * progress);
      break;
    case 'pan-right':
      scale = preset.basePanScale;
      txPct = preset.panPct * (2 * progress - 1);
      break;
    case 'diagonal-drift':
      scale = preset.basePanScale + preset.zoomAmp * 0.4 * progress;
      txPct = preset.panPct * (2 * progress - 1) * 0.85;
      tyPct = preset.panPct * (1 - 2 * progress) * 0.6;
      break;
    case 'breathing': {
      // Seamless infinite slow breathing cycle (ideal for single photos on long recitations)
      const wave = 0.5 + 0.5 * Math.sin((t * Math.PI * 2) / 14 - Math.PI / 2);
      const sway = Math.sin((t * Math.PI * 2) / 23);
      scale = 1.02 + wave * (preset.zoomAmp * 0.68);
      tyPct = sway * preset.panPct * 0.28;
      break;
    }
    case 'orbital': {
      // Smooth continuous Lissajous float that never stalls or hits end bounds
      const xWave = Math.sin((t * Math.PI * 2) / 26);
      const yWave = Math.sin((t * Math.PI * 2) / 34 + 0.7);
      const zWave = 0.5 + 0.5 * Math.cos((t * Math.PI * 2) / 20);
      scale = preset.basePanScale + zWave * preset.zoomAmp * 0.4;
      txPct = xWave * preset.panPct * 0.78;
      tyPct = yWave * preset.panPct * 0.52;
      break;
    }
    case 'zoom-in':
    default:
      scale = 1.0 + preset.zoomAmp * progress;
      break;
  }

  return {
    scale: scale * blurEdgeScale,
    txPct,
    tyPct,
  };
}

const ClipItem: React.FC<ClipItemProps> = ({
  clip,
  durationInFrames,
  isFirst,
  fps,
  globalKenBurns,
  kenBurnsMotion,
  kenBurnsIntensity,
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
  const blurEdgeScale = clampedBlur > 0.2 ? 1 + clampedBlur * 0.005 : 1.0;
  let filter = baseCssFilter;

  // Ken Burns / living camera motion for single photos & image clips
  const shouldKenBurns = clip.kenBurns !== undefined ? clip.kenBurns : globalKenBurns;
  const camera = !isVideo && shouldKenBurns
    ? computePhotoCameraTransform(
        frame,
        durationInFrames,
        fps,
        kenBurnsMotion,
        kenBurnsIntensity,
        blurEdgeScale
      )
    : { scale: blurEdgeScale, txPct: 0, tyPct: 0 };

  const kbScale = camera.scale;
  const kbTranslate =
    Math.abs(camera.txPct) > 0.001 || Math.abs(camera.tyPct) > 0.001
      ? `translate(${camera.txPct.toFixed(3)}%, ${camera.tyPct.toFixed(3)}%) `
      : '';

  switch (transition) {
    case 'zoom-fade': {
      opacity = inProgress;
      const zoomScale = interpolate(inProgress, [0, 1], [1.12, 1.0]);
      if (clampedBlur > 0.2) filter += ` blur(${clampedBlur.toFixed(1)}px)`;
      transform = `${kbTranslate}scale(${(zoomScale * kbScale).toFixed(4)})`;
      break;
    }
    case 'blur-fade': {
      opacity = inProgress;
      const blurAmount = interpolate(inProgress, [0, 1], [14, 0]);
      // Combine with base blur using max() instead of stacking two blur() filters
      const effectiveBlur = Math.max(clampedBlur, blurAmount);
      if (effectiveBlur > 0.2) filter += ` blur(${effectiveBlur.toFixed(1)}px)`;
      transform = `${kbTranslate}scale(${kbScale.toFixed(4)})`;
      break;
    }
    case 'slide-left': {
      opacity = inProgress;
      const translateX = interpolate(inProgress, [0, 1], [60, 0]);
      if (clampedBlur > 0.2) filter += ` blur(${clampedBlur.toFixed(1)}px)`;
      transform = `translateX(${translateX}px) ${kbTranslate}scale(${kbScale.toFixed(4)})`;
      break;
    }
    case 'dip-black': {
      opacity = inProgress < 0.4 ? 0 : interpolate(inProgress, [0.4, 1], [0, 1]);
      if (clampedBlur > 0.2) filter += ` blur(${clampedBlur.toFixed(1)}px)`;
      transform = `${kbTranslate}scale(${kbScale.toFixed(4)})`;
      break;
    }
    case 'crossfade': {
      opacity = inProgress;
      if (clampedBlur > 0.2) filter += ` blur(${clampedBlur.toFixed(1)}px)`;
      transform = `${kbTranslate}scale(${kbScale.toFixed(4)})`;
      break;
    }
    case 'cut':
    default: {
      opacity = 1;
      if (clampedBlur > 0.2) filter += ` blur(${clampedBlur.toFixed(1)}px)`;
      transform = `${kbTranslate}scale(${kbScale.toFixed(4)})`;
      break;
    }
  }

  const startFromFrame = Math.max(0, Math.round((clip.trimStartSeconds || 0) * fps));
  const slotDurationSeconds = Math.max(0.1, durationInFrames / fps);

  // Deterministic playback rate calculated purely from clip props
  const playback = isVideo ? resolveVideoClipPlayback(clip, slotDurationSeconds) : null;
  const isLoop = Boolean(playback?.isLoop);
  const effectivePlaybackRate = playback
    ? playback.effectivePlaybackRate
    : clip.speed && clip.speed > 0
    ? clip.speed
    : 1.0;
  const loopFrames =
    playback?.isLoop && playback.availableSourceSeconds !== undefined
      ? Math.max(1, Math.round((playback.availableSourceSeconds / effectivePlaybackRate) * fps))
      : undefined;

  const videoElement = (
    <OffthreadVideo
      src={mediaSrc}
      startFrom={startFromFrame}
      playbackRate={effectivePlaybackRate}
      pauseWhenBuffering
      muted
      toneMapped={true}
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
  kenBurnsMotion = 'zoom-in',
  kenBurnsIntensity = 'medium',
  bgBreathPulse = false,
  totalDurationInFrames,
  fps = 30,
  recitationVideoPath,
  recitationVideoStartFromFrame = 0,
  recitationVideoPlaybackRate = 1.0,
  colorGrade = 'natural',
  backgroundBlur = 0,
  backgroundFilmGrain = 0,
}) => {
  const globalFrame = useCurrentFrame();
  const breathPulseOffset = bgBreathPulse
    ? Math.sin((globalFrame / Math.max(1, fps)) * ((Math.PI * 2) / 9)) * 0.14
    : 0;
  const effectiveVignette = Math.max(0, Math.min(1.15, vignetteIntensity + breathPulseOffset));
  const gradePreset = getColorGradePreset(colorGrade);
  const clampedBlur = Math.max(0, Math.min(14, backgroundBlur || 0));
  const clampedGrain = Math.max(0, Math.min(10, backgroundFilmGrain || 0));
  const recitationCssFilter =
    gradePreset.cssFilter + (clampedBlur > 0.2 ? ` blur(${clampedBlur.toFixed(1)}px)` : '');
  const recitationBlurScale = clampedBlur > 0.2 ? 1 + clampedBlur * 0.005 : 1.0;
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
            key={`recitation-video-${recitationVideoPath}-${recitationVideoStartFromFrame}`}
            src={getMediaUrl(recitationVideoPath)}
            startFrom={recitationVideoStartFromFrame}
            playbackRate={recitationVideoPlaybackRate}
            pauseWhenBuffering
            muted
            toneMapped={true}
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
                kenBurnsMotion={kenBurnsMotion}
                kenBurnsIntensity={kenBurnsIntensity}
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
              loopVideo: type === 'video',
              autoFitSpeed: type !== 'video',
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
            kenBurnsMotion={kenBurnsMotion}
            kenBurnsIntensity={kenBurnsIntensity}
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

      {/* Multi-Stop Cinematic Vignette (with optional slow breathing pulse) */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse at center, transparent 34%, rgba(0,0,0,${
            (0.5 * effectiveVignette).toFixed(3)
          }) 74%, rgba(0,0,0,${Math.min(0.98, 0.95 * effectiveVignette).toFixed(3)}) 100%)`,
          width: '100%',
          height: '100%',
        }}
      />
    </AbsoluteFill>
  );
};
