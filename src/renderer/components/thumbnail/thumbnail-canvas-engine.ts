import {
  ThumbnailConfig,
  ThumbnailLayoutMode,
  ThumbnailSceneStyle,
  THUMBNAIL_BADGE_PRESETS,
  CanvasLayerBounds,
  ThumbnailExportResolution,
  TextMaterialFinish,
  TextStyleConfig,
  resolveLegacyFinishToTextStyle,
  CALLIGRAPHY_SVG_ASSETS,
  ThumbnailLayerTransform,
  MushafThumbnailBorder,
} from '../../../shared/thumbnail-types';
import { renderPbrTextLine } from './text-pbr-renderer';
import { drawGlassPanel, resolveGlassOptions } from './glass-blur-renderer';
import {
  VideoTemplateConfig,
  ReciterInfo,
  AyahSequenceData,
  isSalatJammatManifest,
} from '../../../shared/types';
import { getSurahByNumber } from '../../../shared/surahs';
import {
  getLocalizedHeader,
  getTranslationBookName,
  getBengaliSurahTitle,
  getBengaliReciterName,
  getAyahLabelLocalized,
} from '../../../shared/surah-localization';
import { extractSalatMetadata } from '../../../shared/youtube-seo-generator';
import { getColorGradePreset } from '../../../shared/visual-effects-utils';
import { getArabicReciterName } from '../../../shared/quran-seo-knowledge';
import { getMediaUrl } from '../../../shared/media-url';

export interface RenderThumbnailOptions {
  config: ThumbnailConfig;
  videoConfig: VideoTemplateConfig;
  reciterInfo?: ReciterInfo;
  customTimestamp?: any;
  ayahs?: AyahSequenceData[];
  exportResolution?: ThumbnailExportResolution;
  /** Optional cancellation token so newer renders prevent stale writes onto a shared canvas */
  cancelToken?: { cancelled: boolean };
  /** Optional collector for non-fatal asset/font fallback warnings */
  warningsOut?: string[];
  /** Hint for export mode (allows longer font loading wait) */
  isExport?: boolean;
}

export function getThumbnailExportDimensions(
  aspectRatio: ThumbnailConfig['aspectRatio'],
  resolution: ThumbnailExportResolution = '720p'
): { width: number; height: number; logicalW: number; logicalH: number; resMult: number } {
  if (aspectRatio === '9:16') {
    const logicalW = 1080;
    const logicalH = 1920;
    const width = resolution === '4k' ? 2160 : resolution === '1080p' ? 1080 : 720;
    const height = resolution === '4k' ? 3840 : resolution === '1080p' ? 1920 : 1280;
    return { width, height, logicalW, logicalH, resMult: width / logicalW };
  }
  if (aspectRatio === '1:1') {
    const logicalW = 1080;
    const logicalH = 1080;
    const width = resolution === '4k' ? 2160 : resolution === '1080p' ? 1080 : 720;
    return { width, height: width, logicalW, logicalH, resMult: width / logicalW };
  }
  const logicalW = 1280;
  const logicalH = 720;
  const width = resolution === '4k' ? 3840 : resolution === '1080p' ? 1920 : 1280;
  const height = resolution === '4k' ? 2160 : resolution === '1080p' ? 1080 : 720;
  return { width, height, logicalW, logicalH, resMult: width / logicalW };
}

const MAX_IMAGE_CACHE_ENTRIES = 40;
const imageCache = new Map<string, HTMLImageElement>();
const inFlightImageLoads = new Map<string, Promise<HTMLImageElement>>();
let cachedGrainPattern: HTMLCanvasElement | null = null;
let cachedLatticeTile: HTMLCanvasElement | null = null;
let bgSceneCache: { key: string; canvas: HTMLCanvasElement } | null = null;

function hashCacheKey(str: string): string {
  if (str.length <= 220) return str;
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ c, 0x85ebca6b) >>> 0;
  }
  return `hash:${str.length}:${h1.toString(16)}:${h2.toString(16)}`;
}

// =============================================================================
// 1. ASSET & FONT RESOLUTION
// =============================================================================

function resolveAssetUrl(url: string): string {
  if (!url) return url;
  if (url.startsWith('./') || url.startsWith('data:') || url.startsWith('http://') || url.startsWith('https://')) {
    return url;
  }
  if (url.startsWith('/reciter_images/')) return `.${url}`;
  if (url.startsWith('/calligraphy/')) return `.${url}`;
  if (url.startsWith('/icon')) return `.${url}`;
  if (url.startsWith('/Quran fonts/')) return `.${url}`;
  if (url.startsWith('reciter_images/') || url.startsWith('calligraphy/')) return `./${url}`;
  if (url.startsWith('app-media://') || /^[a-zA-Z]:[\\/]|^\//.test(url)) return getMediaUrl(url);
  return url;
}

function getCachedImageEntry(key: string): HTMLImageElement | undefined {
  const existing = imageCache.get(key);
  if (!existing) return undefined;
  // Refresh LRU order
  imageCache.delete(key);
  imageCache.set(key, existing);
  return existing;
}

function setCachedImageEntry(key: string, img: HTMLImageElement): void {
  if (imageCache.has(key)) imageCache.delete(key);
  imageCache.set(key, img);
  while (imageCache.size > MAX_IMAGE_CACHE_ENTRIES) {
    const oldest = imageCache.keys().next().value;
    if (!oldest) break;
    imageCache.delete(oldest);
  }
}

function loadCachedImage(url: string, timeoutMs: number = 10000): Promise<HTMLImageElement> {
  const resolved = resolveAssetUrl(url);
  const key = hashCacheKey(resolved);
  const existing = getCachedImageEntry(key);
  if (existing && existing.complete && existing.naturalWidth > 0) {
    return Promise.resolve(existing);
  }
  const inFlight = inFlightImageLoads.get(key);
  if (inFlight) return inFlight;

  const promise = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      inFlightImageLoads.delete(key);
      img.onload = null;
      img.onerror = null;
      reject(new Error(`Timed out loading image: ${url.slice(0, 80)}`));
    }, timeoutMs);

    // Only request CORS for HTTP(S) URLs so packaged file:// local assets never hit Chromium file CORS taint/failures
    if (/^https?:\/\//i.test(resolved)) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      inFlightImageLoads.delete(key);
      setCachedImageEntry(key, img);
      resolve(img);
    };
    img.onerror = (err) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      inFlightImageLoads.delete(key);
      reject(err instanceof Error ? err : new Error(`Failed to load image: ${url.slice(0, 80)}`));
    };
    img.src = resolved;
  });

  inFlightImageLoads.set(key, promise);
  return promise;
}

async function ensureThumbnailFontsLoaded(
  config: ThumbnailConfig,
  isExport: boolean = false,
  warningsOut?: string[]
): Promise<void> {
  if (typeof document === 'undefined' || !('fonts' in document)) return;
  try {
    const specs = new Set<string>([
      "100px 'surah-name-v1'",
      `700 48px '${config.titleFontFamily || 'Hind Siliguri'}'`,
      `400 44px '${config.arabicFontFamily || 'Amiri'}'`,
      `700 44px '${config.arabicFontFamily || 'Amiri'}'`,
      "700 48px 'Hind Siliguri'",
      "700 48px 'Noto Sans Bengali'",
      "700 48px 'Tiro Bangla'",
      "400 44px 'Lateef'",
      "400 44px 'KFGQPC Uthmanic Script HAFS'",
      "400 44px 'Al Qalam Quran Majeed Web'",
      "400 44px 'AlQuran IndoPak by QuranWBW'",
      "700 48px 'Cinzel'",
      "700 48px 'Oswald'",
      "700 48px 'Barlow Condensed'",
      "700 48px 'Playfair Display'",
      "700 24px 'Inter'",
    ]);
    if (config.ayahQuoteFontFamily) {
      specs.add(`400 32px '${config.ayahQuoteFontFamily}'`);
      specs.add(`700 32px '${config.ayahQuoteFontFamily}'`);
    }
    for (const layer of config.customLayers || []) {
      if (layer.kind === 'text' && layer.fontFamily) {
        specs.add(`${layer.fontWeight || 700} 36px '${layer.fontFamily}'`);
      }
    }

    const specList = Array.from(specs);
    const timeoutMs = isExport ? 3200 : 1200;
    let timedOut = false;
    await Promise.race([
      Promise.allSettled([
        document.fonts.ready,
        ...specList.map((spec) => document.fonts.load(spec)),
      ]),
      new Promise<void>((r) =>
        setTimeout(() => {
          timedOut = true;
          r();
        }, timeoutMs)
      ),
    ]);
    if (timedOut && warningsOut) {
      warningsOut.push('Some fonts were still loading; preview will refresh automatically when ready.');
    }
  } catch {
    if (warningsOut) {
      warningsOut.push('Font preloading skipped due to restricted context.');
    }
  }
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// =============================================================================
// 2. CANVAS GEOMETRY, VECTOR ICONS & TEXT MATERIAL FINISHES
// =============================================================================

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

/**
 * Vertical 24K liquid gold metallic gradient — top specular highlight down to warm burnished gold,
 * guaranteeing uniform brightness from first letter to last letter across horizontal lines.
 */
function createVerticalLiquidGold(
  ctx: CanvasRenderingContext2D,
  topY: number,
  bottomY: number
): CanvasGradient {
  const safeBottom = bottomY > topY ? bottomY : topY + 40;
  const grad = ctx.createLinearGradient(0, topY, 0, safeBottom);
  grad.addColorStop(0.0, '#FFFDF2');
  grad.addColorStop(0.28, '#FDE68A');
  grad.addColorStop(0.62, '#F5B335');
  grad.addColorStop(1.0, '#C67F12');
  return grad;
}

function resolveTintHex(tintColor?: string, themeColor: string = '#F59E0B'): string {
  switch (tintColor) {
    case 'gold':
      return '#F59E0B';
    case 'ivory':
      return '#FEF3C7';
    case 'emerald':
      return '#34D399';
    case 'white':
      return '#FFFFFF';
    default:
      return tintColor && tintColor.startsWith('#') ? tintColor : themeColor;
  }
}

function containsComplexScript(text: string): boolean {
  // Arabic, Hebrew, Syriac, Indic (Devanagari, Bengali, Gurmukhi, Gujarati, Oriya, Tamil, Telugu, Kannada, Malayalam)
  return /[\u0590-\u06FF\u0750-\u077F\u08A0-\u08FF\u0900-\u0D7F]/.test(text || '');
}

function isRtlScriptText(text: string): boolean {
  return /[\u0590-\u06FF\u0750-\u077F\u08A0-\u08FF]/.test(text || '');
}

function applyLetterSpacing(ctx: CanvasRenderingContext2D, spacingPx: number, textSample?: string) {
  if (typeof (ctx as any).letterSpacing === 'string') {
    const safeSpacing =
      spacingPx > 0 && textSample && containsComplexScript(textSample) ? 0 : spacingPx;
    (ctx as any).letterSpacing = `${safeSpacing}px`;
  }
}

function parseColorRgbSafe(input: string): { r: number; g: number; b: number } {
  const clean = (input || '#F59E0B').trim();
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

function colorWithAlpha(input: string, alpha: number): string {
  const { r, g, b } = parseColorRgbSafe(input);
  const a = Math.max(0, Math.min(1, alpha));
  return `rgba(${r}, ${g}, ${b}, ${a.toFixed(3)})`;
}

/**
 * Draws hero text using the 3D SDF + PBR Studio Reflection Engine.
 */
function drawHeroTextLine(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  centerY: number,
  fontSize: number,
  finish: TextMaterialFinish,
  customColor?: string,
  glowColor?: string,
  textStyle?: TextStyleConfig
) {
  const baseStyle = textStyle || resolveLegacyFinishToTextStyle(finish, customColor);
  const isCalligraphyFont = ctx.font.includes('surah-name-v1');
  const prevDir = ctx.direction;
  const prevSpacing = typeof (ctx as any).letterSpacing === 'string' ? (ctx as any).letterSpacing : '';
  if (isRtlScriptText(text)) {
    ctx.direction = 'rtl';
  }
  if (containsComplexScript(text) && typeof (ctx as any).letterSpacing === 'string' && parseFloat(prevSpacing) > 0) {
    (ctx as any).letterSpacing = '0px';
  }
  const effectiveStyle = isCalligraphyFont
    ? {
        ...baseStyle,
        bevelWidth: Math.min(baseStyle.bevelWidth ?? 0.085, 0.062),
      }
    : baseStyle;
  renderPbrTextLine(ctx, text, x, centerY, fontSize, effectiveStyle, glowColor);
  if (prevDir !== ctx.direction) ctx.direction = prevDir;
  if (typeof (ctx as any).letterSpacing === 'string' && prevSpacing) {
    (ctx as any).letterSpacing = prevSpacing;
  }
}

function drawVectorMicIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  color: string
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(1.5, size * 0.11);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const capW = size * 0.38;
  const capH = size * 0.56;
  roundRect(ctx, cx - capW / 2, cy - size * 0.44, capW, capH, capW / 2);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(cx, cy + size * 0.02, size * 0.34, 0, Math.PI, false);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(cx, cy + size * 0.36);
  ctx.lineTo(cx, cy + size * 0.50);
  ctx.moveTo(cx - size * 0.22, cy + size * 0.50);
  ctx.lineTo(cx + size * 0.22, cy + size * 0.50);
  ctx.stroke();
  ctx.restore();
}

function drawVectorCrescentIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  color: string
) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0.25 * Math.PI, 1.75 * Math.PI, false);
  ctx.arc(cx + radius * 0.42, cy - radius * 0.12, radius * 0.78, 1.65 * Math.PI, 0.35 * Math.PI, true);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawGoldDivider(
  ctx: CanvasRenderingContext2D,
  cx: number,
  y: number,
  width: number,
  color: string
) {
  ctx.save();
  const grad = ctx.createLinearGradient(cx - width / 2, y, cx + width / 2, y);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(0.25, `${color}88`);
  grad.addColorStop(0.5, '#FEF3C7');
  grad.addColorStop(0.75, `${color}88`);
  grad.addColorStop(1, 'rgba(0,0,0,0)');

  ctx.strokeStyle = grad;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(cx - width / 2, y);
  ctx.lineTo(cx + width / 2, y);
  ctx.stroke();

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx, y - 4);
  ctx.lineTo(cx + 4, y);
  ctx.lineTo(cx, y + 4);
  ctx.lineTo(cx - 4, y);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * Word-wraps & auto-fits text cleanly within maxWidth and maxLines.
 */
function layoutAutoFitText(
  ctx: CanvasRenderingContext2D,
  text: string,
  baseFontSize: number,
  fontWeight: number | string,
  fontFamily: string,
  maxWidth: number,
  maxLines: number = 2,
  minFontSize: number = 18
): { lines: string[]; fontSize: number; lineHeight: number; width: number; height: number } {
  const raw = (text || '').trim();
  const words = raw.split(/\s+/).filter(Boolean);
  const hasArabic = isRtlScriptText(raw);
  const hasComplex = containsComplexScript(raw);
  const lineHeightRatio = hasArabic ? 1.54 : hasComplex ? 1.38 : 1.2;

  if (words.length === 0) {
    return {
      lines: [''],
      fontSize: baseFontSize,
      lineHeight: Math.round(baseFontSize * lineHeightRatio),
      width: 0,
      height: baseFontSize,
    };
  }

  const prevSpacing = typeof (ctx as any).letterSpacing === 'string' ? (ctx as any).letterSpacing : '';
  if (hasComplex && typeof (ctx as any).letterSpacing === 'string' && parseFloat(prevSpacing) > 0) {
    (ctx as any).letterSpacing = '0px';
  }

  const wrapGreedy = (): { lines: string[]; overflowWord: boolean } => {
    const wrapped: string[] = [];
    let current = words[0];
    let overflowWord = ctx.measureText(current).width > maxWidth;

    for (let i = 1; i < words.length; i++) {
      const candidate = `${current} ${words[i]}`;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        wrapped.push(current);
        current = words[i];
        if (ctx.measureText(current).width > maxWidth) {
          overflowWord = true;
        }
      }
    }
    wrapped.push(current);
    return { lines: wrapped, overflowWord };
  };

  let fontSize = baseFontSize;
  let lines: string[] = [];

  while (fontSize >= minFontSize) {
    ctx.font = `${fontWeight} ${fontSize}px ${fontFamily}`;
    const fullWidth = ctx.measureText(words.join(' ')).width;
    if (fullWidth <= maxWidth) {
      lines = [words.join(' ')];
      break;
    }
    if (maxLines <= 1) {
      fontSize -= 2;
      continue;
    }

    const { lines: wrapped, overflowWord } = wrapGreedy();
    if (wrapped.length <= maxLines && !overflowWord) {
      lines = wrapped;
      break;
    }
    fontSize -= 2;
  }

  if (lines.length === 0) {
    fontSize = Math.max(minFontSize, fontSize);
    ctx.font = `${fontWeight} ${fontSize}px ${fontFamily}`;
    const { lines: wrapped } = wrapGreedy();
    lines = wrapped.slice(0, Math.max(1, maxLines));
    // Clamp final line with ellipsis so text never overflows silently off-canvas
    const lastIdx = lines.length - 1;
    let last = lines[lastIdx] || '';
    if (wrapped.length > lines.length || ctx.measureText(last).width > maxWidth) {
      while (last.length > 1 && ctx.measureText(`${last}…`).width > maxWidth) {
        last = last.slice(0, -1).trimEnd();
      }
      lines[lastIdx] = `${last}…`;
    }
  }

  const lineHeight = Math.round(fontSize * lineHeightRatio);
  let maxMeasuredW = 0;
  for (const l of lines) {
    maxMeasuredW = Math.max(maxMeasuredW, ctx.measureText(l).width);
  }

  if (typeof (ctx as any).letterSpacing === 'string' && prevSpacing) {
    (ctx as any).letterSpacing = prevSpacing;
  }

  return {
    lines,
    fontSize,
    lineHeight,
    width: Math.min(maxWidth, maxMeasuredW),
    height: lines.length * lineHeight,
  };
}

function getLayerTransform(config: ThumbnailConfig, id: string): ThumbnailLayerTransform {
  return config.layerTransforms?.[id] || { offsetX: 0, offsetY: 0, scale: 1 };
}

function getSurahLigatureCode(surahNumber: number): string {
  return `surah${String(Math.max(1, Math.min(114, surahNumber))).padStart(3, '0')}`;
}

function stripAyahEndMarkers(text: string): string {
  return text.replace(/[\u06DD\u06DE۞۩۝٠-٩0-9()﴿﴾]+/g, ' ').replace(/\s+/g, ' ').trim();
}

function countArabicLetters(text: string): number {
  const letters = text.match(/[\u0621-\u064A]/g);
  return letters ? letters.length : 0;
}

/**
 * Picks a meaningful verse for Featured Ayah Quote (skipping ultra-short opening letters like الم
 * unless explicitly selected/overridden by user).
 */
function pickBestFeaturedAyah(
  ayahs: AyahSequenceData[] | undefined,
  requestedIndex: number
): { arabic: string; translation: string } | null {
  const positiveAyahs = (ayahs || []).filter((a) => !a.isInterstitial && a.ayah > 0);
  if (positiveAyahs.length === 0) return null;

  const startIdx = Math.max(0, Math.min(positiveAyahs.length - 1, requestedIndex));
  let chosen = positiveAyahs[startIdx];

  if (requestedIndex <= 0) {
    const firstArabic = stripAyahEndMarkers(
      (chosen.words || []).filter((w) => !w.isAyahEnd).map((w) => w.text).join(' ')
    );
    if (countArabicLetters(firstArabic) < 12) {
      const substantial = positiveAyahs.find((a) => {
        const txt = stripAyahEndMarkers(
          (a.words || []).filter((w) => !w.isAyahEnd).map((w) => w.text).join(' ')
        );
        return countArabicLetters(txt) >= 12;
      });
      if (substantial) chosen = substantial;
    }
  }

  const arabic = (chosen.words || [])
    .filter((w) => !w.isAyahEnd)
    .map((w) => w.text)
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
  const translation = (chosen.primaryTranslation || '').trim();
  if (!arabic) return null;
  return { arabic, translation };
}

// =============================================================================
// 3. PROCEDURAL STUDIO SCENES, LATTICE & FILM GRAIN
// =============================================================================

function getFilmGrainPatternCanvas(): HTMLCanvasElement {
  if (cachedGrainPattern) return cachedGrainPattern;
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const gctx = c.getContext('2d');
  if (gctx) {
    const img = gctx.createImageData(size, size);
    const rng = mulberry32(42191);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = Math.floor(rng() * 255);
      img.data[i] = v;
      img.data[i + 1] = v;
      img.data[i + 2] = v;
      img.data[i + 3] = 28;
    }
    gctx.putImageData(img, 0, 0);
  }
  cachedGrainPattern = c;
  return c;
}

function getGeometricLatticeTileCanvas(): HTMLCanvasElement {
  if (cachedLatticeTile) return cachedLatticeTile;
  const size = 140;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const lctx = c.getContext('2d');
  if (lctx) {
    lctx.strokeStyle = 'rgba(245, 200, 100, 0.72)';
    lctx.lineWidth = 1.1;
    const cx = size / 2;
    const cy = size / 2;
    const r = 42;
    lctx.strokeRect(cx - r, cy - r, r * 2, r * 2);
    lctx.save();
    lctx.translate(cx, cy);
    lctx.rotate(Math.PI / 4);
    lctx.strokeRect(-r, -r, r * 2, r * 2);
    lctx.restore();
    lctx.beginPath();
    lctx.arc(cx, cy, 13, 0, Math.PI * 2);
    lctx.stroke();
  }
  cachedLatticeTile = c;
  return c;
}

function drawBokehLayer(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  count: number,
  colors: string[],
  rng: () => number
) {
  ctx.save();
  for (let i = 0; i < count; i++) {
    const bx = rng() * w;
    const by = rng() * h * 0.92;
    const br = (0.018 + rng() * 0.065) * Math.min(w, h);
    const col = colors[Math.floor(rng() * colors.length)];
    const alpha = 0.03 + rng() * 0.11;
    const bGrad = ctx.createRadialGradient(bx, by, br * 0.15, bx, by, br);
    bGrad.addColorStop(0, colorWithAlpha(col, alpha));
    bGrad.addColorStop(0.75, colorWithAlpha(col, alpha * 0.45));
    bGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = bGrad;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function renderProceduralScene(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  sceneStyle: ThumbnailSceneStyle,
  config: ThumbnailConfig,
  themeColor: string
) {
  const isPortraitLayout = config.aspectRatio === '9:16';
  const portraitLeft = (config.reciterPortraitPosition || 'right') === 'left';
  const focalX =
    config.showReciterPortrait !== false && config.layoutMode === 'reciter-focus'
      ? isPortraitLayout
        ? w * 0.5
        : portraitLeft
        ? w * 0.28
        : w * 0.72
      : w * 0.5;
  const focalY = isPortraitLayout ? h * 0.34 : h * 0.44;

  // Base gradient centered across the canvas so 135°–165° angles never shoot off-canvas
  const angleRad = ((config.bgGradientAngle ?? 135) * Math.PI) / 180;
  const cxGrad = w * 0.5;
  const cyGrad = h * 0.5;
  const halfLen = (Math.abs(Math.cos(angleRad)) * w + Math.abs(Math.sin(angleRad)) * h) * 0.5;
  const dxGrad = Math.cos(angleRad) * halfLen;
  const dyGrad = Math.sin(angleRad) * halfLen;
  const baseGrad = ctx.createLinearGradient(cxGrad - dxGrad, cyGrad - dyGrad, cxGrad + dxGrad, cyGrad + dyGrad);
  baseGrad.addColorStop(0, config.bgGradientFrom || '#0b0907');
  baseGrad.addColorStop(1, config.bgGradientTo || '#1c150c');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, w, h);

  const rng = mulberry32(
    (sceneStyle.length * 997 + (config.preset?.length || 5) * 131 + (isPortraitLayout ? 71 : 17)) >>> 0
  );

  if (sceneStyle === 'mosque-bokeh') {
    const keyGrad = ctx.createRadialGradient(focalX, focalY * 0.85, 10, focalX, focalY * 0.85, Math.max(w, h) * 0.72);
    keyGrad.addColorStop(0, 'rgba(245, 158, 11, 0.24)');
    keyGrad.addColorStop(0.45, 'rgba(217, 119, 6, 0.08)');
    keyGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = keyGrad;
    ctx.fillRect(0, 0, w, h);
    drawBokehLayer(ctx, w, h, 24, ['#FDE68A', '#F59E0B', '#D97706'], rng);
  } else if (sceneStyle === 'mihrab-light') {
    const keyGrad = ctx.createRadialGradient(w * 0.25, h * 0.15, 20, w * 0.25, h * 0.15, Math.max(w, h) * 0.8);
    keyGrad.addColorStop(0, 'rgba(251, 191, 36, 0.22)');
    keyGrad.addColorStop(0.5, 'rgba(180, 83, 9, 0.07)');
    keyGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = keyGrad;
    ctx.fillRect(0, 0, w, h);

    // 3 diagonal light shafts
    ctx.save();
    for (let i = 0; i < 3; i++) {
      const startX = w * (0.08 + i * 0.26);
      const beamW = w * 0.16;
      const beamGrad = ctx.createLinearGradient(startX, 0, startX + w * 0.28, h);
      beamGrad.addColorStop(0, 'rgba(253, 230, 138, 0.09)');
      beamGrad.addColorStop(0.55, 'rgba(245, 158, 11, 0.035)');
      beamGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(startX, 0);
      ctx.lineTo(startX + beamW, 0);
      ctx.lineTo(startX + beamW + w * 0.34, h);
      ctx.lineTo(startX + w * 0.24, h);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    drawBokehLayer(ctx, w, h, 14, ['#FDE68A', '#F59E0B'], rng);
  } else if (sceneStyle === 'emerald-courtyard') {
    const keyGrad = ctx.createRadialGradient(focalX, focalY * 0.9, 12, focalX, focalY * 0.9, Math.max(w, h) * 0.72);
    keyGrad.addColorStop(0, 'rgba(16, 185, 129, 0.24)');
    keyGrad.addColorStop(0.5, 'rgba(5, 150, 105, 0.08)');
    keyGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = keyGrad;
    ctx.fillRect(0, 0, w, h);

    const horizonMist = ctx.createLinearGradient(0, h * 0.62, 0, h);
    horizonMist.addColorStop(0, 'rgba(16, 185, 129, 0)');
    horizonMist.addColorStop(1, 'rgba(6, 78, 59, 0.28)');
    ctx.fillStyle = horizonMist;
    ctx.fillRect(0, h * 0.62, w, h * 0.38);

    drawBokehLayer(ctx, w, h, 18, ['#6EE7B7', '#FDE68A', '#34D399'], rng);
  } else if (sceneStyle === 'starlit-horizon') {
    const nebula = ctx.createRadialGradient(w * 0.58, h * 0.36, 20, w * 0.58, h * 0.36, Math.max(w, h) * 0.68);
    nebula.addColorStop(0, 'rgba(56, 189, 248, 0.20)');
    nebula.addColorStop(0.5, 'rgba(30, 64, 175, 0.10)');
    nebula.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = nebula;
    ctx.fillRect(0, 0, w, h);

    // Horizon glow
    const horizon = ctx.createLinearGradient(0, h * 0.7, 0, h);
    horizon.addColorStop(0, 'rgba(56, 189, 248, 0)');
    horizon.addColorStop(1, 'rgba(56, 189, 248, 0.15)');
    ctx.fillStyle = horizon;
    ctx.fillRect(0, h * 0.7, w, h * 0.3);

    // Crisp starfield
    ctx.save();
    for (let i = 0; i < 110; i++) {
      const sx = rng() * w;
      const sy = rng() * h * 0.85;
      const sr = 0.6 + rng() * 1.6;
      const alpha = 0.2 + rng() * 0.72;
      ctx.fillStyle = `rgba(224, 242, 254, ${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  } else if (sceneStyle === 'obsidian-studio') {
    const spotGrad = ctx.createRadialGradient(focalX, h * 0.38, 12, focalX, h * 0.38, Math.max(w, h) * 0.65);
    spotGrad.addColorStop(0, `${themeColor}24`);
    spotGrad.addColorStop(0.55, `${themeColor}08`);
    spotGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = spotGrad;
    ctx.fillRect(0, 0, w, h);

    // Subtle architectural light wedge
    ctx.save();
    const wedge = ctx.createLinearGradient(0, 0, w * 0.7, h);
    wedge.addColorStop(0, 'rgba(255, 255, 255, 0.045)');
    wedge.addColorStop(0.5, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = wedge;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w * 0.55, 0);
    ctx.lineTo(w * 0.25, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  } else if (sceneStyle === 'emerald-waterfall') {
    // Deep teal-emerald canyon base + cascading waterfall light curtains + mist
    const canyon = ctx.createLinearGradient(0, 0, 0, h);
    canyon.addColorStop(0, '#042327');
    canyon.addColorStop(0.45, '#073b3e');
    canyon.addColorStop(0.78, '#052c31');
    canyon.addColorStop(1, '#021518');
    ctx.fillStyle = canyon;
    ctx.fillRect(0, 0, w, h);

    // Overhead forest canopy light
    const canopyLight = ctx.createRadialGradient(w * 0.5, h * 0.14, 20, w * 0.5, h * 0.14, Math.max(w, h) * 0.72);
    canopyLight.addColorStop(0, 'rgba(94, 234, 212, 0.24)');
    canopyLight.addColorStop(0.5, 'rgba(20, 184, 166, 0.08)');
    canopyLight.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = canopyLight;
    ctx.fillRect(0, 0, w, h);

    // Soft vertical waterfall curtains
    ctx.save();
    for (let i = 0; i < 6; i++) {
      const fx = w * (0.24 + i * 0.105 + (rng() - 0.5) * 0.03);
      const fw = w * (0.035 + rng() * 0.04);
      const fallGrad = ctx.createLinearGradient(fx, h * 0.08, fx, h * 0.76);
      fallGrad.addColorStop(0, 'rgba(204, 251, 241, 0.02)');
      fallGrad.addColorStop(0.3, `rgba(224, 247, 250, ${(0.08 + rng() * 0.08).toFixed(3)})`);
      fallGrad.addColorStop(0.85, 'rgba(153, 246, 228, 0.14)');
      fallGrad.addColorStop(1, 'rgba(20, 184, 166, 0)');
      ctx.fillStyle = fallGrad;
      ctx.fillRect(fx - fw / 2, h * 0.08, fw, h * 0.68);
    }
    ctx.restore();

    // Central waterfall pool mist
    const mist = ctx.createRadialGradient(w * 0.5, h * 0.72, 20, w * 0.5, h * 0.72, Math.max(w, h) * 0.48);
    mist.addColorStop(0, 'rgba(204, 251, 241, 0.22)');
    mist.addColorStop(0.5, 'rgba(45, 212, 191, 0.08)');
    mist.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = mist;
    ctx.fillRect(0, 0, w, h);
    drawBokehLayer(ctx, w, h, 16, ['#99F6E4', '#2DD4BF', '#A7F3D0'], rng);
  } else if (sceneStyle === 'aurora-mesh') {
    // Modern dark web Aurora Mesh — multi-node luminous radial orbs
    const orbs: Array<{ x: number; y: number; r: number; c: string; a: number }> = [
      { x: w * 0.22, y: h * 0.24, r: Math.max(w, h) * 0.52, c: themeColor, a: 0.28 },
      { x: w * 0.78, y: h * 0.28, r: Math.max(w, h) * 0.48, c: '#38BDF8', a: 0.22 },
      { x: w * 0.52, y: h * 0.80, r: Math.max(w, h) * 0.54, c: '#8B5CF6', a: 0.22 },
      { x: w * 0.50, y: h * 0.42, r: Math.max(w, h) * 0.34, c: '#FDE68A', a: 0.10 },
    ];
    for (const orb of orbs) {
      const g = ctx.createRadialGradient(orb.x, orb.y, 10, orb.x, orb.y, orb.r);
      g.addColorStop(0, colorWithAlpha(orb.c, orb.a));
      g.addColorStop(0.5, colorWithAlpha(orb.c, orb.a * 0.4));
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }
    drawBokehLayer(ctx, w, h, 12, [themeColor, '#E2E8F0', '#38BDF8'], rng);
  } else if (sceneStyle === 'mushaf-parchment') {
    const lamp = ctx.createRadialGradient(w * 0.5, h * 0.36, 20, w * 0.5, h * 0.36, Math.max(w, h) * 0.68);
    lamp.addColorStop(0, 'rgba(245, 158, 11, 0.22)');
    lamp.addColorStop(0.5, 'rgba(180, 83, 9, 0.08)');
    lamp.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = lamp;
    ctx.fillRect(0, 0, w, h);

    // Subtle 12-point Islamic Shamsa medallion watermark behind centerpiece
    ctx.save();
    ctx.translate(w * 0.5, h * 0.44);
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.07)';
    ctx.lineWidth = 1.4;
    const shamsaR = Math.min(w, h) * 0.38;
    for (let k = 0; k < 3; k++) {
      ctx.save();
      ctx.rotate((k * Math.PI) / 6);
      ctx.strokeRect(-shamsaR * 0.7, -shamsaR * 0.7, shamsaR * 1.4, shamsaR * 1.4);
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(0, 0, shamsaR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

// =============================================================================
// 4. DECORATIVE OVERLAYS (GOLD BORDERS, CORNERS & LIGHTS)
// =============================================================================

function drawMushafBorderOverlay(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  style: MushafThumbnailBorder,
  themeColor: string
) {
  if (style === 'none') return;
  const pad = w > h ? 22 : 26;
  ctx.save();
  ctx.strokeStyle = createVerticalLiquidGold(ctx, pad, h - pad);
  ctx.globalAlpha = style === 'double-mushaf' ? 0.72 : 0.42;
  ctx.lineWidth = style === 'double-mushaf' ? 2.0 : 1.3;
  roundRect(ctx, pad, pad, w - pad * 2, h - pad * 2, 10);
  ctx.stroke();

  if (style === 'double-mushaf') {
    ctx.globalAlpha = 0.34;
    ctx.lineWidth = 1.0;
    roundRect(ctx, pad + 8, pad + 8, w - (pad + 8) * 2, h - (pad + 8) * 2, 7);
    ctx.stroke();

    // Subtle corner diamonds
    ctx.globalAlpha = 0.75;
    ctx.fillStyle = themeColor;
    const dPad = pad + 8;
    const corners: Array<[number, number]> = [
      [dPad, dPad],
      [w - dPad, dPad],
      [dPad, h - dPad],
      [w - dPad, h - dPad],
    ];
    for (const [cx, cy] of corners) {
      ctx.beginPath();
      ctx.moveTo(cx, cy - 5);
      ctx.lineTo(cx + 5, cy);
      ctx.lineTo(cx, cy + 5);
      ctx.lineTo(cx - 5, cy);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawIslamicArchFrameOverlay(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  themeColor: string
) {
  const padX = w > h ? 30 : 28;
  const padTop = w > h ? 22 : 28;
  const padBot = w > h ? 24 : 28;
  const ax = padX;
  const ay = padTop;
  const aw = w - padX * 2;
  const ah = h - padTop - padBot;

  ctx.save();
  ctx.strokeStyle = createVerticalLiquidGold(ctx, ay, ay + ah);
  ctx.globalAlpha = 0.62;
  ctx.lineWidth = 2.2;
  drawArchClipPath(ctx, ax, ay, aw, ah);
  ctx.stroke();

  ctx.globalAlpha = 0.3;
  ctx.lineWidth = 1.1;
  drawArchClipPath(ctx, ax + 9, ay + 9, aw - 18, ah - 18);
  ctx.stroke();

  // Peak diamond finial at arch apex
  ctx.globalAlpha = 0.85;
  ctx.fillStyle = themeColor;
  const cx = w / 2;
  ctx.beginPath();
  ctx.moveTo(cx, ay - 5);
  ctx.lineTo(cx + 6, ay + 2);
  ctx.lineTo(cx, ay + 9);
  ctx.lineTo(cx - 6, ay + 2);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawArabesqueCorner(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string,
  corner: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'
) {
  ctx.save();
  ctx.translate(x, y);
  if (corner === 'top-right') ctx.scale(-1, 1);
  if (corner === 'bottom-left') ctx.scale(1, -1);
  if (corner === 'bottom-right') ctx.scale(-1, -1);

  ctx.strokeStyle = color;
  ctx.lineWidth = 1.8;
  ctx.globalAlpha = 0.55;
  ctx.beginPath();
  ctx.moveTo(0, size);
  ctx.lineTo(0, 4);
  ctx.quadraticCurveTo(0, 0, 4, 0);
  ctx.lineTo(size, 0);
  ctx.stroke();

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(8, 8, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawGoldenSparks(ctx: CanvasRenderingContext2D, w: number, h: number, color: string) {
  const rng = mulberry32(90125);
  ctx.save();
  for (let i = 0; i < 36; i++) {
    const sx = rng() * w;
    const sy = rng() * h;
    const sr = 1 + rng() * 2.4;
    ctx.globalAlpha = 0.16 + rng() * 0.48;
    ctx.fillStyle = i % 2 === 0 ? '#FEF3C7' : color;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawSunRays(ctx: CanvasRenderingContext2D, w: number, h: number, color: string) {
  ctx.save();
  const grad = ctx.createRadialGradient(w * 0.5, 0, 10, w * 0.5, 0, Math.max(w, h) * 0.85);
  grad.addColorStop(0, `${color}28`);
  grad.addColorStop(0.5, `${color}0a`);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

// =============================================================================
// 5. CINEMA-GRADE RECITER PORTRAIT COMPOSITOR
// =============================================================================

function applyPortraitLightingAndWarmth(
  ctx: CanvasRenderingContext2D,
  pImg: HTMLImageElement,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  config: ThumbnailConfig
) {
  const exp = config.reciterPortraitExposure ?? 1.0;
  const con = config.reciterPortraitContrast ?? 1.0;
  const sat = config.reciterPortraitSaturation ?? 1.0;
  const warmth = config.reciterPortraitWarmth ?? 0;

  // Tame harsh bright studio backgrounds while keeping facial contrast rich
  const adjBright = Number((0.88 * exp).toFixed(3));
  const adjContrast = Number((1.09 * con).toFixed(3));
  const adjSat = Number((0.95 * sat).toFixed(3));

  ctx.save();
  ctx.filter = `brightness(${adjBright}) contrast(${adjContrast}) saturate(${adjSat})`;
  if (config.reciterPortraitFlip) {
    ctx.translate(dx + dw / 2, dy + dh / 2);
    ctx.scale(-1, 1);
    ctx.translate(-(dx + dw / 2), -(dy + dh / 2));
  }
  ctx.drawImage(pImg, sx, sy, sw, sh, dx, dy, dw, dh);
  ctx.restore();

  // Warmth / Cool studio glaze (supports both -1..1 and -30..30)
  const normWarmth = Math.abs(warmth) > 1 ? Math.max(-1, Math.min(1, warmth / 30)) : warmth;
  if (Math.abs(normWarmth) > 0.02) {
    ctx.save();
    ctx.globalCompositeOperation = 'source-atop';
    const alpha = Math.min(0.24, Math.abs(normWarmth) * 0.24);
    ctx.fillStyle =
      normWarmth > 0 ? `rgba(255, 178, 72, ${alpha})` : `rgba(96, 165, 250, ${alpha})`;
    ctx.fillRect(dx, dy, dw, dh);
    ctx.restore();
  }
}

/**
 * Computes face-safe cover crop coordinates with headroom protection (srcY biased at 14%).
 */
function computeFaceSafeCoverCrop(
  imgW: number,
  imgH: number,
  destW: number,
  destH: number
): { sx: number; sy: number; sw: number; sh: number } {
  const imgAspect = imgW / Math.max(1, imgH);
  const destAspect = destW / Math.max(1, destH);
  if (imgAspect > destAspect) {
    const sw = imgH * destAspect;
    return { sx: (imgW - sw) * 0.5, sy: 0, sw, sh: imgH };
  }
  const sh = imgW / destAspect;
  return { sx: 0, sy: (imgH - sh) * 0.14, sw: imgW, sh };
}

function drawArchClipPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  const springY = y + h * 0.40;
  const cx = x + w / 2;
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x, springY);
  ctx.bezierCurveTo(x, y + h * 0.14, cx - w * 0.16, y + h * 0.03, cx, y);
  ctx.bezierCurveTo(cx + w * 0.16, y + h * 0.03, x + w, y + h * 0.14, x + w, springY);
  ctx.lineTo(x + w, y + h);
  ctx.closePath();
}

function resolveThumbnailPortraitUrl(
  config: ThumbnailConfig,
  reciterInfo: ReciterInfo | undefined
): string | undefined {
  if (config.reciterPortraitSource === 'custom' && config.reciterPortraitCustomUrl) {
    return config.reciterPortraitCustomUrl;
  }
  if (config.reciterPortraitSource === 'local_img' && config.reciterPortraitCustomUrl) {
    return config.reciterPortraitCustomUrl;
  }
  if (config.reciterPortraitSource === 'captured-frame' && config.bgCapturedDataUrl) {
    return config.bgCapturedDataUrl;
  }
  if (reciterInfo?.local_img) {
    return reciterInfo.local_img;
  }
  if (reciterInfo?.img) {
    return reciterInfo.img;
  }
  return undefined;
}

async function renderReciterPortraitLayer(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  config: ThumbnailConfig,
  reciterInfo: ReciterInfo | undefined,
  themeColor: string,
  boundsOut: CanvasLayerBounds[],
  warningsOut?: string[]
) {
  if (config.showReciterPortrait === false || config.layerTransforms?.['reciter-portrait']?.hidden) return;

  const portraitUrl = resolveThumbnailPortraitUrl(config, reciterInfo);
  if (!portraitUrl) return;

  let pImg: HTMLImageElement;
  try {
    pImg = await loadCachedImage(portraitUrl);
  } catch {
    warningsOut?.push('Could not load reciter portrait image.');
    return;
  }
  if (!pImg.naturalWidth || !pImg.naturalHeight) return;

  const isPortraitLayout = config.aspectRatio === '9:16';
  const isRight = (config.reciterPortraitPosition || 'right') === 'right';
  const frameStyle = config.reciterPortraitFrameStyle || 'feathered-bleed';
  const portraitT = getLayerTransform(config, 'reciter-portrait');
  const rimColor = config.reciterPortraitRimColor || themeColor;
  const scaleMod = (config.reciterPortraitScale ?? 1.08) * portraitT.scale;
  const offX = (config.reciterPortraitOffsetX || 0) + portraitT.offsetX;
  const offY = (config.reciterPortraitOffsetY || 0) + portraitT.offsetY;

  if (frameStyle === 'feathered-bleed') {
    // Full-bleed edge-anchored portrait box (flush to right/left/top edge — zero gap!)
    const boxW = isPortraitLayout ? w : Math.round(w * 0.61);
    const boxH = isPortraitLayout ? Math.round(h * 0.58) : h;
    const boxX = isPortraitLayout ? 0 : isRight ? w - boxW : 0;
    const boxY = 0;

    // Backlight rim halo behind portrait focal point
    if (config.reciterPortraitGlow !== false) {
      const haloX = isPortraitLayout ? w * 0.5 : isRight ? w * 0.74 : w * 0.26;
      const haloY = isPortraitLayout ? h * 0.28 : h * 0.44;
      const haloR = Math.max(boxW, boxH) * 0.62;
      const halo = ctx.createRadialGradient(haloX, haloY, 16, haloX, haloY, haloR);
      halo.addColorStop(0, `${rimColor}42`);
      halo.addColorStop(0.55, `${rimColor}14`);
      halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.save();
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }

    const matrix = ctx.getTransform();
    const resScale = Math.max(1, Math.min(3, Math.hypot(matrix.a, matrix.b)));
    const offCanvas = document.createElement('canvas');
    offCanvas.width = Math.max(1, Math.round(boxW * resScale));
    offCanvas.height = Math.max(1, Math.round(boxH * resScale));
    const offCtx = offCanvas.getContext('2d');
    if (!offCtx) return;
    offCtx.setTransform(resScale, 0, 0, resScale, 0, 0);

    // Apply user scale + offset cleanly inside the full-bleed stage
    const drawW = boxW * Math.max(1.0, scaleMod * 0.96);
    const drawH = boxH * Math.max(1.0, scaleMod * 0.96);
    const baseDx = isPortraitLayout
      ? (boxW - drawW) * 0.5
      : isRight
      ? boxW - drawW
      : 0;
    const baseDy = (boxH - drawH) * 0.25;
    const crop = computeFaceSafeCoverCrop(pImg.naturalWidth, pImg.naturalHeight, drawW, drawH);

    applyPortraitLightingAndWarmth(
      offCtx,
      pImg,
      crop.sx,
      crop.sy,
      crop.sw,
      crop.sh,
      baseDx + offX,
      baseDy + offY,
      drawW,
      drawH,
      config
    );

    // Subtle dark edge burn to blend bright robes naturally into studio backdrop
    offCtx.save();
    offCtx.globalCompositeOperation = 'source-atop';
    const burnX = boxW * (isPortraitLayout ? 0.5 : isRight ? 0.56 : 0.44);
    const burnY = boxH * 0.42;
    const burnGrad = offCtx.createRadialGradient(burnX, burnY, Math.min(boxW, boxH) * 0.28, burnX, burnY, Math.max(boxW, boxH) * 0.78);
    burnGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
    burnGrad.addColorStop(0.75, 'rgba(0, 0, 0, 0.22)');
    burnGrad.addColorStop(1, 'rgba(0, 0, 0, 0.56)');
    offCtx.fillStyle = burnGrad;
    offCtx.fillRect(0, 0, boxW, boxH);
    offCtx.restore();

    // Smooth S-curve directional + bottom alpha dissolve
    offCtx.save();
    offCtx.globalCompositeOperation = 'destination-in';
    const featherW = Math.min(0.65, Math.max(0.20, config.reciterPortraitFeatherWidth ?? 0.42));

    if (!isPortraitLayout) {
      const hGrad = offCtx.createLinearGradient(0, 0, boxW, 0);
      if (isRight) {
        hGrad.addColorStop(0.0, 'rgba(0,0,0,0)');
        hGrad.addColorStop(featherW * 0.28, 'rgba(0,0,0,0.16)');
        hGrad.addColorStop(featherW * 0.62, 'rgba(0,0,0,0.68)');
        hGrad.addColorStop(featherW, 'rgba(0,0,0,1)');
        hGrad.addColorStop(1.0, 'rgba(0,0,0,1)');
      } else {
        hGrad.addColorStop(0.0, 'rgba(0,0,0,1)');
        hGrad.addColorStop(1.0 - featherW, 'rgba(0,0,0,1)');
        hGrad.addColorStop(1.0 - featherW * 0.62, 'rgba(0,0,0,0.68)');
        hGrad.addColorStop(1.0 - featherW * 0.28, 'rgba(0,0,0,0.16)');
        hGrad.addColorStop(1.0, 'rgba(0,0,0,0)');
      }
      offCtx.fillStyle = hGrad;
      offCtx.fillRect(0, 0, boxW, boxH);
    }

    if (config.reciterPortraitBottomFade !== false) {
      const vGrad = offCtx.createLinearGradient(0, 0, 0, boxH);
      vGrad.addColorStop(0.0, 'rgba(0,0,0,0.92)');
      vGrad.addColorStop(isPortraitLayout ? 0.58 : 0.72, 'rgba(0,0,0,1)');
      vGrad.addColorStop(isPortraitLayout ? 0.86 : 0.90, 'rgba(0,0,0,0.45)');
      vGrad.addColorStop(1.0, 'rgba(0,0,0,0)');
      offCtx.fillStyle = vGrad;
      offCtx.fillRect(0, 0, boxW, boxH);
    }
    offCtx.restore();

    ctx.drawImage(offCanvas, boxX, boxY, boxW, boxH);

    boundsOut.push({
      id: 'reciter-portrait',
      label: 'Reciter Portrait',
      kind: 'builtin',
      x: isPortraitLayout ? 0 : isRight ? w * 0.45 : 0,
      y: 0,
      width: isPortraitLayout ? w : w * 0.55,
      height: boxH,
      locked: portraitT.locked,
    });
    return;
  }

  // Framed Portraits: circular-medallion / islamic-arch / card-glow
  const centerX = (isPortraitLayout ? w * 0.5 : isRight ? w * 0.73 : w * 0.27) + offX;
  const centerY = (isPortraitLayout ? h * 0.28 : h * 0.5) + offY;
  const baseRadius = (isPortraitLayout ? w * 0.30 : h * 0.34) * scaleMod;

  if (config.reciterPortraitGlow !== false) {
    const aura = ctx.createRadialGradient(centerX, centerY, baseRadius * 0.4, centerX, centerY, baseRadius * 1.45);
    aura.addColorStop(0, `${rimColor}48`);
    aura.addColorStop(0.6, `${rimColor}14`);
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save();
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(centerX, centerY, baseRadius * 1.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.save();
  if (config.reciterPortraitShadow !== false) {
    ctx.shadowColor = 'rgba(0,0,0,0.85)';
    ctx.shadowBlur = 30;
    ctx.shadowOffsetY = 10;
  }

  const fW = baseRadius * 1.9;
  const fH = frameStyle === 'islamic-arch' ? baseRadius * 2.3 : baseRadius * 2.0;
  const fx = centerX - fW / 2;
  const fy = centerY - fH / 2;

  if (frameStyle === 'circular-medallion') {
    ctx.beginPath();
    ctx.arc(centerX, centerY, baseRadius, 0, Math.PI * 2);
  } else if (frameStyle === 'islamic-arch') {
    drawArchClipPath(ctx, fx, fy, fW, fH);
  } else {
    roundRect(ctx, fx, fy, fW, fH, 26);
  }
  ctx.fillStyle = '#090d16';
  ctx.fill();
  ctx.clip();
  ctx.shadowBlur = 0;

  const drawX = frameStyle === 'circular-medallion' ? centerX - baseRadius : fx;
  const drawY = frameStyle === 'circular-medallion' ? centerY - baseRadius : fy;
  const drawW = frameStyle === 'circular-medallion' ? baseRadius * 2 : fW;
  const drawH = frameStyle === 'circular-medallion' ? baseRadius * 2 : fH;
  const crop = computeFaceSafeCoverCrop(pImg.naturalWidth, pImg.naturalHeight, drawW, drawH);

  applyPortraitLightingAndWarmth(
    ctx,
    pImg,
    crop.sx,
    crop.sy,
    crop.sw,
    crop.sh,
    drawX,
    drawY,
    drawW,
    drawH,
    config
  );

  // Inner edge studio vignette so bright studio clothes blend smoothly inside the frame
  const innerVig = ctx.createRadialGradient(
    centerX,
    centerY,
    Math.min(drawW, drawH) * 0.25,
    centerX,
    centerY,
    Math.max(drawW, drawH) * 0.56
  );
  innerVig.addColorStop(0, 'rgba(0,0,0,0)');
  innerVig.addColorStop(0.75, 'rgba(0,0,0,0.22)');
  innerVig.addColorStop(1, 'rgba(0,0,0,0.58)');
  ctx.fillStyle = innerVig;
  ctx.fillRect(drawX, drawY, drawW, drawH);
  ctx.restore();

  // Metallic frame rim
  ctx.save();
  ctx.strokeStyle = createVerticalLiquidGold(ctx, drawY, drawY + drawH);
  ctx.lineWidth = 4;
  if (frameStyle === 'circular-medallion') {
    ctx.beginPath();
    ctx.arc(centerX, centerY, baseRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = `${rimColor}66`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(centerX, centerY, baseRadius + 7, 0, Math.PI * 2);
    ctx.stroke();
  } else if (frameStyle === 'islamic-arch') {
    drawArchClipPath(ctx, fx, fy, fW, fH);
    ctx.stroke();
  } else {
    roundRect(ctx, fx, fy, fW, fH, 26);
    ctx.stroke();
  }
  ctx.restore();

  boundsOut.push({
    id: 'reciter-portrait',
    label: 'Reciter Portrait',
    kind: 'builtin',
    x: drawX,
    y: drawY,
    width: drawW,
    height: drawH,
    locked: portraitT.locked,
  });
}

// =============================================================================
// 6. COLLISION-FREE BADGE, QUOTE, LOGO & SVG RENDERERS
// =============================================================================

type TextAlign3 = 'left' | 'center' | 'right';

function resolveStackAlign(config: ThumbnailConfig, defaultAlign: TextAlign3): TextAlign3 {
  const pref = config.titleTextAlign;
  if (pref === 'left' || pref === 'center' || pref === 'right') return pref;
  return defaultAlign;
}

function getAlignedAnchorX(zoneLeft: number, zoneWidth: number, align: TextAlign3): number {
  if (align === 'center') return zoneLeft + zoneWidth / 2;
  if (align === 'right') return zoneLeft + zoneWidth;
  return zoneLeft;
}

function getAlignedBoundsX(anchorX: number, itemWidth: number, align: TextAlign3): number {
  if (align === 'center') return anchorX - itemWidth / 2;
  if (align === 'right') return anchorX - itemWidth;
  return anchorX;
}

function getAlignedVerticalY(
  stageTop: number,
  stageHeight: number,
  contentHeight: number,
  verticalAlign: ThumbnailConfig['titleVerticalAlign'] = 'center'
): number {
  const slack = Math.max(0, stageHeight - contentHeight);
  if (verticalAlign === 'top') return stageTop;
  if (verticalAlign === 'bottom') return stageTop + slack;
  return stageTop + slack / 2;
}

function drawDirectionalRule(
  ctx: CanvasRenderingContext2D,
  anchorX: number,
  y: number,
  barW: number,
  align: TextAlign3,
  themeColor: string
): void {
  if (align === 'center') {
    drawGoldDivider(ctx, anchorX, y + 2, Math.max(barW * 1.4, 120), themeColor);
    return;
  }
  const barX = align === 'right' ? anchorX - barW : anchorX;
  ctx.save();
  const grad =
    align === 'right'
      ? ctx.createLinearGradient(anchorX, 0, barX, 0)
      : ctx.createLinearGradient(barX, 0, barX + barW, 0);
  grad.addColorStop(0, '#FEF3C7');
  grad.addColorStop(0.5, themeColor);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  roundRect(ctx, barX, y, barW, 3, 1.5);
  ctx.fill();
  ctx.restore();
}

function drawEyebrowBadge(
  ctx: CanvasRenderingContext2D,
  text: string,
  anchorX: number,
  y: number,
  align: TextAlign3,
  fontSize: number,
  fontFamily: string,
  accentColor: string,
  badgeId?: string,
  config?: ThumbnailConfig
): { x: number; y: number; width: number; height: number } {
  // Clean leading emojis using Unicode flag so surrogate pairs & variation selectors never tear
  const cleanText = text.replace(/^[\s●🌙🕌⭐🤲📿🎙🎧💎\uFE0F]+/u, '').trim() || text.trim();
  ctx.save();
  ctx.font = `700 ${fontSize}px ${fontFamily}`;
  const textW = ctx.measureText(cleanText).width;
  const iconSpace = 18;
  const padX = 14;
  const pillW = textW + padX * 2 + iconSpace;
  const pillH = Math.round(fontSize * 1.95);
  const px = align === 'center' ? anchorX - pillW / 2 : align === 'right' ? anchorX - pillW : anchorX;

  if (config && config.glassStyle && config.glassStyle !== 'none') {
    drawGlassPanel(
      ctx,
      { kind: 'rect', x: px, y, width: pillW, height: pillH, radius: pillH / 2 },
      resolveGlassOptions(config, accentColor, {
        blur: Math.min(20, config.glassBlur ?? 18),
        dropShadow: true,
      })
    );
  } else {
    roundRect(ctx, px, y, pillW, pillH, pillH / 2);
    ctx.fillStyle = 'rgba(10, 14, 22, 0.82)';
    ctx.fill();
    ctx.strokeStyle = `${accentColor}88`;
    ctx.lineWidth = 1.3;
    ctx.stroke();
  }

  const iconX = px + padX + 5;
  const iconY = y + pillH / 2;
  if (badgeId === 'taraweeh' || badgeId === 'tahajjud-qiyam' || badgeId === 'peaceful-sleep') {
    drawVectorCrescentIcon(ctx, iconX, iconY, 5.5, accentColor);
  } else {
    ctx.fillStyle = accentColor;
    ctx.beginPath();
    ctx.arc(iconX, iconY, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(cleanText, px + padX + iconSpace, iconY + 0.5);
  ctx.restore();

  return { x: px, y, width: pillW, height: pillH };
}

function drawReciterCreditLine(
  ctx: CanvasRenderingContext2D,
  nameText: string,
  x: number,
  centerY: number,
  align: TextAlign3,
  fontSize: number,
  fontFamily: string,
  color: string,
  accentColor: string,
  showMic: boolean,
  maxWidth?: number
) {
  ctx.save();
  let fittedFontSize = fontSize;
  ctx.font = `600 ${fittedFontSize}px ${fontFamily}`;
  let micGap = showMic ? fittedFontSize * 1.15 : 0;
  let textW = ctx.measureText(nameText).width;
  if (maxWidth && maxWidth > 40 && textW + micGap > maxWidth) {
    const minSize = Math.max(12, Math.round(fontSize * 0.56));
    while (fittedFontSize > minSize && textW + micGap > maxWidth) {
      fittedFontSize -= 1;
      ctx.font = `600 ${fittedFontSize}px ${fontFamily}`;
      micGap = showMic ? fittedFontSize * 1.15 : 0;
      textW = ctx.measureText(nameText).width;
    }
  }
  const totalW = Math.min(textW + micGap, maxWidth ?? Infinity);
  const startX = align === 'center' ? x - totalW / 2 : align === 'right' ? x - totalW : x;
  const availableTextW = maxWidth ? Math.max(30, maxWidth - micGap) : undefined;

  ctx.shadowColor = 'rgba(0,0,0,0.9)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 2;

  if (showMic) {
    drawVectorMicIcon(ctx, startX + fittedFontSize * 0.38, centerY, fittedFontSize * 0.82, accentColor);
  }
  ctx.fillStyle = color;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  if (availableTextW !== undefined) {
    ctx.fillText(nameText, startX + micGap, centerY, availableTextW);
  } else {
    ctx.fillText(nameText, startX + micGap, centerY);
  }
  ctx.restore();
}

function drawHookBannerCard(
  ctx: CanvasRenderingContext2D,
  config: ThumbnailConfig,
  x: number,
  y: number,
  maxWidth: number,
  align: TextAlign3,
  fontFamily: string,
  themeColor: string,
  scale: number = 1
): { x: number; y: number; width: number; height: number } {
  const titleText = (config.hookTitleText || '').trim();
  const subText = (config.hookTitleSubtitle || '').trim();
  const baseFs = Math.round((config.hookTitleFontSize || 24) * scale);
  const bgStyle = config.hookTitleBgStyle || 'glass-card';
  const accentColor = config.hookTitleColor || '#FDE68A';

  ctx.save();
  let fittedFs = baseFs;
  ctx.font = `700 ${fittedFs}px ${fontFamily}`;
  const padX = bgStyle === 'none' ? 4 : 20;
  while (fittedFs > 13 && titleText && ctx.measureText(titleText).width + padX * 2 > maxWidth) {
    fittedFs -= 1;
    ctx.font = `700 ${fittedFs}px ${fontFamily}`;
  }
  const titleW = titleText ? ctx.measureText(titleText).width : 0;
  const subFs = Math.max(12, Math.round(fittedFs * 0.62));
  ctx.font = `500 ${subFs}px 'Inter', ${fontFamily}`;
  const subW = subText ? ctx.measureText(subText).width : 0;

  const cardW = Math.min(maxWidth, Math.max(titleW, subW) + padX * 2);
  const cardH = (titleText ? fittedFs * 1.35 : 0) + (subText ? subFs * 1.45 + 2 : 0) + (bgStyle === 'none' ? 6 : 16);
  const bx = align === 'center' ? x - cardW / 2 : align === 'right' ? x - cardW : x;

  if (bgStyle === 'glass-card' && config.glassStyle !== 'none') {
    drawGlassPanel(
      ctx,
      { kind: 'rect', x: bx, y, width: cardW, height: cardH, radius: Math.min(18, config.glassCornerRadius ?? 14) },
      resolveGlassOptions(config, themeColor, { dropShadow: true })
    );
  } else if (bgStyle !== 'none') {
    roundRect(ctx, bx, y, cardW, cardH, 12);
    if (bgStyle === 'gradient-pill') {
      const g = ctx.createLinearGradient(bx, y, bx + cardW, y + cardH);
      g.addColorStop(0, `${themeColor}38`);
      g.addColorStop(1, 'rgba(10, 14, 22, 0.86)');
      ctx.fillStyle = g;
    } else if (bgStyle === 'glow-outline') {
      ctx.fillStyle = 'rgba(8, 12, 22, 0.72)';
    } else if (bgStyle === 'minimal-line') {
      ctx.fillStyle = 'rgba(10, 14, 22, 0.45)';
    } else {
      ctx.fillStyle = config.hookTitleBgColor || 'rgba(12, 16, 26, 0.84)';
    }
    ctx.fill();
    ctx.strokeStyle = bgStyle === 'glow-outline' ? accentColor : `${themeColor}66`;
    ctx.lineWidth = bgStyle === 'glow-outline' ? 1.8 : 1.2;
    ctx.stroke();
  }

  const textX =
    align === 'center' ? bx + cardW / 2 : align === 'right' ? bx + cardW - padX : bx + padX;
  let ty = y + (bgStyle === 'none' ? 2 : 9);

  if (config.hookTitleGlow !== false) {
    ctx.shadowColor = `${accentColor}77`;
    ctx.shadowBlur = 12;
  } else {
    ctx.shadowColor = 'rgba(0,0,0,0.85)';
    ctx.shadowBlur = 8;
  }
  ctx.shadowOffsetY = 2;

  if (titleText) {
    if (isRtlScriptText(titleText)) ctx.direction = 'rtl';
    ctx.font = `700 ${fittedFs}px ${fontFamily}`;
    ctx.fillStyle = accentColor;
    ctx.textAlign = align;
    ctx.textBaseline = 'top';
    ctx.fillText(titleText, textX, ty, cardW - padX * 2);
    ctx.direction = 'ltr';
    ty += fittedFs * 1.35 + 2;
  }

  if (subText) {
    if (isRtlScriptText(subText)) ctx.direction = 'rtl';
    ctx.shadowBlur = 6;
    ctx.font = `500 ${subFs}px 'Inter', ${fontFamily}`;
    ctx.fillStyle = 'rgba(226, 232, 240, 0.90)';
    ctx.textAlign = align;
    ctx.textBaseline = 'top';
    ctx.fillText(subText, textX, ty, cardW - padX * 2);
    ctx.direction = 'ltr';
  }
  ctx.restore();

  return { x: bx, y, width: cardW, height: cardH };
}

function measureAndDrawColumnAyahQuote(
  ctx: CanvasRenderingContext2D,
  arabicText: string,
  translationText: string,
  x: number,
  y: number,
  maxWidth: number,
  align: TextAlign3,
  config: ThumbnailConfig,
  themeColor: string
): { x: number; y: number; width: number; height: number } {
  const arFont = `'${config.ayahQuoteFontFamily || 'Amiri'}', 'KFGQPC Uthmanic Script HAFS', serif`;
  const portraitScale = maxWidth > 700 ? 1.24 : 1.0;
  const baseSize = Math.min(34, Math.max(20, Math.round((config.ayahQuoteFontSize || 24) * portraitScale)));
  const arLayout = layoutAutoFitText(
    ctx,
    `﴿ ${arabicText} ﴾`,
    baseSize,
    700,
    arFont,
    maxWidth - 28,
    2,
    16
  );
  const trLayout =
    translationText && config.ayahQuoteShowTranslation !== false
      ? layoutAutoFitText(
          ctx,
          `“${translationText}”`,
          Math.round(baseSize * 0.56),
          500,
          `'Hind Siliguri', 'Inter', sans-serif`,
          maxWidth - 28,
          2,
          12
        )
      : null;

  const contentW = Math.max(arLayout.width, trLayout?.width || 0);
  const boxW = Math.min(maxWidth, Math.max(260, contentW + 34));
  const boxH = arLayout.height + (trLayout ? trLayout.height + 6 : 0) + 22;
  const bx = align === 'center' ? x - boxW / 2 : align === 'right' ? x - boxW : x;

  ctx.save();
  const quoteStyle = config.ayahQuoteStyle || 'glass-plaque';
  if (quoteStyle === 'clean-divider') {
    drawGoldDivider(ctx, bx + boxW / 2, y + 2, Math.min(boxW * 0.72, 220), themeColor);
    drawGoldDivider(ctx, bx + boxW / 2, y + boxH - 2, Math.min(boxW * 0.72, 220), themeColor);
  } else {
    const useGlass = config.glassStyle && config.glassStyle !== 'none';
    if (useGlass) {
      drawGlassPanel(
        ctx,
        { kind: 'rect', x: bx, y, width: boxW, height: boxH, radius: Math.min(18, config.glassCornerRadius ?? 14) },
        resolveGlassOptions(config, themeColor, {
          style: quoteStyle === 'mushaf-ribbon' ? 'deep-glass' : config.glassStyle,
          accentStripe: align !== 'center' || isRtlScriptText(arLayout.lines[0] || ''),
          accentStripeSide: align === 'right' || isRtlScriptText(arLayout.lines[0] || '') ? 'right' : 'left',
          dropShadow: true,
        })
      );
    } else {
      roundRect(ctx, bx, y, boxW, boxH, 10);
      ctx.fillStyle = 'rgba(10, 14, 22, 0.78)';
      ctx.fill();
      ctx.strokeStyle = `${themeColor}55`;
      ctx.lineWidth = 1.2;
      ctx.stroke();

      if (align === 'left' || align === 'right') {
        ctx.fillStyle = themeColor;
        roundRect(ctx, align === 'right' ? bx + boxW - 3.5 : bx, y + 6, 3.5, boxH - 12, 2);
        ctx.fill();
      }
    }
  }

  const textAnchorX =
    align === 'center' ? bx + boxW / 2 : align === 'right' ? bx + boxW - 18 : bx + 18;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.font = `700 ${arLayout.fontSize}px ${arFont}`;
  ctx.fillStyle = '#FEF3C7';
  const arStartY = y + 11 + arLayout.lineHeight * 0.5;
  arLayout.lines.forEach((line, idx) => {
    ctx.fillText(line, textAnchorX, arStartY + idx * arLayout.lineHeight);
  });

  if (trLayout) {
    ctx.font = `500 ${trLayout.fontSize}px 'Hind Siliguri', 'Inter', sans-serif`;
    ctx.fillStyle = 'rgba(226, 232, 240, 0.9)';
    const trStartY = y + 15 + arLayout.height + trLayout.lineHeight * 0.45;
    trLayout.lines.forEach((line, idx) => {
      ctx.fillText(line, textAnchorX, trStartY + idx * trLayout.lineHeight);
    });
  }
  ctx.restore();

  return { x: bx, y, width: boxW, height: boxH };
}

async function drawOrnamentSvg(
  ctx: CanvasRenderingContext2D,
  svgAssetId: string,
  cx: number,
  cy: number,
  scale: number,
  tintColor: string,
  opacity: number = 0.94
): Promise<{ width: number; height: number } | null> {
  const assetMeta = CALLIGRAPHY_SVG_ASSETS.find((a) => a.id === svgAssetId);
  if (!assetMeta) return null;
  try {
    const img = await loadCachedImage(assetMeta.path);
    if (!img.naturalWidth || !img.naturalHeight) return null;

    const baseW = 340 * scale;
    const drawW = baseW;
    const drawH = (img.naturalHeight / img.naturalWidth) * drawW;

    const matrix = ctx.getTransform();
    const resScale = Math.max(1, Math.min(3, Math.hypot(matrix.a, matrix.b)));
    const off = document.createElement('canvas');
    off.width = Math.max(1, Math.round(drawW * resScale));
    off.height = Math.max(1, Math.round(drawH * resScale));
    const octx = off.getContext('2d');
    if (octx) {
      octx.setTransform(resScale, 0, 0, resScale, 0, 0);
      octx.drawImage(img, 0, 0, drawW, drawH);
      octx.globalCompositeOperation = 'source-in';
      octx.fillStyle = tintColor;
      octx.fillRect(0, 0, drawW, drawH);
    }

    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.shadowColor = `${tintColor}77`;
    ctx.shadowBlur = 16;
    ctx.drawImage(off, cx - drawW / 2, cy - drawH / 2, drawW, drawH);
    ctx.restore();
    return { width: drawW, height: drawH };
  } catch {
    return null;
  }
}

function drawCornerCalligraphyWatermarks(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  surahLigatureCode: string,
  color: string,
  opacity: number = 0.14
): void {
  const safeOp = Math.min(0.32, Math.max(0.02, opacity));
  const glyphSize = Math.round(Math.min(w, h) * 0.56);

  ctx.save();
  ctx.font = `${glyphSize}px 'surah-name-v1', sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Top-left sweeping watermark flourish
  ctx.save();
  ctx.globalAlpha = safeOp;
  ctx.translate(w * 0.08, h * 0.12);
  ctx.rotate(-0.18);
  ctx.fillText(surahLigatureCode, 0, 0);
  ctx.restore();

  // Bottom-right counter-balanced watermark flourish
  ctx.save();
  ctx.globalAlpha = safeOp * 0.92;
  ctx.translate(w * 0.91, h * 0.88);
  ctx.rotate(0.16);
  ctx.fillText(surahLigatureCode, 0, 0);
  ctx.restore();

  ctx.restore();
}

async function resolveAndLoadPortraitImage(
  config: ThumbnailConfig,
  reciterInfo: ReciterInfo | undefined,
  warningsOut?: string[]
): Promise<HTMLImageElement | null> {
  const portraitUrl = resolveThumbnailPortraitUrl(config, reciterInfo);
  if (!portraitUrl) return null;
  try {
    const img = await loadCachedImage(portraitUrl);
    if (!img.naturalWidth || !img.naturalHeight) return null;
    return img;
  } catch {
    warningsOut?.push('Could not load reciter portrait image.');
    return null;
  }
}

async function drawCalligraphyCrest(
  ctx: CanvasRenderingContext2D,
  config: ThumbnailConfig,
  surahLigatureCode: string,
  surahArabicTitle: string,
  arFont: string,
  cx: number,
  centerY: number,
  size: number,
  textAlign: 'left' | 'center' | 'right',
  resolvedMaterialFinish: TextMaterialFinish,
  themeColor: string,
  effectiveCalligraphyStyle: TextStyleConfig,
  boundsOut: CanvasLayerBounds[],
  calligT: ThumbnailLayerTransform,
  skipBounds: boolean = false
): Promise<void> {
  const mode = config.surahCalligraphyMode || 'ligature';
  const color = config.surahCalligraphyColor || themeColor;
  const glow = config.surahCalligraphyGlow !== false ? themeColor : undefined;

  if (mode === 'svg-ornament') {
    const svgId = config.surahCalligraphySvgId || 'bismillah-thuluth';
    const scale = (size / 95) * 0.72;
    const drawCx = textAlign === 'left' ? cx + 115 * scale : textAlign === 'right' ? cx - 115 * scale : cx;
    const drawn = await drawOrnamentSvg(ctx, svgId, drawCx, centerY, scale, color, 0.96);
    if (drawn && !skipBounds) {
      boundsOut.push({
        id: 'calligraphy',
        label: 'Surah Calligraphy',
        kind: 'builtin',
        x: drawCx - drawn.width / 2,
        y: centerY - drawn.height / 2,
        width: drawn.width,
        height: drawn.height,
        locked: calligT.locked,
      });
    }
    return;
  }

  const isCustomText = mode === 'custom-text';
  const textToDraw = isCustomText
    ? config.surahCalligraphyCustomText?.trim() || surahArabicTitle
    : surahLigatureCode;
  const effectiveSize = isCustomText ? Math.round(size * 0.62) : size;

  ctx.save();
  ctx.font = isCustomText ? `700 ${effectiveSize}px ${arFont}` : `${effectiveSize}px 'surah-name-v1', sans-serif`;
  ctx.textAlign = textAlign;
  ctx.textBaseline = 'middle';
  drawHeroTextLine(
    ctx,
    textToDraw,
    cx,
    centerY,
    effectiveSize,
    resolvedMaterialFinish,
    color,
    glow,
    effectiveCalligraphyStyle
  );
  ctx.restore();

  if (!skipBounds) {
    const estW = Math.max(size * 1.6, 140);
    const estH = size * 1.08;
    const bx = textAlign === 'left' ? cx : textAlign === 'right' ? cx - estW : cx - estW / 2;
    boundsOut.push({
      id: 'calligraphy',
      label: 'Surah Calligraphy',
      kind: 'builtin',
      x: bx,
      y: centerY - estH / 2,
      width: estW,
      height: estH,
      locked: calligT.locked,
    });
  }
}

// =============================================================================
// 7. MAIN CANVAS RENDER PIPELINE
// =============================================================================

export async function renderThumbnailToCanvas(
  canvas: HTMLCanvasElement,
  options: RenderThumbnailOptions
): Promise<CanvasLayerBounds[]> {
  const {
    config: rawConfig,
    videoConfig,
    reciterInfo,
    customTimestamp,
    ayahs = [],
    exportResolution = '720p',
    cancelToken,
    warningsOut,
    isExport = false,
  } = options;

  // Normalize universal layerTransforms[id].hidden flags across all 10 layout modes
  const ltMap = rawConfig.layerTransforms || {};
  const config: ThumbnailConfig = {
    ...rawConfig,
    showSurahCalligraphy: ltMap['calligraphy']?.hidden ? false : rawConfig.showSurahCalligraphy,
    showReciterPortrait: ltMap['reciter-portrait']?.hidden ? false : rawConfig.showReciterPortrait,
    showHookTitle: ltMap['hook-card']?.hidden ? false : rawConfig.showHookTitle,
    showAyahQuote: ltMap['ayah-quote']?.hidden ? false : rawConfig.showAyahQuote,
    showChannelLogo: ltMap['channel-logo']?.hidden ? false : rawConfig.showChannelLogo,
    activeBadge: ltMap['badge']?.hidden ? 'none' : rawConfig.activeBadge,
    badgeCustomText: ltMap['badge']?.hidden ? '' : rawConfig.badgeCustomText,
  };

  await ensureThumbnailFontsLoaded(config, isExport, warningsOut);
  if (cancelToken?.cancelled) return [];

  const boundsOut: CanvasLayerBounds[] = [];
  const dims = getThumbnailExportDimensions(config.aspectRatio, exportResolution);
  const resMult = dims.resMult;
  const logicalW = dims.logicalW;
  const logicalH = dims.logicalH;

  canvas.width = dims.width;
  canvas.height = dims.height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    warningsOut?.push('Could not initialize 2D canvas context.');
    return boundsOut;
  }

  ctx.setTransform(resMult, 0, 0, resMult, 0, 0);
  const w = logicalW;
  const h = logicalH;

  const surahMeta = getSurahByNumber(videoConfig.surahNumber);
  const isSalat = isSalatJammatManifest(customTimestamp);
  const salatMeta = isSalat
    ? extractSalatMetadata(customTimestamp, {
        salatPrayerType: config.salatPrayerType || 'taraweeh',
        salatImamTitle: config.salatImamLabel || 'imam-qari',
      })
    : null;

  const calligSurahNum = Math.max(1, Math.min(114, config.surahCalligraphySurahNumber || videoConfig.surahNumber));
  const calligSurahMeta = getSurahByNumber(calligSurahNum);
  const localized = getLocalizedHeader(videoConfig, videoConfig.surahNumber, videoConfig.fromAyah || 1);
  const translationName = config.translationBadgeText || getTranslationBookName(videoConfig);
  const surahArabicTitle =
    config.arabicCustomTitleText ||
    (isSalat && salatMeta ? salatMeta.combinedSurahsAr : `سورة ${surahMeta?.nameArabic || ''}`);
  const calligArabicTitle =
    config.surahCalligraphyCustomText?.trim() ||
    (config.surahCalligraphySurahNumber
      ? `سورة ${calligSurahMeta?.nameArabic || ''}`
      : surahArabicTitle);
  const surahLigatureCode = getSurahLigatureCode(calligSurahNum);

  const explicitStyle = config.reciterStyleText?.trim();
  const reciterName = config.reciterNameText?.trim() || reciterInfo?.name || 'Mishari Rashid Alafasy';
  const reciterStyle =
    config.showReciterStyle === false
      ? ''
      : explicitStyle || '';
  const engAutoStyle =
    config.showReciterStyle === false ? '' : explicitStyle || reciterInfo?.style || '';
  const langModeForRange = config.titleLanguageMode || 'bengali';
  const ayahRangeText =
    config.ayahRangeBadgeText ||
    (isSalat && salatMeta
      ? salatMeta.rakahsTextEn
      : langModeForRange === 'bengali'
      ? `${getAyahLabelLocalized(videoConfig.fromAyah, 'bn')} - ${getAyahLabelLocalized(videoConfig.toAyah, 'bn')}`
      : langModeForRange === 'arabic'
      ? `${getAyahLabelLocalized(videoConfig.fromAyah, 'ar')} - ${getAyahLabelLocalized(videoConfig.toAyah, 'ar')}`
      : `Ayah ${videoConfig.fromAyah} - ${videoConfig.toAyah}`);

  const surahEnglishTitle =
    config.englishSurahNameText ||
    (isSalat && salatMeta
      ? salatMeta.combinedSurahsEn.toUpperCase()
      : surahMeta?.nameTransliterated
      ? `SURAH ${surahMeta.nameTransliterated.toUpperCase()}`
      : `SURAH ${localized.surahName.toUpperCase()}`);
  const surahEnglishMeaning =
    config.englishMeaningText ||
    (isSalat && salatMeta ? salatMeta.prayerNameEn : surahMeta?.nameEnglish ? `"${surahMeta.nameEnglish}"` : '');

  const themeColor = config.accentThemeColor || '#F59E0B';
  const isPortrait = config.aspectRatio === '9:16';
  const isSquare = config.aspectRatio === '1:1';
  const sceneStyle: ThumbnailSceneStyle = config.bgSceneStyle || 'mosque-bokeh';

  const resolvedMaterialFinish: TextMaterialFinish =
    config.titleMaterialFinish ||
    (config.titleMetallicGold === false || config.goldGradientText === false
      ? 'pure-white'
      : 'liquid-gold');

  const effectiveTitleStyle: TextStyleConfig =
    config.titleTextStyle ||
    resolveLegacyFinishToTextStyle(resolvedMaterialFinish, config.englishSurahNameColor);
  const effectiveCalligraphyStyle: TextStyleConfig =
    config.calligraphyInheritTitleStyle === false && config.calligraphyTextStyle
      ? config.calligraphyTextStyle
      : effectiveTitleStyle;

  // -------------------------------------------------------------------------
  // STEP 1: BACKGROUND (Studio Procedural Scene or Photo Frame + Color Grade)
  // -------------------------------------------------------------------------
  const imageSrc =
    config.bgType === 'captured-frame' && config.bgCapturedDataUrl
      ? config.bgCapturedDataUrl
      : config.bgType === 'custom' && config.bgCustomUrl
      ? config.bgCustomUrl
      : config.bgType === 'preset' && config.bgPresetUrl
      ? config.bgPresetUrl
      : undefined;

  const gradeDef = getColorGradePreset(config.bgColorGrade);
  const bgExp = config.bgExposure ?? 1.0;
  const bgCon = config.bgContrast ?? 1.0;
  const bgSat = config.bgSaturation ?? 1.0;

  const filterParts: string[] = [];
  if ((config.bgBlur ?? 0) > 0) filterParts.push(`blur(${config.bgBlur}px)`);
  if (config.bgColorGrade && config.bgColorGrade !== 'natural') filterParts.push(gradeDef.cssFilter);
  if (Math.abs(bgExp - 1) > 0.01) filterParts.push(`brightness(${bgExp})`);
  if (Math.abs(bgCon - 1) > 0.01) filterParts.push(`contrast(${bgCon})`);
  if (Math.abs(bgSat - 1) > 0.01) filterParts.push(`saturate(${bgSat})`);
  const bgFilterCss = filterParts.length > 0 ? filterParts.join(' ') : '';

  const bgCacheKey = hashCacheKey(
    JSON.stringify({
      w: dims.width,
      h: dims.height,
      imageSrc: imageSrc ? hashCacheKey(imageSrc) : '',
      bgType: config.bgType,
      sceneStyle,
      bgGradientFrom: config.bgGradientFrom,
      bgGradientTo: config.bgGradientTo,
      bgGradientAngle: config.bgGradientAngle,
      themeColor,
      bgFilterCss,
      bgColorGrade: config.bgColorGrade,
      bgOverlayColor: config.bgOverlayColor,
      bgOverlayOpacity: config.bgOverlayOpacity,
      bgBlur: config.bgBlur,
      geometricLatticeOpacity: config.geometricLatticeOpacity,
      bgFilmGrain: config.bgFilmGrain,
      bgVignette: config.bgVignette,
      showSunRays: config.showSunRays,
      showGoldenSparks: config.showGoldenSparks,
      showCornerCalligraphyWatermark: config.showCornerCalligraphyWatermark,
      cornerWatermarkOpacity: config.cornerWatermarkOpacity,
      surahLigatureCode,
    })
  );

  let usedBgCache = false;
  if (bgSceneCache && bgSceneCache.key === bgCacheKey) {
    ctx.drawImage(bgSceneCache.canvas, 0, 0, w, h);
    usedBgCache = true;
  }

  let bgTargetCanvas: HTMLCanvasElement | null = null;
  let drawCtx: CanvasRenderingContext2D = ctx;
  if (!usedBgCache) {
    bgTargetCanvas = document.createElement('canvas');
    bgTargetCanvas.width = dims.width;
    bgTargetCanvas.height = dims.height;
    const bctx = bgTargetCanvas.getContext('2d');
    if (bctx) {
      bctx.setTransform(resMult, 0, 0, resMult, 0, 0);
      drawCtx = bctx;
    }

    if (imageSrc) {
      try {
        const img = await loadCachedImage(imageSrc);
        if (cancelToken?.cancelled) return [];
        drawCtx.save();
        if (bgFilterCss) drawCtx.filter = bgFilterCss;
        const crop = computeFaceSafeCoverCrop(img.naturalWidth, img.naturalHeight, w, h);
        const pad = (config.bgBlur ?? 0) > 0 ? config.bgBlur * 2 : 0;
        drawCtx.drawImage(img, crop.sx, crop.sy, crop.sw, crop.sh, -pad, -pad, w + pad * 2, h + pad * 2);
        drawCtx.restore();
      } catch {
        warningsOut?.push('Background image could not be loaded; fell back to procedural scene.');
        if (bgFilterCss) {
          const procCanvas = document.createElement('canvas');
          procCanvas.width = dims.width;
          procCanvas.height = dims.height;
          const pctx = procCanvas.getContext('2d');
          if (pctx) {
            pctx.setTransform(resMult, 0, 0, resMult, 0, 0);
            renderProceduralScene(pctx, w, h, sceneStyle, config, themeColor);
            drawCtx.save();
            drawCtx.filter = bgFilterCss;
            const pad = (config.bgBlur ?? 0) > 0 ? config.bgBlur * 2 : 0;
            drawCtx.drawImage(procCanvas, -pad, -pad, w + pad * 2, h + pad * 2);
            drawCtx.restore();
          } else {
            renderProceduralScene(drawCtx, w, h, sceneStyle, config, themeColor);
          }
        } else {
          renderProceduralScene(drawCtx, w, h, sceneStyle, config, themeColor);
        }
      }
    } else if (bgFilterCss) {
      // Apply Color Grade / Exposure / Contrast / Saturation / Blur to procedural & gradient scenes too!
      const procCanvas = document.createElement('canvas');
      procCanvas.width = dims.width;
      procCanvas.height = dims.height;
      const pctx = procCanvas.getContext('2d');
      if (pctx) {
        pctx.setTransform(resMult, 0, 0, resMult, 0, 0);
        renderProceduralScene(pctx, w, h, sceneStyle, config, themeColor);
        drawCtx.save();
        drawCtx.filter = bgFilterCss;
        const pad = (config.bgBlur ?? 0) > 0 ? config.bgBlur * 2 : 0;
        drawCtx.drawImage(procCanvas, -pad, -pad, w + pad * 2, h + pad * 2);
        drawCtx.restore();
      } else {
        renderProceduralScene(drawCtx, w, h, sceneStyle, config, themeColor);
      }
    } else {
      renderProceduralScene(drawCtx, w, h, sceneStyle, config, themeColor);
    }

    // Color grade glaze
    if (config.bgColorGrade && config.bgColorGrade !== 'natural' && gradeDef.cssTintRgba) {
      drawCtx.save();
      drawCtx.fillStyle = gradeDef.cssTintRgba;
      drawCtx.fillRect(0, 0, w, h);
      drawCtx.restore();
    }

    // Gentle dimming tint
    drawCtx.save();
    drawCtx.fillStyle = config.bgOverlayColor || '#050403';
    drawCtx.globalAlpha = Math.min(0.88, Math.max(0, config.bgOverlayOpacity ?? 0.24));
    drawCtx.fillRect(0, 0, w, h);
    drawCtx.restore();

    // Subtle Islamic lattice watermark
    if ((config.geometricLatticeOpacity ?? 0) > 0.005) {
      drawCtx.save();
      const tile = getGeometricLatticeTileCanvas();
      const pattern = drawCtx.createPattern(tile, 'repeat');
      if (pattern) {
        drawCtx.globalAlpha = Math.min(0.24, config.geometricLatticeOpacity!);
        drawCtx.fillStyle = pattern;
        drawCtx.fillRect(0, 0, w, h);
      }
      drawCtx.restore();
    }

    // Film grain
    if ((config.bgFilmGrain ?? 0) > 0.005) {
      drawCtx.save();
      const grain = getFilmGrainPatternCanvas();
      const pattern = drawCtx.createPattern(grain, 'repeat');
      if (pattern) {
        drawCtx.globalAlpha = Math.min(0.30, config.bgFilmGrain!);
        drawCtx.fillStyle = pattern;
        drawCtx.fillRect(0, 0, w, h);
      }
      drawCtx.restore();
    }

    // Vignette
    if (config.bgVignette) {
      drawCtx.save();
      const maxRadius = Math.sqrt(w * w + h * h) / 2;
      const vigGrad = drawCtx.createRadialGradient(w / 2, h / 2, maxRadius * 0.42, w / 2, h / 2, maxRadius);
      vigGrad.addColorStop(0, 'rgba(0,0,0,0)');
      vigGrad.addColorStop(0.68, 'rgba(0,0,0,0.34)');
      vigGrad.addColorStop(1.0, 'rgba(0,0,0,0.82)');
      drawCtx.fillStyle = vigGrad;
      drawCtx.fillRect(0, 0, w, h);
      drawCtx.restore();
    }

    if (config.showSunRays) drawSunRays(drawCtx, w, h, themeColor);
    if (config.showGoldenSparks) drawGoldenSparks(drawCtx, w, h, themeColor);
    if (config.showCornerCalligraphyWatermark) {
      drawCornerCalligraphyWatermarks(
        drawCtx,
        w,
        h,
        surahLigatureCode,
        themeColor,
        config.cornerWatermarkOpacity ?? 0.14
      );
    }

    if (bgTargetCanvas && drawCtx !== ctx) {
      bgSceneCache = { key: bgCacheKey, canvas: bgTargetCanvas };
      ctx.drawImage(bgTargetCanvas, 0, 0, w, h);
    }
  }
  if (cancelToken?.cancelled) return [];

  // Subtle architectural framing (keep Mushaf borders inset & non-intrusive)
  if (config.mushafBorderStyle && config.mushafBorderStyle !== 'none') {
    drawMushafBorderOverlay(ctx, w, h, config.mushafBorderStyle, themeColor);
  }
  if (config.showIslamicArchFrame) {
    drawIslamicArchFrameOverlay(ctx, w, h, themeColor);
  }
  if (config.showArabesqueCorners) {
    const margin = isPortrait ? 44 : 34;
    const size = isPortrait ? 46 : 36;
    drawArabesqueCorner(ctx, margin, margin, size, themeColor, 'top-left');
    drawArabesqueCorner(ctx, w - margin, margin, size, themeColor, 'top-right');
    drawArabesqueCorner(ctx, margin, h - margin, size, themeColor, 'bottom-left');
    drawArabesqueCorner(ctx, w - margin, h - margin, size, themeColor, 'bottom-right');
  }

  const layoutMode: ThumbnailLayoutMode = config.layoutMode || 'reciter-focus';

  // Resolve Smart Featured Ayah text if enabled
  const quoteData = config.showAyahQuote
    ? (() => {
        if (config.ayahQuoteArabicText?.trim()) {
          return {
            arabic: config.ayahQuoteArabicText.trim(),
            translation: config.ayahQuoteTranslationText?.trim() || '',
          };
        }
        const auto = pickBestFeaturedAyah(ayahs, config.ayahQuoteIndex ?? 0);
        if (!auto) return null;
        return {
          arabic: auto.arabic,
          translation: config.ayahQuoteTranslationText?.trim() || auto.translation,
        };
      })()
    : null;

  // Resolve localized display title & reciter strings based on language mode
  const langMode = config.titleLanguageMode || 'bengali';
  const bnFont = `'${config.titleFontFamily || 'Hind Siliguri'}', 'Noto Sans Bengali', 'Tiro Bangla', sans-serif`;
  const enFont = `'${config.titleFontFamily || 'Cinzel'}', 'Inter', sans-serif`;
  const arFont = `'${config.arabicFontFamily || 'Amiri'}', 'KFGQPC Uthmanic Script HAFS', serif`;

  const resolvedBengaliTitle =
    config.bengaliSurahTitleText ||
    (isSalat && salatMeta
      ? salatMeta.combinedSurahsBn
      : getBengaliSurahTitle(videoConfig.surahNumber, config.bengaliSurahPrefix ?? 'সূরা: '));
  const isBilingualDualHero = langMode === 'bilingual' && config.bilingualDualHero !== false;

  const rawResolvedTitle =
    langMode === 'bengali' || isBilingualDualHero
      ? resolvedBengaliTitle
      : langMode === 'arabic'
      ? surahArabicTitle
      : config.showEnglishSurahName === false
      ? ''
      : langMode === 'bilingual'
      ? surahMeta?.nameTransliterated?.toUpperCase() || surahEnglishTitle
      : surahEnglishTitle;
  const resolvedTitle = ltMap['title-block']?.hidden ? '' : rawResolvedTitle;

  const resolvedBnReciter =
    config.bengaliReciterNameText?.trim() ||
    config.reciterNameText?.trim() ||
    reciterInfo?.nameBn ||
    getBengaliReciterName(reciterName);
  const resolvedArReciter =
    config.arabicReciterNameText?.trim() ||
    config.reciterNameText?.trim() ||
    reciterInfo?.nameAr ||
    getArabicReciterName(reciterName);
  const resolvedPrimaryReciter =
    langMode === 'bengali'
      ? resolvedBnReciter
      : langMode === 'arabic'
      ? resolvedArReciter
      : langMode === 'bilingual'
      ? `${resolvedBnReciter}  |  ${reciterName}`
      : reciterName;
  const activeStyleSuffix =
    langMode === 'english' || langMode === 'calligraphy-english' ? engAutoStyle : reciterStyle;
  const resolvedReciterBase = activeStyleSuffix
    ? `${resolvedPrimaryReciter} • ${activeStyleSuffix}`
    : resolvedPrimaryReciter;
  const cleanTranslationLabel =
    !config.showTranslationBadge ||
    !translationName ||
    translationName === 'No Translation' ||
    /^[a-z0-9-]+$/i.test(translationName)
      ? ''
      : translationName;
  const resolvedReciter = [
    resolvedReciterBase,
    config.showAyahRangeBadge && ayahRangeText && layoutMode !== 'split-screen' && layoutMode !== 'spotlight-aurora'
      ? ayahRangeText
      : '',
    cleanTranslationLabel && layoutMode !== 'centerpiece' ? cleanTranslationLabel : '',
  ]
    .filter(Boolean)
    .join('  •  ');
  const reciterScale = config.reciterFontSizeScale ?? 1.0;
  const reciterTextColor = config.reciterTextColor || 'rgba(248, 250, 252, 0.94)';
  const subtitleColor = config.subtitleColor || 'rgba(226, 232, 240, 0.86)';
  const showDivider = config.showOrnamentalDivider !== false;

  const titleFontSpec =
    langMode === 'bengali' || isBilingualDualHero
      ? bnFont
      : langMode === 'arabic'
      ? arFont
      : enFont;
  const reciterFontSpec =
    langMode === 'bengali' || langMode === 'bilingual'
      ? bnFont
      : langMode === 'arabic'
      ? arFont
      : `'Inter', sans-serif`;

  const activeBadgePreset =
    config.activeBadge && config.activeBadge !== 'none'
      ? THUMBNAIL_BADGE_PRESETS.find((b) => b.id === config.activeBadge)
      : null;
  const eyebrowText = activeBadgePreset
    ? config.badgeCustomText?.trim() || activeBadgePreset.label
    : config.badgeCustomText?.trim()
    ? config.badgeCustomText.trim()
    : '';
  const eyebrowColor = activeBadgePreset?.dot && activeBadgePreset.dot !== 'transparent'
    ? activeBadgePreset.dot
    : themeColor;

  // =========================================================================
  // STEP 2: ARCHETYPE RENDERERS (MEASURED DYNAMIC STACKS — ZERO COLLISIONS)
  // =========================================================================

  if (layoutMode === 'reciter-focus') {
    await renderReciterPortraitLayer(ctx, w, h, config, reciterInfo, themeColor, boundsOut, warningsOut);

    // Single protective directional shadow ramp on the text side (removed duplicate stacked ramp)
    const isRightPortrait = (config.reciterPortraitPosition || 'right') === 'right';
    if (config.directionalShadowRamp !== false) {
      const opacity = Math.min(0.95, Math.max(0.2, config.directionalShadowOpacity ?? 0.90));
      ctx.save();
      if (isPortrait) {
        const ramp = ctx.createLinearGradient(0, h * 0.40, 0, h * 0.72);
        ramp.addColorStop(0, 'rgba(0,0,0,0)');
        ramp.addColorStop(0.55, `rgba(0,0,0,${opacity * 0.82})`);
        ramp.addColorStop(1, `rgba(0,0,0,${opacity})`);
        ctx.fillStyle = ramp;
        ctx.fillRect(0, h * 0.40, w, h * 0.60);
      } else {
        const rampW = w * Math.min(0.9, Math.max(0.38, config.directionalShadowWidth || 0.62));
        if (isRightPortrait) {
          const ramp = ctx.createLinearGradient(0, 0, rampW, 0);
          ramp.addColorStop(0, `rgba(0,0,0,${opacity})`);
          ramp.addColorStop(0.55, `rgba(0,0,0,${opacity * 0.85})`);
          ramp.addColorStop(0.84, `rgba(0,0,0,${opacity * 0.35})`);
          ramp.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = ramp;
          ctx.fillRect(0, 0, rampW, h);
        } else {
          const ramp = ctx.createLinearGradient(w, 0, w - rampW, 0);
          ramp.addColorStop(0, `rgba(0,0,0,${opacity})`);
          ramp.addColorStop(0.55, `rgba(0,0,0,${opacity * 0.85})`);
          ramp.addColorStop(0.84, `rgba(0,0,0,${opacity * 0.35})`);
          ramp.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = ramp;
          ctx.fillRect(w - rampW, 0, rampW, h);
        }
      }
      ctx.restore();
    }

    const titleT = getLayerTransform(config, 'title-block');
    const badgeT = getLayerTransform(config, 'badge');
    const quoteT = getLayerTransform(config, 'ayah-quote');
    const hookT = getLayerTransform(config, 'hook-card');
    const fontScale = (config.titleFontSizeMultiplier || 1.0) * titleT.scale;

    const defaultAlign: TextAlign3 = isPortrait
      ? 'center'
      : langMode === 'arabic' && !isRightPortrait
      ? 'right'
      : 'left';
    const textAlign = resolveStackAlign(config, defaultAlign);
    const textMaxW = isPortrait ? w * 0.86 : isSquare ? w * 0.48 : w * 0.45;
    const zoneLeft = isPortrait ? (w - textMaxW) / 2 : isRightPortrait ? w * 0.065 : w * 0.485;
    const anchorX = getAlignedAnchorX(zoneLeft, textMaxW, textAlign) + titleT.offsetX;

    // Measure components so whole stack centers cleanly inside its zone
    const baseHeroSize = Math.round(
      (isPortrait
        ? 96
        : isBilingualDualHero
        ? 76
        : langMode === 'bengali'
        ? 92
        : 76) * fontScale
    );
    const hasMainTitle = Boolean(resolvedTitle);
    const titleLayout = hasMainTitle
      ? layoutAutoFitText(
          ctx,
          resolvedTitle,
          baseHeroSize,
          800,
          titleFontSpec,
          textMaxW,
          isBilingualDualHero ? 1 : 2,
          36
        )
      : { lines: [], fontSize: baseHeroSize, lineHeight: 0, width: 0, height: 0 };
    const bilingualHeroEnText =
      isBilingualDualHero && config.showEnglishSurahName !== false
        ? config.englishSurahNameText ||
          (isSalat && salatMeta
            ? salatMeta.combinedSurahsEn
            : surahMeta?.nameTransliterated
            ? `Surah ${surahMeta.nameTransliterated}`
            : surahEnglishTitle)
        : '';
    const bilingualHeroEnLayout = bilingualHeroEnText
      ? layoutAutoFitText(
          ctx,
          bilingualHeroEnText,
          Math.round((isPortrait ? 74 : 66) * fontScale),
          800,
          enFont,
          textMaxW,
          1,
          30
        )
      : null;

    const calligT = getLayerTransform(config, 'calligraphy');
    const hasCalligCrest = Boolean(config.showSurahCalligraphy && !calligT.hidden);
    const calligCrestH = hasCalligCrest ? (isPortrait ? 96 : 84) : 0;
    const showVocalAr = Boolean(config.showArabicSurahName && langMode !== 'arabic' && surahArabicTitle);
    const vocalArSize = Math.round(config.arabicSurahNameSize || 34);
    const vocalArH = showVocalAr ? Math.round(vocalArSize * 1.25) : 0;
    const eyebrowH = !badgeT.hidden && eyebrowText ? 42 : 0;
    const explicitMeaning = config.englishMeaningText?.trim();
    const bilingualSub =
      config.showEnglishMeaning !== false
        ? explicitMeaning ||
          (langMode === 'bilingual' && !isBilingualDualHero
            ? isSalat && salatMeta
              ? salatMeta.combinedSurahsBn
              : getBengaliSurahTitle(videoConfig.surahNumber, config.bengaliSurahPrefix ?? 'সূরা: ')
            : langMode !== 'bengali' && surahEnglishMeaning
            ? surahEnglishMeaning
            : '')
        : '';
    const bilingualSubH = bilingualHeroEnLayout
      ? bilingualHeroEnLayout.height + 6
      : bilingualSub
      ? 32
      : 0;
    const hasHookBanner = Boolean(
      config.showHookTitle && !hookT.hidden && (config.hookTitleText?.trim() || config.hookTitleSubtitle?.trim())
    );
    const hookBannerEstH = hasHookBanner
      ? Math.round((config.hookTitleFontSize || 24) * 1.5 + (config.hookTitleSubtitle?.trim() ? 24 : 0) + 18)
      : 0;
    const dividerH = showDivider ? 22 : 8;
    const reciterSize = Math.round((isPortrait ? 32 : 27) * fontScale);
    const reciterH = config.showReciterBadge !== false ? reciterSize + 10 : 0;

    let quoteHeightEstimate = 0;
    if (quoteData && !quoteT.hidden) {
      quoteHeightEstimate = config.ayahQuoteShowTranslation !== false && quoteData.translation ? 96 : 64;
    }

    const totalStackH =
      (eyebrowH ? eyebrowH + 16 : 0) +
      (calligCrestH ? calligCrestH + 10 : 0) +
      (vocalArH ? vocalArH + 6 : 0) +
      titleLayout.height +
      bilingualSubH +
      dividerH +
      (hookBannerEstH ? hookBannerEstH + 12 : 0) +
      reciterH +
      (quoteHeightEstimate ? 20 + quoteHeightEstimate : 0);

    const stageTop = isPortrait ? h * 0.49 : h * 0.08;
    const stageH = isPortrait ? h * 0.40 : h * 0.84;
    let cursorY =
      getAlignedVerticalY(stageTop, stageH, totalStackH, config.titleVerticalAlign) + titleT.offsetY;

    // 1. Optional eyebrow pill
    if (eyebrowH > 0) {
      const bBounds = drawEyebrowBadge(
        ctx,
        eyebrowText,
        anchorX + badgeT.offsetX,
        cursorY + badgeT.offsetY,
        textAlign,
        15,
        bnFont,
        eyebrowColor,
        config.activeBadge,
        config
      );
      boundsOut.push({
        id: 'badge',
        label: 'Status Badge',
        kind: 'builtin',
        ...bBounds,
        locked: badgeT.locked,
      });
      cursorY += eyebrowH + 16;
    }

    // 2. Luminous Surah Calligraphy Crest
    if (hasCalligCrest) {
      const crestSize = Math.round((isPortrait ? 84 : 74) * (config.surahCalligraphyScale || 1.0) * calligT.scale);
      const crestY = cursorY + calligCrestH * 0.54 + calligT.offsetY;
      await drawCalligraphyCrest(
        ctx,
        config,
        surahLigatureCode,
        calligArabicTitle,
        arFont,
        anchorX + calligT.offsetX,
        crestY,
        crestSize,
        textAlign,
        resolvedMaterialFinish,
        themeColor,
        effectiveCalligraphyStyle,
        boundsOut,
        calligT
      );
      cursorY += calligCrestH + 8;
    }

    // 2b. Optional Vocalized Arabic Surah Name (when explicitly enabled)
    if (showVocalAr) {
      ctx.save();
      ctx.font = `700 ${vocalArSize}px ${arFont}`;
      ctx.fillStyle = config.arabicSurahNameColor || '#FEF3C7';
      ctx.textAlign = textAlign;
      ctx.textBaseline = 'top';
      ctx.shadowColor = 'rgba(0,0,0,0.85)';
      ctx.shadowBlur = 12;
      ctx.fillText(surahArabicTitle, anchorX, cursorY, textMaxW);
      ctx.restore();
      cursorY += vocalArH + 4;
    }

    // 3. Commanding Hero Surah Title
    const titleStartTop = cursorY;
    if (hasMainTitle) {
      ctx.save();
      applyLetterSpacing(ctx, config.titleLetterSpacing ?? 0, resolvedTitle);
      ctx.font = `800 ${titleLayout.fontSize}px ${titleFontSpec}`;
      ctx.textAlign = textAlign;
      ctx.textBaseline = 'middle';
      titleLayout.lines.forEach((line, idx) => {
        const ly = cursorY + idx * titleLayout.lineHeight + titleLayout.lineHeight * 0.48;
        drawHeroTextLine(
          ctx,
          line,
          anchorX,
          ly,
          titleLayout.fontSize,
          resolvedMaterialFinish,
          config.englishSurahNameColor,
          themeColor,
          effectiveTitleStyle
        );
      });
      ctx.restore();
      cursorY += titleLayout.height;
    }

    if (bilingualHeroEnLayout) {
      ctx.save();
      applyLetterSpacing(ctx, config.titleLetterSpacing ?? 0, bilingualHeroEnText);
      ctx.font = `800 ${bilingualHeroEnLayout.fontSize}px ${enFont}`;
      ctx.textAlign = textAlign;
      ctx.textBaseline = 'middle';
      bilingualHeroEnLayout.lines.forEach((line, idx) => {
        const ly = cursorY + 4 + idx * bilingualHeroEnLayout.lineHeight + bilingualHeroEnLayout.lineHeight * 0.48;
        drawHeroTextLine(
          ctx,
          line,
          anchorX,
          ly,
          bilingualHeroEnLayout.fontSize,
          resolvedMaterialFinish,
          config.englishSurahNameColor,
          themeColor,
          effectiveTitleStyle
        );
      });
      ctx.restore();
      cursorY += bilingualHeroEnLayout.height + 6;
    } else if (bilingualSub) {
      ctx.save();
      ctx.font = `600 ${Math.round(22 * fontScale)}px ${langMode === 'bengali' ? bnFont : "'Inter', sans-serif"}`;
      ctx.fillStyle = subtitleColor;
      ctx.textAlign = textAlign;
      ctx.textBaseline = 'top';
      ctx.shadowColor = 'rgba(0,0,0,0.85)';
      ctx.shadowBlur = 10;
      ctx.fillText(bilingualSub, anchorX, cursorY + 2, textMaxW);
      ctx.restore();
      cursorY += bilingualSubH;
    }

    // 4. Thin Ornamental Accent Rule
    if (showDivider) {
      const barW = Math.min(textMaxW * 0.45, 90);
      drawDirectionalRule(ctx, anchorX, cursorY + 8, barW, textAlign, themeColor);
      cursorY += dividerH;
    } else {
      cursorY += 8;
    }

    // 4b. Optional Hook / Reflection Banner (works cleanly in reciter-focus too!)
    if (hasHookBanner) {
      const hb = drawHookBannerCard(
        ctx,
        config,
        anchorX + hookT.offsetX,
        cursorY + hookT.offsetY,
        textMaxW,
        textAlign,
        bnFont,
        themeColor,
        hookT.scale
      );
      boundsOut.push({
        id: 'hook-card',
        label: 'Hook Banner',
        kind: 'builtin',
        ...hb,
        locked: hookT.locked,
      });
      cursorY += hb.height + 12;
    }

    // 5. Reciter Credit with Vector Microphone
    if (config.showReciterBadge !== false) {
      drawReciterCreditLine(
        ctx,
        resolvedReciter,
        anchorX,
        cursorY + reciterSize * 0.48,
        textAlign,
        Math.round(reciterSize * reciterScale),
        reciterFontSpec,
        reciterTextColor,
        themeColor,
        config.showMicIcon !== false,
        textMaxW
      );
      cursorY += reciterH;
    }

    const titleBlockW = Math.max(titleLayout.width, 220);
    boundsOut.push({
      id: 'title-block',
      label: 'Title & Reciter',
      kind: 'builtin',
      x: getAlignedBoundsX(anchorX, titleBlockW, textAlign),
      y: titleStartTop,
      width: titleBlockW,
      height: cursorY - titleStartTop,
      locked: titleT.locked,
    });

    // 6. Optional Ayah Quote neatly inside text column (never collides with portrait!)
    if (quoteData && !quoteT.hidden) {
      const qBounds = measureAndDrawColumnAyahQuote(
        ctx,
        quoteData.arabic,
        quoteData.translation,
        anchorX + quoteT.offsetX,
        cursorY + 14 + quoteT.offsetY,
        textMaxW,
        textAlign,
        config,
        themeColor
      );
      boundsOut.push({
        id: 'ayah-quote',
        label: 'Featured Ayah Quote',
        kind: 'builtin',
        ...qBounds,
        locked: quoteT.locked,
      });
    }
  } else if (layoutMode === 'split-screen' && !isPortrait) {
    // -----------------------------------------------------------------------
    // SPLIT-SCREEN: Glowing Left Medallion + Commanding Right Typography Stack
    // -----------------------------------------------------------------------
    const calligT = getLayerTransform(config, 'calligraphy');
    const titleT = getLayerTransform(config, 'title-block');
    const hookT = getLayerTransform(config, 'hook-card');
    const badgeT = getLayerTransform(config, 'badge');

    const medCenterX = w * 0.255 + calligT.offsetX;
    const medCenterY = h * 0.50 + calligT.offsetY;
    const medR = 148 * (config.surahCalligraphyScale || 1.05) * calligT.scale;

    if (config.showSurahCalligraphy && !calligT.hidden) {
      ctx.save();
      if (config.calligraphyMedallion !== false) {
        const aura = ctx.createRadialGradient(medCenterX, medCenterY, 20, medCenterX, medCenterY, medR * 1.5);
        aura.addColorStop(0, `${themeColor}55`);
        aura.addColorStop(0.55, `${themeColor}14`);
        aura.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(medCenterX, medCenterY, medR * 1.5, 0, Math.PI * 2);
        ctx.fill();

        if (config.glassStyle && config.glassStyle !== 'none') {
          drawGlassPanel(
            ctx,
            { kind: 'circle', cx: medCenterX, cy: medCenterY, radius: medR },
            resolveGlassOptions(config, themeColor, { dropShadow: true })
          );
        } else {
          ctx.fillStyle = 'rgba(10, 14, 22, 0.86)';
          ctx.beginPath();
          ctx.arc(medCenterX, medCenterY, medR, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.strokeStyle = createVerticalLiquidGold(ctx, medCenterY - medR, medCenterY + medR);
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(medCenterX, medCenterY, medR, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(medCenterX, medCenterY, medR - 8, 0, Math.PI * 2);
        ctx.stroke();
      }

      const glyphSize = Math.round(134 * (config.surahCalligraphyScale || 1.05) * calligT.scale);
      await drawCalligraphyCrest(
        ctx,
        config,
        surahLigatureCode,
        calligArabicTitle,
        arFont,
        medCenterX,
        medCenterY,
        glyphSize,
        'center',
        resolvedMaterialFinish,
        themeColor,
        effectiveCalligraphyStyle,
        boundsOut,
        calligT,
        config.calligraphyMedallion !== false
      );
      ctx.restore();

      if (config.calligraphyMedallion !== false) {
        boundsOut.push({
          id: 'calligraphy',
          label: 'Calligraphy Medallion',
          kind: 'builtin',
          x: medCenterX - medR,
          y: medCenterY - medR,
          width: medR * 2,
          height: medR * 2,
          locked: calligT.locked,
        });
      }
    }

    const rightMaxW = w * 0.45;
    const splitAlign = resolveStackAlign(config, langMode === 'arabic' ? 'right' : 'left');
    const rightX = getAlignedAnchorX(w * 0.49, rightMaxW, splitAlign) + titleT.offsetX;
    const fontScale = (config.titleFontSizeMultiplier || 1.0) * titleT.scale;
    const heroBase = Math.round((langMode === 'bengali' ? 84 : 76) * fontScale);
    const titleLayout = layoutAutoFitText(ctx, resolvedTitle, heroBase, 800, titleFontSpec, rightMaxW, 2, 34);

    const hasHook = config.showHookTitle && config.hookTitleText && !hookT.hidden;
    const hasEyebrow = !badgeT.hidden && Boolean(eyebrowText) && !hasHook;
    const hookCardH = hasHook ? (config.hookTitleSubtitle ? 64 : 46) : 0;
    const meaningH = config.showEnglishMeaning && surahEnglishMeaning ? 32 : 0;
    const totalH =
      (hasEyebrow ? 44 : 0) +
      titleLayout.height +
      meaningH +
      (hasHook ? hookCardH + 22 : 16) +
      36;

    let cy = getAlignedVerticalY(54, h - 108, totalH, config.titleVerticalAlign) + titleT.offsetY;

    if (hasEyebrow) {
      const b = drawEyebrowBadge(
        ctx,
        eyebrowText,
        rightX + badgeT.offsetX,
        cy + badgeT.offsetY,
        splitAlign,
        14,
        bnFont,
        eyebrowColor,
        config.activeBadge,
        config
      );
      boundsOut.push({ id: 'badge', label: 'Status Badge', kind: 'builtin', ...b, locked: badgeT.locked });
      cy += b.height + 14;
    }

    const titleStartTop = cy;
    ctx.save();
    applyLetterSpacing(ctx, config.titleLetterSpacing ?? 0, resolvedTitle);
    ctx.font = `800 ${titleLayout.fontSize}px ${titleFontSpec}`;
    ctx.textAlign = splitAlign;
    ctx.textBaseline = 'middle';
    titleLayout.lines.forEach((line, idx) => {
      const ly = cy + idx * titleLayout.lineHeight + titleLayout.lineHeight * 0.48;
      drawHeroTextLine(ctx, line, rightX, ly, titleLayout.fontSize, resolvedMaterialFinish, config.englishSurahNameColor, themeColor, effectiveTitleStyle);
    });
    ctx.restore();
    cy += titleLayout.height;

    if (config.showEnglishMeaning && surahEnglishMeaning) {
      ctx.save();
      ctx.font = '600 21px Inter, sans-serif';
      ctx.fillStyle = subtitleColor;
      ctx.textAlign = splitAlign;
      ctx.textBaseline = 'top';
      ctx.fillText(surahEnglishMeaning, rightX, cy + 4, rightMaxW);
      ctx.restore();
      cy += 34;
    } else {
      cy += 10;
    }

    boundsOut.push({
      id: 'title-block',
      label: 'Surah Title',
      kind: 'builtin',
      x: getAlignedBoundsX(rightX, titleLayout.width, splitAlign),
      y: titleStartTop,
      width: titleLayout.width,
      height: cy - titleStartTop,
      locked: titleT.locked,
    });

    if (hasHook) {
      const hb = drawHookBannerCard(
        ctx,
        config,
        rightX + hookT.offsetX,
        cy + 6 + hookT.offsetY,
        rightMaxW,
        splitAlign,
        bnFont,
        themeColor,
        hookT.scale
      );
      boundsOut.push({
        id: 'hook-card',
        label: 'Subtitle Banner',
        kind: 'builtin',
        ...hb,
        locked: hookT.locked,
      });
      cy = hb.y + hb.height + 18;
    } else {
      cy += 8;
    }

    // Reciter + Ayah footer line
    if (config.showReciterBadge !== false) {
      const footerStr =
        config.showAyahRangeBadge && ayahRangeText
          ? `${resolvedReciter}   •   ${ayahRangeText}`
          : resolvedReciter;
      drawReciterCreditLine(
        ctx,
        footerStr,
        rightX,
        cy + 14,
        splitAlign,
        Math.round(21 * reciterScale),
        reciterFontSpec,
        reciterTextColor,
        themeColor,
        config.showMicIcon !== false,
        rightMaxW
      );
    }
  } else if (layoutMode === 'centerpiece') {
    // -----------------------------------------------------------------------
    // CENTERPIECE: Dynamic Measured Sacred Stack (Bismillah -> Calligraphy -> Title -> Quote -> Reciter)
    // -----------------------------------------------------------------------
    const calligT = getLayerTransform(config, 'calligraphy');
    const titleT = getLayerTransform(config, 'title-block');
    const quoteT = getLayerTransform(config, 'ayah-quote');
    const centerX = w * 0.5;
    const topSafeY = config.mushafBorderStyle === 'double-mushaf' ? 54 : 44;
    const bottomSafeY = h - (config.mushafBorderStyle === 'double-mushaf' ? 52 : 42);
    const maxCenterW = w * 0.78;

    const ornamentLayer = (config.customLayers || []).find(
      (l) => l.visible && l.id.startsWith('preset_ornament_') && l.kind === 'calligraphy-svg' && l.svgAssetId
    );
    const hasBismillah = Boolean(ornamentLayer);
    const hasQuote = Boolean(quoteData && !quoteT.hidden);
    const bismillahH = hasBismillah ? 56 : 0;
    const calligGlyphSize = Math.round(
      (hasBismillah && hasQuote ? 112 : 128) * (config.surahCalligraphyScale || 1.0) * calligT.scale
    );
    const calligH = config.showSurahCalligraphy && !calligT.hidden ? calligGlyphSize * 0.92 : 0;

    const fontScale = (config.titleFontSizeMultiplier || 1.0) * titleT.scale;
    const titleLayout = layoutAutoFitText(
      ctx,
      langMode === 'arabic'
        ? surahArabicTitle
        : isBilingualDualHero
        ? resolvedBengaliTitle
        : surahEnglishTitle,
      Math.round((hasBismillah && hasQuote ? 64 : 78) * fontScale),
      800,
      langMode === 'arabic' ? arFont : titleFontSpec,
      maxCenterW,
      1,
      36
    );
    const subTitleStr =
      langMode === 'arabic' || isBilingualDualHero
        ? surahEnglishTitle
        : config.showEnglishMeaning && surahEnglishMeaning
        ? surahEnglishMeaning
        : '';
    const subTitleH = subTitleStr ? 28 : 0;
    const quoteEstH = hasQuote
      ? config.ayahQuoteShowTranslation !== false && quoteData?.translation
        ? 86
        : 58
      : 0;
    const reciterH = config.showReciterBadge !== false ? 36 : 0;

    const gapsTotal =
      (bismillahH ? 12 : 0) +
      (calligH ? 12 : 0) +
      (subTitleH ? 6 : 0) +
      (quoteEstH ? 22 : 14) +
      (reciterH ? 16 : 0);

    const totalStackH = bismillahH + calligH + titleLayout.height + subTitleH + quoteEstH + reciterH + gapsTotal;
    const availH = bottomSafeY - topSafeY;
    let cy = getAlignedVerticalY(topSafeY, availH, totalStackH, config.titleVerticalAlign);
    const centerAlign = resolveStackAlign(config, 'center');
    const alignedCenterX = getAlignedAnchorX((w - maxCenterW) / 2, maxCenterW, centerAlign);

    // 1. Preset Bismillah ornament cleanly above Surah glyph
    if (ornamentLayer && ornamentLayer.svgAssetId) {
      const drawn = await drawOrnamentSvg(
        ctx,
        ornamentLayer.svgAssetId,
        centerX,
        cy + bismillahH / 2,
        0.58,
        resolveTintHex(ornamentLayer.tintColor, themeColor),
        ornamentLayer.opacity ?? 0.94
      );
      if (drawn) {
        boundsOut.push({
          id: ornamentLayer.id,
          label: ornamentLayer.name || 'Bismillah Ornament',
          kind: 'custom',
          x: centerX - drawn.width / 2,
          y: cy + bismillahH / 2 - drawn.height / 2,
          width: drawn.width,
          height: drawn.height,
          locked: ornamentLayer.locked,
        });
      }
      cy += bismillahH + 12;
    }

    // 2. Surah Calligraphy
    if (calligH > 0) {
      const cx = centerX + calligT.offsetX;
      const calY = cy + calligH * 0.5 + calligT.offsetY;
      ctx.save();
      if (config.calligraphyMedallion) {
        const medR = calligH * 0.62;
        if (config.glassStyle && config.glassStyle !== 'none') {
          drawGlassPanel(
            ctx,
            { kind: 'circle', cx, cy: calY, radius: medR },
            resolveGlassOptions(config, themeColor, { dropShadow: true })
          );
        } else {
          ctx.fillStyle = 'rgba(10, 14, 22, 0.78)';
          ctx.beginPath();
          ctx.arc(cx, calY, medR, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.strokeStyle = createVerticalLiquidGold(ctx, calY - medR, calY + medR);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, calY, medR, 0, Math.PI * 2);
        ctx.stroke();
      }
      await drawCalligraphyCrest(
        ctx,
        config,
        surahLigatureCode,
        calligArabicTitle,
        arFont,
        cx,
        calY,
        calligGlyphSize,
        'center',
        resolvedMaterialFinish,
        themeColor,
        effectiveCalligraphyStyle,
        boundsOut,
        calligT
      );
      ctx.restore();
      cy += calligH + 12;
    }

    // 3. Hero Title
    const titleTop = cy;
    ctx.save();
    ctx.font = `800 ${titleLayout.fontSize}px ${langMode === 'arabic' ? arFont : titleFontSpec}`;
    ctx.textAlign = centerAlign;
    ctx.textBaseline = 'middle';
    drawHeroTextLine(
      ctx,
      titleLayout.lines[0],
      alignedCenterX + titleT.offsetX,
      cy + titleLayout.lineHeight * 0.48 + titleT.offsetY,
      titleLayout.fontSize,
      resolvedMaterialFinish,
      config.englishSurahNameColor,
      themeColor,
      effectiveTitleStyle
    );
    ctx.restore();
    cy += titleLayout.height;

    if (subTitleStr) {
      ctx.save();
      ctx.font = '600 20px Inter, sans-serif';
      ctx.fillStyle = subtitleColor;
      ctx.textAlign = centerAlign;
      ctx.textBaseline = 'top';
      ctx.fillText(subTitleStr, alignedCenterX + titleT.offsetX, cy + 4 + titleT.offsetY, maxCenterW);
      ctx.restore();
      cy += subTitleH;
    }

    boundsOut.push({
      id: 'title-block',
      label: 'Title Block',
      kind: 'builtin',
      x: getAlignedBoundsX(alignedCenterX, titleLayout.width, centerAlign) + titleT.offsetX,
      y: titleTop + titleT.offsetY,
      width: titleLayout.width,
      height: cy - titleTop,
      locked: titleT.locked,
    });

    // 4. Compact Auto-Sized Ayah Quote
    if (quoteData && !quoteT.hidden) {
      cy += 16;
      const qb = measureAndDrawColumnAyahQuote(
        ctx,
        quoteData.arabic,
        quoteData.translation,
        centerX + quoteT.offsetX,
        cy + quoteT.offsetY,
        maxCenterW,
        'center',
        config,
        themeColor
      );
      boundsOut.push({ id: 'ayah-quote', label: 'Ayah Quote', kind: 'builtin', ...qb, locked: quoteT.locked });
      cy += qb.height;
    } else if (showDivider) {
      cy += 14;
      drawGoldDivider(ctx, centerX, cy, 180, themeColor);
      cy += 8;
    } else {
      cy += 10;
    }

    // 5. Crisp Reciter Attribution
    if (config.showReciterBadge !== false) {
      cy += 14;
      const creditStr = cleanTranslationLabel
        ? `${resolvedReciter}  •  ${cleanTranslationLabel}`
        : resolvedReciter;
      drawReciterCreditLine(
        ctx,
        creditStr,
        centerX,
        cy + 14,
        'center',
        Math.round(21 * reciterScale),
        reciterFontSpec,
        reciterTextColor,
        themeColor,
        config.showMicIcon !== false,
        w * 0.84
      );
    }
  } else if (layoutMode === 'scenic-hero') {
    // -----------------------------------------------------------------------
    // SCENIC-HERO: Nafee / Zikrullah Nature Hero — Centered Calligraphy + Bold Display + Spaced Subtitle
    // -----------------------------------------------------------------------
    const calligT = getLayerTransform(config, 'calligraphy');
    const titleT = getLayerTransform(config, 'title-block');
    const quoteT = getLayerTransform(config, 'ayah-quote');
    const badgeT = getLayerTransform(config, 'badge');
    const hookT = getLayerTransform(config, 'hook-card');
    const centerX = w * 0.5;
    const maxW = isPortrait ? w * 0.88 : w * 0.84;

    // Gentle top/bottom readability scrims while keeping middle waterfall/scenery vivid
    ctx.save();
    const topScrim = ctx.createLinearGradient(0, 0, 0, h * 0.35);
    topScrim.addColorStop(0, 'rgba(0, 0, 0, 0.42)');
    topScrim.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = topScrim;
    ctx.fillRect(0, 0, w, h * 0.35);

    const botScrim = ctx.createLinearGradient(0, h * 0.62, 0, h);
    botScrim.addColorStop(0, 'rgba(0, 0, 0, 0)');
    botScrim.addColorStop(1, 'rgba(0, 0, 0, 0.72)');
    ctx.fillStyle = botScrim;
    ctx.fillRect(0, h * 0.62, w, h * 0.38);
    ctx.restore();

    const fontScale = (config.titleFontSizeMultiplier || 1.0) * titleT.scale;
    const heroFont =
      langMode === 'bengali' || isBilingualDualHero
        ? bnFont
        : langMode === 'arabic'
        ? arFont
        : `'${config.titleFontFamily || 'Oswald'}', 'Barlow Condensed', 'Inter', sans-serif`;

    const displayTitle =
      langMode === 'bengali' || isBilingualDualHero
        ? resolvedTitle
        : langMode === 'arabic'
        ? surahArabicTitle
        : surahEnglishTitle.toUpperCase();

    const titleLayout = layoutAutoFitText(
      ctx,
      displayTitle,
      Math.round((isPortrait ? 104 : 112) * fontScale),
      800,
      heroFont,
      maxW,
      isPortrait ? 2 : 1,
      40
    );

    const subtitleText =
      config.showHookTitle && config.hookTitleText
        ? config.hookTitleText
        : config.showEnglishMeaning && surahEnglishMeaning
        ? surahEnglishMeaning.replace(/^"|"$/g, '').toUpperCase()
        : '';

    const hasCallig = Boolean(config.showSurahCalligraphy !== false && !calligT.hidden);
    const hasEyebrow = Boolean(!badgeT.hidden && eyebrowText);
    const calligGlyphSize = Math.round((isPortrait ? 116 : 110) * (config.surahCalligraphyScale || 1.0) * calligT.scale);
    const calligH = hasCallig ? Math.round(calligGlyphSize * 1.12) : 0;
    const eyebrowH = hasEyebrow ? 38 : 0;
    const subH = subtitleText && !hookT.hidden ? 36 : 0;
    const quoteH = quoteData && !quoteT.hidden ? 84 : 0;
    const showInlineReciter =
      config.showReciterBadge !== false &&
      !(config.showChannelLogo && (config.channelLogoPosition || 'top-left') === 'bottom-center');
    const reciterH = showInlineReciter ? 34 : 0;

    const totalH =
      (eyebrowH ? eyebrowH + 14 : 0) +
      (calligH ? calligH + 8 : 0) +
      titleLayout.height +
      (subH ? subH + 10 : 0) +
      (quoteH ? quoteH + 18 : 0) +
      (reciterH ? reciterH + 14 : 0);

    const safeBottomReserve =
      config.showChannelLogo && (config.channelLogoPosition || 'top-left') === 'bottom-center' ? 102 : 44;
    const availH = h - 48 - safeBottomReserve;
    let cy = getAlignedVerticalY(48, availH, totalH, config.titleVerticalAlign);
    const scenicAlign = resolveStackAlign(config, 'center');
    const scenicAnchorX = getAlignedAnchorX((w - maxW) / 2, maxW, scenicAlign);

    // Optional Glass Hero Container wrapping the centerpiece typography stack
    if (config.glassHeroFrame && config.glassStyle && config.glassStyle !== 'none') {
      const cardW = Math.min(w - 64, Math.max(titleLayout.width + 130, 620));
      const cardH = totalH + 56;
      const cardX = centerX - cardW / 2;
      const cardY = cy - 28;
      drawGlassPanel(
        ctx,
        {
          kind: 'rect',
          x: cardX,
          y: cardY,
          width: cardW,
          height: cardH,
          radius: config.glassCornerRadius ?? 24,
        },
        resolveGlassOptions(config, themeColor, { dropShadow: true })
      );
    }

    if (hasEyebrow && eyebrowText) {
      const b = drawEyebrowBadge(
        ctx,
        eyebrowText,
        centerX + badgeT.offsetX,
        cy + badgeT.offsetY,
        'center',
        14,
        bnFont,
        eyebrowColor,
        config.activeBadge,
        config
      );
      boundsOut.push({ id: 'badge', label: 'Status Badge', kind: 'builtin', ...b, locked: badgeT.locked });
      cy += b.height + 24;
    }

    if (hasCallig) {
      await drawCalligraphyCrest(
        ctx,
        config,
        surahLigatureCode,
        calligArabicTitle,
        arFont,
        centerX + calligT.offsetX,
        cy + calligH * 0.54 + calligT.offsetY,
        calligGlyphSize,
        'center',
        resolvedMaterialFinish,
        themeColor,
        effectiveCalligraphyStyle,
        boundsOut,
        calligT
      );
      cy += calligH + 8;
    }

    const tTop = cy;
    ctx.save();
    applyLetterSpacing(ctx, config.titleLetterSpacing ?? 2.5, displayTitle);
    ctx.font = `800 ${titleLayout.fontSize}px ${heroFont}`;
    ctx.textAlign = scenicAlign;
    ctx.textBaseline = 'middle';
    titleLayout.lines.forEach((line, idx) => {
      drawHeroTextLine(
        ctx,
        line,
        scenicAnchorX + titleT.offsetX,
        cy + idx * titleLayout.lineHeight + titleLayout.lineHeight * 0.48 + titleT.offsetY,
        titleLayout.fontSize,
        resolvedMaterialFinish,
        config.englishSurahNameColor || '#FFFFFF',
        themeColor,
        effectiveTitleStyle
      );
    });
    ctx.restore();
    cy += titleLayout.height;

    if (subtitleText && !hookT.hidden) {
      const subFont =
        config.titleFontFamily === 'Barlow Condensed'
          ? `'Cinzel', 'Playfair Display', serif`
          : `'Inter', 'Oswald', sans-serif`;
      const subSize = Math.round((config.hookTitleFontSize || (isPortrait ? 24 : 26)));
      ctx.save();
      applyLetterSpacing(ctx, 4.5, subtitleText);
      ctx.font = `600 ${subSize}px ${subFont}`;
      ctx.textAlign = scenicAlign;
      ctx.textBaseline = 'top';
      ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
      ctx.shadowBlur = 14;
      ctx.shadowOffsetY = 2;
      if (config.hookTitleBgStyle === 'glass-card' || config.hookTitleBgStyle === 'solid-banner') {
        const subW = Math.min(maxW, ctx.measureText(subtitleText).width + 44);
        const subPillH = Math.round(subSize * 1.75);
        const subX = getAlignedBoundsX(scenicAnchorX, subW, scenicAlign) + hookT.offsetX;
        const subY = cy + 6 + hookT.offsetY;
        if (config.hookTitleBgStyle === 'glass-card' && config.glassStyle !== 'none') {
          drawGlassPanel(ctx, { kind: 'rect', x: subX, y: subY, width: subW, height: subPillH, radius: subPillH / 2 }, resolveGlassOptions(config, themeColor, { dropShadow: true }));
        } else {
          roundRect(ctx, subX, subY, subW, subPillH, subPillH / 2);
          ctx.fillStyle = config.hookTitleBgColor || 'rgba(10, 14, 22, 0.82)';
          ctx.fill();
        }
        ctx.fillStyle = config.hookTitleColor || 'rgba(248, 250, 252, 0.94)';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(subtitleText, subX + subW / 2, subY + subPillH / 2, subW - 28);
        cy += subPillH + 14;
      } else {
        ctx.fillStyle = config.hookTitleColor || 'rgba(248, 250, 252, 0.94)';
        ctx.fillText(subtitleText, scenicAnchorX + titleT.offsetX, cy + 8 + titleT.offsetY, maxW);
        cy += subH + 10;
      }
      ctx.restore();
    }

    boundsOut.push({
      id: 'title-block',
      label: 'Hero Title',
      kind: 'builtin',
      x: getAlignedBoundsX(scenicAnchorX, titleLayout.width, scenicAlign) + titleT.offsetX,
      y: tTop + titleT.offsetY,
      width: titleLayout.width,
      height: cy - tTop,
      locked: titleT.locked,
    });

    if (quoteData && !quoteT.hidden) {
      const qb = measureAndDrawColumnAyahQuote(
        ctx,
        quoteData.arabic,
        quoteData.translation,
        centerX + quoteT.offsetX,
        cy + 6 + quoteT.offsetY,
        maxW * 0.84,
        'center',
        config,
        themeColor
      );
      boundsOut.push({ id: 'ayah-quote', label: 'Ayah Quote', kind: 'builtin', ...qb, locked: quoteT.locked });
      cy += qb.height + 16;
    }

    if (showInlineReciter) {
      drawReciterCreditLine(
        ctx,
        resolvedReciter,
        centerX,
        cy + 14,
        'center',
        22,
        reciterFontSpec,
        '#FFFFFF',
        themeColor,
        config.showMicIcon !== false,
        maxW
      );
    }
  } else if (layoutMode === 'glass-hero-card') {
    // -----------------------------------------------------------------------
    // GLASS-HERO-CARD: Modern SaaS / Apple Floating Glass Hero Card
    // -----------------------------------------------------------------------
    const calligT = getLayerTransform(config, 'calligraphy');
    const titleT = getLayerTransform(config, 'title-block');
    const quoteT = getLayerTransform(config, 'ayah-quote');
    const badgeT = getLayerTransform(config, 'badge');
    const centerX = w * 0.5;

    // Subtle ambient accent orb behind glass card for vivid optical refraction
    ctx.save();
    const orb = ctx.createRadialGradient(w * 0.5, h * 0.45, 20, w * 0.5, h * 0.45, Math.max(w, h) * 0.48);
    orb.addColorStop(0, `${themeColor}44`);
    orb.addColorStop(0.55, `${themeColor}14`);
    orb.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = orb;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();

    const cardW = isPortrait ? w * 0.88 : isSquare ? w * 0.84 : w * 0.74;
    const innerMaxW = cardW - (isPortrait ? 64 : 96);
    const fontScale = (config.titleFontSizeMultiplier || 1.0) * titleT.scale;
    const titleLayout = layoutAutoFitText(
      ctx,
      resolvedTitle,
      Math.round((isPortrait ? 84 : 78) * fontScale),
      800,
      titleFontSpec,
      innerMaxW,
      2,
      34
    );

    const hasEyebrow = !badgeT.hidden && Boolean(eyebrowText);
    const hasCallig = Boolean(config.showSurahCalligraphy && !calligT.hidden);
    const cSize = Math.round((isPortrait ? 88 : 82) * (config.surahCalligraphyScale || 1.0) * calligT.scale);
    const calligH = hasCallig ? Math.round(cSize * 1.12) : 0;
    const meaningStr =
      config.showHookTitle && config.hookTitleSubtitle
        ? config.hookTitleSubtitle
        : config.showEnglishMeaning && surahEnglishMeaning
        ? surahEnglishMeaning
        : '';
    const meaningH = meaningStr ? 32 : 0;
    const quoteH = quoteData && !quoteT.hidden ? 84 : 0;
    const reciterH = config.showReciterBadge !== false ? 34 : 0;

    const stackH =
      (hasEyebrow ? 56 : 0) +
      (calligH ? calligH + 12 : 0) +
      titleLayout.height +
      meaningH +
      26 +
      (quoteH ? quoteH + 16 : 0) +
      reciterH;

    const padY = isPortrait ? 44 : 38;
    const cardH = Math.min(h - 72, stackH + padY * 2);
    const cardX = centerX - cardW / 2;
    const cardY = (h - cardH) / 2;

    drawGlassPanel(
      ctx,
      {
        kind: 'rect',
        x: cardX,
        y: cardY,
        width: cardW,
        height: cardH,
        radius: config.glassCornerRadius ?? 26,
      },
      resolveGlassOptions(config, themeColor, {
        style: config.glassStyle && config.glassStyle !== 'none' ? config.glassStyle : 'liquid-glass',
        dropShadow: true,
      })
    );

    let cy = getAlignedVerticalY(cardY + 24, cardH - 48, stackH, config.titleVerticalAlign);
    const glassAlign = resolveStackAlign(config, 'center');
    const glassAnchorX = getAlignedAnchorX(cardX + (cardW - innerMaxW) / 2, innerMaxW, glassAlign);

    if (hasEyebrow) {
      const b = drawEyebrowBadge(
        ctx,
        eyebrowText,
        glassAnchorX + badgeT.offsetX,
        cy + badgeT.offsetY,
        glassAlign,
        14,
        bnFont,
        eyebrowColor,
        config.activeBadge,
        config
      );
      boundsOut.push({ id: 'badge', label: 'Status Badge', kind: 'builtin', ...b, locked: badgeT.locked });
      cy += b.height + 24;
    }

    if (hasCallig) {
      await drawCalligraphyCrest(
        ctx,
        config,
        surahLigatureCode,
        calligArabicTitle,
        arFont,
        glassAnchorX + calligT.offsetX,
        cy + calligH * 0.54 + calligT.offsetY,
        cSize,
        glassAlign,
        resolvedMaterialFinish,
        themeColor,
        effectiveCalligraphyStyle,
        boundsOut,
        calligT
      );
      cy += calligH + 10;
    }

    const tTop = cy;
    ctx.save();
    applyLetterSpacing(ctx, config.titleLetterSpacing ?? 1, resolvedTitle);
    ctx.font = `800 ${titleLayout.fontSize}px ${titleFontSpec}`;
    ctx.textAlign = glassAlign;
    ctx.textBaseline = 'middle';
    titleLayout.lines.forEach((line, idx) => {
      drawHeroTextLine(
        ctx,
        line,
        glassAnchorX + titleT.offsetX,
        cy + idx * titleLayout.lineHeight + titleLayout.lineHeight * 0.48 + titleT.offsetY,
        titleLayout.fontSize,
        resolvedMaterialFinish,
        config.englishSurahNameColor,
        themeColor,
        effectiveTitleStyle
      );
    });
    ctx.restore();
    cy += titleLayout.height;

    if (meaningStr) {
      ctx.save();
      ctx.font = '600 20px Inter, sans-serif';
      ctx.fillStyle = subtitleColor;
      ctx.textAlign = glassAlign;
      ctx.textBaseline = 'top';
      ctx.fillText(meaningStr, glassAnchorX + titleT.offsetX, cy + 4 + titleT.offsetY, innerMaxW);
      ctx.restore();
      cy += meaningH;
    }

    boundsOut.push({
      id: 'title-block',
      label: 'Hero Title',
      kind: 'builtin',
      x: getAlignedBoundsX(glassAnchorX, titleLayout.width, glassAlign) + titleT.offsetX,
      y: tTop + titleT.offsetY,
      width: titleLayout.width,
      height: cy - tTop,
      locked: titleT.locked,
    });

    if (showDivider) {
      drawDirectionalRule(ctx, glassAnchorX, cy + 12, Math.min(220, innerMaxW * 0.45), glassAlign, themeColor);
      cy += 26;
    } else {
      cy += 10;
    }

    if (quoteData && !quoteT.hidden) {
      const qb = measureAndDrawColumnAyahQuote(
        ctx,
        quoteData.arabic,
        quoteData.translation,
        glassAnchorX + quoteT.offsetX,
        cy + quoteT.offsetY,
        innerMaxW * 0.92,
        glassAlign,
        config,
        themeColor
      );
      boundsOut.push({ id: 'ayah-quote', label: 'Ayah Quote', kind: 'builtin', ...qb, locked: quoteT.locked });
      cy += qb.height + 14;
    }

    if (config.showReciterBadge !== false) {
      drawReciterCreditLine(
        ctx,
        resolvedReciter,
        glassAnchorX,
        cy + 14,
        glassAlign,
        Math.round(21 * reciterScale),
        reciterFontSpec,
        reciterTextColor,
        themeColor,
        config.showMicIcon !== false,
        innerMaxW
      );
    }
  } else if (layoutMode === 'bento-grid-hero') {
    // -----------------------------------------------------------------------
    // BENTO-GRID-HERO: Modern Linear / Vercel / Apple Modular Bento Tiles
    // -----------------------------------------------------------------------
    const titleT = getLayerTransform(config, 'title-block');
    const badgeT = getLayerTransform(config, 'badge');
    const calligT = getLayerTransform(config, 'calligraphy');
    const quoteT = getLayerTransform(config, 'ayah-quote');

    const pad = isPortrait ? 38 : 44;
    const gap = 18;
    const radius = config.glassCornerRadius ?? 20;
    const glassBase = resolveGlassOptions(config, themeColor, {
      style: config.glassStyle && config.glassStyle !== 'none' ? config.glassStyle : 'deep-glass',
      cornerRadius: radius,
      dropShadow: true,
    });

    const pImg = config.showReciterPortrait !== false ? await resolveAndLoadPortraitImage(config, reciterInfo) : null;

    if (!isPortrait) {
      // Landscape / Square 2-column Bento Grid (reserve top clearance if top corner logo is enabled)
      const hasTopLogo =
        Boolean(config.showChannelLogo && videoConfig.logoPath) &&
        (config.channelLogoPosition || 'top-left') !== 'bottom-center' &&
        (config.channelLogoPosition || 'top-left') !== 'bottom-left';
      const topY = hasTopLogo ? 84 : pad;
      const mainX = pad;
      const mainY = topY;
      const mainW = Math.round((w - pad * 2 - gap) * 0.58);
      const mainH = h - topY - pad;

      const sideX = mainX + mainW + gap;
      const sideW = w - pad - sideX;
      const topTileH = Math.round((mainH - gap) * 0.54);
      const botTileY = mainY + topTileH + gap;
      const botTileH = mainH - topTileH - gap;

      // 1. Main Hero Bento Tile (Left)
      drawGlassPanel(ctx, { kind: 'rect', x: mainX, y: mainY, width: mainW, height: mainH, radius }, glassBase);

      const innerMaxW = mainW - 72;
      const bentoAlign = resolveStackAlign(config, langMode === 'arabic' ? 'right' : 'left');
      const innerX = getAlignedAnchorX(mainX + 36, innerMaxW, bentoAlign) + titleT.offsetX;
      const fontScale = (config.titleFontSizeMultiplier || 1.0) * titleT.scale;
      const titleLayout = layoutAutoFitText(
        ctx,
        resolvedTitle,
        Math.round(74 * fontScale),
        800,
        titleFontSpec,
        innerMaxW,
        2,
        32
      );

      const hasEyebrow = !badgeT.hidden && Boolean(eyebrowText);
      const hasCallig = Boolean(config.showSurahCalligraphy && !calligT.hidden);
      const cSize = Math.round(74 * (config.surahCalligraphyScale || 1.0) * calligT.scale);
      const calligH = hasCallig ? Math.round(cSize * 1.12) : 0;
      const meaningStr = config.showEnglishMeaning && surahEnglishMeaning ? surahEnglishMeaning : '';
      const totalMainH =
        (hasEyebrow ? 54 : 0) +
        (calligH ? calligH + 10 : 0) +
        titleLayout.height +
        (meaningStr ? 32 : 8) +
        24 +
        34;
      let cy = getAlignedVerticalY(mainY + 24, mainH - 48, totalMainH, config.titleVerticalAlign) + titleT.offsetY;

      if (hasEyebrow) {
        const b = drawEyebrowBadge(
          ctx,
          eyebrowText,
          innerX + badgeT.offsetX,
          cy + badgeT.offsetY,
          bentoAlign,
          14,
          bnFont,
          eyebrowColor,
          config.activeBadge,
          config
        );
        boundsOut.push({ id: 'badge', label: 'Status Badge', kind: 'builtin', ...b, locked: badgeT.locked });
        cy += b.height + 24;
      }

      if (hasCallig) {
        await drawCalligraphyCrest(
          ctx,
          config,
          surahLigatureCode,
          calligArabicTitle,
          arFont,
          innerX + calligT.offsetX,
          cy + calligH * 0.54 + calligT.offsetY,
          cSize,
          bentoAlign,
          resolvedMaterialFinish,
          themeColor,
          effectiveCalligraphyStyle,
          boundsOut,
          calligT
        );
        cy += calligH + 10;
      }

      const tTop = cy;
      ctx.save();
      applyLetterSpacing(ctx, config.titleLetterSpacing ?? 0, resolvedTitle);
      ctx.font = `800 ${titleLayout.fontSize}px ${titleFontSpec}`;
      ctx.textAlign = bentoAlign;
      ctx.textBaseline = 'middle';
      titleLayout.lines.forEach((line, idx) => {
        drawHeroTextLine(
          ctx,
          line,
          innerX,
          cy + idx * titleLayout.lineHeight + titleLayout.lineHeight * 0.48,
          titleLayout.fontSize,
          resolvedMaterialFinish,
          config.englishSurahNameColor,
          themeColor,
          effectiveTitleStyle
        );
      });
      ctx.restore();
      cy += titleLayout.height;

      if (meaningStr) {
        ctx.save();
        ctx.font = '600 19px Inter, sans-serif';
        ctx.fillStyle = 'rgba(226, 232, 240, 0.85)';
        ctx.textAlign = bentoAlign;
        ctx.textBaseline = 'top';
        ctx.fillText(meaningStr, innerX, cy + 4, innerMaxW);
        ctx.restore();
        cy += 32;
      } else {
        cy += 8;
      }

      boundsOut.push({
        id: 'title-block',
        label: 'Hero Tile',
        kind: 'builtin',
        x: getAlignedBoundsX(innerX, titleLayout.width, bentoAlign),
        y: tTop,
        width: titleLayout.width,
        height: cy - tTop,
        locked: titleT.locked,
      });

      // Accent rule + reciter credit
      if (showDivider) {
        drawDirectionalRule(ctx, innerX, cy + 8, 72, bentoAlign, themeColor);
        cy += 24;
      } else {
        cy += 10;
      }

      if (config.showReciterBadge !== false) {
        drawReciterCreditLine(
          ctx,
          resolvedReciter,
          innerX,
          cy + 14,
          bentoAlign,
          Math.round(22 * reciterScale),
          reciterFontSpec,
          reciterTextColor,
          themeColor,
          config.showMicIcon !== false,
          innerMaxW
        );
      }

      // 2. Top Right Bento Tile (Portrait OR Medallion Spec Card)
      drawGlassPanel(ctx, { kind: 'rect', x: sideX, y: mainY, width: sideW, height: topTileH, radius }, glassBase);
      if (pImg) {
        ctx.save();
        roundRect(ctx, sideX + 6, mainY + 6, sideW - 12, topTileH - 12, Math.max(8, radius - 6));
        ctx.clip();
        const crop = computeFaceSafeCoverCrop(pImg.naturalWidth, pImg.naturalHeight, sideW - 12, topTileH - 12);
        applyPortraitLightingAndWarmth(
          ctx,
          pImg,
          crop.sx,
          crop.sy,
          crop.sw,
          crop.sh,
          sideX + 6,
          mainY + 6,
          sideW - 12,
          topTileH - 12,
          config
        );
        const botFade = ctx.createLinearGradient(0, mainY + topTileH * 0.62, 0, mainY + topTileH);
        botFade.addColorStop(0, 'rgba(0,0,0,0)');
        botFade.addColorStop(1, 'rgba(5, 8, 16, 0.78)');
        ctx.fillStyle = botFade;
        ctx.fillRect(sideX + 6, mainY + topTileH * 0.62, sideW - 12, topTileH * 0.38);

        ctx.font = `700 18px ${arFont}`;
        ctx.fillStyle = '#F8FAFC';
        ctx.textAlign = 'right';
        ctx.direction = 'rtl';
        ctx.textBaseline = 'bottom';
        ctx.fillText(surahArabicTitle, sideX + sideW - 18, mainY + topTileH - 16, sideW - 36);
        ctx.restore();
      } else {
        const mCx = sideX + sideW / 2;
        const mCy = mainY + topTileH * 0.45;
        await drawCalligraphyCrest(
          ctx,
          config,
          surahLigatureCode,
          calligArabicTitle,
          arFont,
          mCx,
          mCy,
          104,
          'center',
          resolvedMaterialFinish,
          themeColor,
          effectiveCalligraphyStyle,
          boundsOut,
          calligT,
          true
        );
        ctx.save();
        ctx.font = '700 14px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = 'rgba(226, 232, 240, 0.85)';
        ctx.fillText(ayahRangeText.toUpperCase(), mCx, mainY + topTileH - 28, sideW - 28);
        ctx.restore();
      }

      // 3. Bottom Right Bento Tile (Featured Ayah Quote OR Hook / Spec Tile)
      drawGlassPanel(ctx, { kind: 'rect', x: sideX, y: botTileY, width: sideW, height: botTileH, radius }, glassBase);
      if (quoteData && !quoteT.hidden) {
        const qLayout = layoutAutoFitText(
          ctx,
          `﴿ ${quoteData.arabic} ﴾`,
          24,
          700,
          arFont,
          sideW - 36,
          2,
          15
        );
        const trLayout =
          quoteData.translation && config.ayahQuoteShowTranslation !== false
            ? layoutAutoFitText(
                ctx,
                `“${quoteData.translation}”`,
                14,
                500,
                `'Hind Siliguri', 'Inter', sans-serif`,
                sideW - 36,
                2,
                11
              )
            : null;
        const qTotalH = qLayout.height + (trLayout ? trLayout.height + 8 : 0);
        let qy = botTileY + (botTileH - qTotalH) / 2;
        ctx.save();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = `700 ${qLayout.fontSize}px ${arFont}`;
        ctx.fillStyle = '#FEF3C7';
        qLayout.lines.forEach((line, idx) => {
          ctx.fillText(line, sideX + sideW / 2, qy + qLayout.lineHeight * (idx + 0.5));
        });
        if (trLayout) {
          qy += qLayout.height + 8;
          ctx.font = `500 ${trLayout.fontSize}px 'Hind Siliguri', 'Inter', sans-serif`;
          ctx.fillStyle = 'rgba(226, 232, 240, 0.88)';
          trLayout.lines.forEach((line, idx) => {
            ctx.fillText(line, sideX + sideW / 2, qy + trLayout.lineHeight * (idx + 0.5));
          });
        }
        ctx.restore();
      } else {
        const hText = config.hookTitleText || 'HEART SOOTHING RECITATION';
        const hSub = config.hookTitleSubtitle || ayahRangeText;
        ctx.save();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const hl = layoutAutoFitText(ctx, hText, 22, 700, bnFont, sideW - 36, 2, 14);
        ctx.font = `700 ${hl.fontSize}px ${bnFont}`;
        ctx.fillStyle = config.hookTitleColor || '#FDE68A';
        const startY = botTileY + botTileH / 2 - (hSub ? 14 : 0);
        hl.lines.forEach((line, idx) => {
          ctx.fillText(line, sideX + sideW / 2, startY + (idx - (hl.lines.length - 1) / 2) * hl.lineHeight);
        });
        if (hSub) {
          ctx.font = '500 14px Inter, sans-serif';
          ctx.fillStyle = 'rgba(226, 232, 240, 0.85)';
          ctx.fillText(hSub, sideX + sideW / 2, botTileY + botTileH / 2 + hl.height * 0.5 + 10, sideW - 36);
        }
        ctx.restore();
      }
    } else {
      // 9:16 Vertical Bento Stack
      const tileW = w - pad * 2;
      const topH = Math.round(h * 0.32);
      const midY = pad + topH + gap;
      const midH = Math.round(h * 0.36);
      const botY = midY + midH + gap;
      const botH = h - pad - botY;

      drawGlassPanel(ctx, { kind: 'rect', x: pad, y: pad, width: tileW, height: topH, radius }, glassBase);
      if (pImg) {
        ctx.save();
        roundRect(ctx, pad + 6, pad + 6, tileW - 12, topH - 12, Math.max(8, radius - 6));
        ctx.clip();
        const crop = computeFaceSafeCoverCrop(pImg.naturalWidth, pImg.naturalHeight, tileW - 12, topH - 12);
        applyPortraitLightingAndWarmth(ctx, pImg, crop.sx, crop.sy, crop.sw, crop.sh, pad + 6, pad + 6, tileW - 12, topH - 12, config);
        ctx.restore();
      } else {
        await drawCalligraphyCrest(
          ctx,
          config,
          surahLigatureCode,
          calligArabicTitle,
          arFont,
          w / 2,
          pad + topH / 2,
          140,
          'center',
          resolvedMaterialFinish,
          themeColor,
          effectiveCalligraphyStyle,
          boundsOut,
          calligT,
          true
        );
      }

      drawGlassPanel(ctx, { kind: 'rect', x: pad, y: midY, width: tileW, height: midH, radius }, glassBase);
      const tLayout = layoutAutoFitText(ctx, resolvedTitle, 86, 800, titleFontSpec, tileW - 64, 2, 36);
      ctx.save();
      ctx.font = `800 ${tLayout.fontSize}px ${titleFontSpec}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      tLayout.lines.forEach((line, idx) => {
        drawHeroTextLine(ctx, line, w / 2, midY + midH * 0.42 + (idx - (tLayout.lines.length - 1) / 2) * tLayout.lineHeight, tLayout.fontSize, resolvedMaterialFinish, config.englishSurahNameColor, themeColor, effectiveTitleStyle);
      });
      ctx.restore();
      if (config.showReciterBadge !== false) {
        drawReciterCreditLine(ctx, resolvedReciter, w / 2, midY + midH - 54, 'center', Math.round(28 * reciterScale), reciterFontSpec, reciterTextColor, themeColor, config.showMicIcon !== false, tileW - 64);
      }

      drawGlassPanel(ctx, { kind: 'rect', x: pad, y: botY, width: tileW, height: botH, radius }, glassBase);
      if (quoteData && !quoteT.hidden) {
        measureAndDrawColumnAyahQuote(ctx, quoteData.arabic, quoteData.translation, w / 2, botY + 34, tileW - 48, 'center', config, themeColor);
      }
    }
  } else if (layoutMode === 'split-glass-hero') {
    // -----------------------------------------------------------------------
    // SPLIT-GLASS-HERO: Asymmetric Web Split Hero (Glass Sidebar Panel + Open Showcase)
    // -----------------------------------------------------------------------
    const titleT = getLayerTransform(config, 'title-block');
    const badgeT = getLayerTransform(config, 'badge');
    const calligT = getLayerTransform(config, 'calligraphy');
    const quoteT = getLayerTransform(config, 'ayah-quote');

    const portraitRight = (config.reciterPortraitPosition || 'right') === 'right';
    await renderReciterPortraitLayer(ctx, w, h, config, reciterInfo, themeColor, boundsOut, warningsOut);

    if (config.directionalShadowRamp !== false && !isPortrait) {
      const rampOpacity = Math.min(0.95, Math.max(0.2, config.directionalShadowOpacity ?? 0.88));
      const rampW = w * Math.min(0.9, Math.max(0.4, config.directionalShadowWidth ?? 0.62));
      const isRight = (config.reciterPortraitPosition || 'right') === 'right';
      ctx.save();
      const grad = isRight
        ? ctx.createLinearGradient(0, 0, rampW, 0)
        : ctx.createLinearGradient(w, 0, w - rampW, 0);
      grad.addColorStop(0, `rgba(5, 8, 16, ${rampOpacity})`);
      grad.addColorStop(0.55, `rgba(5, 8, 16, ${(rampOpacity * 0.72).toFixed(3)})`);
      grad.addColorStop(1, 'rgba(5, 8, 16, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(isRight ? 0 : w - rampW, 0, rampW, h);
      ctx.restore();
    }

    const hasTopLogo =
      !isPortrait &&
      Boolean(config.showChannelLogo && videoConfig.logoPath) &&
      (config.channelLogoPosition || 'top-left') !== 'bottom-center' &&
      (config.channelLogoPosition || 'top-left') !== 'bottom-left';
    const panelPad = isPortrait ? 32 : 34;
    const panelTopY = hasTopLogo ? 86 : panelPad;
    const panelW = isPortrait ? w - panelPad * 2 : Math.round(w * 0.47);
    const panelH = isPortrait ? Math.round(h * 0.48) : h - panelTopY - panelPad;
    const panelX = isPortrait ? panelPad : portraitRight ? panelPad : w - panelPad - panelW;
    const panelY = isPortrait ? h - panelPad - panelH : panelTopY;

    drawGlassPanel(
      ctx,
      {
        kind: 'rect',
        x: panelX,
        y: panelY,
        width: panelW,
        height: panelH,
        radius: config.glassCornerRadius ?? 22,
      },
      resolveGlassOptions(config, themeColor, {
        style: config.glassStyle && config.glassStyle !== 'none' ? config.glassStyle : 'frosted-glass',
        dropShadow: true,
      })
    );

    const innerMaxW = panelW - 68;
    const panelAlign = resolveStackAlign(
      config,
      langMode === 'arabic' && !portraitRight ? 'right' : 'left'
    );
    const innerX = getAlignedAnchorX(panelX + 34, innerMaxW, panelAlign) + titleT.offsetX;
    const fontScale = (config.titleFontSizeMultiplier || 1.0) * titleT.scale;
    const titleLayout = layoutAutoFitText(ctx, resolvedTitle, Math.round(72 * fontScale), 800, titleFontSpec, innerMaxW, 2, 32);

    const hasEyebrow = !badgeT.hidden && Boolean(eyebrowText);
    const hasCallig = Boolean(config.showSurahCalligraphy && !calligT.hidden);
    const cSize = Math.round(72 * (config.surahCalligraphyScale || 1.0) * calligT.scale);
    const calligH = hasCallig ? Math.round(cSize * 1.10) : 0;
    const meaningStr = config.showEnglishMeaning && surahEnglishMeaning ? surahEnglishMeaning : '';
    const quoteH = quoteData && !quoteT.hidden ? 84 : 0;
    const totalH =
      (hasEyebrow ? 54 : 0) +
      (calligH ? calligH + 8 : 0) +
      titleLayout.height +
      (meaningStr ? 30 : 8) +
      24 +
      32 +
      (quoteH ? quoteH + 14 : 0);

    let cy = getAlignedVerticalY(panelY + 20, panelH - 40, totalH, config.titleVerticalAlign) + titleT.offsetY;

    if (hasEyebrow) {
      const b = drawEyebrowBadge(ctx, eyebrowText, innerX + badgeT.offsetX, cy + badgeT.offsetY, panelAlign, 14, bnFont, eyebrowColor, config.activeBadge, config);
      boundsOut.push({ id: 'badge', label: 'Status Badge', kind: 'builtin', ...b, locked: badgeT.locked });
      cy += b.height + 24;
    }

    if (hasCallig) {
      await drawCalligraphyCrest(
        ctx,
        config,
        surahLigatureCode,
        calligArabicTitle,
        arFont,
        innerX + calligT.offsetX,
        cy + calligH * 0.54 + calligT.offsetY,
        cSize,
        panelAlign,
        resolvedMaterialFinish,
        themeColor,
        effectiveCalligraphyStyle,
        boundsOut,
        calligT
      );
      cy += calligH + 8;
    }

    const tTop = cy;
    ctx.save();
    applyLetterSpacing(ctx, config.titleLetterSpacing ?? 0, resolvedTitle);
    ctx.font = `800 ${titleLayout.fontSize}px ${titleFontSpec}`;
    ctx.textAlign = panelAlign;
    ctx.textBaseline = 'middle';
    titleLayout.lines.forEach((line, idx) => {
      drawHeroTextLine(ctx, line, innerX, cy + idx * titleLayout.lineHeight + titleLayout.lineHeight * 0.48, titleLayout.fontSize, resolvedMaterialFinish, config.englishSurahNameColor, themeColor, effectiveTitleStyle);
    });
    ctx.restore();
    cy += titleLayout.height;

    if (meaningStr) {
      ctx.save();
      ctx.font = '600 19px Inter, sans-serif';
      ctx.fillStyle = 'rgba(226, 232, 240, 0.85)';
      ctx.textAlign = panelAlign;
      ctx.textBaseline = 'top';
      ctx.fillText(meaningStr, innerX, cy + 4, innerMaxW);
      ctx.restore();
      cy += 30;
    } else {
      cy += 8;
    }

    boundsOut.push({ id: 'title-block', label: 'Hero Panel', kind: 'builtin', x: getAlignedBoundsX(innerX, titleLayout.width, panelAlign), y: tTop, width: titleLayout.width, height: cy - tTop, locked: titleT.locked });

    if (showDivider) {
      drawDirectionalRule(ctx, innerX, cy + 8, 68, panelAlign, themeColor);
      cy += 24;
    } else {
      cy += 10;
    }

    if (config.showReciterBadge !== false) {
      drawReciterCreditLine(ctx, resolvedReciter, innerX, cy + 12, panelAlign, Math.round(21 * reciterScale), reciterFontSpec, reciterTextColor, themeColor, config.showMicIcon !== false, innerMaxW);
      cy += 36;
    }

    if (quoteData && !quoteT.hidden) {
      const qb = measureAndDrawColumnAyahQuote(ctx, quoteData.arabic, quoteData.translation, innerX + quoteT.offsetX, cy + 8 + quoteT.offsetY, innerMaxW, panelAlign, config, themeColor);
      boundsOut.push({ id: 'ayah-quote', label: 'Ayah Quote', kind: 'builtin', ...qb, locked: quoteT.locked });
    }
  } else if (layoutMode === 'spotlight-aurora') {
    // -----------------------------------------------------------------------
    // SPOTLIGHT-AURORA: Raycast / Vercel Dark Aurora Spotlight + Floating Glass Dock
    // -----------------------------------------------------------------------
    const calligT = getLayerTransform(config, 'calligraphy');
    const titleT = getLayerTransform(config, 'title-block');
    const badgeT = getLayerTransform(config, 'badge');
    const centerX = w * 0.5;
    const maxW = w * 0.84;

    // Overhead spotlight beam
    ctx.save();
    const beam = ctx.createRadialGradient(centerX, -h * 0.08, 10, centerX, h * 0.25, Math.max(w, h) * 0.72);
    beam.addColorStop(0, `${themeColor}38`);
    beam.addColorStop(0.45, `${themeColor}12`);
    beam.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = beam;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();

    const fontScale = (config.titleFontSizeMultiplier || 1.0) * titleT.scale;
    const titleLayout = layoutAutoFitText(ctx, resolvedTitle, Math.round((isPortrait ? 94 : 92) * fontScale), 800, titleFontSpec, maxW, 2, 36);
    const hasEyebrow = !badgeT.hidden && Boolean(eyebrowText);
    const hasCallig = Boolean(config.showSurahCalligraphy && !calligT.hidden);
    const cSize = Math.round(90 * (config.surahCalligraphyScale || 1.0) * calligT.scale);
    const calligH = hasCallig ? Math.round(cSize * 1.12) : 0;
    const subStr = config.showHookTitle && config.hookTitleSubtitle ? config.hookTitleSubtitle : surahEnglishMeaning;
    const subH = subStr ? 32 : 0;
    const dockH = 62;

    const totalH =
      (hasEyebrow ? 56 : 0) +
      (calligH ? calligH + 10 : 0) +
      titleLayout.height +
      subH +
      32 +
      dockH;

    let cy = getAlignedVerticalY(44, h - 88, totalH, config.titleVerticalAlign);
    const auroraAlign = resolveStackAlign(config, 'center');
    const auroraAnchorX = getAlignedAnchorX((w - maxW) / 2, maxW, auroraAlign);

    if (hasEyebrow) {
      const b = drawEyebrowBadge(ctx, eyebrowText, auroraAnchorX + badgeT.offsetX, cy + badgeT.offsetY, auroraAlign, 14, bnFont, eyebrowColor, config.activeBadge, config);
      boundsOut.push({ id: 'badge', label: 'Status Badge', kind: 'builtin', ...b, locked: badgeT.locked });
      cy += b.height + 24;
    }

    if (hasCallig) {
      await drawCalligraphyCrest(
        ctx,
        config,
        surahLigatureCode,
        calligArabicTitle,
        arFont,
        auroraAnchorX + calligT.offsetX,
        cy + calligH * 0.54 + calligT.offsetY,
        cSize,
        auroraAlign,
        resolvedMaterialFinish,
        themeColor,
        effectiveCalligraphyStyle,
        boundsOut,
        calligT
      );
      cy += calligH + 10;
    }

    const tTop = cy;
    ctx.save();
    applyLetterSpacing(ctx, config.titleLetterSpacing ?? 1.5, resolvedTitle);
    ctx.font = `800 ${titleLayout.fontSize}px ${titleFontSpec}`;
    ctx.textAlign = auroraAlign;
    ctx.textBaseline = 'middle';
    titleLayout.lines.forEach((line, idx) => {
      drawHeroTextLine(ctx, line, auroraAnchorX + titleT.offsetX, cy + idx * titleLayout.lineHeight + titleLayout.lineHeight * 0.48 + titleT.offsetY, titleLayout.fontSize, resolvedMaterialFinish, config.englishSurahNameColor, themeColor, effectiveTitleStyle);
    });
    ctx.restore();
    cy += titleLayout.height;

    if (subStr) {
      ctx.save();
      ctx.font = '500 21px Inter, sans-serif';
      ctx.fillStyle = subtitleColor;
      ctx.textAlign = auroraAlign;
      ctx.textBaseline = 'top';
      ctx.fillText(subStr, auroraAnchorX + titleT.offsetX, cy + 4 + titleT.offsetY, maxW);
      ctx.restore();
      cy += subH;
    }

    boundsOut.push({ id: 'title-block', label: 'Aurora Hero Title', kind: 'builtin', x: getAlignedBoundsX(auroraAnchorX, titleLayout.width, auroraAlign) + titleT.offsetX, y: tTop + titleT.offsetY, width: titleLayout.width, height: cy - tTop, locked: titleT.locked });

    // Bottom floating Glass Dock
    cy += 24;
    const dockText =
      config.showAyahRangeBadge && ayahRangeText
        ? `${resolvedReciter}   •   ${ayahRangeText}`
        : resolvedReciter;
    ctx.save();
    ctx.font = `600 20px ${reciterFontSpec}`;
    const dockW = Math.min(maxW, Math.max(320, ctx.measureText(dockText).width + 92));
    const dockX = centerX - dockW / 2;
    ctx.restore();

    drawGlassPanel(
      ctx,
      { kind: 'rect', x: dockX, y: cy, width: dockW, height: dockH, radius: dockH / 2 },
      resolveGlassOptions(config, themeColor, {
        style: config.glassStyle && config.glassStyle !== 'none' ? config.glassStyle : 'tinted-glass',
        dropShadow: true,
      })
    );
    drawReciterCreditLine(ctx, dockText, centerX, cy + dockH / 2, 'center', Math.round(20 * reciterScale), reciterFontSpec, reciterTextColor, themeColor, config.showMicIcon !== false, dockW - 36);
  } else if (layoutMode === 'high-impact-focus') {
    // -----------------------------------------------------------------------
    // HIGH-IMPACT-FOCUS: Mobile Editorial Contrast with Vertical Gold Pillar
    // -----------------------------------------------------------------------
    const titleT = getLayerTransform(config, 'title-block');
    const badgeT = getLayerTransform(config, 'badge');
    const hookT = getLayerTransform(config, 'hook-card');
    await renderReciterPortraitLayer(ctx, w, h, config, reciterInfo, themeColor, boundsOut, warningsOut);

    if (config.directionalShadowRamp !== false) {
      const rampOpacity = Math.min(0.96, Math.max(0.2, config.directionalShadowOpacity ?? 0.88));
      ctx.save();
      if (isPortrait) {
        // Bottom-up vertical contrast ramp for 9:16 Shorts so text below portrait stays razor legible
        const grad = ctx.createLinearGradient(0, h * 0.36, 0, h * 0.72);
        grad.addColorStop(0, 'rgba(5, 8, 16, 0)');
        grad.addColorStop(0.55, `rgba(5, 8, 16, ${(rampOpacity * 0.82).toFixed(3)})`);
        grad.addColorStop(1, `rgba(5, 8, 16, ${Math.min(0.98, rampOpacity * 1.08).toFixed(3)})`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, h * 0.36, w, h * 0.64);
      } else {
        const rampW = w * Math.min(0.9, Math.max(0.4, config.directionalShadowWidth ?? 0.62));
        const isRight = (config.reciterPortraitPosition || 'right') === 'right';
        const grad = isRight
          ? ctx.createLinearGradient(0, 0, rampW, 0)
          : ctx.createLinearGradient(w, 0, w - rampW, 0);
        grad.addColorStop(0, `rgba(5, 8, 16, ${rampOpacity})`);
        grad.addColorStop(0.55, `rgba(5, 8, 16, ${(rampOpacity * 0.72).toFixed(3)})`);
        grad.addColorStop(1, 'rgba(5, 8, 16, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(isRight ? 0 : w - rampW, 0, rampW, h);
      }
      ctx.restore();
    }

    const isRightPortraitHI = (config.reciterPortraitPosition || 'right') === 'right';
    const maxW = isPortrait ? w * 0.81 : w * 0.46;
    const zoneLeftHI = isPortrait ? w * 0.095 : isRightPortraitHI ? w * 0.07 : w * 0.47;
    const hiAlign = resolveStackAlign(
      config,
      !isPortrait && !isRightPortraitHI && langMode === 'arabic' ? 'right' : 'left'
    );
    const anchorX = getAlignedAnchorX(zoneLeftHI, maxW, hiAlign) + titleT.offsetX;
    const fontScale = (config.titleFontSizeMultiplier || 1.0) * titleT.scale;
    const titleLayout = layoutAutoFitText(ctx, resolvedTitle, Math.round((isPortrait ? 104 : 96) * fontScale), 800, titleFontSpec, maxW, 2, 38);

    const hasHook = Boolean(config.showHookTitle && config.hookTitleText && !hookT.hidden);
    const hasEyebrow = !badgeT.hidden && Boolean(eyebrowText);
    const stackH = (hasEyebrow ? 46 : 0) + titleLayout.height + 18 + (hasHook ? 54 : 0) + 38;
    let cy =
      (isPortrait
        ? Math.max(54, h * 0.59)
        : getAlignedVerticalY(54, h - 108, stackH, config.titleVerticalAlign)) + titleT.offsetY;

    // Glowing vertical pillar alongside text stack (theme-aware metallic gradient)
    ctx.save();
    const isGoldTheme = /^#(f59e0b|fbbf24|eab308|d97706|f5b041)/i.test(themeColor);
    const pillarGrad = isGoldTheme
      ? createVerticalLiquidGold(ctx, cy, cy + stackH)
      : (() => {
          const g = ctx.createLinearGradient(0, cy, 0, cy + stackH);
          g.addColorStop(0, '#FFFFFF');
          g.addColorStop(0.45, themeColor);
          g.addColorStop(1, colorWithAlpha(themeColor, 0.35));
          return g;
        })();
    ctx.fillStyle = pillarGrad;
    ctx.shadowColor = themeColor;
    ctx.shadowBlur = 16;
    const pillarX = hiAlign === 'right' ? anchorX + 20 : hiAlign === 'center' ? zoneLeftHI - 26 + titleT.offsetX : anchorX - 26;
    roundRect(ctx, pillarX, cy + 4, 6, Math.min(stackH - 8, h * 0.55), 3);
    ctx.fill();
    ctx.restore();

    if (hasEyebrow) {
      const b = drawEyebrowBadge(ctx, eyebrowText, anchorX + badgeT.offsetX, cy + badgeT.offsetY, hiAlign, 15, bnFont, eyebrowColor, config.activeBadge, config);
      boundsOut.push({ id: 'badge', label: 'Status Badge', kind: 'builtin', ...b, locked: badgeT.locked });
      cy += b.height + 14;
    }

    const tTop = cy;
    ctx.save();
    applyLetterSpacing(ctx, config.titleLetterSpacing ?? 0, resolvedTitle);
    ctx.font = `800 ${titleLayout.fontSize}px ${titleFontSpec}`;
    ctx.textAlign = hiAlign;
    ctx.textBaseline = 'middle';
    titleLayout.lines.forEach((line, idx) => {
      drawHeroTextLine(ctx, line, anchorX, cy + idx * titleLayout.lineHeight + titleLayout.lineHeight * 0.48, titleLayout.fontSize, resolvedMaterialFinish, config.englishSurahNameColor, themeColor, effectiveTitleStyle);
    });
    ctx.restore();
    cy += titleLayout.height + 14;

    boundsOut.push({ id: 'title-block', label: 'High-Contrast Title', kind: 'builtin', x: getAlignedBoundsX(anchorX, titleLayout.width, hiAlign), y: tTop, width: titleLayout.width, height: cy - tTop, locked: titleT.locked });

    if (hasHook) {
      const hookFs = Math.round(Math.max(15, Math.min(30, config.hookTitleFontSize || 20)));
      ctx.save();
      ctx.font = `700 ${hookFs}px ${bnFont}`;
      const pillW = Math.min(maxW, ctx.measureText(config.hookTitleText).width + 38);
      const pillH = Math.round(hookFs * 2.15);
      ctx.restore();
      const pillX = getAlignedBoundsX(anchorX, pillW, hiAlign) + hookT.offsetX;
      const pillY = cy + hookT.offsetY;
      drawGlassPanel(
        ctx,
        { kind: 'rect', x: pillX, y: pillY, width: pillW, height: pillH, radius: 12 },
        resolveGlassOptions(config, themeColor, { dropShadow: true })
      );
      ctx.save();
      if (isRtlScriptText(config.hookTitleText)) ctx.direction = 'rtl';
      ctx.font = `700 ${hookFs}px ${bnFont}`;
      ctx.fillStyle = config.hookTitleColor || '#FDE68A';
      ctx.textAlign = hiAlign;
      ctx.textBaseline = 'middle';
      const hookTextX = hiAlign === 'center' ? pillX + pillW / 2 : hiAlign === 'right' ? pillX + pillW - 18 : pillX + 18;
      ctx.fillText(config.hookTitleText, hookTextX, pillY + pillH / 2, pillW - 32);
      ctx.restore();
      cy += pillH + 14;
    }

    if (config.showReciterBadge !== false) {
      drawReciterCreditLine(ctx, resolvedReciter, anchorX, cy + 14, hiAlign, Math.round(24 * reciterScale), reciterFontSpec, reciterTextColor, themeColor, config.showMicIcon !== false, maxW);
    }
  } else {
    // -----------------------------------------------------------------------
    // CINEMATIC-HERO: Monumental Centered Editorial Stage
    // -----------------------------------------------------------------------
    const calligT = getLayerTransform(config, 'calligraphy');
    const titleT = getLayerTransform(config, 'title-block');
    const quoteT = getLayerTransform(config, 'ayah-quote');
    const centerX = w * 0.5;
    const maxW = w * 0.82;
    const fontScale = (config.titleFontSizeMultiplier || 1.0) * titleT.scale;
    const titleLayout = layoutAutoFitText(
      ctx,
      resolvedTitle,
      Math.round((isPortrait ? 92 : 88) * fontScale),
      800,
      titleFontSpec,
      maxW,
      2,
      36
    );

    const hasCallig = Boolean(config.showSurahCalligraphy && !calligT.hidden);
    const calligH = hasCallig ? 90 : 0;
    const meaningH = config.showEnglishMeaning && surahEnglishMeaning ? 32 : 0;
    const quoteH = quoteData && !quoteT.hidden ? 86 : 0;
    const totalH = (calligH ? calligH + 14 : 0) + titleLayout.height + meaningH + 28 + (quoteH ? quoteH + 18 : 0) + 34;
    let cy = getAlignedVerticalY(48, h - 96, totalH, config.titleVerticalAlign);
    const cinAlign = resolveStackAlign(config, 'center');
    const cinAnchorX = getAlignedAnchorX((w - maxW) / 2, maxW, cinAlign);

    if (config.glassHeroFrame && config.glassStyle && config.glassStyle !== 'none') {
      const cardW = Math.min(w - 80, Math.max(titleLayout.width + 130, 620));
      drawGlassPanel(
        ctx,
        {
          kind: 'rect',
          x: centerX - cardW / 2,
          y: cy - 28,
          width: cardW,
          height: totalH + 56,
          radius: config.glassCornerRadius ?? 24,
        },
        resolveGlassOptions(config, themeColor, { dropShadow: true })
      );
    }

    if (hasCallig) {
      const cSize = Math.round(92 * (config.surahCalligraphyScale || 1.0) * calligT.scale);
      await drawCalligraphyCrest(
        ctx,
        config,
        surahLigatureCode,
        calligArabicTitle,
        arFont,
        cinAnchorX + calligT.offsetX,
        cy + calligH * 0.50 + calligT.offsetY,
        cSize,
        cinAlign,
        resolvedMaterialFinish,
        themeColor,
        effectiveCalligraphyStyle,
        boundsOut,
        calligT
      );
      cy += calligH + 10;
    }

    const tTop = cy;
    ctx.save();
    applyLetterSpacing(ctx, config.titleLetterSpacing ?? 2, resolvedTitle);
    ctx.font = `800 ${titleLayout.fontSize}px ${titleFontSpec}`;
    ctx.textAlign = cinAlign;
    ctx.textBaseline = 'middle';
    titleLayout.lines.forEach((line, idx) => {
      drawHeroTextLine(
        ctx,
        line,
        cinAnchorX + titleT.offsetX,
        cy + idx * titleLayout.lineHeight + titleLayout.lineHeight * 0.48 + titleT.offsetY,
        titleLayout.fontSize,
        resolvedMaterialFinish,
        config.englishSurahNameColor,
        themeColor,
        effectiveTitleStyle
      );
    });
    ctx.restore();
    cy += titleLayout.height;

    if (config.showEnglishMeaning && surahEnglishMeaning) {
      ctx.save();
      ctx.font = '600 22px Inter, sans-serif';
      ctx.fillStyle = subtitleColor;
      ctx.textAlign = cinAlign;
      ctx.textBaseline = 'top';
      ctx.fillText(surahEnglishMeaning, cinAnchorX + titleT.offsetX, cy + 4 + titleT.offsetY, maxW);
      ctx.restore();
      cy += 34;
    }

    boundsOut.push({
      id: 'title-block',
      label: 'Hero Title',
      kind: 'builtin',
      x: getAlignedBoundsX(cinAnchorX, titleLayout.width, cinAlign) + titleT.offsetX,
      y: tTop + titleT.offsetY,
      width: titleLayout.width,
      height: cy - tTop,
      locked: titleT.locked,
    });

    if (showDivider) {
      drawDirectionalRule(ctx, cinAnchorX, cy + 12, 200, cinAlign, themeColor);
      cy += 28;
    } else {
      cy += 12;
    }

    if (quoteData && !quoteT.hidden) {
      const qb = measureAndDrawColumnAyahQuote(
        ctx,
        quoteData.arabic,
        quoteData.translation,
        cinAnchorX + quoteT.offsetX,
        cy + quoteT.offsetY,
        maxW * 0.85,
        cinAlign,
        config,
        themeColor
      );
      boundsOut.push({ id: 'ayah-quote', label: 'Ayah Quote', kind: 'builtin', ...qb, locked: quoteT.locked });
      cy += qb.height + 16;
    }

    if (config.showReciterBadge !== false) {
      drawReciterCreditLine(
        ctx,
        resolvedReciter,
        cinAnchorX,
        cy + 12,
        cinAlign,
        Math.round(23 * reciterScale),
        reciterFontSpec,
        reciterTextColor,
        themeColor,
        config.showMicIcon !== false,
        maxW
      );
    }
  }

  // =========================================================================
  // STEP 3: CHANNEL LOGO WATERMARK LAYER (Supports top-left, top-right, bottom-left, bottom-center)
  // =========================================================================
  const logoT = getLayerTransform(config, 'channel-logo');
  const pos = config.channelLogoPosition || 'top-left';
  const channelLabelText = videoConfig.channelHandle?.trim() || '';

  if (config.showChannelLogo && !logoT.hidden && (videoConfig.logoPath || (pos === 'bottom-center' && channelLabelText))) {
    try {
      let logoImg: HTMLImageElement | null = null;
      if (videoConfig.logoPath) {
        logoImg = await loadCachedImage(videoConfig.logoPath);
        if (!logoImg.naturalWidth || !logoImg.naturalHeight) logoImg = null;
      }

      if (pos === 'bottom-center') {
        // Nafee / Zikrullah Signature Bottom-Center Channel Identity Dock
        const size = (config.channelLogoSize || 46) * logoT.scale;
        const centerX = w * 0.5 + logoT.offsetX;
        const hasLogo = Boolean(logoImg);
        const dockCenterY = h - (hasLogo ? 46 : 38) + logoT.offsetY;

        if (logoImg) {
          const ly = dockCenterY - size - (channelLabelText ? 18 : 0);
          const lx = centerX - size / 2;
          ctx.save();
          ctx.globalAlpha = config.channelLogoOpacity ?? 0.96;
          roundRect(ctx, lx, ly, size, size, size * 0.24);
          ctx.clip();
          ctx.drawImage(logoImg, lx, ly, size, size);
          ctx.restore();

          if (config.channelLogoGoldRing !== false) {
            ctx.save();
            ctx.strokeStyle = createVerticalLiquidGold(ctx, ly, ly + size);
            ctx.lineWidth = 1.8;
            roundRect(ctx, lx, ly, size, size, size * 0.24);
            ctx.stroke();
            ctx.restore();
          }
        }

        const displayChannel = (channelLabelText || resolvedReciter).toUpperCase();
        ctx.save();
        ctx.font = '700 16px Inter, sans-serif';
        applyLetterSpacing(ctx, 2.2);
        const textW = ctx.measureText(displayChannel).width;
        const micW = config.showMicIcon !== false ? 22 : 0;
        const pillW = textW + micW + 34;
        const pillH = 34;
        const pillX = centerX - pillW / 2;
        const pillY = dockCenterY - pillH / 2 + (logoImg ? 12 : 0);
        ctx.restore();

        if (config.glassStyle && config.glassStyle !== 'none') {
          drawGlassPanel(
            ctx,
            { kind: 'rect', x: pillX, y: pillY, width: pillW, height: pillH, radius: pillH / 2 },
            resolveGlassOptions(config, themeColor, { blur: 16, dropShadow: true })
          );
        } else {
          ctx.save();
          roundRect(ctx, pillX, pillY, pillW, pillH, pillH / 2);
          ctx.fillStyle = 'rgba(8, 12, 22, 0.78)';
          ctx.fill();
          ctx.strokeStyle = `${themeColor}66`;
          ctx.lineWidth = 1.25;
          ctx.stroke();
          ctx.restore();
        }

        ctx.save();
        ctx.font = '700 16px Inter, sans-serif';
        applyLetterSpacing(ctx, 2.2);
        const startX = centerX - (textW + micW) / 2;
        if (config.showMicIcon !== false) {
          drawVectorMicIcon(ctx, startX + 8, pillY + pillH / 2, 16, themeColor);
        }
        ctx.fillStyle = '#F8FAFC';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.shadowColor = 'rgba(0,0,0,0.8)';
        ctx.shadowBlur = 8;
        ctx.fillText(displayChannel, startX + micW, pillY + pillH / 2 + 0.5);
        ctx.restore();

        boundsOut.push({
          id: 'channel-logo',
          label: 'Channel Footer',
          kind: 'builtin',
          x: pillX,
          y: logoImg ? dockCenterY - size - 18 : pillY,
          width: pillW,
          height: logoImg ? size + pillH + 18 : pillH,
          locked: logoT.locked,
        });
      } else if (logoImg) {
        const size = (config.channelLogoSize || 50) * logoT.scale;
        const pad = isPortrait ? 38 : 22;
        const lx = (pos === 'top-right' ? w - pad - size : pad) + logoT.offsetX;
        const ly = (pos === 'bottom-left' ? h - pad - size : pad) + logoT.offsetY;

        ctx.save();
        ctx.globalAlpha = config.channelLogoOpacity ?? 0.92;
        ctx.beginPath();
        ctx.arc(lx + size / 2, ly + size / 2, size / 2, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(logoImg, lx, ly, size, size);
        ctx.restore();

        if (config.channelLogoGoldRing !== false) {
          ctx.save();
          ctx.strokeStyle = createVerticalLiquidGold(ctx, ly, ly + size);
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.arc(lx + size / 2, ly + size / 2, size / 2, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        let totalLogoW = size;
        if (config.channelLogoShowHandle !== false && videoConfig.channelHandle?.trim()) {
          const handleText = videoConfig.channelHandle.trim();
          ctx.save();
          ctx.font = '700 14px Inter, sans-serif';
          const hw = ctx.measureText(handleText).width + 20;
          const hx = pos === 'top-right' ? lx - hw - 10 : lx + size + 10;
          const hy = ly + size / 2 - 13;
          ctx.restore();

          if (config.glassStyle && config.glassStyle !== 'none') {
            drawGlassPanel(
              ctx,
              { kind: 'rect', x: hx, y: hy, width: hw, height: 26, radius: 13 },
              resolveGlassOptions(config, themeColor, { blur: 14, dropShadow: false })
            );
          } else {
            ctx.save();
            roundRect(ctx, hx, hy, hw, 26, 13);
            ctx.fillStyle = 'rgba(10, 14, 22, 0.80)';
            ctx.fill();
            ctx.strokeStyle = `${themeColor}55`;
            ctx.lineWidth = 1;
            ctx.stroke();
            ctx.restore();
          }

          ctx.save();
          ctx.font = '700 14px Inter, sans-serif';
          ctx.fillStyle = '#F8FAFC';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(handleText, hx + hw / 2, ly + size / 2);
          ctx.restore();
          totalLogoW += hw + 10;
        }

        boundsOut.push({
          id: 'channel-logo',
          label: 'Channel Logo',
          kind: 'builtin',
          x: pos === 'top-right' ? lx - (totalLogoW - size) : lx,
          y: ly,
          width: totalLogoW,
          height: size,
          locked: logoT.locked,
        });
      }
    } catch {
      warningsOut?.push('Could not load channel logo image.');
    }
  }

  // =========================================================================
  // STEP 4: USER CUSTOM INTERACTIVE LAYERS (skip preset_ornament_ already drawn in centerpiece)
  // =========================================================================
  for (const layer of config.customLayers || []) {
    if (!layer.visible) continue;
    if (layoutMode === 'centerpiece' && layer.id.startsWith('preset_ornament_')) continue;

    const cx = layer.x * w;
    const cy = layer.y * h;

    if (layer.kind === 'text' && layer.text) {
      ctx.save();
      ctx.globalAlpha = layer.opacity ?? 1;
      const fSize = Math.round((layer.fontSize || 34) * (layer.scale || 1));
      const fFamily = `'${layer.fontFamily || 'Hind Siliguri'}', 'Inter', sans-serif`;
      const fWeight = layer.fontWeight || 700;
      const layout = layoutAutoFitText(ctx, layer.text, fSize, fWeight, fFamily, w * 0.8, 3, 14);
      ctx.font = `${fWeight} ${layout.fontSize}px ${fFamily}`;
      ctx.textAlign = layer.align || 'center';
      ctx.textBaseline = 'middle';
      if (layer.isRtl || isRtlScriptText(layer.text)) {
        ctx.direction = 'rtl';
      }

      const pillPadX = layer.bgPill ? 20 : 0;
      const pillPadY = layer.bgPill ? 12 : 0;
      const boxW = layout.width + pillPadX * 2;
      const boxH = layout.height + pillPadY * 2;
      const boxX =
        (layer.align || 'center') === 'left'
          ? cx - pillPadX
          : (layer.align || 'center') === 'right'
          ? cx - boxW + pillPadX
          : cx - boxW / 2;
      const boxY = cy - boxH / 2;

      if (layer.bgPill) {
        if (config.glassStyle && config.glassStyle !== 'none') {
          drawGlassPanel(
            ctx,
            { kind: 'rect', x: boxX, y: boxY, width: boxW, height: boxH, radius: Math.min(18, config.glassCornerRadius ?? 14) },
            resolveGlassOptions(config, themeColor, { dropShadow: true })
          );
        } else {
          roundRect(ctx, boxX, boxY, boxW, boxH, 12);
          ctx.fillStyle = layer.bgColor || 'rgba(10, 15, 26, 0.84)';
          ctx.fill();
          ctx.strokeStyle = `${themeColor}66`;
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }
      }

      const firstY = cy - ((layout.lines.length - 1) * layout.lineHeight) / 2;
      layout.lines.forEach((line, idx) => {
        const ly = firstY + idx * layout.lineHeight;
        drawHeroTextLine(
          ctx,
          line,
          cx,
          ly,
          layout.fontSize,
          layer.materialFinish || 'custom',
          layer.color || '#FFFFFF',
          themeColor,
          layer.textStyle
        );
      });
      ctx.restore();

      boundsOut.push({
        id: layer.id,
        label: layer.name || 'Text Layer',
        kind: 'custom',
        x: boxX,
        y: boxY,
        width: boxW,
        height: boxH,
        locked: layer.locked,
      });
    } else if (layer.kind === 'calligraphy-svg' && layer.svgAssetId) {
      const drawn = await drawOrnamentSvg(
        ctx,
        layer.svgAssetId,
        cx,
        cy,
        layer.scale || 1,
        resolveTintHex(layer.tintColor, themeColor),
        layer.opacity ?? 0.94
      );
      if (drawn) {
        boundsOut.push({
          id: layer.id,
          label: layer.name || 'Calligraphy SVG',
          kind: 'custom',
          x: cx - drawn.width / 2,
          y: cy - drawn.height / 2,
          width: drawn.width,
          height: drawn.height,
          locked: layer.locked,
        });
      }
    } else if (layer.kind === 'image' && layer.imageUrl) {
      try {
        const img = await loadCachedImage(layer.imageUrl);
        if (img.naturalWidth > 0 && img.naturalHeight > 0) {
          const baseSize = 260 * (layer.scale || 1);
          const ratio = img.naturalWidth / img.naturalHeight;
          const drawW = ratio >= 1 ? baseSize : baseSize * ratio;
          const drawH = ratio >= 1 ? baseSize / ratio : baseSize;
          const ix = cx - drawW / 2;
          const iy = cy - drawH / 2;

          ctx.save();
          ctx.globalAlpha = layer.opacity ?? 1;
          if (layer.shadow !== false) {
            ctx.shadowColor = 'rgba(0,0,0,0.85)';
            ctx.shadowBlur = 22;
            ctx.shadowOffsetY = 6;
          }
          if ((layer.borderRadius || 0) > 0) {
            roundRect(ctx, ix, iy, drawW, drawH, layer.borderRadius!);
            ctx.clip();
          }
          ctx.drawImage(img, ix, iy, drawW, drawH);
          ctx.restore();

          boundsOut.push({
            id: layer.id,
            label: layer.name || 'Image Layer',
            kind: 'custom',
            x: ix,
            y: iy,
            width: drawW,
            height: drawH,
            locked: layer.locked,
          });
        }
      } catch {
        warningsOut?.push(`Could not load custom image layer "${layer.name || layer.id}".`);
      }
    }
  }

  return boundsOut;
}

export function estimateDataUrlBytes(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx === -1) return 0;
  return Math.floor(((dataUrl.length - commaIdx - 1) * 3) / 4);
}

/**
 * Renders a thumbnail offscreen to JPEG while stepping quality & resolution down if necessary
 * to guarantee valid non-empty output < 2 MB (required for YouTube uploads & Test & Compare).
 */
export async function renderSmartUnder2MbJpeg(
  options: RenderThumbnailOptions
): Promise<{ dataUrl: string; sizeBytes: number; quality: number; warnings?: string[] }> {
  const offCanvas = document.createElement('canvas');
  const warnings: string[] = [];
  const startRes = options.exportResolution || '1080p';
  const fallbackChain: ThumbnailExportResolution[] =
    startRes === '4k' ? ['4k', '1080p', '720p'] : startRes === '1080p' ? ['1080p', '720p'] : ['720p'];

  for (let i = 0; i < fallbackChain.length; i++) {
    const res = fallbackChain[i];
    const iterWarnings = i === 0 ? warnings : undefined;
    await renderThumbnailToCanvas(offCanvas, {
      ...options,
      exportResolution: res,
      isExport: true,
      warningsOut: iterWarnings,
    });
    const qualities = res === '720p' ? [0.92, 0.86, 0.8, 0.72, 0.62, 0.52] : [0.95, 0.91, 0.86, 0.8, 0.72];
    for (const q of qualities) {
      const dataUrl = offCanvas.toDataURL('image/jpeg', q);
      if (!dataUrl || dataUrl === 'data:,' || !dataUrl.startsWith('data:image/jpeg;base64,')) {
        throw new Error(`Canvas failed to encode JPEG at ${res} (quality ${q}).`);
      }
      const sizeBytes = estimateDataUrlBytes(dataUrl);
      if (sizeBytes > 100 && sizeBytes <= 1_980_000) {
        return { dataUrl, sizeBytes, quality: q, warnings: warnings.length ? warnings : undefined };
      }
    }
  }

  throw new Error('Could not compress thumbnail below YouTube 2 MB limit.');
}
