import {
  TextStyleConfig,
  TextGradientSpec,
  TextMetallicKind,
  TextBevelProfile,
  TextSurfaceTexture,
} from '../../../shared/thumbnail-types';

interface CachedPbrBitmap {
  canvas: HTMLCanvasElement;
  originX: number;
  originY: number;
  width: number;
  height: number;
  resScale: number;
  bytes: number;
}

const PBR_CACHE_MAX = 48;
const PBR_CACHE_MAX_BYTES = 48 * 1024 * 1024;
const MAX_PBR_CANVAS_DIM = 4096;
const pbrBitmapCache = new Map<string, CachedPbrBitmap>();
let pbrCacheBytes = 0;
let fontLoadEpoch = 0;

if (typeof document !== 'undefined' && 'fonts' in document) {
  try {
    document.fonts.addEventListener?.('loadingdone', () => {
      fontLoadEpoch++;
      pbrBitmapCache.clear();
      pbrCacheBytes = 0;
    });
  } catch {
    // Non-fatal in headless contexts
  }
}

export function clearPbrBitmapCache(): void {
  pbrBitmapCache.clear();
  pbrCacheBytes = 0;
}

function getCachedBitmap(key: string): CachedPbrBitmap | undefined {
  const hit = pbrBitmapCache.get(key);
  if (hit) {
    // Refresh LRU order
    pbrBitmapCache.delete(key);
    pbrBitmapCache.set(key, hit);
  }
  return hit;
}

function setCachedBitmap(key: string, entry: CachedPbrBitmap): void {
  if (pbrBitmapCache.has(key)) {
    const prev = pbrBitmapCache.get(key)!;
    pbrCacheBytes -= prev.bytes;
    pbrBitmapCache.delete(key);
  }
  while (
    pbrBitmapCache.size > 0 &&
    (pbrBitmapCache.size >= PBR_CACHE_MAX || pbrCacheBytes + entry.bytes > PBR_CACHE_MAX_BYTES)
  ) {
    const oldestKey = pbrBitmapCache.keys().next().value;
    if (oldestKey === undefined) break;
    const old = pbrBitmapCache.get(oldestKey);
    if (old) pbrCacheBytes -= old.bytes;
    pbrBitmapCache.delete(oldestKey);
  }
  if (entry.bytes <= PBR_CACHE_MAX_BYTES) {
    pbrBitmapCache.set(key, entry);
    pbrCacheBytes += entry.bytes;
  }
}

// =============================================================================
// MATH, COLOR & NOISE UTILITIES
// =============================================================================

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function mix(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function acesToneMap(x: number): number {
  const a = 2.51;
  const b = 0.03;
  const c = 2.43;
  const d = 0.59;
  const e = 0.14;
  return clamp01((x * (a * x + b)) / (x * (c * x + d) + e));
}

function hash2D(ix: number, iy: number): number {
  let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function valueNoise2D(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2D(ix, iy);
  const b = hash2D(ix + 1, iy);
  const c = hash2D(ix, iy + 1);
  const d = hash2D(ix + 1, iy + 1);
  return mix(mix(a, b, ux), mix(c, d, ux), uy);
}

function fbm2D(x: number, y: number): number {
  let v = 0;
  let amp = 0.5;
  let px = x;
  let py = y;
  for (let i = 0; i < 3; i++) {
    v += amp * valueNoise2D(px, py);
    px *= 2.07;
    py *= 2.03;
    amp *= 0.5;
  }
  return v;
}

interface RgbLinear {
  r: number;
  g: number;
  b: number;
}

function parseHexToLinearRgb(hex: string): RgbLinear {
  const clean = (hex || '#FFFFFF').trim();
  let r = 255;
  let g = 255;
  let b = 255;
  if (clean.startsWith('#') && (clean.length === 9 || clean.length === 7 || clean.length === 4)) {
    if (clean.length === 7 || clean.length === 9) {
      r = parseInt(clean.slice(1, 3), 16) || 0;
      g = parseInt(clean.slice(3, 5), 16) || 0;
      b = parseInt(clean.slice(5, 7), 16) || 0;
    } else {
      r = parseInt(clean[1] + clean[1], 16) || 0;
      g = parseInt(clean[2] + clean[2], 16) || 0;
      b = parseInt(clean[3] + clean[3], 16) || 0;
    }
  } else if (clean.startsWith('rgb')) {
    const parts = clean.match(/[\d.]+/g);
    if (parts && parts.length >= 3) {
      r = parseFloat(parts[0]) || 0;
      g = parseFloat(parts[1]) || 0;
      b = parseFloat(parts[2]) || 0;
    }
  }
  return {
    r: Math.pow(clamp01(r / 255), 2.2),
    g: Math.pow(clamp01(g / 255), 2.2),
    b: Math.pow(clamp01(b / 255), 2.2),
  };
}

function sampleGradientSpecLinear(
  spec: TextGradientSpec | undefined,
  u: number,
  v: number
): RgbLinear {
  if (!spec || !spec.stops || spec.stops.length === 0) {
    return { r: 1, g: 1, b: 1 };
  }
  const stops = [...spec.stops].sort((a, b) => a.offset - b.offset);
  let t = v;
  if (spec.kind === 'radial') {
    const dx = u - 0.5;
    const dy = v - 0.5;
    t = clamp01(Math.sqrt(dx * dx + dy * dy) * 2.0);
  } else {
    const rad = ((spec.angle ?? 90) * Math.PI) / 180;
    const dx = Math.cos(rad);
    const dy = Math.sin(rad);
    t = clamp01(0.5 + (u - 0.5) * dx + (v - 0.5) * dy);
  }
  if (t <= stops[0].offset) return parseHexToLinearRgb(stops[0].color);
  if (t >= stops[stops.length - 1].offset) {
    return parseHexToLinearRgb(stops[stops.length - 1].color);
  }
  for (let i = 0; i < stops.length - 1; i++) {
    const s0 = stops[i];
    const s1 = stops[i + 1];
    if (t >= s0.offset && t <= s1.offset) {
      const span = Math.max(1e-5, s1.offset - s0.offset);
      const lt = (t - s0.offset) / span;
      const c0 = parseHexToLinearRgb(s0.color);
      const c1 = parseHexToLinearRgb(s1.color);
      return {
        r: mix(c0.r, c1.r, lt),
        g: mix(c0.g, c1.g, lt),
        b: mix(c0.b, c1.b, lt),
      };
    }
  }
  return parseHexToLinearRgb(stops[0].color);
}

// =============================================================================
// EXACT O(W * H) FELZENSZWALB-HUTTENLOCHER 2D EUCLIDEAN DISTANCE TRANSFORM
// =============================================================================

function edt1d(
  f: Float32Array,
  d: Float32Array,
  v: Int32Array,
  z: Float32Array,
  n: number,
  offset: number,
  stride: number
): void {
  v[0] = 0;
  z[0] = -1e20;
  z[1] = 1e20;
  let k = 0;

  for (let q = 1; q < n; q++) {
    const fq = f[offset + q * stride] + q * q;
    let vk = v[k];
    let s = (fq - (f[offset + vk * stride] + vk * vk)) / (2 * q - 2 * vk);
    while (s <= z[k]) {
      k--;
      vk = v[k];
      s = (fq - (f[offset + vk * stride] + vk * vk)) / (2 * q - 2 * vk);
    }
    k++;
    v[k] = q;
    z[k] = s;
    z[k + 1] = 1e20;
  }

  k = 0;
  for (let q = 0; q < n; q++) {
    while (z[k + 1] < q) {
      k++;
    }
    const dx = q - v[k];
    d[offset + q * stride] = dx * dx + f[offset + v[k] * stride];
  }
}

function computeInnerDistanceField(alpha: Float32Array, w: number, h: number): Float32Array {
  const total = w * h;
  const f = new Float32Array(total);
  const tmp = new Float32Array(total);
  const out = new Float32Array(total);

  for (let i = 0; i < total; i++) {
    f[i] = alpha[i] < 0.5 ? 0 : 1e12;
  }

  const maxDim = Math.max(w, h);
  const v = new Int32Array(maxDim + 1);
  const z = new Float32Array(maxDim + 2);

  // Transform along columns
  for (let x = 0; x < w; x++) {
    edt1d(f, tmp, v, z, h, x, w);
  }
  // Transform along rows
  for (let y = 0; y < h; y++) {
    edt1d(tmp, out, v, z, w, y * w, 1);
  }

  for (let i = 0; i < total; i++) {
    const a = alpha[i];
    if (a <= 0.01) {
      out[i] = 0;
    } else if (a < 0.5) {
      out[i] = a * 0.45;
    } else {
      const dist = Math.sqrt(out[i]);
      out[i] = dist <= 1.25 ? Math.max(0.15, dist - (1 - a) * 0.5) : dist;
    }
  }
  return out;
}

// =============================================================================
// 3D HEIGHTFIELD + SOBEL NORMALS + STUDIO PBR SHADERS
// =============================================================================

function applyBevelProfile(t: number, profile: TextBevelProfile): number {
  const ct = clamp01(t);
  switch (profile) {
    case 'none':
      return 1.0;
    case 'chisel-hard':
      return ct;
    case 'smooth-round': {
      const inv = 1 - ct;
      return Math.sqrt(Math.max(0, 1 - inv * inv));
    }
    case 'framed-bevel': {
      if (ct < 0.54) {
        return Math.sin((ct / 0.54) * Math.PI) * 0.95 + 0.05;
      }
      return 0.14;
    }
    case 'pillow-soft':
      return ct * ct * (3 - 2 * ct);
    case 'engraved-recess': {
      const inv = 1 - ct;
      return 1 - Math.sqrt(Math.max(0, 1 - inv * inv)) * 0.65;
    }
    default:
      return ct;
  }
}

interface MetalPalette {
  f0: RgbLinear;
  deep: RgbLinear;
  specularTint: RgbLinear;
  extrudeTint: RgbLinear;
}

function getMetalPalette(kind: TextMetallicKind | undefined): MetalPalette {
  switch (kind) {
    case 'specular-gold':
      return {
        f0: { r: 1.0, g: 0.78, b: 0.24 },
        deep: { r: 0.42, g: 0.18, b: 0.015 },
        specularTint: { r: 1.0, g: 0.96, b: 0.82 },
        extrudeTint: { r: 0.82, g: 0.54, b: 0.10 },
      };
    case 'mirror-chrome':
      return {
        f0: { r: 0.93, g: 0.95, b: 1.0 },
        deep: { r: 0.09, g: 0.11, b: 0.16 },
        specularTint: { r: 1.0, g: 1.0, b: 1.0 },
        extrudeTint: { r: 0.58, g: 0.65, b: 0.74 },
      };
    case 'rose-gold':
      return {
        f0: { r: 0.98, g: 0.58, b: 0.54 },
        deep: { r: 0.36, g: 0.08, b: 0.12 },
        specularTint: { r: 1.0, g: 0.90, b: 0.88 },
        extrudeTint: { r: 0.72, g: 0.28, b: 0.30 },
      };
    case 'burnished-copper':
      return {
        f0: { r: 0.95, g: 0.46, b: 0.20 },
        deep: { r: 0.28, g: 0.07, b: 0.02 },
        specularTint: { r: 1.0, g: 0.84, b: 0.68 },
        extrudeTint: { r: 0.66, g: 0.26, b: 0.08 },
      };
    case 'emerald-foil':
      return {
        f0: { r: 0.08, g: 0.78, b: 0.42 },
        deep: { r: 0.006, g: 0.14, b: 0.07 },
        specularTint: { r: 0.88, g: 1.0, b: 0.94 },
        extrudeTint: { r: 0.06, g: 0.44, b: 0.26 },
      };
    case 'sapphire-foil':
      return {
        f0: { r: 0.14, g: 0.58, b: 0.98 },
        deep: { r: 0.01, g: 0.09, b: 0.30 },
        specularTint: { r: 0.90, g: 0.97, b: 1.0 },
        extrudeTint: { r: 0.10, g: 0.38, b: 0.70 },
      };
    case 'gunmetal-steel':
      return {
        f0: { r: 0.58, g: 0.64, b: 0.72 },
        deep: { r: 0.06, g: 0.08, b: 0.11 },
        specularTint: { r: 0.94, g: 0.97, b: 1.0 },
        extrudeTint: { r: 0.32, g: 0.38, b: 0.46 },
      };
    case 'liquid-gold':
    default:
      return {
        f0: { r: 1.0, g: 0.74, b: 0.20 },
        deep: { r: 0.52, g: 0.24, b: 0.02 },
        specularTint: { r: 1.0, g: 0.96, b: 0.80 },
        extrudeTint: { r: 0.84, g: 0.52, b: 0.10 },
      };
  }
}

/**
 * 4-zone HDR studio softbox reflection environment.
 * Depends strictly on surface normal (rx, ry) and per-line vertical glyph height v in [0,1].
 * Never depends on horizontal line coordinate x, ensuring uniform luminance from first letter to last.
 */
function sampleStudioHDR(
  rx: number,
  ry: number,
  v: number,
  reflAngleRad: number,
  contrast: number
): number {
  const cosA = Math.cos(reflAngleRad);
  const sinA = Math.sin(reflAngleRad);
  const u = rx * cosA - ry * sinA;
  const rRotY = rx * sinA + ry * cosA;
  const w = clamp(rRotY * 0.68 + (v - 0.5) * 0.56 + u * 0.14, -1, 1);

  // 1. Overhead studio softbox key light
  const topSoftbox = 1.95 * Math.exp(-Math.pow((w + 0.56) / 0.38, 2));
  // 2. Crisp horizon specular flash right above the dark horizon line
  const horizonFlash = 1.25 * Math.exp(-Math.pow((w + 0.10) / 0.075, 2));
  // 3. Sharp dark horizon studio floor dip
  const horizonDip = 1.0 - 0.82 * clamp01(contrast - 0.35) * Math.exp(-Math.pow((w - 0.05) / 0.11, 2));
  // 4. Warm studio bounce floor on bottom half
  const bounceFloor = 0.85 * Math.exp(-Math.pow((w - 0.54) / 0.36, 2));
  // 5. Right-side strip-box catchlight on angled bevels
  const sideStrip = 0.75 * Math.exp(-Math.pow((u - 0.62) / 0.24, 2));

  const baseEnv = (0.34 + topSoftbox + horizonFlash + bounceFloor + sideStrip) * horizonDip;
  return Math.max(0.06, baseEnv);
}

// =============================================================================
// MAIN RENDER ENTRYPOINT
// =============================================================================

export function renderPbrTextLine(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  centerY: number,
  fontSize: number,
  style: TextStyleConfig,
  fallbackGlowColor?: string
): void {
  if (!text || typeof document === 'undefined') return;

  const fontStr = ctx.font;
  const textAlign = ctx.textAlign || 'left';
  const textBaseline = ctx.textBaseline || 'middle';
  const letterSpacingStr =
    typeof (ctx as any).letterSpacing === 'string' ? (ctx as any).letterSpacing : '0px';
  const dirStr: CanvasDirection = ctx.direction === 'rtl' ? 'rtl' : ctx.direction === 'ltr' ? 'ltr' : 'inherit';

  // Detect canvas transform resolution (1x for 720p, 1.5x for 1080p, 3x for 4K) so PBR text stays razor sharp!
  const matrix = typeof ctx.getTransform === 'function' ? ctx.getTransform() : { a: 1, b: 0 };
  const rawResScale = Math.max(1, Math.min(3, Math.hypot(matrix.a, matrix.b) || 1));

  // 1. Measure text glyph extents precisely in logical space
  const m = ctx.measureText(text);
  const leftExt =
    typeof m.actualBoundingBoxLeft === 'number' && m.actualBoundingBoxLeft > 0
      ? m.actualBoundingBoxLeft
      : textAlign === 'center'
      ? Math.max(fontSize, m.width) * 0.55
      : textAlign === 'right' || textAlign === 'end'
      ? Math.max(fontSize, m.width) + fontSize * 0.2
      : fontSize * 0.25;
  const rightExt =
    typeof m.actualBoundingBoxRight === 'number' && m.actualBoundingBoxRight > 0
      ? m.actualBoundingBoxRight
      : textAlign === 'center'
      ? Math.max(fontSize, m.width) * 0.55
      : textAlign === 'right' || textAlign === 'end'
      ? fontSize * 0.25
      : Math.max(fontSize, m.width) + fontSize * 0.2;
  const ascentExt =
    typeof m.actualBoundingBoxAscent === 'number' && m.actualBoundingBoxAscent > 0
      ? m.actualBoundingBoxAscent
      : textBaseline === 'middle'
      ? fontSize * 0.62
      : fontSize * 0.82;
  const descentExt =
    typeof m.actualBoundingBoxDescent === 'number' && m.actualBoundingBoxDescent > 0
      ? m.actualBoundingBoxDescent
      : textBaseline === 'middle'
      ? fontSize * 0.58
      : fontSize * 0.42;

  const scaleFactor = Math.max(0.35, fontSize / 76);
  const extrudeLogical = Math.min(20, Math.max(0, Math.round((style.extrudeDepth || 0) * scaleFactor)));
  const glowBlurLogical = style.glowEnabled ? Math.round((style.glowBlur || 0) * scaleFactor) : 0;
  const shadowBlurLogical = style.shadowEnabled ? Math.round((style.shadowBlur || 18) * scaleFactor) : 0;
  const shadowOffMax = style.shadowEnabled
    ? Math.max(Math.abs(style.shadowOffsetX ?? 0), Math.abs(style.shadowOffsetY ?? 5)) * scaleFactor
    : 0;
  const strokePadLogical =
    (style.strokeEnabled ? (style.strokeWidth ?? 1.2) * scaleFactor : 0) +
    (style.outerRimEnabled ? (style.outerRimWidth ?? 2) * scaleFactor * 2 : 0);

  const padLogical = Math.ceil(
    Math.max(30, fontSize * 0.48) +
      extrudeLogical * 1.6 +
      Math.max(glowBlurLogical, shadowBlurLogical) * 1.9 +
      shadowOffMax +
      strokePadLogical
  );

  const logicalW = Math.ceil(leftExt + rightExt + padLogical * 2);
  const logicalH = Math.ceil(ascentExt + descentExt + padLogical * 2);

  // Clamp physical scale if canvas would exceed MAX_PBR_CANVAS_DIM
  const maxDimScale = Math.min(
    rawResScale,
    MAX_PBR_CANVAS_DIM / Math.max(1, logicalW),
    MAX_PBR_CANVAS_DIM / Math.max(1, logicalH)
  );
  const effResScale = Math.max(0.5, Number(maxDimScale.toFixed(2)));
  const originLogicalX = Math.round(padLogical + leftExt);
  const originLogicalY = Math.round(padLogical + ascentExt);

  const cacheKey = `${fontLoadEpoch}|${effResScale}|${dirStr}|${text}|${fontStr}|${textAlign}|${textBaseline}|${letterSpacingStr}|${Math.round(fontSize)}|${fallbackGlowColor || ''}|${JSON.stringify(style)}`;
  const cached = getCachedBitmap(cacheKey);
  if (cached) {
    ctx.drawImage(
      cached.canvas,
      x - cached.originX / cached.resScale,
      centerY - cached.originY / cached.resScale,
      cached.width / cached.resScale,
      cached.height / cached.resScale
    );
    return;
  }

  const extrudePx = Math.min(20, Math.max(0, Math.round(extrudeLogical)));
  const glowBlurPx = Math.round(glowBlurLogical * effResScale);
  const shadowBlurPx = Math.round(shadowBlurLogical * effResScale);

  const W = Math.max(1, Math.min(MAX_PBR_CANVAS_DIM, Math.ceil(logicalW * effResScale)));
  const H = Math.max(1, Math.min(MAX_PBR_CANVAS_DIM, Math.ceil(logicalH * effResScale)));
  const originX = Math.round(originLogicalX * effResScale);
  const originY = Math.round(originLogicalY * effResScale);

  // 2. Rasterize crisp white alpha mask at full export resolution
  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = W;
  maskCanvas.height = H;
  const mctx = maskCanvas.getContext('2d', { willReadFrequently: true });
  if (!mctx) return;

  mctx.setTransform(effResScale, 0, 0, effResScale, 0, 0);
  mctx.font = fontStr;
  mctx.textAlign = textAlign;
  mctx.textBaseline = textBaseline;
  mctx.direction = dirStr;
  if (typeof (mctx as any).letterSpacing === 'string') {
    (mctx as any).letterSpacing = letterSpacingStr;
  }
  mctx.fillStyle = '#FFFFFF';
  mctx.fillText(text, originLogicalX, originLogicalY);

  const maskData = mctx.getImageData(0, 0, W, H);
  const pixels = maskData.data;
  const total = W * H;
  const alpha = new Float32Array(total);

  let minGx = W;
  let maxGx = 0;
  let minGy = H;
  let maxGy = 0;

  for (let y = 0; y < H; y++) {
    const row = y * W;
    for (let px = 0; px < W; px++) {
      const idx = row + px;
      const a = pixels[idx * 4 + 3] / 255;
      alpha[idx] = a;
      if (a > 0.08) {
        if (px < minGx) minGx = px;
        if (px > maxGx) maxGx = px;
        if (y < minGy) minGy = y;
        if (y > maxGy) maxGy = y;
      }
    }
  }

  if (maxGx <= minGx || maxGy <= minGy) {
    return;
  }

  const glyphSpanW = Math.max(1, maxGx - minGx);
  const glyphSpanH = Math.max(1, maxGy - minGy);

  // 3. Compute exact 2D Inner Distance Field + 3D Heightfield
  const distField = computeInnerDistanceField(alpha, W, H);
  const bevelProfile: TextBevelProfile = style.bevelProfile || 'chisel-hard';
  const bevelWidthPx = Math.max(2.6, fontSize * (style.bevelWidth ?? 0.085));
  const bevelDepth = clamp01(style.bevelDepth ?? 0.85);
  const surfaceTex: TextSurfaceTexture = style.surfaceTexture || 'smooth';
  const shaderMode =
    style.materialShader ||
    (style.fillMode === 'metallic' ? 'pbr-metal' : 'classic-gradient');

  const heightRaw = new Float32Array(total);
  for (let i = 0; i < total; i++) {
    if (alpha[i] > 0.02) {
      const t = Math.min(1, distField[i] / bevelWidthPx);
      heightRaw[i] = applyBevelProfile(t, bevelProfile) * Math.min(1, alpha[i] * 1.5);
    }
  }

  // 2-pass separable [0.25, 0.5, 0.25] smooth for silky-smooth surface normals
  const heightTmp = new Float32Array(total);
  const heightSmooth = new Float32Array(total);
  for (let pass = 0; pass < 2; pass++) {
    const src = pass === 0 ? heightRaw : heightSmooth;
    for (let y = 0; y < H; y++) {
      const row = y * W;
      for (let px = 1; px < W - 1; px++) {
        const i = row + px;
        heightTmp[i] = src[i - 1] * 0.25 + src[i] * 0.5 + src[i + 1] * 0.25;
      }
    }
    for (let y = 1; y < H - 1; y++) {
      const row = y * W;
      for (let px = 1; px < W - 1; px++) {
        const i = row + px;
        heightSmooth[i] = heightTmp[i - W] * 0.25 + heightTmp[i] * 0.5 + heightTmp[i + W] * 0.25;
      }
    }
  }

  // 4. Shade PBR Front Face Pixel-by-Pixel
  const faceCanvas = document.createElement('canvas');
  faceCanvas.width = W;
  faceCanvas.height = H;
  const fctx = faceCanvas.getContext('2d');
  if (!fctx) return;

  const faceImg = fctx.createImageData(W, H);
  const out = faceImg.data;

  // Resolution-independent bevel gradient slope
  const slopeScale = bevelDepth * (bevelWidthPx / 8) * 1.55;
  const reflIntensity = clamp01(style.reflectionIntensity ?? 0.85);
  const reflAngleRad = ((style.reflectionAngle ?? -16) * Math.PI) / 180;
  const studioContrast = clamp(style.studioContrast ?? 1.35, 0.5, 2.0);
  const palette = getMetalPalette(style.metallicKind);
  const solidLinear =
    style.fillMode === 'solid' ? parseHexToLinearRgb(style.solidColor || '#FFFFFF') : null;

  // Studio key light L1 (upper-left) & rim fill L2 (lower-right)
  const l1x = -0.42;
  const l1y = -0.68;
  const l1z = 0.60;
  const h1Len = Math.hypot(l1x, l1y, l1z + 1);
  const h1x = l1x / h1Len;
  const h1y = l1y / h1Len;
  const h1z = (l1z + 1) / h1Len;

  const l2x = 0.52;
  const l2y = 0.44;
  const l2z = 0.73;
  const h2Len = Math.hypot(l2x, l2y, l2z + 1);
  const h2x = l2x / h2Len;
  const h2y = l2y / h2Len;
  const h2z = (l2z + 1) / h2Len;

  // Track best well-separated glint candidates
  const glintCandidates: Array<{ x: number; y: number; score: number }> = [];
  const glintThreshold = 1.48;

  for (let y = Math.max(1, minGy - 1); y <= Math.min(H - 2, maxGy + 1); y++) {
    const row = y * W;
    const v = clamp01((y - minGy) / glyphSpanH);

    for (let px = Math.max(1, minGx - 1); px <= Math.min(W - 2, maxGx + 1); px++) {
      const i = row + px;
      const a = alpha[i];
      if (a <= 0.01) continue;

      const u = clamp01((px - minGx) / glyphSpanW);
      const tNorm = Math.min(1, distField[i] / bevelWidthPx);

      // 3x3 Sobel normal
      const tl = heightSmooth[i - W - 1];
      const tc = heightSmooth[i - W];
      const tr = heightSmooth[i - W + 1];
      const ml = heightSmooth[i - 1];
      const mr = heightSmooth[i + 1];
      const bl = heightSmooth[i + W - 1];
      const bc = heightSmooth[i + W];
      const br = heightSmooth[i + W + 1];

      const gx = tr + 2 * mr + br - (tl + 2 * ml + bl);
      const gy = bl + 2 * bc + br - (tl + 2 * tc + tr);

      let nx = -gx * slopeScale;
      let ny = -gy * slopeScale;
      let nz = 1.0;

      // Micro-surface normal perturbation
      let microShade = 1.0;
      if (surfaceTex === 'brushed-horizontal') {
        const streak = valueNoise2D(px * 0.045, y * 1.15) - 0.5;
        ny += streak * 0.14;
        microShade = 1.0 + streak * 0.14;
      } else if (surfaceTex === 'hammered-foil') {
        const d1 = valueNoise2D(px * 0.13, y * 0.13) - 0.5;
        const d2 = valueNoise2D(px * 0.13 + 17.3, y * 0.13 + 9.1) - 0.5;
        nx += d1 * 0.15;
        ny += d2 * 0.15;
      } else if (surfaceTex === 'crystal-facet') {
        const ang = Math.atan2(ny, nx);
        const snapAng = Math.round(ang / (Math.PI / 4)) * (Math.PI / 4);
        const mag = Math.hypot(nx, ny);
        nx = mix(nx, Math.cos(snapAng) * mag, 0.55);
        ny = mix(ny, Math.sin(snapAng) * mag, 0.55);
      } else if (surfaceTex === 'marble-vein') {
        const invS = 1 / effResScale;
        const wx = px * invS;
        const wy = y * invS;
        const warp = fbm2D(wx * 0.032, wy * 0.032) * 3.0;
        const vein = Math.pow(1.0 - Math.abs(Math.sin(wx * 0.042 + wy * 0.056 + warp)), 6.0);
        const subtleGrain = (valueNoise2D(wx * 0.09, wy * 0.09) - 0.5) * 0.12;
        nx += (vein - 0.25) * 0.18 + subtleGrain;
        ny += (vein - 0.25) * 0.12 - subtleGrain * 0.7;
        microShade = 0.94 + vein * 0.22;
      }

      const nLen = Math.hypot(nx, ny, nz) || 1;
      nx /= nLen;
      ny /= nLen;
      nz /= nLen;

      // Reflection vector R = 2*(N.V)*N - V where V = (0,0,1) => R = (2*nx*nz, 2*ny*nz, 2*nz*nz - 1)
      const rx = 2 * nx * nz;
      const ry = 2 * ny * nz;

      const studioHDR = sampleStudioHDR(rx, ry, v, reflAngleRad, studioContrast);
      const fresnel = Math.pow(1 - Math.max(0, nz), 3.2);
      const ndotl1 = Math.max(0, nx * l1x + ny * l1y + nz * l1z);
      const ndoth1 = Math.max(0, nx * h1x + ny * h1y + nz * h1z);
      const ndoth2 = Math.max(0, nx * h2x + ny * h2y + nz * h2z);

      const specSharp = Math.pow(ndoth1, 46);
      const specBroad = Math.pow(ndoth1, 9);
      const specRim = Math.pow(ndoth2, 24);

      // Subtle bevel crease AO where steep bevel transitions to inner plateau
      const curvatureAO =
        bevelProfile === 'framed-bevel'
          ? 1.0 - 0.45 * Math.exp(-Math.pow((tNorm - 0.54) / 0.055, 2))
          : 1.0 - 0.12 * Math.exp(-Math.pow((tNorm - 0.92) / 0.08, 2));

      let lr = 0;
      let lg = 0;
      let lb = 0;

      const shadeMetalPixel = (pal: MetalPalette): RgbLinear => {
        const envIntensity = mix(0.65, studioHDR, reflIntensity);
        const envFactor = (envIntensity * (0.48 + 0.52 * ndotl1) + specBroad * 0.48) * microShade * curvatureAO;
        const specBoost = specSharp * 1.45 * reflIntensity + specRim * 0.55 * reflIntensity + fresnel * studioHDR * 0.45;

        const baseR = mix(pal.deep.r, pal.f0.r, clamp01(envFactor * 0.72));
        const baseG = mix(pal.deep.g, pal.f0.g, clamp01(envFactor * 0.72));
        const baseB = mix(pal.deep.b, pal.f0.b, clamp01(envFactor * 0.72));

        const mr = baseR * (0.55 + envFactor * 0.75) + pal.specularTint.r * specBoost;
        const mg = baseG * (0.55 + envFactor * 0.75) + pal.specularTint.g * specBoost;
        const mb = baseB * (0.55 + envFactor * 0.75) + pal.specularTint.b * specBoost;
        return { r: mr, g: mg, b: mb };
      };

      if (shaderMode === 'pbr-crystal') {
        // Faceted gemstone body + white dielectric Fresnel & specular catchlights
        const subSurface = 0.28 + 0.72 * Math.pow(tNorm, 0.55);
        const bodyEnv = 0.45 + 0.75 * ndotl1 + 0.45 * studioHDR * subSurface;
        const whiteSpec =
          (specSharp * 2.15 + specRim * 0.9 + fresnel * studioHDR * 1.05) * reflIntensity;
        lr = mix(palette.deep.r, palette.f0.r, clamp01(subSurface)) * bodyEnv + whiteSpec;
        lg = mix(palette.deep.g, palette.f0.g, clamp01(subSurface)) * bodyEnv + whiteSpec;
        lb = mix(palette.deep.b, palette.f0.b, clamp01(subSurface)) * bodyEnv + whiteSpec;
      } else if (shaderMode === 'framed-inlay') {
        const metalCol = shadeMetalPixel(palette);
        const inlayBlend = smoothstep(0.49, 0.59, tNorm);
        let ir = 0;
        let ig = 0;
        let ib = 0;

        if (style.inlayKind === 'carrara-marble') {
          // Procedural Carrara marble veining
          const warp = fbm2D(px * 0.025, y * 0.025) * 3.2;
          const veinWave = Math.abs(Math.sin(px * 0.032 + y * 0.048 + warp));
          const vein = Math.pow(1.0 - veinWave, 7.0);
          const goldVein = Math.pow(1.0 - Math.abs(Math.sin(px * 0.018 - y * 0.036 + warp * 0.8)), 14.0);
          const baseM = 0.84 + 0.12 * fbm2D(px * 0.015 + 4.1, y * 0.015 + 2.7);
          const lightM = (0.76 + 0.24 * ndotl1 + 0.14 * studioHDR) * curvatureAO;
          ir = (mix(baseM, 0.48, vein * 0.65) + goldVein * 0.18) * lightM;
          ig = (mix(baseM * 0.985, 0.50, vein * 0.65) + goldVein * 0.12) * lightM;
          ib = (mix(baseM * 0.96, 0.54, vein * 0.65) + goldVein * 0.02) * lightM;
        } else if (style.inlayKind === 'brushed-silver') {
          const streak = valueNoise2D(px * 0.045, y * 1.15) - 0.5;
          const sEnv = (0.68 + 0.34 * studioHDR + 0.2 * ndotl1 + streak * 0.12) * curvatureAO;
          ir = 0.72 * sEnv + specSharp * 0.35;
          ig = 0.76 * sEnv + specSharp * 0.35;
          ib = 0.82 * sEnv + specSharp * 0.38;
        } else {
          // Glossy piano-black obsidian inlay (deep dielectric black with crisp subtle softbox sheen)
          const diagSheen = 0.024 * Math.exp(-Math.pow((v - 0.32) / 0.16, 2));
          const obsSpec = (studioHDR * 0.018 + specSharp * 0.42 + fresnel * 0.16 + diagSheen) * curvatureAO;
          ir = 0.008 + obsSpec;
          ig = 0.010 + obsSpec * 1.03;
          ib = 0.014 + obsSpec * 1.12;
        }

        lr = mix(metalCol.r, ir, inlayBlend);
        lg = mix(metalCol.g, ig, inlayBlend);
        lb = mix(metalCol.b, ib, inlayBlend);
      } else if (shaderMode === 'classic-gradient') {
        const baseCol = solidLinear || sampleGradientSpecLinear(style.gradient, u, v);
        const pillowLight = 0.72 + 0.38 * ndotl1 + 0.18 * (studioHDR - 0.5) * reflIntensity;
        const softSpec = (specBroad * 0.22 + specSharp * 0.42) * reflIntensity;
        lr = baseCol.r * pillowLight + softSpec;
        lg = baseCol.g * pillowLight + softSpec;
        lb = baseCol.b * pillowLight + softSpec;
      } else {
        const mCol = shadeMetalPixel(palette);
        lr = mCol.r;
        lg = mCol.g;
        lb = mCol.b;
      }

      // Track specular peak candidates for optical starburst glints
      const peakLum = Math.max(lr, lg, lb);
      if (
        (style.specularGlints ?? 0) > 0.05 &&
        a > 0.88 &&
        peakLum > glintThreshold &&
        tNorm > 0.22 &&
        tNorm < 0.88
      ) {
        glintCandidates.push({ x: px, y, score: peakLum + specSharp });
      }

      // ACES Filmic Tone Mapping + Gamma encoding
      const outR = Math.pow(acesToneMap(lr), 1 / 2.2);
      const outG = Math.pow(acesToneMap(lg), 1 / 2.2);
      const outB = Math.pow(acesToneMap(lb), 1 / 2.2);

      const oIdx = i * 4;
      out[oIdx] = Math.round(outR * 255);
      out[oIdx + 1] = Math.round(outG * 255);
      out[oIdx + 2] = Math.round(outB * 255);
      out[oIdx + 3] = Math.round(clamp01(a) * 255);
    }
  }

  fctx.putImageData(faceImg, 0, 0);

  // 5. Composite Final Multi-Layer Bitmap (Shadows -> Glow -> Shaded 3D Extrusion -> Stroke -> PBR Face -> Glints)
  const outCanvas = document.createElement('canvas');
  outCanvas.width = W;
  outCanvas.height = H;
  const octx = outCanvas.getContext('2d');
  if (!octx) return;

  const extRad = ((style.extrudeAngle ?? 114) * Math.PI) / 180;
  const extDx = Math.cos(extRad);
  const extDy = Math.sin(extRad);

  // Layer A: Grounded 2-stage Studio Shadow (honors user shadowColor, shadowBlur & offsets)
  if (style.shadowEnabled) {
    const userShadowColor = style.shadowColor || 'rgba(0, 0, 0, 0.62)';
    const userShadowBlur = Math.max(4, Math.round(shadowBlurPx || 22 * scaleFactor * effResScale));
    const userOffX = Math.round((style.shadowOffsetX ?? 0) * scaleFactor * effResScale);
    const userOffY = Math.round((style.shadowOffsetY ?? 5) * scaleFactor * effResScale);
    const extStepPx = extrudePx * effResScale;

    octx.save();
    octx.shadowColor = userShadowColor;
    octx.shadowBlur = userShadowBlur;
    octx.shadowOffsetX = Math.round(userOffX + extDx * extStepPx * 0.7);
    octx.shadowOffsetY = Math.round(Math.max(3 * effResScale, userOffY) + extDy * extStepPx * 0.7);
    octx.drawImage(maskCanvas, 0, 0);
    octx.restore();

    octx.save();
    octx.shadowColor = 'rgba(0, 0, 0, 0.84)';
    octx.shadowBlur = Math.max(2, Math.round(Math.min(10, userShadowBlur * 0.28)));
    octx.shadowOffsetX = Math.round(userOffX * 0.35 + extDx * extStepPx * 0.45);
    octx.shadowOffsetY = Math.round(Math.max(2 * effResScale, userOffY * 0.45) + extDy * extStepPx * 0.45);
    octx.drawImage(maskCanvas, 0, 0);
    octx.restore();
  }

  // Layer B: Controlled Optional Backlit Atmospheric Glow
  if (style.glowEnabled && glowBlurPx > 0) {
    const glowHex = style.glowColor || fallbackGlowColor || '#F59E0B';
    const glowTint = document.createElement('canvas');
    glowTint.width = W;
    glowTint.height = H;
    const gctx = glowTint.getContext('2d');
    if (gctx) {
      gctx.drawImage(maskCanvas, 0, 0);
      gctx.globalCompositeOperation = 'source-in';
      gctx.fillStyle = glowHex;
      gctx.fillRect(0, 0, W, H);

      octx.save();
      octx.globalAlpha = 0.28;
      octx.shadowColor = glowHex;
      octx.shadowBlur = glowBlurPx;
      octx.drawImage(glowTint, 0, 0);
      octx.restore();
    }
  }

  // Layer C: Shaded 3D Metallic Side Walls (Extrusion)
  if (extrudePx > 0) {
    const baseExt = parseHexToLinearRgb(style.extrudeColor || '#451A03');
    const stepCanvas = document.createElement('canvas');
    stepCanvas.width = W;
    stepCanvas.height = H;
    const sctx = stepCanvas.getContext('2d');

    if (sctx) {
      for (let i = extrudePx; i >= 1; i--) {
        const p = i / extrudePx; // 1 = furthest back, 0 = front
        let mul = mix(0.88, 0.36, p);
        let boost = 0;
        if (style.extrudeMetallic !== false) {
          // Subtle metallic sheen band along the mid-depth of the 3D side wall
          const band = Math.exp(-Math.pow((p - 0.38) / 0.22, 2));
          mul = mix(0.72, 0.34, p) + band * 0.55;
          boost = band * 0.22;
        }
        // Crevice AO right behind the front beveled face
        if (i === 1) {
          mul *= 0.62;
        }
        const cr = Math.round(clamp01(Math.pow(clamp01(baseExt.r * mul + palette.extrudeTint.r * boost), 1 / 2.2)) * 255);
        const cg = Math.round(clamp01(Math.pow(clamp01(baseExt.g * mul + palette.extrudeTint.g * boost), 1 / 2.2)) * 255);
        const cb = Math.round(clamp01(Math.pow(clamp01(baseExt.b * mul + palette.extrudeTint.b * boost), 1 / 2.2)) * 255);

        sctx.globalCompositeOperation = 'source-over';
        sctx.clearRect(0, 0, W, H);
        sctx.drawImage(maskCanvas, 0, 0);
        sctx.globalCompositeOperation = 'source-in';
        sctx.fillStyle = `rgb(${cr},${cg},${cb})`;
        sctx.fillRect(0, 0, W, H);

        octx.drawImage(stepCanvas, extDx * i * effResScale, extDy * i * effResScale);
      }
    }
  }

  // Layer D: Subtle Hairline Separation Stroke / Outer Rim / Hollow Metallic Frame
  const primaryStrokePx = style.strokeEnabled ? (style.strokeWidth ?? 1.2) * scaleFactor : 0;
  if (style.hollowFill) {
    octx.save();
    octx.setTransform(effResScale, 0, 0, effResScale, 0, 0);
    octx.font = fontStr;
    octx.textAlign = textAlign;
    octx.textBaseline = textBaseline;
    octx.direction = dirStr;
    if (typeof (octx as any).letterSpacing === 'string') {
      (octx as any).letterSpacing = letterSpacingStr;
    }
    octx.lineJoin = 'round';
    octx.lineCap = 'round';
    if (style.outerRimEnabled && (style.outerRimWidth ?? 0) > 0) {
      octx.strokeStyle = style.outerRimColor || 'rgba(0,0,0,0.85)';
      octx.lineWidth = Math.max(1.5, primaryStrokePx + (style.outerRimWidth || 1.6) * 2 * scaleFactor);
      octx.strokeText(text, originLogicalX, originLogicalY);
    }
    octx.strokeStyle = style.strokeColor || '#FBBF24';
    octx.lineWidth = Math.max(1.4, primaryStrokePx);
    octx.strokeText(text, originLogicalX, originLogicalY);
    octx.restore();
    octx.save();
    octx.globalAlpha = 0.14;
    octx.drawImage(faceCanvas, 0, 0);
    octx.restore();
  } else {
    // Outer Rim now works across ALL shaders (pbr-metal, pbr-crystal, framed-inlay, classic-gradient) and preserves letterSpacing!
    if (style.outerRimEnabled && (style.outerRimWidth ?? 0) > 0) {
      octx.save();
      octx.setTransform(effResScale, 0, 0, effResScale, 0, 0);
      octx.font = fontStr;
      octx.textAlign = textAlign;
      octx.textBaseline = textBaseline;
      octx.direction = dirStr;
      if (typeof (octx as any).letterSpacing === 'string') {
        (octx as any).letterSpacing = letterSpacingStr;
      }
      octx.lineJoin = 'round';
      octx.lineCap = 'round';
      octx.strokeStyle = style.outerRimColor || '#F59E0B';
      octx.lineWidth = Math.max(1.5, primaryStrokePx * 2 + (style.outerRimWidth || 2) * 2 * scaleFactor);
      octx.strokeText(text, originLogicalX, originLogicalY);
      octx.restore();
    }
    if (primaryStrokePx > 0.2) {
      octx.save();
      octx.setTransform(effResScale, 0, 0, effResScale, 0, 0);
      octx.font = fontStr;
      octx.textAlign = textAlign;
      octx.textBaseline = textBaseline;
      octx.direction = dirStr;
      if (typeof (octx as any).letterSpacing === 'string') {
        (octx as any).letterSpacing = letterSpacingStr;
      }
      octx.lineJoin = 'round';
      octx.lineCap = 'round';
      octx.strokeStyle = style.strokeColor || 'rgba(10, 6, 2, 0.55)';
      octx.lineWidth = primaryStrokePx * 2; // Drawn behind face so only outer half shows as crisp hairline!
      octx.strokeText(text, originLogicalX, originLogicalY);
      octx.restore();
    }

    // Layer E: Photorealistic PBR 3D Front Face
    octx.drawImage(faceCanvas, 0, 0);
  }

  // Layer F: Optical 4-Point Specular Starburst Glints
  const glintAmount = clamp01(style.specularGlints ?? 0);
  if (glintAmount > 0.05 && glintCandidates.length > 0 && !style.hollowFill) {
    glintCandidates.sort((a, b) => b.score - a.score);
    const chosen: Array<{ x: number; y: number }> = [];
    const scaledFontPx = fontSize * effResScale;
    const minSpacingSq = Math.pow(Math.max(26 * effResScale, scaledFontPx * 0.95), 2);
    for (const c of glintCandidates) {
      if (chosen.length >= 3) break;
      const tooClose = chosen.some(
        (p) => (p.x - c.x) * (p.x - c.x) + (p.y - c.y) * (p.y - c.y) < minSpacingSq
      );
      if (!tooClose) chosen.push({ x: c.x, y: c.y });
    }

    if (chosen.length > 0) {
      octx.save();
      octx.globalCompositeOperation = 'lighter';
      octx.globalAlpha = glintAmount * 0.72;
      const rayLen = Math.max(7 * effResScale, scaledFontPx * 0.14);
      for (const pt of chosen) {
        // Core soft bloom
        const rad = octx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, rayLen * 0.65);
        rad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
        rad.addColorStop(0.35, 'rgba(255, 252, 235, 0.35)');
        rad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        octx.fillStyle = rad;
        octx.beginPath();
        octx.arc(pt.x, pt.y, rayLen * 0.65, 0, Math.PI * 2);
        octx.fill();

        // Crisp 4-point optical rays
        const drawRay = (angle: number, len: number) => {
          octx.save();
          octx.translate(pt.x, pt.y);
          octx.rotate(angle);
          const rg = octx.createLinearGradient(-len, 0, len, 0);
          rg.addColorStop(0, 'rgba(255,255,255,0)');
          rg.addColorStop(0.46, 'rgba(255,255,255,0.65)');
          rg.addColorStop(0.5, 'rgba(255,255,255,1)');
          rg.addColorStop(0.54, 'rgba(255,255,255,0.65)');
          rg.addColorStop(1, 'rgba(255,255,255,0)');
          octx.fillStyle = rg;
          octx.beginPath();
          octx.ellipse(0, 0, len, Math.max(0.7 * effResScale, scaledFontPx * 0.012), 0, 0, Math.PI * 2);
          octx.fill();
          octx.restore();
        };
        drawRay(0, rayLen);
        drawRay(Math.PI / 2, rayLen * 0.85);
      }
      octx.restore();
    }
  }

  setCachedBitmap(cacheKey, {
    canvas: outCanvas,
    originX,
    originY,
    width: W,
    height: H,
    resScale: effResScale,
    bytes: W * H * 4,
  });

  ctx.drawImage(
    outCanvas,
    x - originX / effResScale,
    centerY - originY / effResScale,
    W / effResScale,
    H / effResScale
  );
}
