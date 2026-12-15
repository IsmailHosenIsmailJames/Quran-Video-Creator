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
  /** Optional left accent stripe (e.g. for Ayah quote plaques) */
  accentStripe?: boolean;
}

let cachedGlassNoiseTile: HTMLCanvasElement | null = null;
let scratchSampleCanvas: HTMLCanvasElement | null = null;
let scratchBlurCanvas: HTMLCanvasElement | null = null;

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function parseHexRgb(hex: string): { r: number; g: number; b: number } {
  const clean = (hex || '#F59E0B').trim();
  if (clean.startsWith('#')) {
    if (clean.length === 7) {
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

function getGlassNoiseTile(): HTMLCanvasElement {
  if (cachedGlassNoiseTile) return cachedGlassNoiseTile;
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const nctx = c.getContext('2d');
  if (nctx) {
    const img = nctx.createImageData(size, size);
    let seed = 884217;
    for (let i = 0; i < img.data.length; i += 4) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const v = (seed >>> 24) & 0xff;
      // Subtle organic frosted sandblasted micro-grain
      const lum = v > 128 ? 245 : 35;
      img.data[i] = lum;
      img.data[i + 1] = lum;
      img.data[i + 2] = lum;
      img.data[i + 3] = Math.round(((seed >>> 16) & 0xff) * 0.11);
    }
    nctx.putImageData(img, 0, 0);
  }
  cachedGlassNoiseTile = c;
  return c;
}

function traceShapePath(ctx: CanvasRenderingContext2D, shape: GlassShapeSpec, defaultRadius: number): void {
  ctx.beginPath();
  if (shape.kind === 'circle') {
    ctx.arc(shape.cx, shape.cy, Math.max(1, shape.radius), 0, Math.PI * 2);
    ctx.closePath();
    return;
  }
  const { x, y, width: w, height: h } = shape;
  const r = Math.min(shape.radius ?? defaultRadius, w / 2, h / 2);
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

function getScratchCanvas(slot: 'sample' | 'blur', w: number, h: number): HTMLCanvasElement {
  const existing = slot === 'sample' ? scratchSampleCanvas : scratchBlurCanvas;
  const target = existing || document.createElement('canvas');
  if (target.width !== w || target.height !== h) {
    target.width = Math.max(1, w);
    target.height = Math.max(1, h);
  }
  if (slot === 'sample') scratchSampleCanvas = target;
  else scratchBlurCanvas = target;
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
  };
}

/**
 * Renders an authentic backdrop-blurred glass surface onto `ctx` by sampling the live
 * rendered pixels behind `shape`, blurring with edge-clamped padding (zero black fringe),
 * and layering refraction caustics, specular highlights, frosted grain, or chromatic tints.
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

  // Flat / Solid fallback when Glass Style is 'none'
  if (opts.style === 'none') {
    ctx.save();
    if (opts.dropShadow !== false) {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
      ctx.shadowBlur = 22;
      ctx.shadowOffsetY = 8;
    }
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

  // Determine current canvas transform scale (handles 720p, 1080p, 4K uniformly)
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
  const physBlur = Math.min(90, Math.round(logicalBlur * Math.max(scaleX, scaleY)));
  const pad = Math.ceil(physBlur * 1.6) + 8;

  const physX = Math.round(bx * scaleX + matrix.e);
  const physY = Math.round(by * scaleY + matrix.f);
  const physW = Math.max(1, Math.round(bw * scaleX));
  const physH = Math.max(1, Math.round(bh * scaleY));

  const srcCanvas = ctx.canvas;
  const sampleW = physW + pad * 2;
  const sampleH = physH + pad * 2;

  // 1. Sample backdrop region into edge-extended buffer so blur never darkens borders
  const sampleCanvas = getScratchCanvas('sample', sampleW, sampleH);
  const sctx = sampleCanvas.getContext('2d');
  const blurCanvas = getScratchCanvas('blur', sampleW, sampleH);
  const bctx = blurCanvas.getContext('2d');

  let hasBackdropSample = false;
  if (sctx && bctx && srcCanvas.width > 0 && srcCanvas.height > 0) {
    sctx.clearRect(0, 0, sampleW, sampleH);
    const sx0 = Math.max(0, physX - pad);
    const sy0 = Math.max(0, physY - pad);
    const sx1 = Math.min(srcCanvas.width, physX + physW + pad);
    const sy1 = Math.min(srcCanvas.height, physY + physH + pad);
    const cw = sx1 - sx0;
    const ch = sy1 - sy0;

    if (cw > 0 && ch > 0) {
      // Fill with clamped edge-safe backdrop first, then draw actual pixels
      const dx0 = sx0 - (physX - pad);
      const dy0 = sy0 - (physY - pad);
      sctx.drawImage(srcCanvas, sx0, sy0, cw, ch, 0, 0, sampleW, sampleH);
      sctx.drawImage(srcCanvas, sx0, sy0, cw, ch, dx0, dy0, cw, ch);

      const filterCss =
        opts.style === 'liquid-glass'
          ? `blur(${physBlur}px) saturate(1.45) brightness(1.14)`
          : opts.style === 'frosted-glass'
          ? `blur(${physBlur}px) saturate(1.16) brightness(1.06)`
          : opts.style === 'deep-glass'
          ? `blur(${physBlur}px) saturate(1.30) brightness(0.88)`
          : opts.style === 'grainy-glass'
          ? `blur(${physBlur}px) saturate(1.12) brightness(1.02)`
          : `blur(${physBlur}px) saturate(1.38) brightness(1.04)`;

      bctx.clearRect(0, 0, sampleW, sampleH);
      bctx.save();
      bctx.filter = filterCss;
      bctx.drawImage(sampleCanvas, 0, 0);
      bctx.restore();
      hasBackdropSample = true;
    }
  }

  // 2. Ambient outer drop shadow (drawn under the opaque blurred backdrop composite)
  if (opts.dropShadow !== false) {
    ctx.save();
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
  traceShapePath(ctx, shape, opts.cornerRadius);
  ctx.clip();

  if (hasBackdropSample) {
    // Draw blurred backdrop aligned to logical coords
    ctx.drawImage(blurCanvas, pad, pad, physW, physH, bx, by, bw, bh);
  } else {
    ctx.fillStyle = 'rgba(10, 14, 22, 0.72)';
    ctx.fillRect(bx, by, bw, bh);
  }

  // Style-specific interior refraction, veil, noise, and caustic sheen
  if (opts.style === 'liquid-glass') {
    // Subtle dark readability cushion + luminous liquid specular sheen
    const baseVeil = ctx.createLinearGradient(bx, by, bx + bw * 0.25, by + bh);
    baseVeil.addColorStop(0, `rgba(255, 255, 255, ${(0.16 + opacity * 0.14).toFixed(3)})`);
    baseVeil.addColorStop(0.45, `rgba(12, 18, 30, ${(0.16 + opacity * 0.34).toFixed(3)})`);
    baseVeil.addColorStop(1, `rgba(255, 255, 255, ${(0.08 + opacity * 0.10).toFixed(3)})`);
    ctx.fillStyle = baseVeil;
    ctx.fillRect(bx, by, bw, bh);

    // Top-left caustic refraction band
    const caustic = ctx.createLinearGradient(bx, by, bx, by + bh * 0.36);
    caustic.addColorStop(0, 'rgba(255, 255, 255, 0.24)');
    caustic.addColorStop(0.5, 'rgba(255, 255, 255, 0.05)');
    caustic.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = caustic;
    ctx.fillRect(bx, by, bw, bh * 0.36);

    // Subtle chromatic edge dispersion glow
    const chroma = ctx.createRadialGradient(
      bx + bw * 0.15,
      by + bh * 0.15,
      4,
      bx + bw * 0.15,
      by + bh * 0.15,
      Math.max(bw, bh) * 0.65
    );
    chroma.addColorStop(0, `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0.12)`);
    chroma.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = chroma;
    ctx.fillRect(bx, by, bw, bh);
  } else if (opts.style === 'frosted-glass') {
    // Balanced satin frost: white top mist + dark contrast core
    const frostGrad = ctx.createLinearGradient(bx, by, bx, by + bh);
    frostGrad.addColorStop(0, `rgba(248, 250, 252, ${(0.14 + opacity * 0.16).toFixed(3)})`);
    frostGrad.addColorStop(0.35, `rgba(15, 23, 42, ${(0.18 + opacity * 0.42).toFixed(3)})`);
    frostGrad.addColorStop(1, `rgba(15, 23, 42, ${(0.24 + opacity * 0.48).toFixed(3)})`);
    ctx.fillStyle = frostGrad;
    ctx.fillRect(bx, by, bw, bh);
  } else if (opts.style === 'deep-glass') {
    // Glassmorphism 2.0: deep obsidian gradient + subtle inner specular highlight
    const deepGrad = ctx.createLinearGradient(bx, by, bx, by + bh);
    deepGrad.addColorStop(0, `rgba(18, 26, 42, ${(0.28 + opacity * 0.48).toFixed(3)})`);
    deepGrad.addColorStop(0.55, `rgba(9, 13, 24, ${(0.40 + opacity * 0.48).toFixed(3)})`);
    deepGrad.addColorStop(1, `rgba(4, 7, 15, ${(0.52 + opacity * 0.44).toFixed(3)})`);
    ctx.fillStyle = deepGrad;
    ctx.fillRect(bx, by, bw, bh);

    // Top inner rim sheen
    const topSheen = ctx.createLinearGradient(bx, by, bx, by + Math.min(48, bh * 0.25));
    topSheen.addColorStop(0, 'rgba(255, 255, 255, 0.14)');
    topSheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = topSheen;
    ctx.fillRect(bx, by, bw, Math.min(48, bh * 0.25));
  } else if (opts.style === 'grainy-glass') {
    // Matte frosted base + tactile sandblasted noise grain
    const matteGrad = ctx.createLinearGradient(bx, by, bx + bw, by + bh);
    matteGrad.addColorStop(0, `rgba(241, 245, 249, ${(0.12 + opacity * 0.14).toFixed(3)})`);
    matteGrad.addColorStop(0.5, `rgba(18, 24, 38, ${(0.22 + opacity * 0.42).toFixed(3)})`);
    matteGrad.addColorStop(1, `rgba(10, 14, 24, ${(0.30 + opacity * 0.46).toFixed(3)})`);
    ctx.fillStyle = matteGrad;
    ctx.fillRect(bx, by, bw, bh);

    const noise = getGlassNoiseTile();
    const pattern = ctx.createPattern(noise, 'repeat');
    if (pattern) {
      ctx.save();
      ctx.globalAlpha = 0.18 + clamp01(opts.grainIntensity) * 0.45;
      ctx.fillStyle = pattern;
      ctx.fillRect(bx, by, bw, bh);
      ctx.restore();
    }

    // Soft matte top-edge frost sheen
    const frostSheen = ctx.createLinearGradient(bx, by, bx, by + bh * 0.28);
    frostSheen.addColorStop(0, 'rgba(255, 255, 255, 0.10)');
    frostSheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = frostSheen;
    ctx.fillRect(bx, by, bw, bh * 0.28);
  } else if (opts.style === 'tinted-glass') {
    // Colored translucent glass with internal glow + dark contrast floor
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

    // Subtle colored top-edge glow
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

  // Optional left accent stripe (e.g., for Ayah Quote Glass Plaque)
  if (opts.accentStripe && shape.kind === 'rect') {
    ctx.fillStyle = opts.accentColor;
    const stripeH = Math.max(8, bh - 14);
    ctx.fillRect(bx, by + 7, 3.5, stripeH);
  }

  ctx.restore();

  // 4. Crisp Specular / Rim Border Strokes outside clip
  ctx.save();
  traceShapePath(ctx, shape, opts.cornerRadius);
  if (opts.style === 'liquid-glass') {
    const rimGrad = ctx.createLinearGradient(bx, by, bx + bw, by + bh);
    rimGrad.addColorStop(0, `rgba(255, 255, 255, ${(0.76 * borderOp).toFixed(3)})`);
    rimGrad.addColorStop(0.38, `rgba(255, 255, 255, ${(0.18 * borderOp).toFixed(3)})`);
    rimGrad.addColorStop(0.7, `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, ${(0.28 * borderOp).toFixed(3)})`);
    rimGrad.addColorStop(1, `rgba(255, 255, 255, ${(0.52 * borderOp).toFixed(3)})`);
    ctx.strokeStyle = rimGrad;
    ctx.lineWidth = 1.65;
    ctx.stroke();
  } else if (opts.style === 'deep-glass') {
    const rimGrad = ctx.createLinearGradient(bx, by, bx, by + bh);
    rimGrad.addColorStop(0, `rgba(255, 255, 255, ${(0.48 * borderOp).toFixed(3)})`);
    rimGrad.addColorStop(0.35, `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, ${(0.24 * borderOp).toFixed(3)})`);
    rimGrad.addColorStop(1, `rgba(255, 255, 255, ${(0.10 * borderOp).toFixed(3)})`);
    ctx.strokeStyle = rimGrad;
    ctx.lineWidth = 1.4;
    ctx.stroke();
  } else if (opts.style === 'tinted-glass') {
    const rimGrad = ctx.createLinearGradient(bx, by, bx + bw, by + bh);
    rimGrad.addColorStop(0, `rgba(255, 255, 255, ${(0.52 * borderOp).toFixed(3)})`);
    rimGrad.addColorStop(0.5, `rgba(${tintRgb.r}, ${tintRgb.g}, ${tintRgb.b}, ${(0.68 * borderOp).toFixed(3)})`);
    rimGrad.addColorStop(1, `rgba(${tintRgb.r}, ${tintRgb.g}, ${tintRgb.b}, ${(0.28 * borderOp).toFixed(3)})`);
    ctx.strokeStyle = rimGrad;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  } else {
    // Classic Frosted & Grainy Glass
    const rimGrad = ctx.createLinearGradient(bx, by, bx + bw, by + bh);
    rimGrad.addColorStop(0, `rgba(255, 255, 255, ${(0.50 * borderOp).toFixed(3)})`);
    rimGrad.addColorStop(1, `rgba(255, 255, 255, ${(0.16 * borderOp).toFixed(3)})`);
    ctx.strokeStyle = rimGrad;
    ctx.lineWidth = 1.25;
    ctx.stroke();
  }
  ctx.restore();
}
