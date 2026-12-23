import React, { useId } from 'react';
import { AbsoluteFill, useVideoConfig } from 'remotion';
import { VideoTemplateConfig } from '../../shared/types';

interface SacredFrameLayerProps {
  config: VideoTemplateConfig;
}

/**
 * 100% static, dignified Islamic atmosphere & framing overlay:
 * - Directional gradient readability scrim
 * - Faint static 8-point Rub el Hizb geometric lattice watermark
 * - Optional corner arabesque / illuminated arch border frame
 * - Optional cinematic letterbox bars
 *
 * Designed with zero per-frame animations so Foreground Frame Deduplication
 * stays 100% lossless, and rendered inside Main Scripture Content so Live Preview
 * and Hybrid GPU Export stay pixel-identical.
 */
export const SacredFrameLayer: React.FC<SacredFrameLayerProps> = ({ config }) => {
  const { width, height } = useVideoConfig();
  const patternId = useId();

  const scrim = config.backgroundGradientScrim || 'none';
  const watermarkOpacity = Math.max(0, Math.min(0.15, config.geometricWatermarkOpacity ?? 0));
  const frameStyle = config.mushafFrameStyle || 'none';
  const enableLetterbox = Boolean(config.enableLetterbox);

  if (
    scrim === 'none' &&
    watermarkOpacity <= 0.002 &&
    frameStyle !== 'corner-arabesque' &&
    frameStyle !== 'illuminated-arch' &&
    !enableLetterbox
  ) {
    return null;
  }

  const isPortrait = height > width;
  const isSquare = Math.abs(width - height) < 40;
  const barPercent = isPortrait ? '3.5%' : isSquare ? '5.5%' : '9.5%';
  const marginPx = isPortrait ? 20 : isSquare ? 26 : 34;

  let scrimBackground: string | undefined;
  if (scrim === 'center-band') {
    scrimBackground =
      'linear-gradient(to bottom, rgba(0,0,0,0.06) 0%, rgba(0,0,0,0.52) 34%, rgba(0,0,0,0.56) 66%, rgba(0,0,0,0.08) 100%)';
  } else if (scrim === 'bottom-fade') {
    scrimBackground =
      'linear-gradient(to bottom, rgba(0,0,0,0) 35%, rgba(0,0,0,0.38) 68%, rgba(0,0,0,0.78) 100%)';
  } else if (scrim === 'top-bottom') {
    scrimBackground =
      'linear-gradient(to bottom, rgba(0,0,0,0.65) 0%, rgba(0,0,0,0.08) 28%, rgba(0,0,0,0.08) 72%, rgba(0,0,0,0.72) 100%)';
  }

  return (
    <AbsoluteFill style={{ pointerEvents: 'none', userSelect: 'none' }}>
      {/* 1. Directional Gradient Readability Scrim */}
      {scrimBackground && (
        <AbsoluteFill
          style={{
            background: scrimBackground,
            width: '100%',
            height: '100%',
          }}
        />
      )}

      {/* 2. Faint Static Islamic Geometric Lattice Watermark */}
      {watermarkOpacity > 0.002 && (
        <svg
          width="100%"
          height="100%"
          style={{
            position: 'absolute',
            inset: 0,
            opacity: watermarkOpacity,
          }}
          aria-hidden="true"
        >
          <defs>
            <pattern
              id={patternId}
              width="120"
              height="120"
              patternUnits="userSpaceOnUse"
            >
              <g
                fill="none"
                stroke={config.titleCardThemeColor || config.arabicActiveColor || 'rgba(245, 200, 110, 0.92)'}
                strokeOpacity="0.92"
                strokeWidth="1"
              >
                <rect x="26" y="26" width="68" height="68" />
                <rect
                  x="26"
                  y="26"
                  width="68"
                  height="68"
                  transform="rotate(45 60 60)"
                />
                <circle cx="60" cy="60" r="14" strokeOpacity="0.65" />
                <circle cx="0" cy="0" r="10" strokeOpacity="0.45" />
                <circle cx="120" cy="0" r="10" strokeOpacity="0.45" />
                <circle cx="0" cy="120" r="10" strokeOpacity="0.45" />
                <circle cx="120" cy="120" r="10" strokeOpacity="0.45" />
              </g>
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill={`url(#${patternId})`} />
        </svg>
      )}

      {/* 3. Cinematic Letterbox Bars */}
      {enableLetterbox && (
        <>
          <div
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              height: barPercent,
              backgroundColor: '#000000',
              borderBottom: '1px solid rgba(245, 158, 11, 0.18)',
            }}
          />
          <div
            style={{
              position: 'absolute',
              bottom: 0,
              left: 0,
              right: 0,
              height: barPercent,
              backgroundColor: '#000000',
              borderTop: '1px solid rgba(245, 158, 11, 0.18)',
            }}
          />
        </>
      )}

      {/* 4. Corner Arabesque or Illuminated Arch Border */}
      {(frameStyle === 'corner-arabesque' || frameStyle === 'illuminated-arch') && (
        <svg
          width="100%"
          height="100%"
          viewBox={`0 0 ${width} ${height}`}
          style={{ position: 'absolute', inset: 0 }}
          aria-hidden="true"
        >
          {frameStyle === 'illuminated-arch' && (
            <>
              <rect
                x={marginPx}
                y={marginPx}
                width={Math.max(40, width - marginPx * 2)}
                height={Math.max(40, height - marginPx * 2)}
                rx={isPortrait ? 28 : 22}
                fill="none"
                stroke="rgba(245, 190, 90, 0.34)"
                strokeWidth="1.5"
              />
              <rect
                x={marginPx + 8}
                y={marginPx + 8}
                width={Math.max(24, width - (marginPx + 8) * 2)}
                height={Math.max(24, height - (marginPx + 8) * 2)}
                rx={isPortrait ? 22 : 16}
                fill="none"
                stroke="rgba(254, 230, 138, 0.16)"
                strokeWidth="1"
              />
            </>
          )}

          {/* Delicate Gold L-Corner Filigree Brackets */}
          {[
            { tx: marginPx, ty: marginPx, sx: 1, sy: 1 },
            { tx: width - marginPx, ty: marginPx, sx: -1, sy: 1 },
            { tx: marginPx, ty: height - marginPx, sx: 1, sy: -1 },
            { tx: width - marginPx, ty: height - marginPx, sx: -1, sy: -1 },
          ].map((corner, idx) => (
            <g
              key={idx}
              transform={`translate(${corner.tx}, ${corner.ty}) scale(${corner.sx}, ${corner.sy})`}
              fill="none"
              stroke="rgba(245, 196, 100, 0.56)"
              strokeWidth="1.6"
              strokeLinecap="round"
            >
              <path d="M 0 44 L 0 10 Q 0 0 10 0 L 44 0" />
              <path
                d="M 8 30 L 8 12 Q 8 8 12 8 L 30 8"
                strokeOpacity="0.45"
                strokeWidth="1"
              />
              <polygon
                points="6,6 10,3 14,6 10,9"
                fill="rgba(245, 196, 100, 0.65)"
                stroke="none"
              />
            </g>
          ))}
        </svg>
      )}
    </AbsoluteFill>
  );
};
