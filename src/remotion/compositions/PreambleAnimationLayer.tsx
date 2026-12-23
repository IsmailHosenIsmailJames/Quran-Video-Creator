import React from 'react';
import {
  AbsoluteFill,
  useCurrentFrame,
  useVideoConfig,
  spring,
  interpolate,
  Easing,
} from 'remotion';
import { VideoTemplateConfig, AyahSequenceData, PreambleAnimationStyle } from '../../shared/types';
import { getLanguageFontFamily } from '../../shared/surah-localization';
import { CALLIGRAPHY_ASSETS } from '../assets/calligraphy-paths';
import { CalligraphyVectorReveal, CalligraphyRevealMode } from './CalligraphyVectorReveal';

interface PreambleAnimationLayerProps {
  config: VideoTemplateConfig;
  ayahData: AyahSequenceData;
  fps: number;
}

const PARTICLE_SEEDS = [
  { x: 10, y: 18, size: 3.0, speed: 0.9, phase: 0.4 },
  { x: 88, y: 19, size: 2.5, speed: 1.1, phase: 1.7 },
  { x: 20, y: 76, size: 2.8, speed: 0.8, phase: 2.5 },
  { x: 78, y: 74, size: 3.4, speed: 1.2, phase: 0.9 },
  { x: 48, y: 12, size: 2.3, speed: 1.0, phase: 3.1 },
  { x: 12, y: 48, size: 2.1, speed: 0.75, phase: 4.2 },
  { x: 86, y: 50, size: 2.5, speed: 0.95, phase: 2.1 },
  { x: 36, y: 84, size: 2.8, speed: 1.05, phase: 5.0 },
  { x: 64, y: 16, size: 2.2, speed: 0.85, phase: 1.2 },
  { x: 60, y: 82, size: 3.0, speed: 1.15, phase: 3.8 },
  { x: 28, y: 26, size: 1.9, speed: 1.25, phase: 2.9 },
  { x: 72, y: 28, size: 2.2, speed: 0.92, phase: 0.6 },
];

export const PreambleAnimationLayer: React.FC<PreambleAnimationLayerProps> = ({
  config,
  ayahData,
  fps,
}) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const isPortrait = height > width;
  const isSquare = width === height;

  const isTaawwudh = ayahData.preambleType === 'taawwudh' || ayahData.ayah === -1;
  const style: PreambleAnimationStyle = config.preambleAnimationStyle || 'calligraphy-reveal';
  const themeColor = config.preambleThemeColor || '#F59E0B';
  const activeColor = config.arabicActiveColor || '#FDE68A';

  const totalFrames = Math.max(15, ayahData.durationInFrames);
  const progress = Math.min(1, Math.max(0, frame / totalFrames));

  // Audio-floating proportional entrance/exit envelopes
  const inFrames = Math.min(Math.round(fps * 0.72), Math.max(6, Math.floor(totalFrames * 0.2)));
  const outFrames = Math.min(Math.round(fps * 0.62), Math.max(6, Math.floor(totalFrames * 0.16)));
  const exitStart = Math.max(inFrames, totalFrames - outFrames);

  const entranceP = interpolate(frame, [0, inFrames], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const exitP =
    frame >= exitStart
      ? interpolate(frame, [exitStart, totalFrames], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: Easing.in(Easing.cubic),
        })
      : 0;

  const masterOpacity = Number((entranceP * (1 - exitP)).toFixed(4));

  // Gentle slow cinematic push-in across audio duration
  const cameraScale = interpolate(frame, [0, totalFrames], [0.955, 1.035], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.22, 0.0, 0.35, 1),
  });

  // Top badge spring
  const badgeSpring = spring({
    frame,
    fps,
    config: { damping: 15, stiffness: 95, mass: 0.85 },
  });

  // Calligraphy entrance dynamics (subtle lift + blur resolve)
  const arabicP = interpolate(progress, [0.02, 0.24], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const arabicTranslateY =
    style === 'celestial-glow'
      ? (1 - arabicP) * 28 - exitP * 14
      : (1 - arabicP) * 14 - exitP * 12;
  const arabicBlur =
    style === 'celestial-glow'
      ? (1 - arabicP) * 12 + exitP * 6
      : (1 - arabicP) * 4 + exitP * 5;

  // Ornament divider reveal
  const dividerP = interpolate(progress, [0.16, 0.42], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.quad),
  });

  // Subtitle reveal
  const subP = interpolate(progress, [0.24, 0.48], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const subTranslateY = (1 - subP) * 14;

  // Architectural / Shamseh stroke drawing progress
  const archDrawP = interpolate(progress, [0.0, 0.44], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const rotationDeg = (frame / fps) * 7.5;

  // Optional Whisper word-level sync mapped smoothly right-to-left along vector calligraphy
  const currentMs = (frame / fps) * 1000;
  const pauseBridgeMs = config.arabicPauseBridgeMs ?? 650;
  const words = ayahData.words || [];
  let karaokeWordRatio: number | null = null;
  if (config.preambleShowKaraoke !== false && ayahData.segments && ayahData.segments.length > 0 && words.length > 0) {
    let activeSeg =
      ayahData.segments.find((s) => currentMs >= s.startMs && currentMs < s.endMs) ||
      ayahData.segments.find((s) => currentMs >= s.startMs && currentMs <= s.endMs);
    if (!activeSeg && pauseBridgeMs > 0) {
      activeSeg = ayahData.segments
        .filter((s) => s.endMs <= currentMs && currentMs - s.endMs <= pauseBridgeMs)
        .pop();
    }
    if (activeSeg) {
      const idx = words.findIndex((w) => w.word === activeSeg!.wordIndex);
      if (idx !== -1) {
        karaokeWordRatio = words.length > 1 ? idx / (words.length - 1) : 0.5;
      }
    }
  }

  // Pick dedicated CC0 calligraphy asset & reveal mode per preset
  let asset = CALLIGRAPHY_ASSETS.bismillahKashida;
  let revealMode: CalligraphyRevealMode = 'rtl-qalam';
  if (isTaawwudh) {
    asset = CALLIGRAPHY_ASSETS.taawwudhThuluth;
    revealMode =
      style === 'royal-tughra'
        ? 'royal-iris'
        : style === 'illuminated-arch'
        ? 'arch-bloom'
        : style === 'celestial-glow'
        ? 'celestial-blur'
        : style === 'minimal-sacred'
        ? 'frosted-glide'
        : 'rtl-qalam';
  } else {
    switch (style) {
      case 'royal-tughra':
        asset = CALLIGRAPHY_ASSETS.bismillahTughra;
        revealMode = 'royal-iris';
        break;
      case 'illuminated-arch':
        asset = CALLIGRAPHY_ASSETS.bismillahThuluth;
        revealMode = 'arch-bloom';
        break;
      case 'celestial-glow':
        asset = CALLIGRAPHY_ASSETS.bismillahMedallion;
        revealMode = 'celestial-blur';
        break;
      case 'minimal-sacred':
        asset = CALLIGRAPHY_ASSETS.bismillahDiwani;
        revealMode = 'frosted-glide';
        break;
      case 'calligraphy-reveal':
      default:
        asset = CALLIGRAPHY_ASSETS.bismillahKashida;
        revealMode = 'rtl-qalam';
        break;
    }
  }

  const isTallEmblem = !isTaawwudh && (style === 'royal-tughra' || style === 'celestial-glow');
  const calligMaxWidth = isTallEmblem
    ? isPortrait
      ? 430
      : isSquare
      ? 480
      : 540
    : isPortrait
    ? 880
    : isSquare
    ? 860
    : 1080;
  const calligMaxHeight = isTallEmblem
    ? isPortrait
      ? 330
      : isSquare
      ? 340
      : 370
    : isPortrait
    ? 220
    : 260;

  // Subtitle sizing & toggles
  const scaleMult = Math.max(0.75, Math.min(1.3, config.textScaleMultiplier ?? 1.0));
  const primarySize = Math.round((isPortrait ? 22 : isSquare ? 24 : 26) * Math.min(1.15, scaleMult));
  const secondarySize = Math.round((isPortrait ? 18 : isSquare ? 20 : 21) * Math.min(1.15, scaleMult));

  const showPrimary =
    config.preambleShowTranslation !== false &&
    config.showPrimaryTranslation &&
    Boolean(ayahData.primaryTranslation);
  const showSecondary =
    config.preambleShowTranslation !== false &&
    config.showSecondaryTranslation &&
    Boolean(ayahData.secondaryTranslation);

  const layoutOrder = config.scriptLayoutOrder || ['arabic', 'secondary', 'primary'];
  const englishFirst = layoutOrder.indexOf('secondary') < layoutOrder.indexOf('primary');

  const topPillEn = isTaawwudh ? "TA'AWWUDH" : 'BISMILLAH';
  const topPillAr = isTaawwudh ? 'الاستعاذة' : 'البسملة';

  const archHalfLength = 660;
  const verticalLift =
    (config.showWaveform ? (isPortrait ? -54 : -30) : 0) +
    Math.round((config.verticalCustomOffset ?? 0) * 0.5);

  return (
    <AbsoluteFill
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        pointerEvents: 'none',
        userSelect: 'none',
        opacity: masterOpacity,
        overflow: 'hidden',
      }}
    >
      {/* Subtle atmospheric radial depth behind center artwork (preserves background scenery) */}
      <AbsoluteFill
        style={{
          background:
            style === 'illuminated-arch'
              ? 'radial-gradient(circle at 50% 46%, rgba(4, 24, 19, 0.56) 0%, rgba(2, 6, 12, 0.36) 58%, transparent 100%)'
              : style === 'celestial-glow'
              ? `radial-gradient(circle at 50% 48%, ${themeColor}26 0%, rgba(4, 8, 22, 0.52) 56%, transparent 100%)`
              : style === 'royal-tughra'
              ? `radial-gradient(circle at 50% 45%, ${themeColor}24 0%, rgba(12, 8, 4, 0.45) 58%, transparent 100%)`
              : `radial-gradient(circle at 50% 48%, ${themeColor}1c 0%, rgba(0, 0, 0, 0.36) 58%, transparent 100%)`,
        }}
      />

      {/* PRESET 4 BACKGROUND: Volumetric Celestial Light Shafts & Sacred Khatam Rings */}
      {style === 'celestial-glow' && (
        <>
          <div
            style={{
              position: 'absolute',
              width: isPortrait ? '960px' : '1420px',
              height: isPortrait ? '960px' : '1420px',
              transform: `translateY(${verticalLift}px) rotate(${rotationDeg * 0.45}deg)`,
              opacity: 0.2 * entranceP,
              background: `conic-gradient(from 0deg, transparent 0deg, ${themeColor}44 14deg, transparent 36deg, transparent 90deg, ${themeColor}33 108deg, transparent 136deg, transparent 180deg, ${themeColor}44 196deg, transparent 222deg, transparent 270deg, ${themeColor}33 288deg, transparent 318deg)`,
              filter: 'blur(26px)',
              borderRadius: '9999px',
              pointerEvents: 'none',
            }}
          />
          <div
            style={{
              position: 'absolute',
              width: isPortrait ? '520px' : '680px',
              height: isPortrait ? '520px' : '680px',
              transform: `translateY(${verticalLift}px) rotate(${rotationDeg}deg) scale(${cameraScale})`,
              opacity: 0.24 * entranceP,
              pointerEvents: 'none',
            }}
          >
            <svg viewBox="0 0 400 400" width="100%" height="100%">
              <circle cx="200" cy="200" r="186" fill="none" stroke={themeColor} strokeWidth="1" strokeDasharray="4 8" />
              <circle cx="200" cy="200" r="150" fill="none" stroke={themeColor} strokeWidth="1.2" />
              <circle cx="200" cy="200" r="110" fill="none" stroke={themeColor} strokeWidth="0.9" strokeDasharray="3 6" />
              {[0, 45, 90, 135, 180, 225, 270, 315].map((angle, idx) => (
                <rect
                  key={idx}
                  x="138"
                  y="138"
                  width="124"
                  height="124"
                  transform={`rotate(${angle} 200 200)`}
                  fill="none"
                  stroke={themeColor}
                  strokeWidth="1"
                />
              ))}
            </svg>
          </div>
        </>
      )}

      {/* PRESET 2 BACKGROUND: 12-Point Ottoman Shamseh Rosette */}
      {style === 'royal-tughra' && (
        <div
          style={{
            position: 'absolute',
            width: isPortrait ? '480px' : '640px',
            height: isPortrait ? '480px' : '640px',
            transform: `translateY(${verticalLift - (showPrimary || showSecondary ? 28 : 0)}px) rotate(${rotationDeg * 0.6}deg) scale(${0.85 + 0.15 * entranceP})`,
            opacity: 0.22 * entranceP,
            pointerEvents: 'none',
          }}
        >
          <svg viewBox="0 0 400 400" width="100%" height="100%">
            <circle cx="200" cy="200" r="176" fill="none" stroke={themeColor} strokeWidth="1.2" strokeDasharray="6 6" />
            <circle cx="200" cy="200" r="158" fill="none" stroke={themeColor} strokeWidth="0.8" />
            {[0, 30, 60, 90, 120, 150].map((angle, idx) => (
              <polygon
                key={idx}
                points="200,24 224,132 332,200 224,268 200,376 176,268 68,200 176,132"
                transform={`rotate(${angle} 200 200)`}
                fill="none"
                stroke={themeColor}
                strokeWidth="0.9"
                opacity="0.7"
              />
            ))}
          </svg>
        </div>
      )}

      {/* PRESET 3 BACKGROUND: Self-Drawing Architectural Mihrab Arch */}
      {style === 'illuminated-arch' && (
        <div
          style={{
            position: 'absolute',
            width: isPortrait ? '88%' : isSquare ? '78%' : '68%',
            maxWidth: '1160px',
            height: isPortrait ? '50%' : '64%',
            transform: `translateY(${verticalLift}px) scale(${cameraScale})`,
            pointerEvents: 'none',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <svg
            viewBox="0 0 800 440"
            preserveAspectRatio="none"
            style={{
              width: '100%',
              height: '100%',
              overflow: 'visible',
              filter: `drop-shadow(0 0 22px ${themeColor}55)`,
            }}
          >
            {/* Soft dark translucent Mihrab interior tint */}
            <path
              d="M 55 412 L 55 170 Q 55 74 400 22 Q 745 74 745 170 L 745 412 Z"
              fill="rgba(4, 16, 13, 0.36)"
              opacity={archDrawP}
            />
            {/* Symmetrical outer pointed Mihrab wings drawing downward from top apex */}
            <path
              d="M 400 22 Q 55 74 55 170 L 55 412"
              fill="none"
              stroke={themeColor}
              strokeWidth="2.4"
              strokeDasharray={archHalfLength}
              strokeDashoffset={archHalfLength * (1 - archDrawP)}
              strokeLinecap="round"
            />
            <path
              d="M 400 22 Q 745 74 745 170 L 745 412"
              fill="none"
              stroke={themeColor}
              strokeWidth="2.4"
              strokeDasharray={archHalfLength}
              strokeDashoffset={archHalfLength * (1 - archDrawP)}
              strokeLinecap="round"
            />
            {/* Inner filigree Mihrab hairline wings */}
            <path
              d="M 400 40 Q 72 90 72 175 L 72 398"
              fill="none"
              stroke={themeColor}
              strokeOpacity="0.45"
              strokeWidth="1.2"
              strokeDasharray={archHalfLength}
              strokeDashoffset={archHalfLength * (1 - archDrawP)}
              strokeLinecap="round"
            />
            <path
              d="M 400 40 Q 728 90 728 175 L 728 398"
              fill="none"
              stroke={themeColor}
              strokeOpacity="0.45"
              strokeWidth="1.2"
              strokeDasharray={archHalfLength}
              strokeDashoffset={archHalfLength * (1 - archDrawP)}
              strokeLinecap="round"
            />
            {[
              { x: 55, y: 412 },
              { x: 745, y: 412 },
              { x: 400, y: 22 },
            ].map((pt, i) => (
              <circle
                key={i}
                cx={pt.x}
                cy={pt.y}
                r={i === 2 ? '4.5' : '6'}
                fill={themeColor}
                opacity={archDrawP * 0.9}
              />
            ))}
          </svg>
        </div>
      )}

      {/* Ambient Floating Golden Particles (omitted on minimal-sacred for editorial crispness) */}
      {style !== 'minimal-sacred' && (
        <AbsoluteFill style={{ pointerEvents: 'none', overflow: 'hidden' }}>
          {PARTICLE_SEEDS.map((p, idx) => {
            const floatY = Math.sin((frame / fps) * p.speed + p.phase) * 16;
            const floatX = Math.cos((frame / fps) * p.speed * 0.7 + p.phase) * 10;
            const twinkle = 0.24 + 0.56 * (0.5 + 0.5 * Math.sin((frame / fps) * 1.8 + p.phase));
            return (
              <div
                key={idx}
                style={{
                  position: 'absolute',
                  left: `${p.x}%`,
                  top: `${p.y}%`,
                  width: `${p.size * 2}px`,
                  height: `${p.size * 2}px`,
                  borderRadius: '9999px',
                  backgroundColor: themeColor,
                  opacity: twinkle * entranceP,
                  transform: `translate(${floatX}px, ${floatY}px)`,
                  boxShadow: `0 0 ${p.size * 5}px ${themeColor}`,
                }}
              />
            );
          })}
        </AbsoluteFill>
      )}

      {/* Main Centered Composition Card / Stage */}
      <div
        style={{
          transform: `translateY(${verticalLift}px) scale(${cameraScale})`,
          transformOrigin: 'center center',
          willChange: 'transform, opacity',
          width: '100%',
          maxWidth: isPortrait ? '92%' : isSquare ? '88%' : '82%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          padding:
            style === 'minimal-sacred'
              ? isPortrait
                ? '30px 24px'
                : '40px 56px'
              : '20px 28px',
          borderRadius: style === 'minimal-sacred' ? '28px' : undefined,
          backgroundColor:
            style === 'minimal-sacred' ? 'rgba(9, 13, 22, 0.62)' : undefined,
          backdropFilter: style === 'minimal-sacred' ? 'blur(20px)' : undefined,
          WebkitBackdropFilter:
            style === 'minimal-sacred' ? 'blur(20px)' : undefined,
          border:
            style === 'minimal-sacred'
              ? '1px solid rgba(255, 255, 255, 0.14)'
              : undefined,
          boxShadow:
            style === 'minimal-sacred'
              ? '0 25px 60px -15px rgba(0, 0, 0, 0.75)'
              : undefined,
          zIndex: 10,
          position: 'relative',
        }}
      >
        {/* Minimal Sacred: Top & Bottom Anamorphic Horizon Light Beams */}
        {style === 'minimal-sacred' && (
          <>
            <div
              style={{
                position: 'absolute',
                top: 0,
                left: '12%',
                right: '12%',
                height: '2px',
                background: `linear-gradient(90deg, transparent, ${themeColor}, #FFFFFF, ${themeColor}, transparent)`,
                opacity: entranceP * 0.85,
                transform: `scaleX(${dividerP})`,
                filter: `drop-shadow(0 0 10px ${themeColor})`,
              }}
            />
            <div
              style={{
                position: 'absolute',
                bottom: 0,
                left: '22%',
                right: '22%',
                height: '1.5px',
                background: `linear-gradient(90deg, transparent, ${themeColor}, transparent)`,
                opacity: entranceP * 0.55,
                transform: `scaleX(${dividerP})`,
              }}
            />
          </>
        )}

        {/* Top Sacred Label Pill */}
        <div
          style={{
            transform: `scale(${badgeSpring})`,
            opacity: badgeSpring,
            display: 'inline-flex',
            alignItems: 'center',
            gap: '10px',
            padding: isPortrait ? '5px 16px' : '6px 20px',
            borderRadius: '9999px',
            backgroundColor: 'rgba(6, 8, 12, 0.68)',
            border: `1px solid ${themeColor}66`,
            boxShadow: `0 6px 24px rgba(0, 0, 0, 0.45), 0 0 18px ${themeColor}22`,
            marginBottom: isPortrait ? '16px' : '22px',
          }}
        >
          <span
            style={{
              width: '7px',
              height: '7px',
              borderRadius: '9999px',
              backgroundColor: themeColor,
              boxShadow: `0 0 10px ${themeColor}`,
            }}
          />
          <span
            style={{
              fontFamily: "'Inter', sans-serif",
              fontSize: isPortrait ? '11px' : '12px',
              fontWeight: 700,
              letterSpacing: '0.16em',
              color: themeColor,
              textTransform: 'uppercase',
            }}
          >
            {topPillEn}
          </span>
          <span style={{ color: 'rgba(255,255,255,0.35)', fontSize: '12px' }}>•</span>
          <span
            style={{
              fontFamily: "'Amiri', serif",
              fontSize: isPortrait ? '14px' : '15px',
              fontWeight: 700,
              color: '#F8FAFC',
            }}
          >
            {topPillAr}
          </span>
        </div>

        {/* Centerpiece Master Calligraphy Reveal */}
        <div
          style={{
            position: 'relative',
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transform: `translateY(${arabicTranslateY}px)`,
            filter: arabicBlur > 0.25 ? `blur(${arabicBlur.toFixed(1)}px)` : undefined,
            marginBottom: isPortrait ? '16px' : '20px',
            padding: '4px 12px',
          }}
        >
          {/* Royal Tughra Expanding Finial Side Wings */}
          {style === 'royal-tughra' && !isPortrait && (
            <div
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                top: '50%',
                transform: 'translateY(-50%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                pointerEvents: 'none',
                opacity: dividerP * 0.78,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', width: '17%' }}>
                <div
                  style={{
                    flex: 1,
                    height: '1.5px',
                    background: `linear-gradient(90deg, transparent, ${themeColor})`,
                    transform: `scaleX(${dividerP})`,
                    transformOrigin: 'right center',
                  }}
                />
                <div
                  style={{
                    width: '6px',
                    height: '6px',
                    transform: 'rotate(45deg)',
                    backgroundColor: themeColor,
                    marginLeft: '4px',
                  }}
                />
              </div>
              <div style={{ display: 'flex', alignItems: 'center', width: '17%' }}>
                <div
                  style={{
                    width: '6px',
                    height: '6px',
                    transform: 'rotate(45deg)',
                    backgroundColor: themeColor,
                    marginRight: '4px',
                  }}
                />
                <div
                  style={{
                    flex: 1,
                    height: '1.5px',
                    background: `linear-gradient(270deg, transparent, ${themeColor})`,
                    transform: `scaleX(${dividerP})`,
                    transformOrigin: 'left center',
                  }}
                />
              </div>
            </div>
          )}

          {/* Soft radial back-halo */}
          <div
            style={{
              position: 'absolute',
              inset: '-16px 8%',
              background: `radial-gradient(ellipse at center, ${themeColor}34 0%, transparent 72%)`,
              filter: 'blur(22px)',
              zIndex: -1,
              pointerEvents: 'none',
            }}
          />

          <CalligraphyVectorReveal
            asset={asset}
            progress={progress}
            accentColor={themeColor}
            activeColor={activeColor}
            revealMode={revealMode}
            karaokeWordRatio={karaokeWordRatio}
            maxWidth={calligMaxWidth}
            maxHeight={calligMaxHeight}
          />
        </div>

        {/* Ornate Geometric Divider with Rotating Star */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '14px',
            width: '100%',
            maxWidth: isPortrait ? '300px' : '520px',
            marginBottom: showPrimary || showSecondary ? (isPortrait ? '14px' : '18px') : '0px',
            opacity: dividerP,
          }}
        >
          <div
            style={{
              flex: 1,
              height: '1.5px',
              background: `linear-gradient(90deg, transparent, ${themeColor})`,
              transform: `scaleX(${dividerP})`,
              transformOrigin: 'right center',
            }}
          />
          <div
            style={{
              width: '10px',
              height: '10px',
              transform: `rotate(${45 + rotationDeg * 1.5}deg)`,
              backgroundColor: themeColor,
              boxShadow: `0 0 14px ${themeColor}`,
              flexShrink: 0,
            }}
          />
          <div
            style={{
              flex: 1,
              height: '1.5px',
              background: `linear-gradient(90deg, ${themeColor}, transparent)`,
              transform: `scaleX(${dividerP})`,
              transformOrigin: 'left center',
            }}
          />
        </div>

        {/* Localized Translations */}
        {(showPrimary || showSecondary) && (
          <div
            style={{
              opacity: subP,
              transform: `translateY(${subTranslateY}px)`,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '8px',
              maxWidth: isPortrait ? '94%' : '820px',
              padding: config.showTranslationContainer !== false ? '14px 28px' : '4px 12px',
              borderRadius: config.showTranslationContainer !== false ? '18px' : '0px',
              background:
                config.showTranslationContainer !== false
                  ? 'linear-gradient(180deg, rgba(20, 27, 42, 0.62) 0%, rgba(6, 10, 18, 0.72) 100%)'
                  : 'transparent',
              backdropFilter:
                config.showTranslationContainer !== false ? 'blur(18px) saturate(1.28)' : 'none',
              WebkitBackdropFilter:
                config.showTranslationContainer !== false ? 'blur(18px) saturate(1.28)' : 'none',
              border:
                config.showTranslationContainer !== false
                  ? '1px solid rgba(255, 255, 255, 0.14)'
                  : 'none',
              borderTopColor:
                config.showTranslationContainer !== false
                  ? 'rgba(255, 255, 255, 0.24)'
                  : 'none',
              boxShadow:
                config.showTranslationContainer !== false
                  ? 'inset 0 1px 0 rgba(255,255,255,0.12), 0 10px 25px -5px rgba(0, 0, 0, 0.5)'
                  : 'none',
            }}
          >
            {englishFirst ? (
              <>
                {showSecondary && (
                  <p
                    style={{
                      fontFamily: "'Inter', sans-serif",
                      fontSize: `${secondarySize}px`,
                      color: config.secondaryTextColor || '#CBD5E1',
                      margin: 0,
                      lineHeight: 1.45,
                      textShadow: '0 2px 10px rgba(0,0,0,0.85)',
                    }}
                  >
                    {ayahData.secondaryTranslation}
                  </p>
                )}
                {showPrimary && (
                  <p
                    style={{
                      fontFamily: getLanguageFontFamily(config.primaryTranslationLang),
                      fontSize: `${primarySize}px`,
                      color: config.primaryTextColor || '#F8FAFC',
                      fontWeight: 500,
                      margin: 0,
                      lineHeight: 1.5,
                      textShadow: '0 2px 10px rgba(0,0,0,0.85)',
                    }}
                  >
                    {ayahData.primaryTranslation}
                  </p>
                )}
              </>
            ) : (
              <>
                {showPrimary && (
                  <p
                    style={{
                      fontFamily: getLanguageFontFamily(config.primaryTranslationLang),
                      fontSize: `${primarySize}px`,
                      color: config.primaryTextColor || '#F8FAFC',
                      fontWeight: 500,
                      margin: 0,
                      lineHeight: 1.5,
                      textShadow: '0 2px 10px rgba(0,0,0,0.85)',
                    }}
                  >
                    {ayahData.primaryTranslation}
                  </p>
                )}
                {showSecondary && (
                  <p
                    style={{
                      fontFamily: "'Inter', sans-serif",
                      fontSize: `${secondarySize}px`,
                      color: config.secondaryTextColor || '#CBD5E1',
                      margin: 0,
                      lineHeight: 1.45,
                      textShadow: '0 2px 10px rgba(0,0,0,0.85)',
                    }}
                  >
                    {ayahData.secondaryTranslation}
                  </p>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
};
