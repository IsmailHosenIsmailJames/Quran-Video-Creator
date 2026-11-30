import React, { useId, useMemo } from 'react';
import { interpolate, Easing } from 'remotion';
import { CalligraphyVectorAsset } from '../assets/calligraphy-paths';
import { mixHexColors } from '../../shared/typography-utils';

export type CalligraphyRevealMode =
  | 'rtl-qalam'
  | 'royal-iris'
  | 'arch-bloom'
  | 'celestial-blur'
  | 'frosted-glide';

interface CalligraphyVectorRevealProps {
  asset: CalligraphyVectorAsset;
  /** Normalized composition progress [0..1] across exact audio duration */
  progress: number;
  accentColor: string;
  activeColor?: string;
  revealMode: CalligraphyRevealMode;
  /** Optional normalized right-to-left progress [0..1] for Whisper word sync glow */
  karaokeWordRatio?: number | null;
  maxWidth?: number | string;
  maxHeight?: number | string;
}

function parseViewBox(vb: string): { minX: number; minY: number; width: number; height: number } {
  const parts = (vb || '0 0 500 200').trim().split(/[\s,]+/).map(Number);
  if (parts.length === 4 && parts.every((n) => !Number.isNaN(n))) {
    return { minX: parts[0], minY: parts[1], width: Math.max(1, parts[2]), height: Math.max(1, parts[3]) };
  }
  return { minX: 0, minY: 0, width: 500, height: 200 };
}

export const CalligraphyVectorReveal: React.FC<CalligraphyVectorRevealProps> = ({
  asset,
  progress,
  accentColor = '#F59E0B',
  activeColor = '#FDE68A',
  revealMode,
  karaokeWordRatio = null,
  maxWidth = '100%',
  maxHeight = '100%',
}) => {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, '');

  const vb = useMemo(() => parseViewBox(asset.viewBox), [asset.viewBox]);
  const isMultiStroke = asset.paths.length > 1;

  // Compute harmonic metallic gradient stops matching any chosen theme color
  const foilBright = useMemo(() => mixHexColors('#FFFFFF', accentColor, 0.22), [accentColor]);
  const foilLight = useMemo(() => mixHexColors('#FFFBEB', accentColor, 0.55), [accentColor]);
  const foilCore = accentColor;
  const foilDeep = useMemo(() => mixHexColors(accentColor, '#1C1408', 0.44), [accentColor]);

  // Eased animation envelopes scaled proportionally to audio length [0..1]
  const writeP = interpolate(progress, [0.02, 0.50], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.25, 0.08, 0.25, 1),
  });

  const contourTraceP = interpolate(progress, [0.0, 0.44], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const contourFadeOpacity = interpolate(progress, [0.0, 0.10, 0.42, 0.62], [0, 0.92, 0.72, 0.24], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Specular foil sweep glides RTL across completed calligraphy
  const sheenP = interpolate(progress, [0.40, 0.88], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.sin),
  });
  const sheenOpacity = interpolate(progress, [0.38, 0.48, 0.82, 0.92], [0, 0.85, 0.85, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Reveal frontier X in viewBox coordinates (Right -> Left)
  const featherWidth = vb.width * 0.18;
  const wipeRightX = vb.minX + vb.width + featherWidth * 0.5;
  const wipeTargetX = vb.minX - featherWidth;
  const frontierX = wipeRightX - (wipeRightX - wipeTargetX) * writeP;

  // Royal-iris radial expansion from top-center crown
  const irisRadius = Math.max(vb.width, vb.height) * 0.92 * writeP;

  // Leading starlight Qalam nib glow (active only during brush write-on)
  const nibOpacity =
    revealMode === 'rtl-qalam' || revealMode === 'frosted-glide' || revealMode === 'arch-bloom'
      ? interpolate(writeP, [0.02, 0.14, 0.82, 0.98], [0, 0.95, 0.85, 0], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        })
      : 0;
  const nibCx = Math.max(vb.minX, Math.min(vb.minX + vb.width, frontierX + featherWidth * 0.35));
  const nibCy = vb.minY + vb.height * 0.52;

  // Scale stroke width safely whether asset uses transformed user space or direct coords
  const isScaledTransform = Boolean(asset.transform && asset.transform.includes('0.1'));
  const contourStrokeWidth = isScaledTransform
    ? Math.max(12, vb.height * 0.085)
    : Math.max(0.85, vb.height * 0.0085);

  const shapeMaskId = `callig_shape_${uid}`;
  const wipeMaskId = `callig_wipe_${uid}`;
  const wipeGradId = `callig_wipe_grad_${uid}`;
  const irisGradId = `callig_iris_grad_${uid}`;
  const foilGradId = `callig_foil_${uid}`;
  const sheenGradId = `callig_sheen_${uid}`;
  const karaokeGradId = `callig_karaoke_${uid}`;

  // Sheen gradient positions moving right-to-left across viewBox
  const sheenCenterX = vb.minX + vb.width * (1.25 - sheenP * 1.5);
  const sheenBandHalf = vb.width * 0.16;

  // Optional active word zone highlight right-to-left along calligraphy
  const hasKaraokeSpot =
    typeof karaokeWordRatio === 'number' && !Number.isNaN(karaokeWordRatio);
  const spotCenterX = hasKaraokeSpot
    ? vb.minX + vb.width * (0.92 - Math.max(0, Math.min(1, karaokeWordRatio)) * 0.84)
    : vb.minX + vb.width * 0.5;
  const spotBandHalf = vb.width * 0.18;

  return (
    <svg
      viewBox={asset.viewBox}
      style={{
        width: '100%',
        height: 'auto',
        maxWidth: typeof maxWidth === 'number' ? `${maxWidth}px` : maxWidth,
        maxHeight: typeof maxHeight === 'number' ? `${maxHeight}px` : maxHeight,
        overflow: 'visible',
        display: 'block',
        filter: `drop-shadow(0 0 18px ${accentColor}55) drop-shadow(0 6px 22px rgba(0,0,0,0.8))`,
      }}
      preserveAspectRatio="xMidYMid meet"
      aria-label={asset.credit}
    >
      <defs>
        {/* 24K Metallic Foil Gradient */}
        <linearGradient
          id={foilGradId}
          gradientUnits="userSpaceOnUse"
          x1={vb.minX + vb.width}
          y1={vb.minY}
          x2={vb.minX}
          y2={vb.minY + vb.height}
        >
          <stop offset="0%" stopColor={foilBright} />
          <stop offset="28%" stopColor={foilLight} />
          <stop offset="56%" stopColor={foilCore} />
          <stop offset="82%" stopColor={foilLight} />
          <stop offset="100%" stopColor={foilDeep} />
        </linearGradient>

        {/* Soft Specular Sheen Sweep Gradient */}
        <linearGradient
          id={sheenGradId}
          gradientUnits="userSpaceOnUse"
          x1={sheenCenterX + sheenBandHalf}
          y1={vb.minY}
          x2={sheenCenterX - sheenBandHalf}
          y2={vb.minY + vb.height * 0.45}
        >
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="42%" stopColor="#FFFBEB" stopOpacity="0.35" />
          <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.95" />
          <stop offset="58%" stopColor="#FFFBEB" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>

        {/* Whisper Word-Synced Calligraphy Glow Spot */}
        <linearGradient
          id={karaokeGradId}
          gradientUnits="userSpaceOnUse"
          x1={spotCenterX + spotBandHalf}
          y1={vb.minY}
          x2={spotCenterX - spotBandHalf}
          y2={vb.minY}
        >
          <stop offset="0%" stopColor={activeColor} stopOpacity="0" />
          <stop offset="50%" stopColor="#FFFBEB" stopOpacity="0.72" />
          <stop offset="100%" stopColor={activeColor} stopOpacity="0" />
        </linearGradient>

        {/* RTL Soft Feathered Brush Wipe Gradient */}
        <linearGradient
          id={wipeGradId}
          gradientUnits="userSpaceOnUse"
          x1={frontierX + featherWidth}
          y1={vb.minY}
          x2={frontierX}
          y2={vb.minY}
        >
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>

        {/* Center/Dome Radial Bloom Gradient for Royal Tughra */}
        <radialGradient
          id={irisGradId}
          gradientUnits="userSpaceOnUse"
          cx={vb.minX + vb.width * 0.5}
          cy={vb.minY + vb.height * 0.42}
          r={Math.max(1, irisRadius)}
        >
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
          <stop offset="72%" stopColor="#FFFFFF" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </radialGradient>

        {/* Wipe Reveal Mask */}
        <mask id={wipeMaskId} maskUnits="userSpaceOnUse" x={vb.minX - 20} y={vb.minY - 20} width={vb.width + 40} height={vb.height + 40}>
          {revealMode === 'royal-iris' ? (
            <rect
              x={vb.minX - 20}
              y={vb.minY - 20}
              width={vb.width + 40}
              height={vb.height + 40}
              fill={`url(#${irisGradId})`}
            />
          ) : (
            <>
              <rect
                x={frontierX + featherWidth - 1}
                y={vb.minY - 20}
                width={Math.max(0, vb.minX + vb.width + 30 - (frontierX + featherWidth))}
                height={vb.height + 40}
                fill="#FFFFFF"
              />
              <rect
                x={frontierX}
                y={vb.minY - 20}
                width={featherWidth + 2}
                height={vb.height + 40}
                fill={`url(#${wipeGradId})`}
              />
            </>
          )}
        </mask>

        {/* Exact Vector Calligraphy Glyph Shape Mask */}
        <mask id={shapeMaskId} maskUnits="userSpaceOnUse" x={vb.minX - 20} y={vb.minY - 20} width={vb.width + 40} height={vb.height + 40}>
          <g transform={asset.transform} fill="#FFFFFF">
            {isMultiStroke ? (
              asset.paths.map((stroke, idx) => {
                // Sequential RTL per-stroke fade & reveal for Ta'awwudh strokes
                const fracStart = (idx / asset.paths.length) * 0.72;
                const fracEnd = Math.min(1, fracStart + 0.28);
                const strokeFillAlpha = interpolate(writeP, [fracStart, fracEnd], [0, 1], {
                  extrapolateLeft: 'clamp',
                  extrapolateRight: 'clamp',
                });
                return (
                  <path
                    key={idx}
                    d={stroke.d}
                    fill="#FFFFFF"
                    fillOpacity={strokeFillAlpha}
                  />
                );
              })
            ) : (
              asset.paths.map((stroke, idx) => <path key={idx} d={stroke.d} fill="#FFFFFF" />)
            )}
          </g>
        </mask>
      </defs>

      {/* LAYER 1: Molten Metallic Foil Body revealed smoothly */}
      <g mask={isMultiStroke ? undefined : `url(#${wipeMaskId})`}>
        <rect
          x={vb.minX - 4}
          y={vb.minY - 4}
          width={vb.width + 8}
          height={vb.height + 8}
          fill={`url(#${foilGradId})`}
          mask={`url(#${shapeMaskId})`}
        />

        {/* LAYER 2: Diagonal Specular Light Sweep inside glyph boundaries */}
        {sheenOpacity > 0.01 && (
          <rect
            x={vb.minX - 4}
            y={vb.minY - 4}
            width={vb.width + 8}
            height={vb.height + 8}
            fill={`url(#${sheenGradId})`}
            opacity={sheenOpacity}
            mask={`url(#${shapeMaskId})`}
          />
        )}

        {/* LAYER 3: Optional Word-Synced Glow Highlight Zone */}
        {hasKaraokeSpot && (
          <rect
            x={vb.minX - 4}
            y={vb.minY - 4}
            width={vb.width + 8}
            height={vb.height + 8}
            fill={`url(#${karaokeGradId})`}
            opacity={0.9}
            mask={`url(#${shapeMaskId})`}
          />
        )}
      </g>

      {/* LAYER 4: Qalam Pen Contour Trace (draws crisp luminous gold outlines as ink forms) */}
      {contourFadeOpacity > 0.01 && (
        <g
          transform={asset.transform}
          fill="none"
          stroke={foilBright}
          strokeWidth={contourStrokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={contourFadeOpacity}
          mask={!isMultiStroke && revealMode !== 'royal-iris' ? `url(#${wipeMaskId})` : undefined}
        >
          {isMultiStroke
            ? asset.paths.map((stroke, idx) => {
                const startF = (idx / asset.paths.length) * 0.72;
                const endF = Math.min(1, startF + 0.30);
                const strokeP = interpolate(contourTraceP, [startF, endF], [0, 1], {
                  extrapolateLeft: 'clamp',
                  extrapolateRight: 'clamp',
                });
                return (
                  <path
                    key={idx}
                    d={stroke.d}
                    strokeDasharray={stroke.length}
                    strokeDashoffset={stroke.length * (1 - strokeP)}
                  />
                );
              })
            : asset.paths.map((stroke, idx) => (
                <path
                  key={idx}
                  d={stroke.d}
                  strokeDasharray={stroke.length}
                  strokeDashoffset={stroke.length * (1 - contourTraceP)}
                />
              ))}
        </g>
      )}

      {/* LAYER 5: Subtle Luminous Edge Bevel for 4K Crispness */}
      <g
        transform={asset.transform}
        fill="none"
        stroke="#FFFFFF"
        strokeOpacity={0.28 * writeP}
        strokeWidth={isScaledTransform ? contourStrokeWidth * 0.35 : Math.max(0.35, vb.height * 0.0028)}
        mask={!isMultiStroke ? `url(#${wipeMaskId})` : `url(#${shapeMaskId})`}
      >
        {asset.paths.map((stroke, idx) => (
          <path key={idx} d={stroke.d} />
        ))}
      </g>

      {/* LAYER 6: Leading Qalam Nib Starlight Glint */}
      {nibOpacity > 0.02 && (
        <g transform={`translate(${nibCx}, ${nibCy})`} opacity={nibOpacity}>
          <circle r={vb.height * 0.16} fill={accentColor} opacity="0.22" />
          <circle r={vb.height * 0.055} fill="#FFFBEB" opacity="0.9" />
          <ellipse rx={vb.height * 0.24} ry={vb.height * 0.015} fill="#FFFFFF" opacity="0.85" />
          <ellipse rx={vb.height * 0.015} ry={vb.height * 0.24} fill="#FFFFFF" opacity="0.7" />
        </g>
      )}
    </svg>
  );
};
