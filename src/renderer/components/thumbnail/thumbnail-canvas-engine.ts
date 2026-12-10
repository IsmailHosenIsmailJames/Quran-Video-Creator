import {
  ThumbnailConfig,
  ThumbnailLayoutMode,
  ThumbnailSceneStyle,
  THUMBNAIL_BADGE_PRESETS,
  CanvasLayerBounds,
  ThumbnailExportResolution,
  TextMaterialFinish,
  CALLIGRAPHY_SVG_ASSETS,
  ThumbnailLayerTransform,
  MushafThumbnailBorder,
} from '../../../shared/thumbnail-types';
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
}

const imageCache = new Map<string, HTMLImageElement>();
let cachedGrainPattern: HTMLCanvasElement | null = null;
let cachedLatticeTile: HTMLCanvasElement | null = null;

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

function loadCachedImage(url: string): Promise<HTMLImageElement> {
  const resolved = resolveAssetUrl(url);
  if (imageCache.has(resolved)) {
    const existing = imageCache.get(resolved)!;
    if (existing.complete && existing.naturalWidth > 0) {
      return Promise.resolve(existing);
    }
  }
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      imageCache.set(resolved, img);
      resolve(img);
    };
    img.onerror = (err) => reject(err);
    img.src = resolved;
  });
}

async function ensureThumbnailFontsLoaded(config: ThumbnailConfig): Promise<void> {
  if (typeof document === 'undefined' || !('fonts' in document)) return;
  try {
    const fontFamilies = [
      "100px 'surah-name-v1'",
      `700 48px '${config.titleFontFamily || 'Hind Siliguri'}'`,
      `700 44px '${config.arabicFontFamily || 'Amiri'}'`,
      "800 48px 'Hind Siliguri'",
      "700 48px 'Tiro Bangla'",
      "700 48px 'Cinzel'",
      "700 24px 'Inter'",
    ];
    await Promise.race([
      Promise.allSettled([
        document.fonts.ready,
        ...fontFamilies.map((spec) => document.fonts.load(spec)),
      ]),
      new Promise((r) => setTimeout(r, 900)),
    ]);
  } catch {
    // Non-fatal in headless / restricted contexts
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

function createVerticalPlatinum(
  ctx: CanvasRenderingContext2D,
  topY: number,
  bottomY: number
): CanvasGradient {
  const safeBottom = bottomY > topY ? bottomY : topY + 40;
  const grad = ctx.createLinearGradient(0, topY, 0, safeBottom);
  grad.addColorStop(0.0, '#FFFFFF');
  grad.addColorStop(0.52, '#F1F5F9');
  grad.addColorStop(1.0, '#CBD5E1');
  return grad;
}

function createVerticalEmeraldJade(
  ctx: CanvasRenderingContext2D,
  topY: number,
  bottomY: number
): CanvasGradient {
  const safeBottom = bottomY > topY ? bottomY : topY + 40;
  const grad = ctx.createLinearGradient(0, topY, 0, safeBottom);
  grad.addColorStop(0.0, '#ECFDF5');
  grad.addColorStop(0.42, '#6EE7B7');
  grad.addColorStop(1.0, '#10B981');
  return grad;
}

function createVerticalChampagneIvory(
  ctx: CanvasRenderingContext2D,
  topY: number,
  bottomY: number
): CanvasGradient {
  const safeBottom = bottomY > topY ? bottomY : topY + 40;
  const grad = ctx.createLinearGradient(0, topY, 0, safeBottom);
  grad.addColorStop(0.0, '#FFFFFF');
  grad.addColorStop(0.55, '#FFF6E0');
  grad.addColorStop(1.0, '#E8C88B');
  return grad;
}

function resolveVerticalMaterialFill(
  ctx: CanvasRenderingContext2D,
  finish: TextMaterialFinish | undefined,
  topY: number,
  bottomY: number,
  customColor?: string
): string | CanvasGradient {
  switch (finish) {
    case 'liquid-gold':
      return createVerticalLiquidGold(ctx, topY, bottomY);
    case 'champagne-ivory':
      return createVerticalChampagneIvory(ctx, topY, bottomY);
    case 'pearl-platinum':
      return createVerticalPlatinum(ctx, topY, bottomY);
    case 'emerald-jade':
      return createVerticalEmeraldJade(ctx, topY, bottomY);
    case 'pure-white':
      return '#FFFFFF';
    case 'custom':
      return customColor || '#FFFFFF';
    default:
      return createVerticalLiquidGold(ctx, topY, bottomY);
  }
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

function applyLetterSpacing(ctx: CanvasRenderingContext2D, spacingPx: number) {
  if (typeof (ctx as any).letterSpacing === 'string') {
    (ctx as any).letterSpacing = `${spacingPx}px`;
  }
}

/**
 * Draws crisp hero text with dark separation shadow + tight protective stroke + vertical foil fill.
 */
function drawHeroTextLine(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  centerY: number,
  fontSize: number,
  finish: TextMaterialFinish,
  customColor?: string,
  glowColor?: string
) {
  const topY = centerY - fontSize * 0.48;
  const bottomY = centerY + fontSize * 0.48;

  ctx.save();
  // 1. Crisp protective edge stroke
  ctx.lineJoin = 'round';
  ctx.miterLimit = 2;
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.72)';
  ctx.lineWidth = Math.max(2, Math.round(fontSize * 0.055));
  ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
  ctx.shadowBlur = Math.max(12, Math.round(fontSize * 0.24));
  ctx.shadowOffsetY = Math.max(3, Math.round(fontSize * 0.06));
  ctx.strokeText(text, x, centerY);

  // 2. Subtle atmospheric rim bloom
  if (glowColor) {
    ctx.shadowColor = `${glowColor}55`;
    ctx.shadowBlur = Math.max(10, Math.round(fontSize * 0.18));
    ctx.shadowOffsetY = 0;
  } else {
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
  }

  // 3. True vertical foil gradient fill across glyph height
  ctx.fillStyle = resolveVerticalMaterialFill(ctx, finish, topY, bottomY, customColor);
  ctx.fillText(text, x, centerY);
  ctx.restore();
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
  const words = (text || '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) {
    return { lines: [''], fontSize: baseFontSize, lineHeight: baseFontSize * 1.18, width: 0, height: baseFontSize };
  }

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

    if (wrapped.length <= maxLines && !overflowWord) {
      lines = wrapped;
      break;
    }
    fontSize -= 2;
  }

  if (lines.length === 0) {
    fontSize = Math.max(minFontSize, fontSize);
    ctx.font = `${fontWeight} ${fontSize}px ${fontFamily}`;
    lines = [words.join(' ')];
  }

  const lineHeight = Math.round(fontSize * 1.2);
  let maxMeasuredW = 0;
  for (const l of lines) {
    maxMeasuredW = Math.max(maxMeasuredW, ctx.measureText(l).width);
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
    bGrad.addColorStop(0, `${col}${Math.round(alpha * 255).toString(16).padStart(2, '0')}`);
    bGrad.addColorStop(0.75, `${col}${Math.round(alpha * 0.45 * 255).toString(16).padStart(2, '0')}`);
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

  // Base gradient
  const angleRad = ((config.bgGradientAngle || 135) * Math.PI) / 180;
  const x2 = Math.cos(angleRad) * w;
  const y2 = Math.sin(angleRad) * h;
  const baseGrad = ctx.createLinearGradient(0, 0, x2, y2);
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

async function renderReciterPortraitLayer(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  config: ThumbnailConfig,
  reciterInfo: ReciterInfo | undefined,
  themeColor: string,
  boundsOut: CanvasLayerBounds[]
) {
  if (config.showReciterPortrait === false) return;

  let portraitUrl: string | undefined;
  if (config.reciterPortraitSource === 'custom' && config.reciterPortraitCustomUrl) {
    portraitUrl = config.reciterPortraitCustomUrl;
  } else if (config.reciterPortraitSource === 'captured-frame' && config.bgCapturedDataUrl) {
    portraitUrl = config.bgCapturedDataUrl;
  } else if (reciterInfo?.local_img) {
    portraitUrl = reciterInfo.local_img;
  } else if (reciterInfo?.img) {
    portraitUrl = reciterInfo.img;
  }
  if (!portraitUrl) return;

  let pImg: HTMLImageElement;
  try {
    pImg = await loadCachedImage(portraitUrl);
  } catch {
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

    const offCanvas = document.createElement('canvas');
    offCanvas.width = Math.max(1, boxW);
    offCanvas.height = Math.max(1, boxH);
    const offCtx = offCanvas.getContext('2d');
    if (!offCtx) return;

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

    ctx.drawImage(offCanvas, boxX, boxY);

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

function drawEyebrowBadge(
  ctx: CanvasRenderingContext2D,
  text: string,
  anchorX: number,
  y: number,
  align: 'left' | 'center',
  fontSize: number,
  fontFamily: string,
  accentColor: string,
  badgeId?: string
): { x: number; y: number; width: number; height: number } {
  // Clean leading emojis so vector crescent/dot renders crisply instead
  const cleanText = text.replace(/^[\s●🌙🕌⭐🤲📿🎙️🎧💎]+/, '').trim() || text.trim();
  ctx.save();
  ctx.font = `700 ${fontSize}px ${fontFamily}`;
  const textW = ctx.measureText(cleanText).width;
  const iconSpace = 18;
  const padX = 14;
  const pillW = textW + padX * 2 + iconSpace;
  const pillH = Math.round(fontSize * 1.95);
  const px = align === 'center' ? anchorX - pillW / 2 : anchorX;

  roundRect(ctx, px, y, pillW, pillH, pillH / 2);
  ctx.fillStyle = 'rgba(10, 14, 22, 0.82)';
  ctx.fill();
  ctx.strokeStyle = `${accentColor}88`;
  ctx.lineWidth = 1.3;
  ctx.stroke();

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
  align: 'left' | 'center',
  fontSize: number,
  fontFamily: string,
  color: string,
  accentColor: string,
  showMic: boolean
) {
  ctx.save();
  ctx.font = `600 ${fontSize}px ${fontFamily}`;
  const textW = ctx.measureText(nameText).width;
  const micGap = showMic ? fontSize * 1.15 : 0;
  const totalW = textW + micGap;
  const startX = align === 'center' ? x - totalW / 2 : x;

  ctx.shadowColor = 'rgba(0,0,0,0.9)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 2;

  if (showMic) {
    drawVectorMicIcon(ctx, startX + fontSize * 0.38, centerY, fontSize * 0.82, accentColor);
  }
  ctx.fillStyle = color;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(nameText, startX + micGap, centerY);
  ctx.restore();
}

function measureAndDrawColumnAyahQuote(
  ctx: CanvasRenderingContext2D,
  arabicText: string,
  translationText: string,
  x: number,
  y: number,
  maxWidth: number,
  align: 'left' | 'center',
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
  const bx = align === 'center' ? x - boxW / 2 : x;

  ctx.save();
  roundRect(ctx, bx, y, boxW, boxH, 10);
  ctx.fillStyle = 'rgba(10, 14, 22, 0.78)';
  ctx.fill();
  ctx.strokeStyle = `${themeColor}55`;
  ctx.lineWidth = 1.2;
  ctx.stroke();

  if (align === 'left') {
    // Sleek vertical accent bar along left quote edge
    ctx.fillStyle = themeColor;
    roundRect(ctx, bx, y + 6, 3.5, boxH - 12, 2);
    ctx.fill();
  }

  const textAnchorX = align === 'center' ? bx + boxW / 2 : bx + 18;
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

    const off = document.createElement('canvas');
    off.width = Math.max(1, Math.round(drawW));
    off.height = Math.max(1, Math.round(drawH));
    const octx = off.getContext('2d');
    if (octx) {
      octx.drawImage(img, 0, 0, off.width, off.height);
      octx.globalCompositeOperation = 'source-in';
      octx.fillStyle = tintColor;
      octx.fillRect(0, 0, off.width, off.height);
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

// =============================================================================
// 7. MAIN CANVAS RENDER PIPELINE
// =============================================================================

export async function renderThumbnailToCanvas(
  canvas: HTMLCanvasElement,
  options: RenderThumbnailOptions
): Promise<CanvasLayerBounds[]> {
  const {
    config,
    videoConfig,
    reciterInfo,
    customTimestamp,
    ayahs = [],
    exportResolution = '720p',
  } = options;

  await ensureThumbnailFontsLoaded(config);

  const boundsOut: CanvasLayerBounds[] = [];
  const resMult = exportResolution === '4k' ? 3 : exportResolution === '1080p' ? 1.5 : 1;
  const logicalW = config.aspectRatio === '9:16' ? 1080 : config.aspectRatio === '1:1' ? 1080 : 1280;
  const logicalH = config.aspectRatio === '9:16' ? 1920 : config.aspectRatio === '1:1' ? 1080 : 720;

  canvas.width = Math.round(logicalW * resMult);
  canvas.height = Math.round(logicalH * resMult);

  const ctx = canvas.getContext('2d');
  if (!ctx) return boundsOut;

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

  const localized = getLocalizedHeader(videoConfig, videoConfig.surahNumber, videoConfig.fromAyah || 1);
  const translationName = config.translationBadgeText || getTranslationBookName(videoConfig);
  const surahArabicTitle =
    config.arabicCustomTitleText ||
    (isSalat && salatMeta ? salatMeta.combinedSurahsAr : `سورة ${surahMeta?.nameArabic || ''}`);
  const surahLigatureCode = getSurahLigatureCode(videoConfig.surahNumber);

  const reciterName = config.reciterNameText || reciterInfo?.name || 'Mishari Rashid Alafasy';
  const reciterStyle = config.reciterStyleText || reciterInfo?.style || '';
  const ayahRangeText =
    config.ayahRangeBadgeText ||
    (isSalat && salatMeta
      ? salatMeta.rakahsTextEn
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

  if (imageSrc) {
    try {
      const img = await loadCachedImage(imageSrc);
      const filterParts: string[] = [];
      if (config.bgBlur > 0) filterParts.push(`blur(${config.bgBlur}px)`);
      if (config.bgColorGrade && config.bgColorGrade !== 'natural') filterParts.push(gradeDef.cssFilter);
      if (Math.abs(bgExp - 1) > 0.01) filterParts.push(`brightness(${bgExp})`);
      if (Math.abs(bgCon - 1) > 0.01) filterParts.push(`contrast(${bgCon})`);
      if (Math.abs(bgSat - 1) > 0.01) filterParts.push(`saturate(${bgSat})`);

      ctx.save();
      if (filterParts.length > 0) ctx.filter = filterParts.join(' ');
      const crop = computeFaceSafeCoverCrop(img.naturalWidth, img.naturalHeight, w, h);
      const pad = config.bgBlur > 0 ? config.bgBlur * 2 : 0;
      ctx.drawImage(img, crop.sx, crop.sy, crop.sw, crop.sh, -pad, -pad, w + pad * 2, h + pad * 2);
      ctx.restore();
    } catch {
      renderProceduralScene(ctx, w, h, sceneStyle, config, themeColor);
    }
  } else {
    renderProceduralScene(ctx, w, h, sceneStyle, config, themeColor);
  }

  // Color grade glaze
  if (config.bgColorGrade && config.bgColorGrade !== 'natural' && gradeDef.cssTintRgba) {
    ctx.save();
    ctx.fillStyle = gradeDef.cssTintRgba;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  // Gentle dimming tint
  ctx.save();
  ctx.fillStyle = config.bgOverlayColor || '#050403';
  ctx.globalAlpha = Math.min(0.88, Math.max(0, config.bgOverlayOpacity ?? 0.24));
  ctx.fillRect(0, 0, w, h);
  ctx.restore();

  // Subtle Islamic lattice watermark
  if ((config.geometricLatticeOpacity ?? 0) > 0.005) {
    ctx.save();
    const tile = getGeometricLatticeTileCanvas();
    const pattern = ctx.createPattern(tile, 'repeat');
    if (pattern) {
      ctx.globalAlpha = Math.min(0.24, config.geometricLatticeOpacity!);
      ctx.fillStyle = pattern;
      ctx.fillRect(0, 0, w, h);
    }
    ctx.restore();
  }

  // Film grain
  if ((config.bgFilmGrain ?? 0) > 0.005) {
    ctx.save();
    const grain = getFilmGrainPatternCanvas();
    const pattern = ctx.createPattern(grain, 'repeat');
    if (pattern) {
      ctx.globalAlpha = Math.min(0.30, config.bgFilmGrain!);
      ctx.fillStyle = pattern;
      ctx.fillRect(0, 0, w, h);
    }
    ctx.restore();
  }

  // Vignette
  if (config.bgVignette) {
    ctx.save();
    const maxRadius = Math.sqrt(w * w + h * h) / 2;
    const vigGrad = ctx.createRadialGradient(w / 2, h / 2, maxRadius * 0.42, w / 2, h / 2, maxRadius);
    vigGrad.addColorStop(0, 'rgba(0,0,0,0)');
    vigGrad.addColorStop(0.68, 'rgba(0,0,0,0.34)');
    vigGrad.addColorStop(1.0, 'rgba(0,0,0,0.82)');
    ctx.fillStyle = vigGrad;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  if (config.showSunRays) drawSunRays(ctx, w, h, themeColor);
  if (config.showGoldenSparks) drawGoldenSparks(ctx, w, h, themeColor);

  // Subtle architectural framing (keep Mushaf borders inset & non-intrusive)
  if (config.mushafBorderStyle && config.mushafBorderStyle !== 'none') {
    drawMushafBorderOverlay(ctx, w, h, config.mushafBorderStyle, themeColor);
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

  const resolvedTitle =
    langMode === 'bengali'
      ? config.bengaliSurahTitleText ||
        (isSalat && salatMeta
          ? salatMeta.combinedSurahsBn
          : getBengaliSurahTitle(videoConfig.surahNumber, config.bengaliSurahPrefix ?? 'সূরা: '))
      : langMode === 'arabic'
      ? surahArabicTitle
      : langMode === 'bilingual'
      ? surahMeta?.nameTransliterated?.toUpperCase() || surahEnglishTitle
      : surahEnglishTitle;

  const resolvedReciter =
    langMode === 'bengali'
      ? config.bengaliReciterNameText || reciterInfo?.nameBn || getBengaliReciterName(reciterName)
      : langMode === 'arabic'
      ? config.arabicReciterNameText || reciterInfo?.nameAr || getArabicReciterName(reciterName)
      : reciterStyle
      ? `${reciterName} • ${reciterStyle}`
      : reciterName;

  const titleFontSpec =
    langMode === 'bengali' ? bnFont : langMode === 'arabic' ? arFont : enFont;
  const reciterFontSpec =
    langMode === 'bengali' ? bnFont : langMode === 'arabic' ? arFont : `'Inter', sans-serif`;

  const activeBadgePreset =
    config.activeBadge && config.activeBadge !== 'none'
      ? THUMBNAIL_BADGE_PRESETS.find((b) => b.id === config.activeBadge)
      : null;
  const eyebrowText = activeBadgePreset
    ? activeBadgePreset.label
    : config.showHookTitle && config.hookTitleText
    ? config.hookTitleText
    : '';
  const eyebrowColor = activeBadgePreset?.dot && activeBadgePreset.dot !== 'transparent'
    ? activeBadgePreset.dot
    : themeColor;

  // =========================================================================
  // STEP 2: ARCHETYPE RENDERERS (MEASURED DYNAMIC STACKS — ZERO COLLISIONS)
  // =========================================================================

  if (layoutMode === 'reciter-focus') {
    await renderReciterPortraitLayer(ctx, w, h, config, reciterInfo, themeColor, boundsOut);

    // Protective directional shadow ramp on the text side
    const isRightPortrait = (config.reciterPortraitPosition || 'right') === 'right';
    if (config.directionalShadowRamp !== false) {
      const opacity = config.directionalShadowOpacity ?? 0.90;
      ctx.save();
      if (isPortrait) {
        const ramp = ctx.createLinearGradient(0, h * 0.40, 0, h * 0.72);
        ramp.addColorStop(0, 'rgba(0,0,0,0)');
        ramp.addColorStop(0.55, `rgba(0,0,0,${opacity * 0.82})`);
        ramp.addColorStop(1, `rgba(0,0,0,${opacity})`);
        ctx.fillStyle = ramp;
        ctx.fillRect(0, h * 0.40, w, h * 0.60);
      } else {
        const rampW = w * (config.directionalShadowWidth || 0.62);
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
    const fontScale = (config.titleFontSizeMultiplier || 1.0) * titleT.scale;

    const textAlign: 'left' | 'center' = isPortrait ? 'center' : 'left';
    const textMaxW = isPortrait ? w * 0.86 : isSquare ? w * 0.48 : w * 0.45;
    const anchorX =
      (isPortrait
        ? w * 0.5
        : isRightPortrait
        ? w * 0.065
        : w * 0.495) + titleT.offsetX;

    // Measure components so whole stack centers cleanly inside its zone
    const baseHeroSize = Math.round((isPortrait ? 96 : langMode === 'bengali' ? 92 : 76) * fontScale);
    const titleLayout = layoutAutoFitText(
      ctx,
      resolvedTitle,
      baseHeroSize,
      800,
      titleFontSpec,
      textMaxW,
      2,
      36
    );

    const hasCalligCrest = Boolean(config.showSurahCalligraphy);
    const calligCrestH = hasCalligCrest ? (isPortrait ? 86 : 74) : 0;
    const eyebrowH = !badgeT.hidden && eyebrowText ? 38 : 0;
    const bilingualSub =
      langMode === 'bilingual'
        ? isSalat && salatMeta
          ? salatMeta.combinedSurahsBn
          : getBengaliSurahTitle(videoConfig.surahNumber, config.bengaliSurahPrefix ?? 'সূরা: ')
        : '';
    const bilingualSubH = bilingualSub ? 32 : 0;
    const dividerH = 22;
    const reciterSize = Math.round((isPortrait ? 32 : 27) * fontScale);
    const reciterH = reciterSize + 10;

    let quoteHeightEstimate = 0;
    if (quoteData && !quoteT.hidden) {
      quoteHeightEstimate = config.ayahQuoteShowTranslation !== false && quoteData.translation ? 96 : 64;
    }

    const totalStackH =
      (eyebrowH ? eyebrowH + 16 : 0) +
      (calligCrestH ? calligCrestH + 10 : 0) +
      titleLayout.height +
      bilingualSubH +
      dividerH +
      reciterH +
      (quoteHeightEstimate ? 20 + quoteHeightEstimate : 0);

    const stageTop = isPortrait ? h * 0.49 : h * 0.08;
    const stageH = isPortrait ? h * 0.40 : h * 0.84;
    let cursorY = Math.max(stageTop, stageTop + (stageH - totalStackH) / 2) + titleT.offsetY;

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
        config.activeBadge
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
      ctx.save();
      const crestSize = Math.round((isPortrait ? 84 : 74) * (config.surahCalligraphyScale || 1.0));
      ctx.font = `${crestSize}px 'surah-name-v1', sans-serif`;
      ctx.textAlign = textAlign;
      ctx.textBaseline = 'middle';
      const crestY = cursorY + calligCrestH * 0.48;
      drawHeroTextLine(
        ctx,
        surahLigatureCode,
        anchorX,
        crestY,
        crestSize,
        resolvedMaterialFinish,
        config.surahCalligraphyColor || themeColor,
        config.surahCalligraphyGlow ? themeColor : undefined
      );
      ctx.restore();
      cursorY += calligCrestH + 8;
    }

    // 3. Commanding Hero Surah Title
    const titleStartTop = cursorY;
    ctx.save();
    applyLetterSpacing(ctx, config.titleLetterSpacing ?? 0);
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
        themeColor
      );
    });
    ctx.restore();
    cursorY += titleLayout.height;

    if (bilingualSub) {
      ctx.save();
      ctx.font = `700 ${Math.round(24 * fontScale)}px ${bnFont}`;
      ctx.fillStyle = 'rgba(254, 243, 199, 0.92)';
      ctx.textAlign = textAlign;
      ctx.textBaseline = 'top';
      ctx.fillText(bilingualSub, anchorX, cursorY + 2, textMaxW);
      ctx.restore();
      cursorY += bilingualSubH;
    }

    // 4. Thin Ornamental Accent Rule
    const barW = Math.min(textMaxW * 0.45, 90);
    if (isPortrait) {
      drawGoldDivider(ctx, anchorX, cursorY + 10, barW * 1.6, themeColor);
    } else {
      ctx.save();
      const barGrad = ctx.createLinearGradient(anchorX, 0, anchorX + barW, 0);
      barGrad.addColorStop(0, '#FEF3C7');
      barGrad.addColorStop(0.5, themeColor);
      barGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = barGrad;
      roundRect(ctx, anchorX, cursorY + 8, barW, 3, 1.5);
      ctx.fill();
      ctx.restore();
    }
    cursorY += dividerH;

    // 5. Reciter Credit with Vector Microphone
    if (config.showReciterBadge !== false) {
      drawReciterCreditLine(
        ctx,
        resolvedReciter,
        anchorX,
        cursorY + reciterSize * 0.48,
        textAlign,
        reciterSize,
        reciterFontSpec,
        'rgba(248, 250, 252, 0.94)',
        themeColor,
        config.showMicIcon !== false
      );
      cursorY += reciterH;
    }

    boundsOut.push({
      id: 'title-block',
      label: 'Title & Reciter',
      kind: 'builtin',
      x: isPortrait ? anchorX - titleLayout.width / 2 : anchorX,
      y: titleStartTop,
      width: Math.max(titleLayout.width, 220),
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

        ctx.fillStyle = 'rgba(10, 14, 22, 0.86)';
        ctx.beginPath();
        ctx.arc(medCenterX, medCenterY, medR, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = createVerticalLiquidGold(ctx, medCenterY - medR, medCenterY + medR);
        ctx.lineWidth = 2.6;
        ctx.stroke();

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(medCenterX, medCenterY, medR - 8, 0, Math.PI * 2);
        ctx.stroke();
      }

      const glyphSize = Math.round(134 * (config.surahCalligraphyScale || 1.05) * calligT.scale);
      ctx.font = `${glyphSize}px 'surah-name-v1', sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      drawHeroTextLine(
        ctx,
        surahLigatureCode,
        medCenterX,
        medCenterY,
        glyphSize,
        resolvedMaterialFinish,
        config.surahCalligraphyColor || themeColor,
        themeColor
      );
      ctx.restore();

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

    const rightX = w * 0.49 + titleT.offsetX;
    const rightMaxW = w * 0.45;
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

    let cy = Math.max(54, (h - totalH) / 2) + titleT.offsetY;

    if (hasEyebrow) {
      const b = drawEyebrowBadge(
        ctx,
        eyebrowText,
        rightX + badgeT.offsetX,
        cy + badgeT.offsetY,
        'left',
        14,
        bnFont,
        eyebrowColor,
        config.activeBadge
      );
      boundsOut.push({ id: 'badge', label: 'Status Badge', kind: 'builtin', ...b, locked: badgeT.locked });
      cy += b.height + 14;
    }

    const titleStartTop = cy;
    ctx.save();
    applyLetterSpacing(ctx, config.titleLetterSpacing ?? 0);
    ctx.font = `800 ${titleLayout.fontSize}px ${titleFontSpec}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    titleLayout.lines.forEach((line, idx) => {
      const ly = cy + idx * titleLayout.lineHeight + titleLayout.lineHeight * 0.48;
      drawHeroTextLine(ctx, line, rightX, ly, titleLayout.fontSize, resolvedMaterialFinish, config.englishSurahNameColor, themeColor);
    });
    ctx.restore();
    cy += titleLayout.height;

    if (config.showEnglishMeaning && surahEnglishMeaning) {
      ctx.save();
      ctx.font = '600 21px Inter, sans-serif';
      ctx.fillStyle = 'rgba(241, 245, 249, 0.85)';
      ctx.textAlign = 'left';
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
      x: rightX,
      y: titleStartTop,
      width: titleLayout.width,
      height: cy - titleStartTop,
      locked: titleT.locked,
    });

    if (hasHook) {
      const hx = rightX + hookT.offsetX;
      const hy = cy + 6 + hookT.offsetY;
      ctx.save();
      ctx.font = `700 ${Math.round(18 * hookT.scale)}px ${bnFont}`;
      const hm = ctx.measureText(config.hookTitleText);
      const subW = config.hookTitleSubtitle
        ? (() => {
            ctx.font = '500 13px Inter, sans-serif';
            return ctx.measureText(config.hookTitleSubtitle).width;
          })()
        : 0;
      const cardW = Math.min(rightMaxW, Math.max(hm.width, subW) + 42);
      roundRect(ctx, hx, hy, cardW, hookCardH, 12);
      ctx.fillStyle = config.hookTitleBgColor || 'rgba(12, 16, 26, 0.82)';
      ctx.fill();
      ctx.strokeStyle = `${themeColor}66`;
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.font = `700 ${Math.round(18 * hookT.scale)}px ${bnFont}`;
      ctx.fillStyle = config.hookTitleColor || '#FDE68A';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(config.hookTitleText, hx + 18, hy + 11, cardW - 32);

      if (config.hookTitleSubtitle) {
        ctx.font = '500 13px Inter, sans-serif';
        ctx.fillStyle = 'rgba(226, 232, 240, 0.88)';
        ctx.fillText(config.hookTitleSubtitle, hx + 18, hy + 36, cardW - 32);
      }
      ctx.restore();
      boundsOut.push({
        id: 'hook-card',
        label: 'Subtitle Banner',
        kind: 'builtin',
        x: hx,
        y: hy,
        width: cardW,
        height: hookCardH,
        locked: hookT.locked,
      });
      cy = hy + hookCardH + 18;
    } else {
      cy += 8;
    }

    // Reciter + Ayah footer line
    const footerStr =
      config.showAyahRangeBadge && ayahRangeText
        ? `${resolvedReciter}   •   ${ayahRangeText}`
        : resolvedReciter;
    drawReciterCreditLine(
      ctx,
      footerStr,
      rightX,
      cy + 14,
      'left',
      21,
      reciterFontSpec,
      '#FFFFFF',
      themeColor,
      config.showMicIcon !== false
    );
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
      langMode === 'arabic' ? surahArabicTitle : surahEnglishTitle,
      Math.round((hasBismillah && hasQuote ? 64 : 78) * fontScale),
      800,
      langMode === 'arabic' ? arFont : titleFontSpec,
      maxCenterW,
      1,
      36
    );
    const subTitleStr =
      langMode === 'arabic'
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
    let cy = topSafeY + Math.max(0, (availH - totalStackH) / 2);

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
        ctx.fillStyle = 'rgba(10, 14, 22, 0.78)';
        ctx.beginPath();
        ctx.arc(cx, calY, medR, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = createVerticalLiquidGold(ctx, calY - medR, calY + medR);
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.font = `${calligGlyphSize}px 'surah-name-v1', sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      drawHeroTextLine(
        ctx,
        surahLigatureCode,
        cx,
        calY,
        calligGlyphSize,
        resolvedMaterialFinish,
        config.surahCalligraphyColor || themeColor,
        themeColor
      );
      ctx.restore();
      boundsOut.push({
        id: 'calligraphy',
        label: 'Surah Calligraphy',
        kind: 'builtin',
        x: cx - calligH * 0.7,
        y: calY - calligH * 0.55,
        width: calligH * 1.4,
        height: calligH * 1.1,
        locked: calligT.locked,
      });
      cy += calligH + 12;
    }

    // 3. Hero Title
    const titleTop = cy;
    ctx.save();
    ctx.font = `800 ${titleLayout.fontSize}px ${langMode === 'arabic' ? arFont : titleFontSpec}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    drawHeroTextLine(
      ctx,
      titleLayout.lines[0],
      centerX + titleT.offsetX,
      cy + titleLayout.lineHeight * 0.48 + titleT.offsetY,
      titleLayout.fontSize,
      resolvedMaterialFinish,
      config.englishSurahNameColor,
      themeColor
    );
    ctx.restore();
    cy += titleLayout.height;

    if (subTitleStr) {
      ctx.save();
      ctx.font = '600 20px Inter, sans-serif';
      ctx.fillStyle = 'rgba(241, 245, 249, 0.82)';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(subTitleStr, centerX + titleT.offsetX, cy + 4 + titleT.offsetY, maxCenterW);
      ctx.restore();
      cy += subTitleH;
    }

    boundsOut.push({
      id: 'title-block',
      label: 'Title Block',
      kind: 'builtin',
      x: centerX - titleLayout.width / 2 + titleT.offsetX,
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
    } else {
      cy += 14;
      drawGoldDivider(ctx, centerX, cy, 180, themeColor);
      cy += 8;
    }

    // 5. Crisp Reciter Attribution
    if (config.showReciterBadge !== false) {
      cy += 14;
      const cleanTranslation =
        langMode === 'arabic' ||
        !translationName ||
        translationName === 'No Translation' ||
        /^[a-z0-9-]+$/i.test(translationName)
          ? ''
          : translationName;
      const creditStr = cleanTranslation
        ? `${resolvedReciter}  •  ${cleanTranslation}`
        : resolvedReciter;
      drawReciterCreditLine(
        ctx,
        creditStr,
        centerX,
        cy + 14,
        'center',
        21,
        reciterFontSpec,
        'rgba(248, 250, 252, 0.92)',
        themeColor,
        config.showMicIcon !== false
      );
    }
  } else {
    // -----------------------------------------------------------------------
    // CINEMATIC-HERO & HIGH-IMPACT-FOCUS: Monumental Centered Editorial Stage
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
    let cy = Math.max(48, (h - totalH) / 2);

    if (hasCallig) {
      const cSize = Math.round(92 * (config.surahCalligraphyScale || 1.0) * calligT.scale);
      ctx.save();
      ctx.font = `${cSize}px 'surah-name-v1', sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      drawHeroTextLine(ctx, surahLigatureCode, centerX + calligT.offsetX, cy + calligH * 0.45 + calligT.offsetY, cSize, resolvedMaterialFinish, config.surahCalligraphyColor || themeColor, themeColor);
      ctx.restore();
      cy += calligH + 10;
    }

    const tTop = cy;
    ctx.save();
    applyLetterSpacing(ctx, config.titleLetterSpacing ?? 2);
    ctx.font = `800 ${titleLayout.fontSize}px ${titleFontSpec}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    titleLayout.lines.forEach((line, idx) => {
      drawHeroTextLine(
        ctx,
        line,
        centerX + titleT.offsetX,
        cy + idx * titleLayout.lineHeight + titleLayout.lineHeight * 0.48 + titleT.offsetY,
        titleLayout.fontSize,
        resolvedMaterialFinish,
        config.englishSurahNameColor,
        themeColor
      );
    });
    ctx.restore();
    cy += titleLayout.height;

    if (config.showEnglishMeaning && surahEnglishMeaning) {
      ctx.save();
      ctx.font = '600 22px Inter, sans-serif';
      ctx.fillStyle = 'rgba(226, 232, 240, 0.85)';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(surahEnglishMeaning, centerX + titleT.offsetX, cy + 4 + titleT.offsetY, maxW);
      ctx.restore();
      cy += 34;
    }

    boundsOut.push({
      id: 'title-block',
      label: 'Hero Title',
      kind: 'builtin',
      x: centerX - titleLayout.width / 2 + titleT.offsetX,
      y: tTop + titleT.offsetY,
      width: titleLayout.width,
      height: cy - tTop,
      locked: titleT.locked,
    });

    drawGoldDivider(ctx, centerX, cy + 12, 200, themeColor);
    cy += 28;

    if (quoteData && !quoteT.hidden) {
      const qb = measureAndDrawColumnAyahQuote(
        ctx,
        quoteData.arabic,
        quoteData.translation,
        centerX + quoteT.offsetX,
        cy + quoteT.offsetY,
        maxW * 0.85,
        'center',
        config,
        themeColor
      );
      boundsOut.push({ id: 'ayah-quote', label: 'Ayah Quote', kind: 'builtin', ...qb, locked: quoteT.locked });
      cy += qb.height + 16;
    }

    drawReciterCreditLine(
      ctx,
      resolvedReciter,
      centerX,
      cy + 12,
      'center',
      23,
      reciterFontSpec,
      '#FFFFFF',
      themeColor,
      config.showMicIcon !== false
    );
  }

  // =========================================================================
  // STEP 3: CHANNEL LOGO WATERMARK LAYER
  // =========================================================================
  const logoT = getLayerTransform(config, 'channel-logo');
  if (config.showChannelLogo && videoConfig.logoPath && !logoT.hidden) {
    try {
      const logoImg = await loadCachedImage(videoConfig.logoPath);
      if (logoImg.naturalWidth > 0 && logoImg.naturalHeight > 0) {
        const size = (config.channelLogoSize || 50) * logoT.scale;
        const pad = isPortrait ? 38 : 34;
        const pos = config.channelLogoPosition || 'top-left';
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
          roundRect(ctx, hx, hy, hw, 26, 13);
          ctx.fillStyle = 'rgba(10, 14, 22, 0.80)';
          ctx.fill();
          ctx.strokeStyle = `${themeColor}55`;
          ctx.lineWidth = 1;
          ctx.stroke();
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
      // Ignore missing logo gracefully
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
        roundRect(ctx, boxX, boxY, boxW, boxH, 12);
        ctx.fillStyle = layer.bgColor || 'rgba(10, 15, 26, 0.84)';
        ctx.fill();
        ctx.strokeStyle = `${themeColor}66`;
        ctx.lineWidth = 1.2;
        ctx.stroke();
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
          layer.color || '#FFFFFF'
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
        // Ignore broken custom image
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
 * Renders a thumbnail offscreen to JPEG while stepping quality down if necessary to guarantee < 2 MB
 * (required for YouTube uploads & YouTube Studio Test & Compare).
 */
export async function renderSmartUnder2MbJpeg(
  options: RenderThumbnailOptions
): Promise<{ dataUrl: string; sizeBytes: number; quality: number }> {
  const offCanvas = document.createElement('canvas');
  await renderThumbnailToCanvas(offCanvas, options);

  for (const q of [0.95, 0.91, 0.86, 0.8, 0.72]) {
    const dataUrl = offCanvas.toDataURL('image/jpeg', q);
    const sizeBytes = estimateDataUrlBytes(dataUrl);
    if (sizeBytes <= 1_980_000) {
      return { dataUrl, sizeBytes, quality: q };
    }
  }

  await renderThumbnailToCanvas(offCanvas, { ...options, exportResolution: '720p' });
  const fallbackUrl = offCanvas.toDataURL('image/jpeg', 0.88);
  return {
    dataUrl: fallbackUrl,
    sizeBytes: estimateDataUrlBytes(fallbackUrl),
    quality: 0.88,
  };
}
