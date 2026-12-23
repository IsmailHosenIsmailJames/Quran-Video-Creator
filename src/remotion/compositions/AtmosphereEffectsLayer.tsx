import React, { useMemo } from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { AyahSequenceData, VideoTemplateConfig } from '../../shared/types';

function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hexToRgb(hex: string | undefined, fallback: [number, number, number]): [number, number, number] {
  if (!hex || typeof hex !== 'string') return fallback;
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
  return fallback;
}

interface AtmosphereEffectsLayerProps {
  config: VideoTemplateConfig;
}

/**
 * Living atmospheric motion overlay rendered transparently above the background
 * (both in native single-photo mode and hybrid video compositor mode) and
 * strictly beneath Arabic scripture so Quranic legibility always stays crisp.
 *
 * Uses pure deterministic math + radial-gradient sprites for fast, flicker-free
 * Chromium rendering across 720p, 1080p, 4K, 16:9, 9:16, and 1:1.
 */
export const AtmosphereEffectsLayer: React.FC<AtmosphereEffectsLayerProps> = ({ config }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();

  const effect = config.ambientEffect || 'none';
  const intensity = Math.max(0, Math.min(1, config.ambientEffectIntensity ?? 0.55));
  const speed = Math.max(0.3, Math.min(2.0, config.ambientEffectSpeed ?? 1.0));
  const t = (frame / Math.max(1, fps)) * speed;

  const baseHex = config.ambientEffectColor || config.arabicActiveColor || config.titleCardThemeColor || '#F59E0B';
  const [cr, cg, cb] = hexToRgb(baseHex, [245, 158, 11]);
  const rgba = (a: number) => `rgba(${cr}, ${cg}, ${cb}, ${Math.max(0, Math.min(1, a)).toFixed(3)})`;

  const dustSeeds = useMemo(() => {
    const rng = createRng(104729);
    return Array.from({ length: 30 }, (_, i) => ({
      id: i,
      x: rng() * 100,
      yOffset: rng() * 116,
      size: i % 5 === 0 ? 12 + rng() * 14 : 3.5 + rng() * 5.5,
      riseSpeed: 1.8 + rng() * 3.8,
      swayAmp: 0.8 + rng() * 2.2,
      swayFreq: 0.25 + rng() * 0.45,
      phase: rng() * Math.PI * 2,
      alpha: i % 5 === 0 ? 0.16 + rng() * 0.18 : 0.35 + rng() * 0.45,
      isBokeh: i % 5 === 0,
    }));
  }, []);

  const petalSeeds = useMemo(() => {
    const rng = createRng(77129);
    return Array.from({ length: 20 }, (_, i) => ({
      id: i,
      xOffset: rng() * 115,
      yOffset: rng() * 118,
      width: 6 + rng() * 8,
      height: 11 + rng() * 13,
      fallSpeed: 2.2 + rng() * 3.0,
      driftSpeed: 1.0 + rng() * 1.4,
      rotStart: rng() * 360,
      rotSpeed: 12 + rng() * 18,
      swayAmp: 1.5 + rng() * 2.8,
      phase: rng() * Math.PI * 2,
      alpha: 0.22 + rng() * 0.32,
    }));
  }, []);

  const starSeeds = useMemo(() => {
    const rng = createRng(524287);
    return Array.from({ length: 52 }, (_, i) => ({
      id: i,
      x: rng() * 100,
      y: rng() * 78,
      size: i % 9 === 0 ? 4.5 + rng() * 2.5 : 1.6 + rng() * 2.6,
      freq: 0.45 + rng() * 1.4,
      phase: rng() * Math.PI * 2,
      alpha: i % 9 === 0 ? 0.72 : 0.35 + rng() * 0.45,
      isCrossGlint: i % 9 === 0,
    }));
  }, []);

  const rainSeeds = useMemo(() => {
    const rng = createRng(314159);
    const streaks = Array.from({ length: 34 }, (_, i) => ({
      id: i,
      x: rng() * 100,
      yOffset: rng() * 130,
      len: 46 + rng() * 78,
      fallSpeed: 26 + rng() * 26,
      alpha: 0.10 + rng() * 0.18,
      width: i % 6 === 0 ? 1.6 : 1.0,
    }));
    const bokeh = Array.from({ length: 14 }, (_, i) => ({
      id: i,
      x: 5 + rng() * 90,
      y: 8 + rng() * 84,
      size: 28 + rng() * 76,
      driftFreq: 0.12 + rng() * 0.22,
      phase: rng() * Math.PI * 2,
      alpha: 0.08 + rng() * 0.16,
      warm: i % 2 === 0,
    }));
    return { streaks, bokeh };
  }, []);

  const emberSeeds = useMemo(() => {
    const rng = createRng(99371);
    return Array.from({ length: 22 }, (_, i) => ({
      id: i,
      x: 4 + rng() * 92,
      yOffset: rng() * 105,
      size: 3 + rng() * 5.5,
      riseSpeed: 2.6 + rng() * 4.4,
      swayAmp: 1.0 + rng() * 2.0,
      phase: rng() * Math.PI * 2,
      alpha: 0.32 + rng() * 0.48,
    }));
  }, []);

  if (effect === 'none' || intensity <= 0.01) {
    return null;
  }

  const minDim = Math.min(width, height);
  const scaleRef = minDim / 1080;

  return (
    <AbsoluteFill
      style={{
        pointerEvents: 'none',
        userSelect: 'none',
        overflow: 'hidden',
      }}
      aria-hidden="true"
    >
      {/* 1. Golden Floating Dust Motes */}
      {effect === 'golden-dust' &&
        dustSeeds.map((p) => {
          const y = 108 - ((p.yOffset + t * p.riseSpeed) % 116);
          const x = p.x + Math.sin(t * p.swayFreq + p.phase) * p.swayAmp;
          const twinkle = 0.55 + 0.45 * Math.sin(t * 1.15 + p.phase);
          const pxSize = p.size * scaleRef * (p.isBokeh ? 1.5 : 1.0);
          return (
            <div
              key={p.id}
              style={{
                position: 'absolute',
                left: `${x.toFixed(2)}%`,
                top: `${y.toFixed(2)}%`,
                width: `${pxSize.toFixed(1)}px`,
                height: `${pxSize.toFixed(1)}px`,
                borderRadius: '9999px',
                transform: 'translate(-50%, -50%)',
                opacity: Number((p.alpha * twinkle * intensity).toFixed(3)),
                background: p.isBokeh
                  ? `radial-gradient(circle, ${rgba(0.9)} 0%, ${rgba(0.32)} 45%, transparent 72%)`
                  : `radial-gradient(circle, #FFFBEB 0%, ${rgba(0.95)} 40%, transparent 75%)`,
              }}
            />
          );
        })}

      {/* 2. Volumetric Sunlit Light Rays */}
      {effect === 'light-rays' && (
        <>
          {/* Upper soft luminous origin bloom */}
          <div
            style={{
              position: 'absolute',
              top: '-22%',
              right: '-14%',
              width: `${Math.round(minDim * 1.15)}px`,
              height: `${Math.round(minDim * 1.15)}px`,
              borderRadius: '9999px',
              background: `radial-gradient(circle, ${rgba(0.32 * intensity)} 0%, ${rgba(0.11 * intensity)} 42%, transparent 72%)`,
              opacity: 0.78 + 0.22 * Math.sin(t * 0.42),
            }}
          />
          {[
            { angle: -34, widthPct: 16, rightPct: 12, speedMul: 0.35, phase: 0.0, alphaMul: 0.24 },
            { angle: -24, widthPct: 24, rightPct: 24, speedMul: 0.27, phase: 1.7, alphaMul: 0.18 },
            { angle: -42, widthPct: 11, rightPct: 4, speedMul: 0.41, phase: 3.1, alphaMul: 0.21 },
            { angle: -18, widthPct: 14, rightPct: 42, speedMul: 0.23, phase: 2.3, alphaMul: 0.13 },
          ].map((beam, idx) => {
            const sway = Math.sin(t * beam.speedMul + beam.phase) * 3.8;
            const pulse = 0.62 + 0.38 * Math.sin(t * (beam.speedMul * 1.6) + beam.phase);
            return (
              <div
                key={idx}
                style={{
                  position: 'absolute',
                  top: '-35%',
                  right: `${(beam.rightPct + sway * 0.45).toFixed(2)}%`,
                  width: `${beam.widthPct}%`,
                  height: '185%',
                  transform: `rotate(${(beam.angle + sway).toFixed(2)}deg)`,
                  transformOrigin: 'top center',
                  opacity: Number((beam.alphaMul * pulse * intensity).toFixed(3)),
                  background: `linear-gradient(to bottom, ${rgba(0.9)} 0%, ${rgba(0.38)} 48%, transparent 94%)`,
                  filter: `blur(${Math.round(18 * scaleRef)}px)`,
                }}
              />
            );
          })}
          {/* Gentle complementary dust catching the sunbeams */}
          {dustSeeds.slice(0, 14).map((p) => {
            const y = 104 - ((p.yOffset + t * p.riseSpeed * 0.7) % 108);
            const x = p.x + Math.sin(t * p.swayFreq + p.phase) * p.swayAmp;
            const twinkle = 0.5 + 0.5 * Math.sin(t * 1.2 + p.phase);
            const pxSize = Math.max(3, p.size * 0.85 * scaleRef);
            return (
              <div
                key={`ray-dust-${p.id}`}
                style={{
                  position: 'absolute',
                  left: `${x.toFixed(2)}%`,
                  top: `${y.toFixed(2)}%`,
                  width: `${pxSize.toFixed(1)}px`,
                  height: `${pxSize.toFixed(1)}px`,
                  borderRadius: '9999px',
                  opacity: Number((0.42 * twinkle * intensity).toFixed(3)),
                  background: `radial-gradient(circle, #FFFBEB 0%, ${rgba(0.8)} 50%, transparent 78%)`,
                }}
              />
            );
          })}
        </>
      )}

      {/* 3. Breathing Aurora Halo Orbs */}
      {effect === 'aurora-halo' && (
        <>
          {[
            { cx: 28, cy: 36, rMul: 0.72, driftX: 10, driftY: 7, freq: 0.28, phase: 0.2, tint: rgba(0.38) },
            { cx: 74, cy: 62, rMul: 0.82, driftX: 9, driftY: 8, freq: 0.22, phase: 2.1, tint: rgba(0.28) },
            {
              cx: 50,
              cy: 50,
              rMul: 0.95,
              driftX: 6,
              driftY: 5,
              freq: 0.19,
              phase: 4.0,
              tint: `rgba(${Math.min(255, cr + 35)}, ${Math.min(255, cg + 35)}, ${Math.min(255, cb + 55)}, 0.22)`,
            },
          ].map((orb, idx) => {
            const x = orb.cx + Math.sin(t * orb.freq + orb.phase) * orb.driftX;
            const y = orb.cy + Math.cos(t * orb.freq * 0.85 + orb.phase) * orb.driftY;
            const breath = 0.88 + 0.18 * Math.sin(t * 0.48 + orb.phase);
            const size = Math.round(minDim * orb.rMul * breath);
            return (
              <div
                key={idx}
                style={{
                  position: 'absolute',
                  left: `${x.toFixed(2)}%`,
                  top: `${y.toFixed(2)}%`,
                  width: `${size}px`,
                  height: `${size}px`,
                  borderRadius: '9999px',
                  transform: 'translate(-50%, -50%)',
                  opacity: Number((0.88 * intensity).toFixed(3)),
                  background: `radial-gradient(circle, ${orb.tint} 0%, transparent 68%)`,
                }}
              />
            );
          })}
        </>
      )}

      {/* 4. Drifting Luminous Petals */}
      {effect === 'falling-petals' &&
        petalSeeds.map((p) => {
          const y = ((p.yOffset + t * p.fallSpeed) % 118) - 9;
          const x =
            ((p.xOffset - t * p.driftSpeed + Math.sin(t * 0.65 + p.phase) * p.swayAmp) % 115 + 115) %
              115 -
            7;
          const rot = p.rotStart + t * p.rotSpeed + Math.sin(t * 0.9 + p.phase) * 28;
          const w = p.width * scaleRef;
          const h = p.height * scaleRef;
          return (
            <div
              key={p.id}
              style={{
                position: 'absolute',
                left: `${x.toFixed(2)}%`,
                top: `${y.toFixed(2)}%`,
                width: `${w.toFixed(1)}px`,
                height: `${h.toFixed(1)}px`,
                borderRadius: '60% 40% 60% 40% / 75% 35% 65% 25%',
                transform: `translate(-50%, -50%) rotate(${rot.toFixed(1)}deg)`,
                opacity: Number((p.alpha * intensity).toFixed(3)),
                background: `linear-gradient(135deg, rgba(255,252,245,0.88) 0%, ${rgba(0.65)} 60%, ${rgba(0.15)} 100%)`,
                boxShadow: `0 0 ${Math.round(8 * scaleRef)}px ${rgba(0.32)}`,
              }}
            />
          );
        })}

      {/* 5. Twinkling Celestial Starlight */}
      {effect === 'twilight-stars' &&
        starSeeds.map((s) => {
          const twinkle = 0.25 + 0.75 * Math.pow(0.5 + 0.5 * Math.sin(t * s.freq + s.phase), 1.8);
          const sz = s.size * scaleRef * (s.isCrossGlint ? 1.15 : 1.0);
          return (
            <div
              key={s.id}
              style={{
                position: 'absolute',
                left: `${s.x.toFixed(2)}%`,
                top: `${s.y.toFixed(2)}%`,
                width: `${(sz * (s.isCrossGlint ? 4.2 : 2.2)).toFixed(1)}px`,
                height: `${(sz * (s.isCrossGlint ? 4.2 : 2.2)).toFixed(1)}px`,
                transform: 'translate(-50%, -50%)',
                opacity: Number((s.alpha * twinkle * intensity).toFixed(3)),
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  borderRadius: '9999px',
                  background: `radial-gradient(circle, #FFFFFF 0%, ${rgba(0.6)} 32%, transparent 70%)`,
                }}
              />
              {s.isCrossGlint && (
                <>
                  <div
                    style={{
                      position: 'absolute',
                      width: '100%',
                      height: '1px',
                      background: `linear-gradient(90deg, transparent, rgba(255,255,255,0.85), transparent)`,
                    }}
                  />
                  <div
                    style={{
                      position: 'absolute',
                      height: '100%',
                      width: '1px',
                      background: `linear-gradient(180deg, transparent, rgba(255,255,255,0.85), transparent)`,
                    }}
                  />
                </>
              )}
            </div>
          );
        })}

      {/* 6. Moody Rain Streaks & Defocused Warm Bokeh */}
      {effect === 'rain-bokeh' && (
        <>
          {rainSeeds.bokeh.map((b) => {
            const dy = Math.sin(t * b.driftFreq + b.phase) * 2.2;
            const dx = Math.cos(t * b.driftFreq * 0.8 + b.phase) * 1.4;
            const pulse = 0.72 + 0.28 * Math.sin(t * 0.55 + b.phase);
            const sz = b.size * scaleRef;
            return (
              <div
                key={`bk-${b.id}`}
                style={{
                  position: 'absolute',
                  left: `${(b.x + dx).toFixed(2)}%`,
                  top: `${(b.y + dy).toFixed(2)}%`,
                  width: `${sz.toFixed(1)}px`,
                  height: `${sz.toFixed(1)}px`,
                  borderRadius: '9999px',
                  transform: 'translate(-50%, -50%)',
                  opacity: Number((b.alpha * pulse * intensity).toFixed(3)),
                  background: b.warm
                    ? `radial-gradient(circle, rgba(254, 243, 199, 0.58) 0%, ${rgba(0.28)} 52%, transparent 74%)`
                    : `radial-gradient(circle, rgba(226, 232, 240, 0.5) 0%, ${rgba(0.18)} 50%, transparent 74%)`,
                  border: `1px solid rgba(255,255,255,0.08)`,
                }}
              />
            );
          })}
          {rainSeeds.streaks.map((r) => {
            const y = ((r.yOffset + t * r.fallSpeed) % 130) - 18;
            const x = r.x - (y * 0.06);
            return (
              <div
                key={`rn-${r.id}`}
                style={{
                  position: 'absolute',
                  left: `${x.toFixed(2)}%`,
                  top: `${y.toFixed(2)}%`,
                  width: `${Math.max(1, r.width * scaleRef).toFixed(1)}px`,
                  height: `${(r.len * scaleRef).toFixed(1)}px`,
                  transform: 'rotate(7deg)',
                  opacity: Number((r.alpha * intensity).toFixed(3)),
                  background:
                    'linear-gradient(to bottom, transparent 0%, rgba(226, 232, 240, 0.72) 55%, rgba(255, 255, 255, 0.92) 100%)',
                  borderRadius: '9999px',
                }}
              />
            );
          })}
        </>
      )}

      {/* 7. Warm Fanous / Lantern Glow with Rising Embers */}
      {effect === 'lantern-glow' && (
        <>
          <div
            style={{
              position: 'absolute',
              bottom: '-18%',
              left: '14%',
              width: `${Math.round(minDim * 0.95)}px`,
              height: `${Math.round(minDim * 0.95)}px`,
              transform: 'translate(-50%, 0)',
              borderRadius: '9999px',
              opacity: Number(
                ((0.36 + 0.1 * Math.sin(t * 1.9) + 0.05 * Math.sin(t * 4.3)) * intensity).toFixed(3)
              ),
              background: `radial-gradient(circle, ${rgba(0.95)} 0%, ${rgba(0.32)} 42%, transparent 72%)`,
            }}
          />
          <div
            style={{
              position: 'absolute',
              bottom: '-22%',
              right: '14%',
              width: `${Math.round(minDim * 0.9)}px`,
              height: `${Math.round(minDim * 0.9)}px`,
              transform: 'translate(50%, 0)',
              borderRadius: '9999px',
              opacity: Number(
                ((0.32 + 0.1 * Math.sin(t * 1.7 + 1.8) + 0.05 * Math.sin(t * 3.9 + 0.5)) * intensity).toFixed(3)
              ),
              background: `radial-gradient(circle, rgba(251, 191, 36, 0.92) 0%, ${rgba(0.28)} 44%, transparent 72%)`,
            }}
          />
          {emberSeeds.map((e) => {
            const y = 104 - ((e.yOffset + t * e.riseSpeed) % 108);
            const x = e.x + Math.sin(t * 0.85 + e.phase) * e.swayAmp;
            const flicker = 0.55 + 0.45 * Math.sin(t * 2.8 + e.phase);
            const fadeTop = y < 18 ? Math.max(0, y / 18) : 1;
            const sz = e.size * scaleRef;
            return (
              <div
                key={`em-${e.id}`}
                style={{
                  position: 'absolute',
                  left: `${x.toFixed(2)}%`,
                  top: `${y.toFixed(2)}%`,
                  width: `${(sz * 2.2).toFixed(1)}px`,
                  height: `${(sz * 2.2).toFixed(1)}px`,
                  borderRadius: '9999px',
                  transform: 'translate(-50%, -50%)',
                  opacity: Number((e.alpha * flicker * fadeTop * intensity).toFixed(3)),
                  background: `radial-gradient(circle, #FEF3C7 0%, ${rgba(0.95)} 36%, transparent 74%)`,
                }}
              />
            );
          })}
        </>
      )}
    </AbsoluteFill>
  );
};

interface ReadingProgressIndicatorProps {
  config: VideoTemplateConfig;
  ayahs: AyahSequenceData[];
  scriptureDurationInFrames: number;
}

/**
 * Whisper-thin recitation progress indicator spanning Main Scripture Content.
 * Gives single-photo videos gentle visual pacing without distracting from recitation.
 */
export const ReadingProgressIndicator: React.FC<ReadingProgressIndicatorProps> = ({
  config,
  ayahs,
  scriptureDurationInFrames,
}) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();

  const style = config.readingProgressBar || 'none';
  if (style === 'none' || scriptureDurationInFrames <= 0) {
    return null;
  }

  const isPortraitSafe = height > width && config.shortsSafePadding !== false;
  const accent = config.arabicActiveColor || config.titleCardThemeColor || '#F59E0B';
  const progress = Math.max(0, Math.min(1, frame / Math.max(1, scriptureDurationInFrames - 1)));

  if (style === 'top-shimmer') {
    return (
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: '4px',
          backgroundColor: 'rgba(255, 255, 255, 0.08)',
          pointerEvents: 'none',
          zIndex: 45,
        }}
      >
        <div
          style={{
            height: '100%',
            width: `${(progress * 100).toFixed(3)}%`,
            background: `linear-gradient(90deg, ${accent}88 0%, ${accent} 78%, #FFFFFF 100%)`,
            boxShadow: `0 0 12px ${accent}AA`,
          }}
        />
      </div>
    );
  }

  if (style === 'bottom-line') {
    const bottomPx = isPortraitSafe ? 340 : 18;
    const horizontalInset = isPortraitSafe ? '14%' : '8%';
    return (
      <div
        style={{
          position: 'absolute',
          bottom: `${bottomPx}px`,
          left: horizontalInset,
          right: horizontalInset,
          height: '3px',
          borderRadius: '9999px',
          backgroundColor: 'rgba(255, 255, 255, 0.14)',
          overflow: 'visible',
          pointerEvents: 'none',
          zIndex: 45,
        }}
      >
        <div
          style={{
            position: 'relative',
            height: '100%',
            width: `${(progress * 100).toFixed(3)}%`,
            borderRadius: '9999px',
            background: `linear-gradient(90deg, ${accent}66 0%, ${accent} 100%)`,
            boxShadow: `0 0 10px ${accent}88`,
          }}
        >
          <span
            style={{
              position: 'absolute',
              right: '-4px',
              top: '50%',
              width: '8px',
              height: '8px',
              borderRadius: '9999px',
              transform: 'translateY(-50%)',
              backgroundColor: '#FFFBEB',
              boxShadow: `0 0 10px ${accent}`,
            }}
          />
        </div>
      </div>
    );
  }

  // 'ayah-dots'
  const mainAyahIndices: Array<{ startFrame: number; endFrame: number }> = [];
  let cursor = 0;
  for (const item of ayahs || []) {
    const dur = Math.max(1, item.durationInFrames);
    if (!item.isInterstitial && item.ayah > 0) {
      mainAyahIndices.push({ startFrame: cursor, endFrame: cursor + dur });
    }
    cursor += dur;
  }

  const bottomPx = isPortraitSafe ? 336 : 24;
  if (mainAyahIndices.length === 0 || mainAyahIndices.length > 24) {
    // Fallback to refined centered slim capsule bar for very long Surahs (e.g., 25–286 verses)
    return (
      <div
        style={{
          position: 'absolute',
          bottom: `${bottomPx}px`,
          left: '50%',
          transform: 'translateX(-50%)',
          width: isPortraitSafe ? '44%' : '260px',
          height: '4px',
          borderRadius: '9999px',
          backgroundColor: 'rgba(255, 255, 255, 0.16)',
          overflow: 'hidden',
          pointerEvents: 'none',
          zIndex: 45,
        }}
      >
        <div
          style={{
            height: '100%',
            width: `${(progress * 100).toFixed(2)}%`,
            borderRadius: '9999px',
            background: `linear-gradient(90deg, ${accent}99, #FFFBEB)`,
            boxShadow: `0 0 8px ${accent}`,
          }}
        />
      </div>
    );
  }

  const activeIdx = mainAyahIndices.findIndex((a) => frame >= a.startFrame && frame < a.endFrame);
  return (
    <div
      style={{
        position: 'absolute',
        bottom: `${bottomPx}px`,
        left: '50%',
        transform: 'translateX(-50%)',
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        padding: '6px 14px',
        borderRadius: '9999px',
        backgroundColor: 'rgba(6, 10, 18, 0.42)',
        border: '1px solid rgba(255, 255, 255, 0.10)',
        pointerEvents: 'none',
        zIndex: 45,
      }}
    >
      {mainAyahIndices.map((a, idx) => {
        const isCurrent = idx === activeIdx;
        const isPast = frame >= a.endFrame;
        return (
          <div
            key={idx}
            style={{
              width: isCurrent ? '18px' : '6px',
              height: '6px',
              borderRadius: '9999px',
              backgroundColor: isCurrent
                ? accent
                : isPast
                ? `${accent}99`
                : 'rgba(255, 255, 255, 0.25)',
              boxShadow: isCurrent ? `0 0 10px ${accent}` : undefined,
            }}
          />
        );
      })}
    </div>
  );
};
