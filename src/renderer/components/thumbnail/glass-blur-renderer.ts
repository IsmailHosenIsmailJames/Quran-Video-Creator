import { GlassEffectStyle, ThumbnailConfig } from '../../../shared/thumbnail-types';

export type GlassShapeSpec =
  | { kind: 'rect'; x: number; y: number; width: number; height: number; radius?: number }
  | { kind: 'circle'; cx: number; cy: number; radius: number };

export interface ResolvedGlassOptions {
  style: GlassEffectStyle;
  blur: number;
  opacity: number;
  tintColor: string;
  borderOpacity: number;
  cornerRadius: number;
  grainIntensity: number;
  accentColor: string;
  dropShadow?: boolean;
  /** Optional accent stripe (e.g. for Ayah quote plaques) */
  accentStripe?: boolean;
  /** Side for accent stripe (supports RTL Arabic quote plaques) */
  accentStripeSide?: 'left' | 'right';
}

let cachedGlassNoiseTile: HTMLCanvasElement | null = null;
const scratchPool = new Map<string, HTMLCanvasElement>();
const MAX_POOL_ENTRIES = 6;

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function parseHexRgb(hex: string): { r: number; g: number; b: number } {
  const clean = (hex || '#F59E0B').trim();
  if (clean.startsWith('#')) {
    if (clean.length === 7 || clean.length === 9) {
      return {
        r: parseInt(clean.slice(1, 3), 16) || 0,
        g: parseInt(clean.slice(3, 5), 16) || 0,
        b: parseInt(clean.slice(5, 7), 16) || 0,
      };
    }
    if (clean.length === 4) {
      return {
        r: parseInt(clean[1] + clean[1], 16) || 0,
        g: parseInt(clean[2] + clean[2], 16) || 0,
        b: parseInt(clean[3] + clean[3], 16) || 0,
      };
    }
  }
  const m = clean.match(/[\d.]+/g);
  if (m && m.length >= 3) {
    return {
      r: Math.min(255, Math.max(0, Math.round(Number(m[0]) || 0))),
      g: Math.min(255, Math.max(0, Math.round(Number(m[1]) || 0))),
      b: Math.min(255, Math.max(0, Math.round(Number(m[2]) || 0))),
    };
  }
  return { r: 245, g: 158, b: 11 };
}

/**
 * Generates a seamless 256×256 organic Gaussian-like frosted micro-grain tile
 * (replaces coarse repeating 128×128 binary speckle).
 */
function getGlassNoiseTile(): HTMLCanvasElement {
  if (cachedGlassNoiseTile) return cachedGlassNoiseTile;
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const nctx = c.getContext('2d');
  if (nctx) {
    const img = nctx.createImageData(size, size);
    let seed = 884217;
    const nextRand = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < img.data.length; i += 4) {
      // Approximate Gaussian distribution by averaging 3 uniform samples
      const g = (nextRand() + nextRand() + nextRand()) / 3;
      const lum = Math.round(18 + g * 228);
      const alpha = Math.round(Math.abs(g - 0.5) * 68);
      img.data[i] = lum;
      img.data[i + 1] = lum;
      img.data[i + 2] = lum;
      img.data[i + 3] = alpha;
    }
    nctx.putImageData(img, 0, 0);
  }
  cachedGlassNoiseTile = c;
  return c;
}

function traceShapePath(ctx: CanvasRenderingContext2D, shape: GlassShapeSpec, defaultRadius: number): void {
  if (shape.kind === 'circle') {
    ctx.arc(shape.cx, shape.cy, Math.max(1, shape.radius), 0, Math.PI * 2);
    ctx.closePath();
    return;
  }
  const { x, y, width: w, height: h } = shape;
  const r = Math.max(0, Math.min(shape.radius ?? defaultRadius, w / 2, h / 2));
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function getScratchCanvas(slot: string, w: number, h: number): HTMLCanvasElement {
  const safeW = Math.max(1, Math.min(4096, Math.round(w)));
  const safeH = Math.max(1, Math.min(4096, Math.round(h)));
  let target = scratchPool.get(slot);
  if (!target) {
    target = document.createElement('canvas');
    if (scratchPool.size >= MAX_POOL_ENTRIES) {
      const oldest = scratchPool.keys().next().value;
      if (oldest) scratchPool.delete(oldest);
    }
    scratchPool.set(slot, target);
  } else {
    scratchPool.delete(slot);
    scratchPool.set(slot, target);
  }
  if (target.width !== safeW || target.height !== safeH) {
    target.width = safeW;
    target.height = safeH;
  }
  return target;
}

export function resolveGlassOptions(
  config: ThumbnailConfig,
  accentColor: string,
  overrides?: Partial<ResolvedGlassOptions>
): ResolvedGlassOptions {
  return {
    style: overrides?.style ?? config.glassStyle ?? 'deep-glass',
    blur: overrides?.blur ?? config.glassBlur ?? 22,
    opacity: overrides?.opacity ?? config.glassOpacity ?? 0.42,
    tintColor: overrides?.tintColor ?? config.glassTintColor ?? accentColor,
    borderOpacity: overrides?.borderOpacity ?? config.glassBorderOpacity ?? 0.55,
    cornerRadius: overrides?.cornerRadius ?? config.glassCornerRadius ?? 20,
    grainIntensity: overrides?.grainIntensity ?? config.glassGrainIntensity ?? 0.35,
    accentColor,
    dropShadow: overrides?.dropShadow ?? true,
    accentStripe: overrides?.accentStripe ?? false,
    accentStripeSide: overrides?.accentStripeSide ?? 'left',
  };
}

/**
 * Copies a region from `srcCanvas` into `sampleCanvas` with true 1px edge-pixel clamping
 * (prevents bright interior highlights from stretching & bleeding into edge blurs).
 */
function copyBackdropEdgeClamped(
  sctx: CanvasRenderingContext2D,
  srcCanvas: HTMLCanvasElement,
  sx0: number,
  sy0: number,
  cw: number,
  ch: number,
  dx0: number,
  dy0: number,
  dstW: number,
  dstH: number,
  sampleW: number,
  sampleH: number
): void {
  const rx = dx0 + dstW;
  const by = dy0 + dstH;
  const lastX = Math.max(sx0, sx0 + cw - 1);
  const lastY = Math.max(sy0, sy0 + ch - 1);

  // Core interior pixels
  sctx.drawImage(srcCanvas, sx0, sy0, cw, ch, dx0, dy0, dstW, dstH);

  // Edge 1px strips
  if (dy0 > 0) {
    sctx.drawImage(srcCanvas, sx0, sy0, cw, 1, dx0, 0, dstW, dy0);
  }
  if (by < sampleH) {
    sctx.drawImage(srcCanvas, sx0, lastY, cw, 1, dx0, by, dstW, sampleH - by);
  }
  if (dx0 > 0) {
    sctx.drawImage(srcCanvas, sx0, sy0, 1, ch, 0, dy0, dx0, dstH);
  }
  if (rx < sampleW) {
    sctx.drawImage(srcCanvas, lastX, sy0, 1, ch, rx, dy0, sampleW - rx, dstH);
  }

  // 4 corners
  if (dx0 > 0 && dy0 > 0) {
    sctx.drawImage(srcCanvas, sx0, sy0, 1, 1, 0, 0, dx0, dy0);
  }
  if (rx < sampleW && dy0 > 0) {
    sctx.drawImage(srcCanvas, lastX, sy0, 1, 1, rx, 0, sampleW - rx, dy0);
  }
  if (dx0 > 0 && by < sampleH) {
    sctx.drawImage(srcCanvas, sx0, lastY, 1, 1, 0, by, dx0, sampleH - by);
  }
  if (rx < sampleW && by < sampleH) {
    sctx.drawImage(srcCanvas, lastX, lastY, 1, 1, rx, by, sampleW - rx, sampleH - by);
  }
}

/**
 * Renders an authentic backdrop-blurred glass surface onto `ctx` using a downsampled 2-pass blur
 * pipeline (4x-16x faster at 1080p/4K with zero 90px clamp loss), true edge clamping, evenodd outer
 * shadow masking (zero dark fringe), subtle organic grain, refraction caustics, and crisp rims.
 */
export function drawGlassPanel(
  ctx: CanvasRenderingContext2D,
  shape: GlassShapeSpec,
  opts: ResolvedGlassOptions
): void {
  const bx = shape.kind === 'circle' ? shape.cx - shape.radius : shape.x;
  const by = shape.kind === 'circle' ? shape.cy - shape.radius : shape.y;
  const bw = shape.kind === 'circle' ? shape.radius * 2 : shape.width;
  const bh = shape.kind === 'circle' ? shape.radius * 2 : shape.height;

  if (bw <= 1 || bh <= 1) return;

  const tintRgb = parseHexRgb(opts.tintColor || opts.accentColor);
  const accentRgb = parseHexRgb(opts.accentColor);
  const borderOp = clamp01(opts.borderOpacity);
  const opacity = clamp01(opts.opacity);
  const grainAmount = clamp01(opts.grainIntensity);

  // Flat / Solid fallback when Glass Style is 'none'
  if (opts.style === 'none') {
    ctx.save();
    if (opts.dropShadow !== false) {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
      ctx.shadowBlur = 22;
      ctx.shadowOffsetY = 8;
    }
    ctx.beginPath();
    traceShapePath(ctx, shape, opts.cornerRadius);
    ctx.fillStyle = `rgba(10, 14, 22, ${Math.max(0.55, opacity)})`;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, ${0.42 * borderOp})`;
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.restore();
    return;
  }

  // Current canvas transform scale (handles 720p, 1080p, 4K uniformly)
  const matrix = ctx.getTransform();
  const scaleX = Math.max(0.5, Math.hypot(matrix.a, matrix.b));
  const scaleY = Math.max(0.5, Math.hypot(matrix.c, matrix.d));

  const styleBlurFactor =
    opts.style === 'deep-glass'
      ? 1.25
      : opts.style === 'liquid-glass'
      ? 0.92
      : opts.style === 'grainy-glass'
      ? 0.95
      : 1.0;

  const logicalBlur = Math.max(2, opts.blur * styleBlurFactor);
  const physBlurFull = Math.max(2, logicalBlur * Math.max(scaleX, scaleY));

  // Downsample before Gaussian blur: indistinguishable for heavy blur, 4x-16x faster at 4K,
  // and completely removes the old 90px physical clamp artifact!
  const downFactor = physBlurFull >= 36 ? 4 : physBlurFull >= 14 ? 2 : 1;
  const dsBlur = Math.max(1.5, Math.min(48, physBlurFull / downFactor));
  const dsPad = Math.ceil(dsBlur * 2.1) + 4;

  const physX = Math.round(bx * scaleX + matrix.e);
  const physY = Math.round(by * scaleY + matrix.f);
  const physW = Math.max(1, Math.round(bw * scaleX));
  const physH = Math.max(1, Math.round(bh * scaleY));

  const dsW = Math.max(1, Math.ceil(physW / downFactor));
  const dsH = Math.max(1, Math.ceil(physH / downFactor));
  const sampleW = dsW + dsPad * 2;
  const sampleH = dsH + dsPad * 2;
  const fullPad = dsPad * downFactor;

  const srcCanvas = ctx.canvas;
  const sampleCanvas = getScratchCanvas('sample', sampleW, sampleH);
  const sctx = sampleCanvas.getContext('2d');
  const blurCanvas = getScratchCanvas('blur', sampleW, sampleH);
  const bctx = blurCanvas.getContext('2d');

  let hasBackdropSample = false;
  if (sctx && bctx && srcCanvas.width > 0 && srcCanvas.height > 0) {
    sctx.clearRect(0, 0, sampleW, sampleH);
    const sx0 = Math.max(0, physX - fullPad);
    const sy0 = Math.max(0, physY - fullPad);
    const sx1 = Math.min(srcCanvas.width, physX + physW + fullPad);
    const sy1 = Math.min(srcCanvas.height, physY + physH + fullPad);
    const cw = sx1 - sx0;
    const ch = sy1 - sy0;

    if (cw > 0 && ch > 0) {
      const dx0 = Math.round((sx0 - (physX - fullPad)) / downFactor);
      const dy0 = Math.round((sy0 - (physY - fullPad)) / downFactor);
      const dstW = Math.max(1, Math.round(cw / downFactor));
      const dstH = Math.max(1, Math.round(ch / downFactor));

      sctx.imageSmoothingEnabled = true;
      sctx.imageSmoothingQuality = 'high';
      copyBackdropEdgeClamped(sctx, srcCanvas, sx0, sy0, cw, ch, dx0, dy0, dstW, dstH, sampleW, sampleH);

      const filterCss =
        opts.style === 'liquid-glass'
          ? `blur(${dsBlur.toFixed(1)}px) saturate(1.48) brightness(1.14)`
          : opts.style === 'frosted-glass'
          ? `blur(${dsBlur.toFixed(1)}px) saturate(1.18) brightness(1.07)`
          : opts.style === 'deep-glass'
          ? `blur(${dsBlur.toFixed(1)}px) saturate(1.30) brightness(0.88)`
          : opts.style === 'grainy-glass'
          ? `blur(${dsBlur.toFixed(1)}px) saturate(1.14) brightness(1.03)`
          : `blur(${dsBlur.toFixed(1)}px) saturate(1.38) brightness(1.04)`;

      bctx.clearRect(0, 0, sampleW, sampleH);
      bctx.save();
      bctx.filter = filterCss;
      bctx.drawImage(sampleCanvas, 0, 0);
      bctx.restore();
      hasBackdropSample = true;
    }
  }

  // 2. Ambient outer drop shadow clipped with evenodd cutout so ZERO black fill ever sits
  //    underneath the glass surface or bleeds through semi-transparent layers/rounded corners!
  if (opts.dropShadow !== false) {
    const sPad = opts.style === 'deep-glass' ? 68 : 48;
    ctx.save();
    ctx.beginPath();
    ctx.rect(bx - sPad, by - sPad, bw + sPad * 2, bh + sPad * 2);
    traceShapePath(ctx, shape, opts.cornerRadius);
    ctx.clip('evenodd');

    ctx.beginPath();
    traceShapePath(ctx, shape, opts.cornerRadius);
    ctx.shadowColor =
      opts.style === 'deep-glass'
        ? 'rgba(0, 0, 0, 0.72)'
        : opts.style === 'tinted-glass'
        ? `rgba(${Math.round(tintRgb.r * 0.25)}, ${Math.round(tintRgb.g * 0.25)}, ${Math.round(tintRgb.b * 0.25)}, 0.62)`
        : 'rgba(0, 0, 0, 0.52)';
    ctx.shadowBlur = opts.style === 'deep-glass' ? 38 : 26;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = opts.style === 'deep-glass' ? 14 : 9;
    ctx.fillStyle = 'rgba(0, 0, 0, 1)';
    ctx.fill();
    ctx.restore();
  }

  // 3. Clip to shape & composite blurred backdrop + style-specific glass layers
  ctx.save();
  ctx.beginPath();
  traceShapePath(ctx, shape, opts.cornerRadius);
  ctx.clip();

  if (hasBackdropSample) {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(blurCanvas, dsPad, dsPad, dsW, dsH, bx, by, bw, bh);
  } else {
    ctx.fillStyle = 'rgba(10, 14, 22, 0.72)';
    ctx.fillRect(bx, by, bw, bh);
  }

  // Style-specific interior refraction, veil, noise, and caustic sheen
  if (opts.style === 'liquid-glass') {
    const baseVeil = ctx.createLinearGradient(bx, by, bx + bw * 0.25, by + bh);
    baseVeil.addColorStop(0, `rgba(255, 255, 255, ${(0.16 + opacity * 0.14).toFixed(3)})`);
    baseVeil.addColorStop(0.45, `rgba(12, 18, 30, ${(0.16 + opacity * 0.34).toFixed(3)})`);
    baseVeil.addColorStop(1, `rgba(255, 255, 255, ${(0.08 + opacity * 0.10).toFixed(3)})`);
    ctx.fillStyle = baseVeil;
    ctx.fillRect(bx, by, bw, bh);

    // Top-left caustic refraction band
    const caustic = ctx.createLinearGradient(bx, by, bx, by + bh * 0.36);
    caustic.addColorStop(0, 'rgba(255, 255, 255, 0.26)');
    caustic.addColorStop(0.5, 'rgba(255, 255, 255, 0.05)');
    caustic.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = caustic;
    ctx.fillRect(bx, by, bw, bh * 0.36);

    // Subtle prismatic RGB dispersion corner glows
    const cyanGlow = ctx.createRadialGradient(bx + bw * 0.14, by + bh * 0.14, 2, bx + bw * 0.14, by + bh * 0.14, Math.max(bw, bh) * 0.58);
    cyanGlow.addColorStop(0, 'rgba(125, 211, 252, 0.14)');
    cyanGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = cyanGlow;
    ctx.fillRect(bx, by, bw, bh);

    const warmGlow = ctx.createRadialGradient(bx + bw * 0.88, by + bh * 0.86, 2, bx + bw * 0.88, by + bh * 0.86, Math.max(bw, bh) * 0.56);
    warmGlow.addColorStop(0, `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0.14)`);
    warmGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = warmGlow;
    ctx.fillRect(bx, by, bw, bh);
  } else if (opts.style === 'frosted-glass') {
    const frostGrad = ctx.createLinearGradient(bx, by, bx, by + bh);
    frostGrad.addColorStop(0, `rgba(248, 250, 252, ${(0.16 + opacity * 0.16).toFixed(3)})`);
    frostGrad.addColorStop(0.35, `rgba(15, 23, 42, ${(0.18 + opacity * 0.40).toFixed(3)})`);
    frostGrad.addColorStop(1, `rgba(15, 23, 42, ${(0.24 + opacity * 0.46).toFixed(3)})`);
    ctx.fillStyle = frostGrad;
    ctx.fillRect(bx, by, bw, bh);
  } else if (opts.style === 'deep-glass') {
    const deepGrad = ctx.createLinearGradient(bx, by, bx, by + bh);
    deepGrad.addColorStop(0, `rgba(18, 26, 42, ${(0.28 + opacity * 0.48).toFixed(3)})`);
    deepGrad.addColorStop(0.55, `rgba(9, 13, 24, ${(0.40 + opacity * 0.48).toFixed(3)})`);
    deepGrad.addColorStop(1, `rgba(4, 7, 15, ${(0.52 + opacity * 0.44).toFixed(3)})`);
    ctx.fillStyle = deepGrad;
    ctx.fillRect(bx, by, bw, bh);

    const topSheen = ctx.createLinearGradient(bx, by, bx, by + Math.min(48, bh * 0.25));
    topSheen.addColorStop(0, 'rgba(255, 255, 255, 0.15)');
    topSheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = topSheen;
    ctx.fillRect(bx, by, bw, Math.min(48, bh * 0.25));
  } else if (opts.style === 'grainy-glass') {
    const matteGrad = ctx.createLinearGradient(bx, by, bx + bw, by + bh);
    matteGrad.addColorStop(0, `rgba(241, 245, 249, ${(0.12 + opacity * 0.14).toFixed(3)})`);
    matteGrad.addColorStop(0.5, `rgba(18, 24, 38, ${(0.22 + opacity * 0.42).toFixed(3)})`);
    matteGrad.addColorStop(1, `rgba(10, 14, 24, ${(0.30 + opacity * 0.46).toFixed(3)})`);
    ctx.fillStyle = matteGrad;
    ctx.fillRect(bx, by, bw, bh);

    // Subtle vertical fluted / ribbed glass light refraction bands
    const fluteW = Math.max(10, Math.min(20, Math.round(bw / 28)));
    if (bw >= 48) {
      ctx.save();
      for (let fx = bx; fx < bx + bw; fx += fluteW) {
        const fluteGrad = ctx.createLinearGradient(fx, by, fx + fluteW, by);
        fluteGrad.addColorStop(0, 'rgba(255, 255, 255, 0.045)');
        fluteGrad.addColorStop(0.35, 'rgba(255, 255, 255, 0.008)');
        fluteGrad.addColorStop(0.75, 'rgba(0, 0, 0, 0.045)');
        fluteGrad.addColorStop(1, 'rgba(255, 255, 255, 0.02)');
        ctx.fillStyle = fluteGrad;
        ctx.fillRect(fx, by, fluteW, bh);
      }
      ctx.restore();
    }

    const frostSheen = ctx.createLinearGradient(bx, by, bx, by + bh * 0.28);
    frostSheen.addColorStop(0, 'rgba(255, 255, 255, 0.12)');
    frostSheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = frostSheen;
    ctx.fillRect(bx, by, bw, bh * 0.28);
  } else if (opts.style === 'tinted-glass') {
    const tintGrad = ctx.createLinearGradient(bx, by, bx + bw, by + bh);
    tintGrad.addColorStop(
      0,
      `rgba(${tintRgb.r}, ${tintRgb.g}, ${tintRgb.b}, ${(0.20 + opacity * 0.36).toFixed(3)})`
    );
    tintGrad.addColorStop(
      0.6,
      `rgba(${Math.round(tintRgb.r * 0.35)}, ${Math.round(tintRgb.g * 0.35)}, ${Math.round(tintRgb.b * 0.35)}, ${(0.30 + opacity * 0.46).toFixed(3)})`
    );
    tintGrad.addColorStop(
      1,
      `rgba(6, 10, 18, ${(0.34 + opacity * 0.45).toFixed(3)})`
    );
    ctx.fillStyle = tintGrad;
    ctx.fillRect(bx, by, bw, bh);

    const glowGrad = ctx.createRadialGradient(
      bx + bw * 0.5,
      by,
      4,
      bx + bw * 0.5,
      by,
      Math.max(bw, bh) * 0.75
    );
    glowGrad.addColorStop(0, `rgba(${tintRgb.r}, ${tintRgb.g}, ${tintRgb.b}, 0.22)`);
    glowGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glowGrad;
    ctx.fillRect(bx, by, bw, bh);
  }

  // Apply organic frosted micro-grain across ALL glass styles when grainIntensity > 0
  if (grainAmount > 0.01) {
    const noise = getGlassNoiseTile();
    const pattern = ctx.createPattern(noise, 'repeat');
    if (pattern) {
      ctx.save();
      const baseGrainAlpha = opts.style === 'grainy-glass' ? 0.22 + grainAmount * 0.55 : grainAmount * 0.35;
      ctx.globalAlpha = clamp01(baseGrainAlpha);
      ctx.fillStyle = pattern;
      ctx.fillRect(bx, by, bw, bh);
      ctx.restore();
    }
  }

  // Optional inner top specular bevel hairline inside clip
  if (borderOp > 0.05) {
    ctx.save();
    ctx.beginPath();
    traceShapePath(ctx, shape, opts.cornerRadius);
    ctx.strokeStyle = `rgba(255, 255, 255, ${(0.18 * borderOp).toFixed(3)})`;
    ctx.lineWidth = 2.0;
    ctx.stroke();
    ctx.restore();
  }

  // Optional accent stripe (left for LTR, right for RTL Arabic quotes)
  if (opts.accentStripe && shape.kind === 'rect') {
    ctx.fillStyle = opts.accentColor;
    const stripeH = Math.max(8, bh - 14);
    const sx = opts.accentStripeSide === 'right' ? bx + bw - 3.5 : bx;
    ctx.fillRect(sx, by + 7, 3.5, stripeH);
  }

  ctx.restore();

  // 4. Crisp Specular / Rim Border Strokes outside clip
  ctx.save();
  ctx.beginPath();
  traceShapePath(ctx, shape, opts.cornerRadius);
  if (opts.style === 'liquid-glass') {
    const rimGrad = ctx.createLinearGradient(bx, by, bx + bw, by + bh);
    rimGrad.addColorStop(0, `rgba(255, 255, 255, ${(0.80 * borderOp).toFixed(3)})`);
    rimGrad.addColorStop(0.32, `rgba(125, 211, 252, ${(0.34 * borderOp).toFixed(3)})`);
    rimGrad.addColorStop(0.68, `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, ${(0.34 * borderOp).toFixed(3)})`);
    rimGrad.addColorStop(1, `rgba(255, 255, 255, ${(0.56 * borderOp).toFixed(3)})`);
    ctx.strokeStyle = rimGrad;
    ctx.lineWidth = 1.65;
    ctx.stroke();
  } else if (opts.style === 'deep-glass') {
    const rimGrad = ctx.createLinearGradient(bx, by, bx, by + bh);
    rimGrad.addColorStop(0, `rgba(255, 255, 255, ${(0.50 * borderOp).toFixed(3)})`);
    rimGrad.addColorStop(0.35, `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, ${(0.26 * borderOp).toFixed(3)})`);
    rimGrad.addColorStop(1, `rgba(255, 255, 255, ${(0.12 * borderOp).toFixed(3)})`);
    ctx.strokeStyle = rimGrad;
    ctx.lineWidth = 1.4;
    ctx.stroke();
  } else if (opts.style === 'tinted-glass') {
    const rimGrad = ctx.createLinearGradient(bx, by, bx + bw, by + bh);
    rimGrad.addColorStop(0, `rgba(255, 255, 255, ${(0.52 * borderOp).toFixed(3)})`);
    rimGrad.addColorStop(0.5, `rgba(${tintRgb.r}, ${tintRgb.g}, ${tintRgb.b}, ${(0.70 * borderOp).toFixed(3)})`);
    rimGrad.addColorStop(1, `rgba(${tintRgb.r}, ${tintRgb.g}, ${tintRgb.b}, ${(0.28 * borderOp).toFixed(3)})`);
    ctx.strokeStyle = rimGrad;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  } else {
    const rimGrad = ctx.createLinearGradient(bx, by, bx + bw, by + bh);
    rimGrad.addColorStop(0, `rgba(255, 255, 255, ${(0.52 * borderOp).toFixed(3)})`);
    rimGrad.addColorStop(1, `rgba(255, 255, 255, ${(0.18 * borderOp).toFixed(3)})`);
    ctx.strokeStyle = rimGrad;
    ctx.lineWidth = 1.25;
    ctx.stroke();
  }
  ctx.restore();
}
