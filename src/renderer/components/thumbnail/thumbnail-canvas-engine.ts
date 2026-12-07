import {
  ThumbnailConfig,
  ThumbnailLayoutMode,
  THUMBNAIL_BADGE_PRESETS,
  CanvasLayerBounds,
  ThumbnailExportResolution,
  TextMaterialFinish,
  CALLIGRAPHY_SVG_ASSETS,
  ThumbnailLayerTransform,
  MushafThumbnailBorder,
} from '../../../shared/thumbnail-types';
import { VideoTemplateConfig, ReciterInfo, AyahSequenceData, isSalatJammatManifest } from '../../../shared/types';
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

function resolveAssetUrl(url: string): string {
  if (!url) return url;
  if (url.startsWith('/reciter_images/')) return '.' + url;
  if (url.startsWith('/calligraphy/')) return '.' + url;
  if (url.startsWith('/icon')) return '.' + url;
  if (url.startsWith('/Quran fonts/')) return '.' + url;
  if (/^[a-zA-Z]:[\\/]|^\//.test(url) && !url.startsWith('/')) return getMediaUrl(url);
  if (url.startsWith('/') && !url.startsWith('./') && !url.startsWith('/assets/')) {
    // Electron local absolute file path on Linux/macOS
    return getMediaUrl(url);
  }
  return url;
}

/**
 * Loads an image from URL or data URL and caches it.
 */
export function loadCachedImage(url: string): Promise<HTMLImageElement> {
  const resolvedUrl = resolveAssetUrl(url);

  return new Promise((resolve, reject) => {
    if (imageCache.has(resolvedUrl)) {
      const cached = imageCache.get(resolvedUrl)!;
      if (cached.complete && cached.naturalWidth > 0) {
        return resolve(cached);
      }
    }

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      imageCache.set(resolvedUrl, img);
      resolve(img);
    };
    img.onerror = (err) => {
      reject(err);
    };
    img.src = resolvedUrl;
  });
}

/**
 * Ensures custom fonts are ready before canvas drawing.
 */
export async function ensureFontsLoaded(): Promise<void> {
  if (typeof document !== 'undefined' && document.fonts) {
    try {
      await document.fonts.ready;
      await Promise.allSettled([
        document.fonts.load("800 64px 'Hind Siliguri'"),
        document.fonts.load("700 64px 'Tiro Bangla'"),
        document.fonts.load("700 64px 'Noto Sans Bengali'"),
        document.fonts.load("800 54px 'Cinzel'"),
        document.fonts.load("800 64px 'Inter'"),
        document.fonts.load("120px 'surah-name-v1'"),
        document.fonts.load("38px 'Amiri'"),
        document.fonts.load("38px 'Lateef'"),
        document.fonts.load("38px 'KFGQPC Uthmanic Script HAFS'"),
        document.fonts.load("38px 'Al Qalam Quran Majeed Web'"),
        document.fonts.load("38px 'AlQuran IndoPak by QuranWBW'"),
      ]);
    } catch {
      // Font fallback gracefully
    }
  }
}

export function getResolutionMultiplier(res?: ThumbnailExportResolution): number {
  if (res === '4k') return 3.0; // 1280*3 = 3840x2160
  if (res === '1080p') return 1.5; // 1280*1.5 = 1920x1080
  return 1.0;
}

function getLayerTransform(config: ThumbnailConfig, id: string): ThumbnailLayerTransform {
  const t = config.layerTransforms?.[id];
  return {
    offsetX: t?.offsetX || 0,
    offsetY: t?.offsetY || 0,
    scale: t?.scale ?? 1,
    locked: Boolean(t?.locked),
    hidden: Boolean(t?.hidden),
  };
}

function createLiquidGoldGradient(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number
): CanvasGradient {
  const grad = ctx.createLinearGradient(x1, y1, x2, y2);
  grad.addColorStop(0.0, '#FFFFFF');
  grad.addColorStop(0.2, '#FEF08A');
  grad.addColorStop(0.5, '#F59E0B');
  grad.addColorStop(0.8, '#D97706');
  grad.addColorStop(1.0, '#92400E');
  return grad;
}

function createPlatinumGradient(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number
): CanvasGradient {
  const grad = ctx.createLinearGradient(x1, y1, x2, y2);
  grad.addColorStop(0.0, '#FFFFFF');
  grad.addColorStop(0.4, '#F1F5F9');
  grad.addColorStop(0.7, '#CBD5E1');
  grad.addColorStop(1.0, '#94A3B8');
  return grad;
}

function createEmeraldJadeGradient(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number
): CanvasGradient {
  const grad = ctx.createLinearGradient(x1, y1, x2, y2);
  grad.addColorStop(0.0, '#ECFDF5');
  grad.addColorStop(0.35, '#6EE7B7');
  grad.addColorStop(0.75, '#10B981');
  grad.addColorStop(1.0, '#047857');
  return grad;
}

function createChampagneIvoryGradient(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number
): CanvasGradient {
  const grad = ctx.createLinearGradient(x1, y1, x2, y2);
  grad.addColorStop(0.0, '#FFFFFF');
  grad.addColorStop(0.45, '#FEF3C7');
  grad.addColorStop(0.85, '#FDE68A');
  grad.addColorStop(1.0, '#D97706');
  return grad;
}

function resolveMaterialFill(
  ctx: CanvasRenderingContext2D,
  finish: TextMaterialFinish | undefined,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  customColor?: string
): string | CanvasGradient {
  switch (finish) {
    case 'liquid-gold':
      return createLiquidGoldGradient(ctx, x1, y1, x2, y2);
    case 'champagne-ivory':
      return createChampagneIvoryGradient(ctx, x1, y1, x2, y2);
    case 'pearl-platinum':
      return createPlatinumGradient(ctx, x1, y1, x2, y2);
    case 'emerald-jade':
      return createEmeraldJadeGradient(ctx, x1, y1, x2, y2);
    case 'pure-white':
      return '#FFFFFF';
    case 'custom':
      return customColor || '#FFFFFF';
    default:
      return createLiquidGoldGradient(ctx, x1, y1, x2, y2);
  }
}

function applyLetterSpacing(ctx: CanvasRenderingContext2D, spacingPx: number) {
  if (typeof (ctx as any).letterSpacing === 'string') {
    (ctx as any).letterSpacing = `${spacingPx}px`;
  }
}

/**
 * Word-wraps & auto-fits text cleanly within maxWidth and maxLines so long titles never overflow.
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
    if (fullWidth <= maxWidth || maxLines <= 1) {
      if (fullWidth <= maxWidth) {
        lines = [words.join(' ')];
        break;
      }
      if (maxLines <= 1) {
        fontSize -= 2;
        continue;
      }
    }

    // Wrap into candidate lines
    const wrapped: string[] = [];
    let currentLine = words[0];
    for (let i = 1; i < words.length; i++) {
      const testLine = `${currentLine} ${words[i]}`;
      if (ctx.measureText(testLine).width <= maxWidth) {
        currentLine = testLine;
      } else {
        wrapped.push(currentLine);
        currentLine = words[i];
      }
    }
    wrapped.push(currentLine);

    const anySingleWordTooWide = wrapped.some((l) => ctx.measureText(l).width > maxWidth);
    if (wrapped.length <= maxLines && !anySingleWordTooWide) {
      lines = wrapped;
      break;
    }
    fontSize -= 2;
  }

  if (lines.length === 0) {
    lines = [words.join(' ')];
  }

  ctx.font = `${fontWeight} ${fontSize}px ${fontFamily}`;
  const measuredW = Math.max(...lines.map((l) => ctx.measureText(l).width), 0);
  const lineHeight = fontSize * 1.16;
  return {
    lines,
    fontSize,
    lineHeight,
    width: Math.min(maxWidth, measuredW),
    height: lines.length * lineHeight,
  };
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function getFilmGrainPatternCanvas(): HTMLCanvasElement {
  if (cachedGrainPattern) return cachedGrainPattern;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const gctx = c.getContext('2d');
  if (gctx) {
    const imgData = gctx.createImageData(128, 128);
    // Deterministic PRNG so exports stay consistent across renders
    let seed = 1337;
    for (let i = 0; i < imgData.data.length; i += 4) {
      seed = (seed * 16807) % 2147483647;
      const v = (seed % 256) | 0;
      imgData.data[i] = v;
      imgData.data[i + 1] = v;
      imgData.data[i + 2] = v;
      imgData.data[i + 3] = 48;
    }
    gctx.putImageData(imgData, 0, 0);
  }
  cachedGrainPattern = c;
  return c;
}

function getGeometricLatticeTileCanvas(): HTMLCanvasElement {
  if (cachedLatticeTile) return cachedLatticeTile;
  const c = document.createElement('canvas');
  c.width = 120;
  c.height = 120;
  const lctx = c.getContext('2d');
  if (lctx) {
    lctx.strokeStyle = '#FFFFFF';
    lctx.lineWidth = 1;
    // Subtle 8-point Islamic star lattice motif
    const mid = 60;
    const r = 42;
    lctx.strokeRect(mid - r * 0.707, mid - r * 0.707, r * 1.414, r * 1.414);
    lctx.save();
    lctx.translate(mid, mid);
    lctx.rotate(Math.PI / 4);
    lctx.strokeRect(-r * 0.707, -r * 0.707, r * 1.414, r * 1.414);
    lctx.restore();
    lctx.beginPath();
    lctx.arc(mid, mid, 12, 0, Math.PI * 2);
    lctx.stroke();
  }
  cachedLatticeTile = c;
  return c;
}

function drawMushafBorderOverlay(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  style: MushafThumbnailBorder,
  themeColor: string
) {
  if (style === 'none') return;
  ctx.save();
  const inset = 22;
  ctx.strokeStyle = createLiquidGoldGradient(ctx, inset, inset, w - inset, h - inset);
  ctx.lineWidth = style === 'double-mushaf' ? 2.2 : 1.4;
  ctx.globalAlpha = 0.75;
  ctx.strokeRect(inset, inset, w - inset * 2, h - inset * 2);

  if (style === 'double-mushaf') {
    ctx.strokeStyle = themeColor;
    ctx.lineWidth = 0.9;
    ctx.globalAlpha = 0.4;
    ctx.strokeRect(inset + 8, inset + 8, w - (inset + 8) * 2, h - (inset + 8) * 2);
  }
  ctx.restore();
}

function createIslamicArchPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const springY = y + h * 0.42;
  const peakY = y;
  const cx = x + w / 2;

  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x, springY);
  ctx.bezierCurveTo(x, y + h * 0.16, cx - w * 0.14, peakY + h * 0.04, cx, peakY);
  ctx.bezierCurveTo(cx + w * 0.14, peakY + h * 0.04, x + w, y + h * 0.16, x + w, springY);
  ctx.lineTo(x + w, y + h);
  ctx.closePath();
}

function paintPortraitWithLighting(
  targetCtx: CanvasRenderingContext2D,
  pImg: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  config: ThumbnailConfig,
  flipCenterX?: number,
  flipCenterY?: number
) {
  const exp = config.reciterPortraitExposure ?? 1.0;
  const con = config.reciterPortraitContrast ?? 1.0;
  const sat = config.reciterPortraitSaturation ?? 1.0;
  const warmth = config.reciterPortraitWarmth ?? 0;

  targetCtx.save();
  if (Math.abs(exp - 1) > 0.01 || Math.abs(con - 1) > 0.01 || Math.abs(sat - 1) > 0.01) {
    targetCtx.filter = `brightness(${exp}) contrast(${con}) saturate(${sat})`;
  }
  if (config.reciterPortraitFlip) {
    if (flipCenterX !== undefined && flipCenterY !== undefined) {
      targetCtx.translate(flipCenterX, flipCenterY);
      targetCtx.scale(-1, 1);
      targetCtx.translate(-flipCenterX, -flipCenterY);
    } else {
      targetCtx.translate(dw, 0);
      targetCtx.scale(-1, 1);
    }
  }
  targetCtx.drawImage(pImg, dx, dy, dw, dh);
  targetCtx.restore();

  if (Math.abs(warmth) > 1) {
    targetCtx.save();
    targetCtx.globalCompositeOperation = 'source-atop';
    const alpha = Math.min(0.28, (Math.abs(warmth) / 30) * 0.22);
    targetCtx.fillStyle =
      warmth > 0 ? `rgba(255, 175, 70, ${alpha})` : `rgba(110, 170, 255, ${alpha})`;
    targetCtx.fillRect(dx, dy, dw, dh);
    targetCtx.restore();
  }
}

function drawFeatheredPortrait(
  ctx: CanvasRenderingContext2D,
  pImg: HTMLImageElement,
  drawX: number,
  drawY: number,
  drawW: number,
  drawH: number,
  centerX: number,
  centerY: number,
  isRight: boolean,
  config: ThumbnailConfig,
  themeColor: string
) {
  const offCanvas = document.createElement('canvas');
  offCanvas.width = Math.max(1, Math.ceil(drawW));
  offCanvas.height = Math.max(1, Math.ceil(drawH));
  const offCtx = offCanvas.getContext('2d');
  if (!offCtx) return;

  paintPortraitWithLighting(offCtx, pImg, 0, 0, drawW, drawH, config);

  offCtx.globalCompositeOperation = 'destination-in';
  const featherPercent = Math.min(0.65, Math.max(0.15, config.reciterPortraitFeatherWidth ?? 0.38));
  if (isRight) {
    const hGrad = offCtx.createLinearGradient(0, 0, drawW, 0);
    hGrad.addColorStop(0.0, 'rgba(0, 0, 0, 0)');
    hGrad.addColorStop(featherPercent * 0.25, 'rgba(0, 0, 0, 0.12)');
    hGrad.addColorStop(featherPercent * 0.65, 'rgba(0, 0, 0, 0.60)');
    hGrad.addColorStop(featherPercent, 'rgba(0, 0, 0, 1.0)');
    hGrad.addColorStop(1.0, 'rgba(0, 0, 0, 1.0)');
    offCtx.fillStyle = hGrad;
    offCtx.fillRect(0, 0, drawW, drawH);
  } else {
    const hGrad = offCtx.createLinearGradient(0, 0, drawW, 0);
    hGrad.addColorStop(0.0, 'rgba(0, 0, 0, 1.0)');
    hGrad.addColorStop(1.0 - featherPercent, 'rgba(0, 0, 0, 1.0)');
    hGrad.addColorStop(1.0 - featherPercent * 0.35, 'rgba(0, 0, 0, 0.60)');
    hGrad.addColorStop(1.0 - featherPercent * 0.1, 'rgba(0, 0, 0, 0.12)');
    hGrad.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
    offCtx.fillStyle = hGrad;
    offCtx.fillRect(0, 0, drawW, drawH);
  }

  if (config.reciterPortraitBottomFade !== false) {
    const vGrad = offCtx.createLinearGradient(0, 0, 0, drawH);
    vGrad.addColorStop(0.0, 'rgba(0, 0, 0, 0)');
    vGrad.addColorStop(0.06, 'rgba(0, 0, 0, 1.0)');
    vGrad.addColorStop(0.60, 'rgba(0, 0, 0, 1.0)');
    vGrad.addColorStop(0.85, 'rgba(0, 0, 0, 0.40)');
    vGrad.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
    offCtx.fillStyle = vGrad;
    offCtx.fillRect(0, 0, drawW, drawH);
  }

  offCtx.globalCompositeOperation = 'source-over';

  ctx.save();
  const rimColor = config.reciterPortraitRimColor || themeColor;
  if (config.reciterPortraitGlow) {
    const glowGrad = ctx.createRadialGradient(
      centerX,
      centerY,
      50,
      centerX,
      centerY,
      Math.max(drawW, drawH) * 0.65
    );
    glowGrad.addColorStop(0, `${rimColor}44`);
    glowGrad.addColorStop(0.5, `${rimColor}14`);
    glowGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glowGrad;
    ctx.beginPath();
    ctx.arc(centerX, centerY, Math.max(drawW, drawH) * 0.65, 0, Math.PI * 2);
    ctx.fill();
  }

  if (config.reciterPortraitShadow !== false) {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
    ctx.shadowBlur = 40;
    ctx.shadowOffsetX = isRight ? -14 : 14;
    ctx.shadowOffsetY = 8;
  }

  ctx.drawImage(offCanvas, drawX, drawY);
  ctx.restore();
}

function drawArchFramedPortrait(
  ctx: CanvasRenderingContext2D,
  pImg: HTMLImageElement,
  drawX: number,
  drawY: number,
  drawW: number,
  drawH: number,
  centerX: number,
  centerY: number,
  config: ThumbnailConfig,
  themeColor: string
): { bx: number; by: number; bw: number; bh: number } {
  const archW = Math.min(drawW * 0.86, 520);
  const archH = Math.min(drawH * 0.92, 650);
  const ax = centerX - archW / 2;
  const ay = centerY - archH / 2;
  const rimColor = config.reciterPortraitRimColor || themeColor;

  ctx.save();
  const auraGrad = ctx.createRadialGradient(centerX, centerY, 50, centerX, centerY, archW * 0.8);
  auraGrad.addColorStop(0, `${rimColor}40`);
  auraGrad.addColorStop(0.7, `${rimColor}08`);
  auraGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = auraGrad;
  ctx.beginPath();
  ctx.arc(centerX, centerY, archW * 0.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.shadowColor = 'rgba(0, 0, 0, 0.95)';
  ctx.shadowBlur = 36;
  ctx.shadowOffsetY = 12;

  ctx.save();
  createIslamicArchPath(ctx, ax, ay, archW, archH);
  ctx.fillStyle = 'rgba(5, 8, 15, 0.85)';
  ctx.fill();
  ctx.clip();

  paintPortraitWithLighting(ctx, pImg, drawX, drawY, drawW, drawH, config, centerX, centerY);

  if (config.reciterPortraitBottomFade !== false) {
    const fadeH = archH * 0.30;
    const bGrad = ctx.createLinearGradient(0, ay + archH - fadeH, 0, ay + archH);
    bGrad.addColorStop(0, 'rgba(5, 8, 15, 0)');
    bGrad.addColorStop(0.7, 'rgba(5, 8, 15, 0.7)');
    bGrad.addColorStop(1, 'rgba(5, 8, 15, 0.98)');
    ctx.fillStyle = bGrad;
    ctx.fillRect(ax - 20, ay + archH - fadeH, archW + 40, fadeH + 20);
  }
  ctx.restore();

  createIslamicArchPath(ctx, ax, ay, archW, archH);
  ctx.strokeStyle = createLiquidGoldGradient(ctx, ax, ay, ax + archW, ay + archH);
  ctx.lineWidth = 3.5;
  ctx.shadowColor = `${rimColor}AA`;
  ctx.shadowBlur = 18;
  ctx.stroke();

  ctx.save();
  createIslamicArchPath(ctx, ax + 7, ay + 7, archW - 14, archH - 14);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.lineWidth = 1.0;
  ctx.shadowBlur = 0;
  ctx.stroke();
  ctx.restore();

  ctx.restore();
  return { bx: ax, by: ay, bw: archW, bh: archH };
}

function drawMedallionPortrait(
  ctx: CanvasRenderingContext2D,
  pImg: HTMLImageElement,
  drawX: number,
  drawY: number,
  drawW: number,
  drawH: number,
  centerX: number,
  centerY: number,
  config: ThumbnailConfig,
  themeColor: string
): { bx: number; by: number; bw: number; bh: number } {
  const rad = Math.min(drawW, drawH) * 0.44;
  const rimColor = config.reciterPortraitRimColor || themeColor;

  ctx.save();
  const aura = ctx.createRadialGradient(centerX, centerY, rad * 0.3, centerX, centerY, rad * 1.35);
  aura.addColorStop(0, `${rimColor}55`);
  aura.addColorStop(0.7, `${rimColor}0A`);
  aura.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(centerX, centerY, rad * 1.35, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.arc(centerX, centerY, rad, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(5, 8, 15, 0.9)';
  ctx.fill();
  ctx.clip();

  paintPortraitWithLighting(ctx, pImg, drawX, drawY, drawW, drawH, config, centerX, centerY);

  const fadeH = rad * 0.55;
  const bGrad = ctx.createLinearGradient(0, centerY + rad - fadeH, 0, centerY + rad);
  bGrad.addColorStop(0, 'rgba(5, 8, 15, 0)');
  bGrad.addColorStop(1, 'rgba(5, 8, 15, 0.98)');
  ctx.fillStyle = bGrad;
  ctx.fillRect(centerX - rad, centerY + rad - fadeH, rad * 2, fadeH);
  ctx.restore();

  ctx.strokeStyle = createLiquidGoldGradient(ctx, centerX - rad, centerY - rad, centerX + rad, centerY + rad);
  ctx.lineWidth = 3.5;
  ctx.shadowColor = `${rimColor}AA`;
  ctx.shadowBlur = 18;
  ctx.beginPath();
  ctx.arc(centerX, centerY, rad, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.lineWidth = 1.0;
  ctx.shadowBlur = 0;
  ctx.beginPath();
  ctx.arc(centerX, centerY, rad - 7, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
  return { bx: centerX - rad, by: centerY - rad, bw: rad * 2, bh: rad * 2 };
}

function drawCardGlowPortrait(
  ctx: CanvasRenderingContext2D,
  pImg: HTMLImageElement,
  drawX: number,
  drawY: number,
  drawW: number,
  drawH: number,
  centerX: number,
  centerY: number,
  config: ThumbnailConfig,
  themeColor: string
): { bx: number; by: number; bw: number; bh: number } {
  const cardW = Math.min(drawW * 0.88, 540);
  const cardH = Math.min(drawH * 0.92, 650);
  const cx = centerX - cardW / 2;
  const cy = centerY - cardH / 2;
  const radius = 24;
  const rimColor = config.reciterPortraitRimColor || themeColor;

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.95)';
  ctx.shadowBlur = 36;
  ctx.shadowOffsetY = 10;

  ctx.save();
  roundRect(ctx, cx, cy, cardW, cardH, radius);
  ctx.fillStyle = 'rgba(8, 12, 22, 0.85)';
  ctx.fill();
  ctx.clip();

  paintPortraitWithLighting(ctx, pImg, drawX, drawY, drawW, drawH, config, centerX, centerY);

  const fadeH = cardH * 0.32;
  const bGrad = ctx.createLinearGradient(0, cy + cardH - fadeH, 0, cy + cardH);
  bGrad.addColorStop(0, 'rgba(8, 12, 22, 0)');
  bGrad.addColorStop(1, 'rgba(8, 12, 22, 0.98)');
  ctx.fillStyle = bGrad;
  ctx.fillRect(cx, cy + cardH - fadeH, cardW, fadeH);
  ctx.restore();

  roundRect(ctx, cx, cy, cardW, cardH, radius);
  ctx.strokeStyle = createLiquidGoldGradient(ctx, cx, cy, cx + cardW, cy + cardH);
  ctx.lineWidth = 2.5;
  ctx.shadowColor = `${rimColor}AA`;
  ctx.shadowBlur = 16;
  ctx.stroke();

  ctx.restore();
  return { bx: cx, by: cy, bw: cardW, bh: cardH };
}

function drawArabesqueCorner(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  color: string,
  quadrant: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'
) {
  ctx.save();
  ctx.translate(cx, cy);
  const sx = quadrant === 'top-right' || quadrant === 'bottom-right' ? -1 : 1;
  const sy = quadrant === 'bottom-left' || quadrant === 'bottom-right' ? -1 : 1;
  ctx.scale(sx, sy);

  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 1.5;

  ctx.beginPath();
  ctx.moveTo(0, size);
  ctx.lineTo(0, 0);
  ctx.lineTo(size, 0);
  ctx.stroke();

  ctx.fillRect(-2, -2, 4, 4);

  ctx.beginPath();
  ctx.moveTo(12, 12);
  ctx.lineTo(24, 12);
  ctx.lineTo(12, 24);
  ctx.closePath();
  ctx.globalAlpha = 0.35;
  ctx.fill();

  ctx.restore();
}

function drawMoorishArch(ctx: CanvasRenderingContext2D, w: number, h: number, color: string) {
  ctx.save();
  const centerX = w / 2;
  const margin = 60;
  const topY = 65;
  const springY = 280;

  ctx.strokeStyle = color;
  ctx.lineWidth = 2.0;
  ctx.globalAlpha = 0.45;
  ctx.beginPath();
  ctx.moveTo(margin, h - 40);
  ctx.lineTo(margin, springY);
  ctx.quadraticCurveTo(margin, topY + 25, centerX, topY);
  ctx.quadraticCurveTo(w - margin, topY + 25, w - margin, springY);
  ctx.lineTo(w - margin, h - 40);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
  ctx.lineWidth = 1.0;
  ctx.globalAlpha = 0.35;
  ctx.beginPath();
  ctx.moveTo(margin + 12, h - 50);
  ctx.lineTo(margin + 12, springY + 5);
  ctx.quadraticCurveTo(margin + 12, topY + 38, centerX, topY + 14);
  ctx.quadraticCurveTo(w - (margin + 12), topY + 38, w - (margin + 12), springY + 5);
  ctx.lineTo(w - (margin + 12), h - 50);
  ctx.stroke();

  ctx.fillStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = 15;
  ctx.globalAlpha = 0.9;
  ctx.beginPath();
  ctx.arc(centerX, topY, 6, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawSunRays(ctx: CanvasRenderingContext2D, w: number, h: number, color: string) {
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.globalAlpha = 0.14;
  ctx.fillStyle = color;

  const cx = w / 2;
  const rays = [
    [-340, -180],
    [-140, -40],
    [30, 140],
    [210, 360],
    [-520, -380],
    [400, 540],
  ];

  for (const [x1, x2] of rays) {
    ctx.beginPath();
    ctx.moveTo(cx, 0);
    ctx.lineTo(cx + x1, h);
    ctx.lineTo(cx + x2, h);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

function drawGoldenSparks(ctx: CanvasRenderingContext2D, w: number, _h: number, color: string) {
  ctx.save();
  const cx = w / 2;
  const sparks = [
    { x: cx - 380, y: 140, r: 2.2, a: 0.8 },
    { x: cx - 240, y: 80, r: 1.8, a: 0.6 },
    { x: cx + 290, y: 110, r: 3.0, a: 0.9 },
    { x: cx + 420, y: 220, r: 2.0, a: 0.7 },
    { x: cx - 440, y: 340, r: 2.2, a: 0.85 },
    { x: cx + 460, y: 390, r: 1.6, a: 0.6 },
    { x: cx - 180, y: 430, r: 2.0, a: 0.75 },
    { x: cx + 210, y: 470, r: 2.8, a: 0.9 },
  ];

  ctx.fillStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = 10;

  for (const s of sparks) {
    ctx.globalAlpha = s.a;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

async function renderReciterPortraitLayer(
  ctx: CanvasRenderingContext2D,
  config: ThumbnailConfig,
  reciterInfo: ReciterInfo | undefined,
  themeColor: string,
  baseCenterX: number,
  baseCenterY: number,
  baseBoxW: number,
  baseBoxH: number,
  isRightSide: boolean,
  boundsOut: CanvasLayerBounds[]
) {
  const t = getLayerTransform(config, 'reciter-portrait');
  if (config.showReciterPortrait === false || t.hidden) return;

  let reciterSrc: string | null = null;
  if (config.reciterPortraitSource === 'custom' && config.reciterPortraitCustomUrl) {
    reciterSrc = config.reciterPortraitCustomUrl;
  } else if (config.reciterPortraitSource === 'captured-frame' && config.bgCapturedDataUrl) {
    reciterSrc = config.bgCapturedDataUrl;
  } else if (reciterInfo?.local_img) {
    reciterSrc = `./${reciterInfo.local_img.replace(/^\/+/, '')}`;
  } else if (reciterInfo?.img) {
    reciterSrc = reciterInfo.img;
  }
  if (!reciterSrc) return;

  try {
    const pImg = await loadCachedImage(reciterSrc);
    if (!pImg || pImg.naturalWidth <= 0) return;

    const totalScale = (config.reciterPortraitScale || 1.15) * (t.scale || 1);
    const offsetX = (config.reciterPortraitOffsetX || 0) + t.offsetX;
    const offsetY = (config.reciterPortraitOffsetY || 0) + t.offsetY;

    const boxW = baseBoxW * totalScale;
    const boxH = baseBoxH * totalScale;
    const centerX = baseCenterX + offsetX;
    const centerY = baseCenterY + offsetY;

    const imgRatio = pImg.naturalWidth / pImg.naturalHeight;
    const boxRatio = boxW / boxH;
    let drawW = boxW;
    let drawH = boxH;

    if (imgRatio > boxRatio) {
      drawW = boxW;
      drawH = boxW / imgRatio;
    } else {
      drawH = boxH;
      drawW = boxH * imgRatio;
    }

    const drawX = centerX - drawW / 2;
    const drawY = centerY - drawH / 2;
    const frameStyle = config.reciterPortraitFrameStyle || 'feathered-bleed';

    let bx = drawX;
    let by = drawY;
    let bw = drawW;
    let bh = drawH;

    if (frameStyle === 'islamic-arch') {
      ({ bx, by, bw, bh } = drawArchFramedPortrait(
        ctx,
        pImg,
        drawX,
        drawY,
        drawW,
        drawH,
        centerX,
        centerY,
        config,
        themeColor
      ));
    } else if (frameStyle === 'circular-medallion') {
      ({ bx, by, bw, bh } = drawMedallionPortrait(
        ctx,
        pImg,
        drawX,
        drawY,
        drawW,
        drawH,
        centerX,
        centerY,
        config,
        themeColor
      ));
    } else if (frameStyle === 'card-glow') {
      ({ bx, by, bw, bh } = drawCardGlowPortrait(
        ctx,
        pImg,
        drawX,
        drawY,
        drawW,
        drawH,
        centerX,
        centerY,
        config,
        themeColor
      ));
    } else {
      drawFeatheredPortrait(
        ctx,
        pImg,
        drawX,
        drawY,
        drawW,
        drawH,
        centerX,
        centerY,
        isRightSide,
        config,
        themeColor
      );
      bx = drawX + drawW * 0.08;
      by = drawY + drawH * 0.05;
      bw = drawW * 0.84;
      bh = drawH * 0.86;
    }

    boundsOut.push({
      id: 'reciter-portrait',
      label: 'Reciter Portrait',
      kind: 'builtin',
      x: bx,
      y: by,
      width: bw,
      height: bh,
      locked: t.locked,
    });
  } catch (e) {
    console.warn('Could not load reciter portrait image:', e);
  }
}

/**
 * Main Direct Canvas 2D Rendering Engine. Returns logical layer bounds for interactive selection & manipulation.
 */
export async function renderThumbnailToCanvas(
  canvas: HTMLCanvasElement,
  options: RenderThumbnailOptions
): Promise<CanvasLayerBounds[]> {
  const { config, videoConfig, reciterInfo, ayahs, exportResolution } = options;

  let w = 1280;
  let h = 720;
  if (config.aspectRatio === '9:16') {
    w = 1080;
    h = 1920;
  } else if (config.aspectRatio === '1:1') {
    w = 1080;
    h = 1080;
  }

  const resScale = getResolutionMultiplier(exportResolution);
  canvas.width = Math.round(w * resScale);
  canvas.height = Math.round(h * resScale);

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not get 2d context for thumbnail canvas');

  ctx.setTransform(resScale, 0, 0, resScale, 0, 0);
  await ensureFontsLoaded();

  const boundsOut: CanvasLayerBounds[] = [];
  const isSalat = isSalatJammatManifest(options.customTimestamp);
  const salatMeta = isSalat
    ? extractSalatMetadata(options.customTimestamp, {
        salatPrayerType: config.salatPrayerType,
        salatImamTitle: config.salatImamLabel,
      })
    : null;

  const surahMeta = getSurahByNumber(videoConfig.surahNumber);
  const surahLigatureCode = `surah${String(videoConfig.surahNumber).padStart(3, '0')}`;
  const localized = getLocalizedHeader(videoConfig, videoConfig.surahNumber, 0);

  const reciterName = config.reciterNameText || reciterInfo?.name || 'Holy Quran Recitation';
  const reciterStyle = config.reciterStyleText || reciterInfo?.style;
  const translationBook = config.translationBadgeText || getTranslationBookName(videoConfig);

  const fromAyah = videoConfig.fromAyah;
  const toAyah = videoConfig.toAyah;
  const isFullSurah = fromAyah === 1 && toAyah === (surahMeta?.totalAyahs || 7);
  const ayahRangeText =
    config.ayahRangeBadgeText ||
    (isSalat && salatMeta
      ? `${salatMeta.prayerNameEn} • ${salatMeta.rakahsTextEn}`
      : isFullSurah
      ? `Surah ${videoConfig.surahNumber} • Full Surah (${surahMeta?.totalAyahs || 7} Verses)`
      : fromAyah === toAyah
      ? `Ayah ${fromAyah}`
      : `Ayah ${fromAyah} – ${toAyah}`);

  const surahEnglishName =
    config.englishSurahNameText ||
    (isSalat && salatMeta
      ? salatMeta.combinedSurahsEn
      : `Surah ${surahMeta?.nameTransliterated || localized.surahName || 'Al-Quran'}`);
  const surahEnglishMeaning =
    config.englishMeaningText ||
    (isSalat && salatMeta ? salatMeta.prayerNameEn : surahMeta?.nameEnglish ? `"${surahMeta.nameEnglish}"` : '');

  const themeColor = config.accentThemeColor || '#F59E0B';
  const isPortrait = config.aspectRatio === '9:16';
  const isSquare = config.aspectRatio === '1:1';
  const scaleMod = isPortrait ? 1.45 : isSquare ? 1.15 : 1.0;

  // Determine Material Finish (bridging legacy goldGradientText / titleMetallicGold flags)
  const resolvedMaterialFinish: TextMaterialFinish =
    config.titleMaterialFinish ||
    (config.titleMetallicGold === false || config.goldGradientText === false ? 'pure-white' : 'liquid-gold');

  // 1. Background + Color Grading
  let bgSrc = config.bgPresetUrl;
  if (config.bgType === 'captured-frame' && config.bgCapturedDataUrl) {
    bgSrc = config.bgCapturedDataUrl;
  } else if (config.bgType === 'custom' && config.bgCustomUrl) {
    bgSrc = config.bgCustomUrl;
  }

  const gradeDef = getColorGradePreset(config.bgColorGrade);
  const bgExp = config.bgExposure ?? 1.0;
  const bgCon = config.bgContrast ?? 1.0;
  const bgSat = config.bgSaturation ?? 1.0;
  const filterParts: string[] = [];
  if (config.bgBlur > 0) filterParts.push(`blur(${config.bgBlur}px)`);
  if (config.bgColorGrade && config.bgColorGrade !== 'natural') filterParts.push(gradeDef.cssFilter);
  if (Math.abs(bgExp - 1) > 0.01) filterParts.push(`brightness(${bgExp})`);
  if (Math.abs(bgCon - 1) > 0.01) filterParts.push(`contrast(${bgCon})`);
  if (Math.abs(bgSat - 1) > 0.01) filterParts.push(`saturate(${bgSat})`);

  if (config.bgType === 'gradient') {
    const angleRad = ((config.bgGradientAngle || 135) * Math.PI) / 180;
    const x2 = Math.cos(angleRad) * w;
    const y2 = Math.sin(angleRad) * h;
    const grad = ctx.createLinearGradient(0, 0, x2, y2);
    grad.addColorStop(0, config.bgGradientFrom || '#03050a');
    grad.addColorStop(1, config.bgGradientTo || '#0b1329');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  } else if (bgSrc) {
    try {
      const img = await loadCachedImage(bgSrc);
      ctx.save();
      if (filterParts.length > 0) {
        ctx.filter = filterParts.join(' ');
      }
      const imgRatio = img.naturalWidth / img.naturalHeight;
      const canvasRatio = w / h;
      let drawW = w;
      let drawH = h;
      let offsetX = 0;
      let offsetY = 0;

      if (imgRatio > canvasRatio) {
        drawH = h;
        drawW = h * imgRatio;
        offsetX = (w - drawW) / 2;
      } else {
        drawW = w;
        drawH = w / imgRatio;
        offsetY = (h - drawH) / 2;
      }

      // Slightly overscan blur edges so edge pixels stay opaque
      const pad = config.bgBlur > 0 ? config.bgBlur * 2 : 0;
      ctx.drawImage(img, offsetX - pad, offsetY - pad, drawW + pad * 2, drawH + pad * 2);
      ctx.restore();
    } catch {
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#03050a');
      grad.addColorStop(1, '#0e1628');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }
  } else {
    ctx.fillStyle = '#03050a';
    ctx.fillRect(0, 0, w, h);
  }

  // Optional Color Grade tint overlay
  if (config.bgColorGrade && config.bgColorGrade !== 'natural' && gradeDef.cssTintRgba) {
    ctx.save();
    ctx.fillStyle = gradeDef.cssTintRgba;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  // 2. Dimming Overlay Tint
  ctx.save();
  ctx.fillStyle = config.bgOverlayColor || '#03050a';
  ctx.globalAlpha = config.bgOverlayOpacity ?? 0.5;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();

  // 2b. Subtle Islamic Geometric Lattice Watermark
  if ((config.geometricLatticeOpacity ?? 0) > 0.005) {
    ctx.save();
    const tile = getGeometricLatticeTileCanvas();
    const pattern = ctx.createPattern(tile, 'repeat');
    if (pattern) {
      ctx.globalAlpha = Math.min(0.28, config.geometricLatticeOpacity!);
      ctx.fillStyle = pattern;
      ctx.fillRect(0, 0, w, h);
    }
    ctx.restore();
  }

  // 2c. Subtle Film Grain
  if ((config.bgFilmGrain ?? 0) > 0.005) {
    ctx.save();
    const grain = getFilmGrainPatternCanvas();
    const pattern = ctx.createPattern(grain, 'repeat');
    if (pattern) {
      ctx.globalAlpha = Math.min(0.35, config.bgFilmGrain!);
      ctx.fillStyle = pattern;
      ctx.fillRect(0, 0, w, h);
    }
    ctx.restore();
  }

  // 3. Cinematic Vignette
  if (config.bgVignette) {
    ctx.save();
    const maxRadius = Math.sqrt(w * w + h * h) / 2;
    const vigGrad = ctx.createRadialGradient(w / 2, h / 2, maxRadius * 0.35, w / 2, h / 2, maxRadius);
    vigGrad.addColorStop(0, 'rgba(0,0,0,0)');
    vigGrad.addColorStop(0.65, 'rgba(0,0,0,0.45)');
    vigGrad.addColorStop(1.0, 'rgba(0,0,0,0.92)');
    ctx.fillStyle = vigGrad;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  // 4-7. Decorative Atmosphere (now honors user toggles across all layouts)
  if (config.showSunRays) {
    drawSunRays(ctx, w, h, themeColor);
  }
  if (config.showGoldenSparks) {
    drawGoldenSparks(ctx, w, h, themeColor);
  }
  if (config.showIslamicArchFrame) {
    drawMoorishArch(ctx, w, h, themeColor);
  }
  if (config.mushafBorderStyle && config.mushafBorderStyle !== 'none') {
    drawMushafBorderOverlay(ctx, w, h, config.mushafBorderStyle, themeColor);
  }
  if (config.showArabesqueCorners) {
    const margin = isPortrait ? 52 : 36;
    const size = isPortrait ? 54 : 40;
    drawArabesqueCorner(ctx, margin, margin, size, themeColor, 'top-left');
    drawArabesqueCorner(ctx, w - margin, margin, size, themeColor, 'top-right');
    drawArabesqueCorner(ctx, margin, h - margin, size, themeColor, 'bottom-left');
    drawArabesqueCorner(ctx, w - margin, h - margin, size, themeColor, 'bottom-right');
  }

  const layoutMode: ThumbnailLayoutMode = config.layoutMode || 'reciter-focus';

  // =========================================================================
  // 8. LAYOUT ARCHETYPES
  // =========================================================================
  if (layoutMode === 'reciter-focus') {
    const isRight = (config.reciterPortraitPosition || 'right') === 'right';
    const textOnLeft = isRight;

    await renderReciterPortraitLayer(
      ctx,
      config,
      reciterInfo,
      themeColor,
      isPortrait ? w * 0.5 : isRight ? w * 0.72 : w * 0.28,
      isPortrait ? h * 0.35 : h * 0.52,
      isPortrait ? w * 0.85 : w * 0.58,
      isPortrait ? h * 0.55 : h * 1.08,
      isRight,
      boundsOut
    );

    if (config.directionalShadowRamp !== false) {
      const rampW = w * (config.directionalShadowWidth || 0.62);
      const opacity = config.directionalShadowOpacity ?? 0.88;
      ctx.save();
      let rampGrad: CanvasGradient;
      if (isPortrait) {
        rampGrad = ctx.createLinearGradient(0, h, 0, h * 0.45);
        rampGrad.addColorStop(0, `rgba(0, 0, 0, ${opacity})`);
        rampGrad.addColorStop(0.5, `rgba(0, 0, 0, ${opacity * 0.85})`);
        rampGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = rampGrad;
        ctx.fillRect(0, h * 0.45, w, h * 0.55);
      } else if (textOnLeft) {
        rampGrad = ctx.createLinearGradient(0, 0, rampW, 0);
        rampGrad.addColorStop(0, `rgba(0, 0, 0, ${opacity})`);
        rampGrad.addColorStop(0.45, `rgba(0, 0, 0, ${opacity * 0.82})`);
        rampGrad.addColorStop(0.8, `rgba(0, 0, 0, ${opacity * 0.4})`);
        rampGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = rampGrad;
        ctx.fillRect(0, 0, rampW, h);
      } else {
        rampGrad = ctx.createLinearGradient(w, 0, w - rampW, 0);
        rampGrad.addColorStop(0, `rgba(0, 0, 0, ${opacity})`);
        rampGrad.addColorStop(0.45, `rgba(0, 0, 0, ${opacity * 0.82})`);
        rampGrad.addColorStop(0.8, `rgba(0, 0, 0, ${opacity * 0.4})`);
        rampGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = rampGrad;
        ctx.fillRect(w - rampW, 0, rampW, h);
      }
      ctx.restore();
    }

    const titleT = getLayerTransform(config, 'title-block');
    const badgeT = getLayerTransform(config, 'badge');
    const baseTextX = (isPortrait ? w * 0.08 : textOnLeft ? w * 0.08 : w * 0.50) + titleT.offsetX;
    const textMaxW = isPortrait ? w * 0.84 : w * 0.44;
    const fontMultiplier = (config.titleFontSizeMultiplier || 1.0) * (isPortrait ? 1.25 : 1.0) * titleT.scale;
    const langMode = config.titleLanguageMode || 'bengali';

    if (langMode === 'bengali') {
      const contentCenterY = (isPortrait ? h * 0.76 : h * 0.50) + titleT.offsetY;
      const titleText =
        config.bengaliSurahTitleText ||
        (isSalat && salatMeta
          ? salatMeta.combinedSurahsBn
          : getBengaliSurahTitle(videoConfig.surahNumber, config.bengaliSurahPrefix ?? 'সূরা: '));

      const bnFont = `'${config.titleFontFamily || 'Hind Siliguri'}', 'Noto Sans Bengali', 'Tiro Bangla', sans-serif`;
      const baseTitleSize = Math.round(62 * fontMultiplier);
      const layout = layoutAutoFitText(ctx, titleText, baseTitleSize, 800, bnFont, textMaxW, 2, 26);

      // Badge / Hook above title
      const hasActiveBadge = config.activeBadge && config.activeBadge !== 'none';
      if (!badgeT.hidden && (hasActiveBadge || (config.showHookTitle && config.hookTitleText))) {
        ctx.save();
        const hookFontSize = Math.round(15 * fontMultiplier * badgeT.scale);
        ctx.font = `700 ${hookFontSize}px ${bnFont}`;
        let badgePillText = config.hookTitleText;
        if (hasActiveBadge) {
          const badgePreset = THUMBNAIL_BADGE_PRESETS.find((b) => b.id === config.activeBadge);
          badgePillText = config.badgeCustomText || badgePreset?.label || config.hookTitleText;
        }
        const bx = (isPortrait ? w * 0.08 : textOnLeft ? w * 0.08 : w * 0.50) + badgeT.offsetX;
        const hookMetrics = ctx.measureText(badgePillText);
        const hookPillW = Math.min(textMaxW, hookMetrics.width + 30);
        const hookPillH = 28 * (isPortrait ? 1.2 : 1.0) * badgeT.scale;
        const by = contentCenterY - layout.height / 2 - hookPillH - 18 + badgeT.offsetY;

        roundRect(ctx, bx, by, hookPillW, hookPillH, 6);
        ctx.fillStyle = hasActiveBadge ? 'rgba(16, 185, 129, 0.22)' : 'rgba(245, 158, 11, 0.2)';
        ctx.fill();
        ctx.strokeStyle = hasActiveBadge ? 'rgba(16, 185, 129, 0.55)' : 'rgba(245, 158, 11, 0.5)';
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.fillStyle = hasActiveBadge ? '#A7F3D0' : '#FDE68A';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(badgePillText, bx + 15, by + hookPillH / 2, hookPillW - 24);
        ctx.restore();

        boundsOut.push({
          id: 'badge',
          label: 'Badge / Tag',
          kind: 'builtin',
          x: bx,
          y: by,
          width: hookPillW,
          height: hookPillH,
          locked: badgeT.locked,
        });
      }

      if (!titleT.hidden) {
        ctx.save();
        applyLetterSpacing(ctx, config.titleLetterSpacing || 0);
        ctx.font = `800 ${layout.fontSize}px ${bnFont}`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';

        const topLineY = contentCenterY - ((layout.lines.length - 1) * layout.lineHeight) / 2;
        layout.lines.forEach((line, idx) => {
          const ly = topLineY + idx * layout.lineHeight;
          ctx.strokeStyle = 'rgba(12, 6, 2, 0.95)';
          ctx.lineWidth = Math.max(2, Math.round(layout.fontSize * 0.035));
          ctx.lineJoin = 'round';
          ctx.shadowBlur = 0;
          ctx.strokeText(line, baseTextX, ly);

          ctx.shadowColor = 'rgba(0, 0, 0, 0.98)';
          ctx.shadowBlur = 28;
          ctx.shadowOffsetX = 3;
          ctx.shadowOffsetY = 6;
          ctx.fillStyle = resolveMaterialFill(
            ctx,
            resolvedMaterialFinish,
            baseTextX,
            ly - layout.fontSize * 0.55,
            baseTextX,
            ly + layout.fontSize * 0.45,
            config.englishSurahNameColor
          );
          ctx.fillText(line, baseTextX, ly);
        });

        const reciterBn = config.bengaliReciterNameText || getBengaliReciterName(reciterName);
        const mic = config.showMicIcon !== false ? '🎤 ' : '';
        const imamPrefix = isSalat && salatMeta ? `${salatMeta.imamTitleBn}: ` : '';
        const reciterFullText = `${mic}${imamPrefix}${reciterBn}`;
        const reciterFontSize = Math.round(28 * fontMultiplier);
        const reciterY = topLineY + (layout.lines.length - 1) * layout.lineHeight + layout.fontSize * 0.72;

        ctx.font = `700 ${reciterFontSize}px ${bnFont}`;
        const rWidth = Math.min(textMaxW, ctx.measureText(reciterFullText).width);
        ctx.strokeStyle = 'rgba(10, 5, 2, 0.85)';
        ctx.lineWidth = 2;
        ctx.shadowBlur = 0;
        ctx.strokeText(reciterFullText, baseTextX, reciterY, textMaxW);

        ctx.shadowBlur = 18;
        ctx.shadowOffsetY = 3;
        ctx.shadowColor = 'rgba(0, 0, 0, 0.9)';
        ctx.fillStyle = resolvedMaterialFinish === 'liquid-gold' ? '#FEF3C7' : '#E5E7EB';
        ctx.fillText(reciterFullText, baseTextX, reciterY, textMaxW);
        ctx.restore();

        const blockTop = topLineY - layout.fontSize * 0.55;
        const blockBottom = reciterY + reciterFontSize * 0.6;
        boundsOut.push({
          id: 'title-block',
          label: 'Surah Title & Reciter',
          kind: 'builtin',
          x: baseTextX,
          y: blockTop,
          width: Math.max(layout.width, rWidth),
          height: blockBottom - blockTop,
          locked: titleT.locked,
        });
      }
    } else if (langMode === 'arabic') {
      const contentCenterY = (isPortrait ? h * 0.74 : h * 0.50) + titleT.offsetY;
      const arFont = `'${config.arabicFontFamily || 'Amiri'}', 'KFGQPC Uthmanic Script HAFS', serif`;
      const calligT = getLayerTransform(config, 'calligraphy');
      const anchorX = isPortrait ? w * 0.92 : textOnLeft ? w * 0.48 : w * 0.92;

      if (config.showSurahCalligraphy !== false && !calligT.hidden) {
        ctx.save();
        const calligSize = Math.round(92 * fontMultiplier * calligT.scale);
        ctx.font = `${calligSize}px 'surah-name-v1', sans-serif`;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.shadowColor = 'rgba(0, 0, 0, 0.95)';
        ctx.shadowBlur = 24;
        ctx.shadowOffsetY = 5;
        const cx = anchorX + calligT.offsetX;
        const cy = contentCenterY - 82 + calligT.offsetY;
        ctx.fillStyle = resolveMaterialFill(ctx, resolvedMaterialFinish, cx - 200, cy - 30, cx, cy + 30);
        ctx.fillText(surahLigatureCode, cx, cy);
        ctx.restore();
        boundsOut.push({
          id: 'calligraphy',
          label: 'Calligraphy Emblem',
          kind: 'builtin',
          x: cx - 220,
          y: cy - calligSize * 0.5,
          width: 220,
          height: calligSize,
          locked: calligT.locked,
        });
      }

      if (!titleT.hidden) {
        ctx.save();
        const arTitle =
          config.arabicCustomTitleText ||
          (isSalat && salatMeta ? salatMeta.combinedSurahsAr : `سُورَةُ ${surahMeta?.nameArabic || ''}`);
        const arLayout = layoutAutoFitText(ctx, arTitle, Math.round(58 * fontMultiplier), 700, arFont, textMaxW, 2, 28);
        ctx.font = `700 ${arLayout.fontSize}px ${arFont}`;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.shadowColor = 'rgba(0,0,0,0.95)';
        ctx.shadowBlur = 24;
        ctx.shadowOffsetY = 5;

        const rx = anchorX + titleT.offsetX;
        const topY = contentCenterY - ((arLayout.lines.length - 1) * arLayout.lineHeight) / 2;
        arLayout.lines.forEach((line, idx) => {
          const ly = topY + idx * arLayout.lineHeight;
          ctx.fillStyle = resolveMaterialFill(ctx, resolvedMaterialFinish, rx - textMaxW, ly - 30, rx, ly + 30);
          ctx.fillText(line, rx, ly);
        });

        const arReciter = config.arabicReciterNameText || getArabicReciterName(reciterName);
        const rSize = Math.round(28 * fontMultiplier);
        const reciterY = topY + (arLayout.lines.length - 1) * arLayout.lineHeight + arLayout.fontSize * 0.72;
        ctx.font = `700 ${rSize}px ${arFont}`;
        ctx.fillStyle = '#E2E8F0';
        ctx.fillText(`القارئ: ${arReciter}`, rx, reciterY, textMaxW);
        ctx.restore();

        boundsOut.push({
          id: 'title-block',
          label: 'Arabic Title & Reciter',
          kind: 'builtin',
          x: anchorX + titleT.offsetX - Math.max(arLayout.width, 200),
          y: topY - arLayout.fontSize * 0.55,
          width: Math.max(arLayout.width, 200),
          height: reciterY + rSize * 0.6 - (topY - arLayout.fontSize * 0.55),
          locked: titleT.locked,
        });
      }
    } else if (langMode === 'calligraphy-english' || langMode === 'bilingual') {
      const contentCenterY = (isPortrait ? h * 0.74 : h * 0.48) + titleT.offsetY;
      const calligT = getLayerTransform(config, 'calligraphy');
      const enFont = `'${config.titleFontFamily || 'Cinzel'}', 'Inter', serif`;

      if (config.showSurahCalligraphy !== false && !calligT.hidden) {
        ctx.save();
        const calligSize = Math.round(92 * fontMultiplier * calligT.scale);
        ctx.font = `${calligSize}px 'surah-name-v1', sans-serif`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.shadowColor = 'rgba(0, 0, 0, 0.95)';
        ctx.shadowBlur = 24;
        ctx.shadowOffsetY = 5;
        const cx = (isPortrait ? w * 0.08 : textOnLeft ? w * 0.08 : w * 0.50) + calligT.offsetX;
        const cy = (isPortrait ? h * 0.74 : h * 0.48) - 68 + calligT.offsetY;
        ctx.fillStyle = resolveMaterialFill(ctx, resolvedMaterialFinish, cx, cy - 30, cx + 220, cy + 30);
        ctx.fillText(surahLigatureCode, cx, cy);
        ctx.restore();
        boundsOut.push({
          id: 'calligraphy',
          label: 'Calligraphy Emblem',
          kind: 'builtin',
          x: cx,
          y: cy - calligSize * 0.5,
          width: 220,
          height: calligSize,
          locked: calligT.locked,
        });
      }

      if (!titleT.hidden) {
        ctx.save();
        applyLetterSpacing(ctx, config.titleLetterSpacing || 0);
        const englishTitle =
          config.englishSurahNameText ||
          surahMeta?.nameTransliterated?.toUpperCase() ||
          `SURAH ${videoConfig.surahNumber}`;
        const enLayout = layoutAutoFitText(ctx, englishTitle, Math.round(48 * fontMultiplier), 800, enFont, textMaxW, 2, 24);
        ctx.font = `800 ${enLayout.fontSize}px ${enFont}`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.shadowColor = 'rgba(0, 0, 0, 0.95)';
        ctx.shadowBlur = 24;
        ctx.shadowOffsetY = 4;

        const topY = contentCenterY + 6;
        enLayout.lines.forEach((line, idx) => {
          const ly = topY + idx * enLayout.lineHeight;
          ctx.fillStyle = resolveMaterialFill(
            ctx,
            resolvedMaterialFinish,
            baseTextX,
            ly - 25,
            baseTextX + 260,
            ly + 25,
            config.englishSurahNameColor || '#FFFFFF'
          );
          ctx.fillText(line, baseTextX, ly);
        });

        let curY = topY + (enLayout.lines.length - 1) * enLayout.lineHeight + enLayout.fontSize * 0.68;
        if (config.showHookTitle && config.hookTitleText) {
          const hookFontSize = Math.round(17 * fontMultiplier);
          ctx.font = `700 ${hookFontSize}px 'Inter', sans-serif`;
          ctx.fillStyle = config.hookTitleColor || '#93C5FD';
          ctx.shadowBlur = 12;
          ctx.fillText(config.hookTitleText.toUpperCase(), baseTextX, curY, textMaxW);
          curY += 32;
        }

        const reciterEn = (config.reciterNameText || reciterName).toUpperCase();
        const reciterFontSize = Math.round(18 * fontMultiplier);
        ctx.font = `600 ${reciterFontSize}px 'Inter', sans-serif`;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
        ctx.shadowBlur = 10;
        ctx.fillText(reciterEn, baseTextX, curY, textMaxW);
        ctx.restore();

        boundsOut.push({
          id: 'title-block',
          label: 'Surah Title & Reciter',
          kind: 'builtin',
          x: baseTextX,
          y: topY - enLayout.fontSize * 0.5,
          width: Math.max(enLayout.width, 220),
          height: curY + 18 - (topY - enLayout.fontSize * 0.5),
          locked: titleT.locked,
        });
      }
    } else {
      // Standard English Mode
      if (!titleT.hidden) {
        ctx.save();
        applyLetterSpacing(ctx, config.titleLetterSpacing || 0);
        const enFont = `'${config.titleFontFamily || 'Inter'}', sans-serif`;
        const englishTitle =
          config.englishSurahNameText ||
          surahMeta?.nameTransliterated?.toUpperCase() ||
          `SURAH ${videoConfig.surahNumber}`;
        const enLayout = layoutAutoFitText(ctx, englishTitle, Math.round(54 * fontMultiplier), 800, enFont, textMaxW, 2, 26);
        ctx.font = `800 ${enLayout.fontSize}px ${enFont}`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.shadowColor = 'rgba(0, 0, 0, 0.95)';
        ctx.shadowBlur = 24;
        ctx.shadowOffsetY = 4;

        const baseY = (isPortrait ? h * 0.74 : h * 0.48) + titleT.offsetY;
        enLayout.lines.forEach((line, idx) => {
          const ly = baseY + idx * enLayout.lineHeight;
          ctx.fillStyle = resolveMaterialFill(ctx, resolvedMaterialFinish, baseTextX, ly - 30, baseTextX + 280, ly + 30);
          ctx.fillText(line, baseTextX, ly);
        });

        const reciterText = config.reciterNameText || reciterName;
        const reciterY = baseY + (enLayout.lines.length - 1) * enLayout.lineHeight + enLayout.fontSize * 0.78;
        ctx.font = `600 ${Math.round(24 * fontMultiplier)}px 'Inter', sans-serif`;
        ctx.fillStyle = '#E5E7EB';
        ctx.fillText(`${config.showMicIcon !== false ? '🎙️ ' : ''}${reciterText}`, baseTextX, reciterY, textMaxW);
        ctx.restore();

        boundsOut.push({
          id: 'title-block',
          label: 'Surah Title & Reciter',
          kind: 'builtin',
          x: baseTextX,
          y: baseY - enLayout.fontSize * 0.5,
          width: Math.max(enLayout.width, 220),
          height: reciterY + 20 - (baseY - enLayout.fontSize * 0.5),
          locked: titleT.locked,
        });
      }
    }
  } else if (layoutMode === 'split-screen' && !isPortrait) {
    // -----------------------------------------------------------------------
    // LAYOUT 1: SPLIT-SCREEN
    // -----------------------------------------------------------------------
    const calligT = getLayerTransform(config, 'calligraphy');
    const titleT = getLayerTransform(config, 'title-block');
    const hookT = getLayerTransform(config, 'hook-card');
    const badgeT = getLayerTransform(config, 'badge');

    const leftCenterX = w * 0.27 + calligT.offsetX;
    const leftCenterY = h * 0.48 + calligT.offsetY;
    const rightLeftX = w * 0.51 + titleT.offsetX;
    const rightMaxW = w * 0.44;

    if (config.showSurahCalligraphy && !calligT.hidden) {
      ctx.save();
      const medRadius = 135 * (config.surahCalligraphyScale || 1.15) * calligT.scale;
      if (config.calligraphyMedallion !== false) {
        const auraGrad = ctx.createRadialGradient(leftCenterX, leftCenterY, 20, leftCenterX, leftCenterY, medRadius * 1.5);
        auraGrad.addColorStop(0, `${themeColor}66`);
        auraGrad.addColorStop(0.6, `${themeColor}15`);
        auraGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = auraGrad;
        ctx.beginPath();
        ctx.arc(leftCenterX, leftCenterY, medRadius * 1.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(10, 15, 26, 0.78)';
        ctx.beginPath();
        ctx.arc(leftCenterX, leftCenterY, medRadius, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = createLiquidGoldGradient(ctx, leftCenterX - medRadius, leftCenterY - medRadius, leftCenterX + medRadius, leftCenterY + medRadius);
        ctx.lineWidth = 2.5;
        ctx.shadowColor = `${themeColor}AA`;
        ctx.shadowBlur = 18;
        ctx.stroke();

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.lineWidth = 1.0;
        ctx.shadowBlur = 0;
        ctx.beginPath();
        ctx.arc(leftCenterX, leftCenterY, medRadius - 7, 0, Math.PI * 2);
        ctx.stroke();
      }

      const fontSize = 130 * (config.surahCalligraphyScale || 1.15) * calligT.scale;
      ctx.font = `${fontSize}px 'surah-name-v1', sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(0, 0, 0, 0.95)';
      ctx.shadowBlur = 24;
      ctx.shadowOffsetY = 6;
      ctx.fillStyle = resolveMaterialFill(ctx, resolvedMaterialFinish, leftCenterX - 100, leftCenterY - 80, leftCenterX + 100, leftCenterY + 80, config.surahCalligraphyColor || themeColor);
      ctx.fillText(surahLigatureCode, leftCenterX, leftCenterY);

      if (config.showArabicSurahName) {
        const arabicY = leftCenterY + 160 * (config.surahCalligraphyScale || 1.15) * calligT.scale;
        const arFont = `'${config.arabicFontFamily || 'Amiri'}', 'KFGQPC Uthmanic Script HAFS', serif`;
        ctx.font = `700 ${config.arabicSurahNameSize * 1.1}px ${arFont}`;
        ctx.fillStyle = config.arabicSurahNameColor || '#FFFFFF';
        ctx.shadowBlur = 16;
        ctx.shadowOffsetY = 4;
        ctx.fillText(`سُورَةُ ${surahMeta?.nameArabic || ''}`, leftCenterX, arabicY);
      }
      ctx.restore();

      boundsOut.push({
        id: 'calligraphy',
        label: 'Calligraphy Medallion',
        kind: 'builtin',
        x: leftCenterX - medRadius,
        y: leftCenterY - medRadius,
        width: medRadius * 2,
        height: medRadius * 2 + (config.showArabicSurahName ? 55 : 0),
        locked: calligT.locked,
      });
    }

    let currentY = 135 + titleT.offsetY;

    if (config.activeBadge !== 'none' && !badgeT.hidden) {
      ctx.save();
      const foundBadge = THUMBNAIL_BADGE_PRESETS.find((b) => b.id === config.activeBadge);
      const badgeText = config.badgeCustomText || foundBadge?.label || '● FULL SURAH • 4K UHD';
      ctx.font = '800 13px Inter, sans-serif';
      const textMetrics = ctx.measureText(badgeText);
      const pillW = Math.min(rightMaxW, textMetrics.width + 36);
      const pillH = 34;
      const bx = w * 0.51 + badgeT.offsetX;
      const by = 135 - 17 + badgeT.offsetY;

      roundRect(ctx, bx, by, pillW, pillH, 17);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.shadowColor = 'rgba(0, 0, 0, 0.6)';
      ctx.shadowBlur = 12;
      ctx.fill();
      ctx.strokeStyle = `${themeColor}88`;
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.shadowBlur = 0;
      ctx.fillText(badgeText, bx + 18, by + pillH / 2, pillW - 28);
      ctx.restore();
      currentY += 58;

      boundsOut.push({
        id: 'badge',
        label: 'Status Badge',
        kind: 'builtin',
        x: bx,
        y: by,
        width: pillW,
        height: pillH,
        locked: badgeT.locked,
      });
    }

    if (config.showEnglishSurahName && !titleT.hidden) {
      ctx.save();
      const titleFont = `'${config.titleFontFamily || 'Inter'}', sans-serif`;
      const layout = layoutAutoFitText(
        ctx,
        surahEnglishName.toUpperCase(),
        config.englishSurahNameSize * 1.12 * titleT.scale,
        900,
        titleFont,
        rightMaxW,
        2,
        24
      );
      applyLetterSpacing(ctx, config.titleLetterSpacing || 0);
      ctx.font = `900 ${layout.fontSize}px ${titleFont}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.shadowColor = 'rgba(0, 0, 0, 0.95)';
      ctx.shadowBlur = 28;
      ctx.shadowOffsetY = 8;

      const startTop = currentY - layout.fontSize;
      layout.lines.forEach((line, idx) => {
        const ly = currentY + idx * layout.lineHeight;
        ctx.fillStyle = resolveMaterialFill(
          ctx,
          resolvedMaterialFinish,
          rightLeftX,
          ly - 50,
          rightLeftX + 400,
          ly,
          config.englishSurahNameColor || '#FFFFFF'
        );
        ctx.fillText(line, rightLeftX, ly);
      });
      currentY += (layout.lines.length - 1) * layout.lineHeight + 28;

      if (config.showEnglishMeaning && surahEnglishMeaning) {
        ctx.font = '600 19px Inter, sans-serif';
        ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.shadowBlur = 12;
        ctx.shadowOffsetY = 3;
        ctx.fillText(surahEnglishMeaning, rightLeftX, currentY, rightMaxW);
        currentY += 36;
      } else {
        currentY += 16;
      }
      ctx.restore();

      boundsOut.push({
        id: 'title-block',
        label: 'Surah Title',
        kind: 'builtin',
        x: rightLeftX,
        y: startTop,
        width: layout.width,
        height: currentY - startTop - 16,
        locked: titleT.locked,
      });
    }

    if (config.showHookTitle && !hookT.hidden) {
      ctx.save();
      const hookText = config.hookTitleText.toUpperCase();
      ctx.font = `900 ${config.hookTitleFontSize * 1.05 * hookT.scale}px Inter, sans-serif`;
      const hookMetrics = ctx.measureText(hookText);
      const cardW = Math.min(rightMaxW, hookMetrics.width + 42);
      const cardH = config.hookTitleSubtitle ? 68 : 50;
      const hx = rightLeftX + hookT.offsetX;
      const hy = currentY - 12 + hookT.offsetY;

      roundRect(ctx, hx, hy, cardW, cardH, 16);
      ctx.fillStyle = config.hookTitleBgColor || 'rgba(12, 17, 29, 0.85)';
      ctx.shadowColor = 'rgba(0, 0, 0, 0.8)';
      ctx.shadowBlur = 20;
      ctx.fill();
      ctx.strokeStyle = config.hookTitleStrokeColor || `${themeColor}66`;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillStyle = config.hookTitleColor || '#FDE68A';
      ctx.shadowColor = `${themeColor}88`;
      ctx.shadowBlur = config.hookTitleGlow ? 14 : 0;
      ctx.fillText(hookText, hx + 20, hy + 12, cardW - 36);

      if (config.hookTitleSubtitle) {
        ctx.font = '600 13px Inter, sans-serif';
        ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.shadowBlur = 0;
        ctx.fillText(config.hookTitleSubtitle, hx + 20, hy + 42, cardW - 36);
      }
      ctx.restore();
      currentY += cardH + 28;

      boundsOut.push({
        id: 'hook-card',
        label: 'Hook Banner',
        kind: 'builtin',
        x: hx,
        y: hy,
        width: cardW,
        height: cardH,
        locked: hookT.locked,
      });
    }

    if (config.showReciterBadge || config.showAyahRangeBadge) {
      ctx.save();
      let footerText = '';
      if (config.showReciterBadge) footerText += `🎙️ ${reciterName}${reciterStyle ? ` (${reciterStyle})` : ''}`;
      if (config.showAyahRangeBadge) {
        if (footerText) footerText += '   •   ';
        footerText += ayahRangeText;
      }
      ctx.font = '700 13px Inter, sans-serif';
      const fMetrics = ctx.measureText(footerText);
      const pillW = Math.min(rightMaxW, fMetrics.width + 36);
      const pillH = 34;

      roundRect(ctx, rightLeftX, currentY - 14, pillW, pillH, 17);
      ctx.fillStyle = 'rgba(10, 15, 26, 0.85)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
      ctx.lineWidth = 1.0;
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(footerText, rightLeftX + 18, currentY + 3, pillW - 28);
      ctx.restore();
    }
  } else if (layoutMode === 'cinematic-hero' && !isPortrait) {
    // -----------------------------------------------------------------------
    // LAYOUT 3: CINEMATIC WIDESCREEN EDITORIAL
    // Optional faint atmospheric portrait + lower editorial dark band + 1px gold hairline + wide-tracked title
    // -----------------------------------------------------------------------
    if (config.showReciterPortrait) {
      await renderReciterPortraitLayer(
        ctx,
        config,
        reciterInfo,
        themeColor,
        w * 0.5,
        h * 0.42,
        w * 0.56,
        h * 0.84,
        true,
        boundsOut
      );
    }

    // Deep bottom editorial gradient band
    ctx.save();
    const band = ctx.createLinearGradient(0, h * 0.36, 0, h);
    band.addColorStop(0, 'rgba(3, 5, 10, 0)');
    band.addColorStop(0.55, 'rgba(3, 5, 10, 0.82)');
    band.addColorStop(1, 'rgba(3, 5, 10, 0.96)');
    ctx.fillStyle = band;
    ctx.fillRect(0, h * 0.36, w, h * 0.64);
    ctx.restore();

    const centerX = w / 2;
    const calligT = getLayerTransform(config, 'calligraphy');
    const titleT = getLayerTransform(config, 'title-block');
    const hookT = getLayerTransform(config, 'hook-card');
    const badgeT = getLayerTransform(config, 'badge');

    if (config.activeBadge !== 'none' && !badgeT.hidden) {
      ctx.save();
      const foundBadge = THUMBNAIL_BADGE_PRESETS.find((b) => b.id === config.activeBadge);
      const badgeText = config.badgeCustomText || foundBadge?.label || '● NOBLE QURAN';
      ctx.font = '800 12px Inter, sans-serif';
      const pillW = ctx.measureText(badgeText).width + 36;
      const bx = centerX - pillW / 2 + badgeT.offsetX;
      const by = 40 + badgeT.offsetY;
      roundRect(ctx, bx, by, pillW, 32, 16);
      ctx.fillStyle = 'rgba(10, 15, 26, 0.82)';
      ctx.fill();
      ctx.strokeStyle = `${themeColor}77`;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(badgeText, bx + pillW / 2, by + 16);
      ctx.restore();
      boundsOut.push({ id: 'badge', label: 'Status Badge', kind: 'builtin', x: bx, y: by, width: pillW, height: 32, locked: badgeT.locked });
    }

    if (config.showSurahCalligraphy && !calligT.hidden) {
      ctx.save();
      const cSize = Math.round(118 * (config.surahCalligraphyScale || 1.1) * calligT.scale);
      const cx = centerX + calligT.offsetX;
      const cy = h * 0.36 + calligT.offsetY;
      ctx.font = `${cSize}px 'surah-name-v1', sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(0,0,0,0.95)';
      ctx.shadowBlur = 24;
      ctx.fillStyle = resolveMaterialFill(ctx, resolvedMaterialFinish, cx - 140, cy - 50, cx + 140, cy + 50, themeColor);
      ctx.fillText(surahLigatureCode, cx, cy);
      ctx.restore();
      boundsOut.push({ id: 'calligraphy', label: 'Calligraphy Crest', kind: 'builtin', x: cx - 140, y: cy - cSize * 0.5, width: 280, height: cSize, locked: calligT.locked });
    }

    // 1px Hairline Gold Divider
    ctx.save();
    const divGrad = ctx.createLinearGradient(w * 0.2, 0, w * 0.8, 0);
    divGrad.addColorStop(0, 'rgba(245, 158, 11, 0)');
    divGrad.addColorStop(0.5, themeColor);
    divGrad.addColorStop(1, 'rgba(245, 158, 11, 0)');
    ctx.strokeStyle = divGrad;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(w * 0.2, h * 0.52);
    ctx.lineTo(w * 0.8, h * 0.52);
    ctx.stroke();
    ctx.restore();

    if (config.showEnglishSurahName && !titleT.hidden) {
      ctx.save();
      const font = `'${config.titleFontFamily || 'Cinzel'}', 'Inter', serif`;
      applyLetterSpacing(ctx, config.titleLetterSpacing ?? 4);
      const layout = layoutAutoFitText(
        ctx,
        surahEnglishName.toUpperCase(),
        Math.round((config.englishSurahNameSize || 50) * titleT.scale),
        800,
        font,
        w * 0.84,
        1,
        26
      );
      const tx = centerX + titleT.offsetX;
      const ty = h * 0.62 + titleT.offsetY;
      ctx.font = `800 ${layout.fontSize}px ${font}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(0,0,0,0.95)';
      ctx.shadowBlur = 24;
      ctx.fillStyle = resolveMaterialFill(ctx, resolvedMaterialFinish, tx - 300, ty - 30, tx + 300, ty + 30);
      ctx.fillText(layout.lines[0], tx, ty);

      if (config.showEnglishMeaning && surahEnglishMeaning) {
        applyLetterSpacing(ctx, 1.5);
        ctx.font = `600 17px 'Inter', sans-serif`;
        ctx.fillStyle = 'rgba(226, 232, 240, 0.9)';
        ctx.fillText(`${surahEnglishMeaning}  •  ${ayahRangeText}`, tx, ty + 42, w * 0.8);
      }
      ctx.restore();
      boundsOut.push({
        id: 'title-block',
        label: 'Editorial Title',
        kind: 'builtin',
        x: tx - layout.width / 2,
        y: ty - layout.fontSize * 0.5,
        width: Math.max(layout.width, 260),
        height: layout.fontSize + 52,
        locked: titleT.locked,
      });
    }

    if (config.showHookTitle && config.hookTitleText && !hookT.hidden) {
      ctx.save();
      const hx = centerX + hookT.offsetX;
      const hy = h * 0.84 + hookT.offsetY;
      ctx.font = `700 16px 'Inter', sans-serif`;
      const text = `${config.hookTitleText.toUpperCase()}  •  ${reciterName.toUpperCase()}`;
      const pillW = Math.min(w * 0.86, ctx.measureText(text).width + 48);
      roundRect(ctx, hx - pillW / 2, hy - 18, pillW, 36, 18);
      ctx.fillStyle = 'rgba(12, 17, 29, 0.85)';
      ctx.fill();
      ctx.strokeStyle = `${themeColor}77`;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = config.hookTitleColor || '#FDE68A';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, hx, hy, pillW - 24);
      ctx.restore();
      boundsOut.push({ id: 'hook-card', label: 'Footer Banner', kind: 'builtin', x: hx - pillW / 2, y: hy - 18, width: pillW, height: 36, locked: hookT.locked });
    }
  } else if (layoutMode === 'high-impact-focus' && !isPortrait) {
    // -----------------------------------------------------------------------
    // LAYOUT 4: HIGH-CONTRAST MOBILE CLARITY
    // Left vertical gold accent pillar + oversized Surah display + punchy subtitle
    // -----------------------------------------------------------------------
    const titleT = getLayerTransform(config, 'title-block');
    const hookT = getLayerTransform(config, 'hook-card');
    const badgeT = getLayerTransform(config, 'badge');
    const calligT = getLayerTransform(config, 'calligraphy');

    if (config.showReciterPortrait) {
      await renderReciterPortraitLayer(ctx, config, reciterInfo, themeColor, w * 0.78, h * 0.52, w * 0.48, h * 1.02, true, boundsOut);
    }

    // Left dark legibility scrim
    ctx.save();
    const scrim = ctx.createLinearGradient(0, 0, w * 0.76, 0);
    scrim.addColorStop(0, 'rgba(3, 5, 10, 0.94)');
    scrim.addColorStop(0.65, 'rgba(3, 5, 10, 0.78)');
    scrim.addColorStop(1, 'rgba(3, 5, 10, 0)');
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, w * 0.76, h);
    ctx.restore();

    const leftX = 88;
    // Left gold vertical pillar
    ctx.save();
    ctx.fillStyle = createLiquidGoldGradient(ctx, leftX - 24, 120, leftX - 16, h - 120);
    roundRect(ctx, leftX - 24, 120, 8, h - 240, 4);
    ctx.fill();
    ctx.restore();

    if (config.activeBadge !== 'none' && !badgeT.hidden) {
      ctx.save();
      const foundBadge = THUMBNAIL_BADGE_PRESETS.find((b) => b.id === config.activeBadge);
      const bText = config.badgeCustomText || foundBadge?.label || '● FULL SURAH';
      ctx.font = '800 14px Inter, sans-serif';
      const pillW = ctx.measureText(bText).width + 32;
      const bx = leftX + badgeT.offsetX;
      const by = 122 + badgeT.offsetY;
      roundRect(ctx, bx, by, pillW, 34, 8);
      ctx.fillStyle = `${themeColor}28`;
      ctx.fill();
      ctx.strokeStyle = themeColor;
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(bText, bx + 16, by + 17);
      ctx.restore();
      boundsOut.push({ id: 'badge', label: 'Badge', kind: 'builtin', x: bx, y: by, width: pillW, height: 34, locked: badgeT.locked });
    }

    if (!titleT.hidden) {
      ctx.save();
      const maxW = config.showReciterPortrait ? w * 0.48 : w * 0.72;
      const font = `'${config.titleFontFamily || 'Inter'}', sans-serif`;
      const layout = layoutAutoFitText(
        ctx,
        surahEnglishName.toUpperCase(),
        Math.round((config.englishSurahNameSize || 60) * 1.18 * titleT.scale),
        900,
        font,
        maxW,
        2,
        30
      );
      const tx = leftX + titleT.offsetX;
      const ty = 260 + titleT.offsetY;
      ctx.font = `900 ${layout.fontSize}px ${font}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(0,0,0,0.95)';
      ctx.shadowBlur = 26;
      layout.lines.forEach((line, idx) => {
        const ly = ty + idx * layout.lineHeight;
        ctx.fillStyle = resolveMaterialFill(ctx, resolvedMaterialFinish, tx, ly - 35, tx + 360, ly + 35);
        ctx.fillText(line, tx, ly);
      });
      const recY = ty + (layout.lines.length - 1) * layout.lineHeight + layout.fontSize * 0.78;
      ctx.font = `700 22px 'Inter', sans-serif`;
      ctx.fillStyle = '#F1F5F9';
      ctx.fillText(`🎙️ ${reciterName}   •   ${ayahRangeText}`, tx, recY, maxW);
      ctx.restore();
      boundsOut.push({
        id: 'title-block',
        label: 'High-Contrast Title',
        kind: 'builtin',
        x: tx,
        y: ty - layout.fontSize * 0.5,
        width: Math.max(layout.width, 280),
        height: recY + 20 - (ty - layout.fontSize * 0.5),
        locked: titleT.locked,
      });
    }

    if (config.showHookTitle && config.hookTitleText && !hookT.hidden) {
      ctx.save();
      const hx = leftX + hookT.offsetX;
      const hy = 515 + hookT.offsetY;
      const hText = config.hookTitleText.toUpperCase();
      ctx.font = `800 22px 'Inter', sans-serif`;
      const pillW = Math.min(w * 0.65, ctx.measureText(hText).width + 44);
      roundRect(ctx, hx, hy, pillW, 54, 12);
      ctx.fillStyle = 'rgba(12, 17, 29, 0.9)';
      ctx.fill();
      ctx.strokeStyle = themeColor;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = config.hookTitleColor || '#FDE68A';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(hText, hx + 22, hy + 27, pillW - 32);
      ctx.restore();
      boundsOut.push({ id: 'hook-card', label: 'Hook Banner', kind: 'builtin', x: hx, y: hy, width: pillW, height: 54, locked: hookT.locked });
    }

    if (config.showSurahCalligraphy && !config.showReciterPortrait && !calligT.hidden) {
      ctx.save();
      const cx = w * 0.80 + calligT.offsetX;
      const cy = h * 0.48 + calligT.offsetY;
      ctx.font = `140px 'surah-name-v1', sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = resolveMaterialFill(ctx, resolvedMaterialFinish, cx - 100, cy - 60, cx + 100, cy + 60);
      ctx.fillText(surahLigatureCode, cx, cy);
      ctx.restore();
      boundsOut.push({ id: 'calligraphy', label: 'Calligraphy Emblem', kind: 'builtin', x: cx - 120, y: cy - 70, width: 240, height: 140, locked: calligT.locked });
    }
  } else {
    // -----------------------------------------------------------------------
    // LAYOUT 2: CENTERPIECE / PORTRAIT (9:16) / SQUARE
    // -----------------------------------------------------------------------
    const calligT = getLayerTransform(config, 'calligraphy');
    const titleT = getLayerTransform(config, 'title-block');
    const hookT = getLayerTransform(config, 'hook-card');
    const badgeT = getLayerTransform(config, 'badge');

    const centerX = w / 2;
    const calligraphyY = (isPortrait ? 520 : isSquare ? 360 : 255) + calligT.offsetY;
    const hookY = (isPortrait ? 1380 : isSquare ? 820 : 540) + hookT.offsetY;

    if (config.activeBadge !== 'none' && !badgeT.hidden) {
      ctx.save();
      const foundBadge = THUMBNAIL_BADGE_PRESETS.find((b) => b.id === config.activeBadge);
      const badgeText = config.badgeCustomText || foundBadge?.label || '● FULL SURAH • 4K UHD';
      ctx.font = `800 ${13 * scaleMod}px Inter, sans-serif`;
      const pillW = Math.min(w * 0.88, ctx.measureText(badgeText).width + 40 * scaleMod);
      const pillH = 36 * scaleMod;
      const bx = centerX - pillW / 2 + badgeT.offsetX;
      const pillY = (isPortrait ? 180 : 42) + badgeT.offsetY;

      roundRect(ctx, bx, pillY, pillW, pillH, pillH / 2);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.fill();
      ctx.strokeStyle = `${themeColor}88`;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(badgeText, bx + pillW / 2, pillY + pillH / 2, pillW - 24);
      ctx.restore();
      boundsOut.push({ id: 'badge', label: 'Status Badge', kind: 'builtin', x: bx, y: pillY, width: pillW, height: pillH, locked: badgeT.locked });
    }

    if (config.showSurahCalligraphy && !calligT.hidden) {
      ctx.save();
      const cx = centerX + calligT.offsetX;
      const medRadius = 120 * (config.surahCalligraphyScale || 1.15) * scaleMod * calligT.scale;
      if (config.calligraphyMedallion !== false) {
        const auraGrad = ctx.createRadialGradient(cx, calligraphyY, 15, cx, calligraphyY, medRadius * 1.5);
        auraGrad.addColorStop(0, `${themeColor}66`);
        auraGrad.addColorStop(0.6, `${themeColor}15`);
        auraGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = auraGrad;
        ctx.beginPath();
        ctx.arc(cx, calligraphyY, medRadius * 1.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(10, 15, 26, 0.78)';
        ctx.beginPath();
        ctx.arc(cx, calligraphyY, medRadius, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = createLiquidGoldGradient(ctx, cx - medRadius, calligraphyY - medRadius, cx + medRadius, calligraphyY + medRadius);
        ctx.lineWidth = 2.5 * scaleMod;
        ctx.stroke();
      }
      const fontSize = 125 * (config.surahCalligraphyScale || 1.15) * scaleMod * calligT.scale;
      ctx.font = `${fontSize}px 'surah-name-v1', sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(0,0,0,0.95)';
      ctx.shadowBlur = 24;
      ctx.fillStyle = resolveMaterialFill(ctx, resolvedMaterialFinish, cx - 120, calligraphyY - 80, cx + 120, calligraphyY + 80, config.surahCalligraphyColor || themeColor);
      ctx.fillText(surahLigatureCode, cx, calligraphyY);
      ctx.restore();
      boundsOut.push({ id: 'calligraphy', label: 'Calligraphy Medallion', kind: 'builtin', x: cx - medRadius, y: calligraphyY - medRadius, width: medRadius * 2, height: medRadius * 2, locked: calligT.locked });
    }

    if (!titleT.hidden) {
      const tx = centerX + titleT.offsetX;
      const baseTitleY = (isPortrait ? 520 : isSquare ? 360 : 255) + titleT.offsetY;
      if (config.showArabicSurahName) {
        ctx.save();
        const arabicY = baseTitleY + (isPortrait ? 180 : 90) * scaleMod;
        const arFont = `'${config.arabicFontFamily || 'Amiri'}', 'KFGQPC Uthmanic Script HAFS', serif`;
        ctx.font = `700 ${config.arabicSurahNameSize * scaleMod}px ${arFont}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = config.arabicSurahNameColor || '#FFFFFF';
        ctx.shadowColor = 'rgba(0,0,0,0.95)';
        ctx.shadowBlur = 18;
        ctx.fillText(`سُورَةُ ${surahMeta?.nameArabic || ''}`, tx, arabicY);
        ctx.restore();
      }

      if (config.showEnglishSurahName) {
        ctx.save();
        const titleFont = `'${config.titleFontFamily || 'Inter'}', sans-serif`;
        const titleY = baseTitleY + (isPortrait ? 260 : 145) * scaleMod;
        const layout = layoutAutoFitText(ctx, surahEnglishName.toUpperCase(), config.englishSurahNameSize * scaleMod * titleT.scale, 900, titleFont, w * 0.86, 2, 26);
        ctx.font = `900 ${layout.fontSize}px ${titleFont}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.shadowColor = 'rgba(0, 0, 0, 0.95)';
        ctx.shadowBlur = 26;
        layout.lines.forEach((line, idx) => {
          const ly = titleY + idx * layout.lineHeight;
          ctx.fillStyle = resolveMaterialFill(ctx, resolvedMaterialFinish, tx - 250, ly - 30, tx + 250, ly + 30, config.englishSurahNameColor || '#FFFFFF');
          ctx.fillText(line, tx, ly);
        });
        if (config.showEnglishMeaning && surahEnglishMeaning) {
          ctx.font = `600 ${18 * scaleMod}px Inter, sans-serif`;
          ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
          ctx.fillText(surahEnglishMeaning, tx, titleY + (layout.lines.length - 1) * layout.lineHeight + 34 * scaleMod, w * 0.84);
        }
        ctx.restore();
        boundsOut.push({
          id: 'title-block',
          label: 'Surah Title',
          kind: 'builtin',
          x: tx - layout.width / 2,
          y: titleY - layout.fontSize * 0.5,
          width: Math.max(layout.width, 220),
          height: layout.height + 42,
          locked: titleT.locked,
        });
      }
    }

    if (config.showAyahRangeBadge) {
      ctx.save();
      const badgeY = calligraphyY + (isPortrait ? 370 : 205) * scaleMod;
      ctx.font = `700 ${13 * scaleMod}px Inter, sans-serif`;
      const pillW = Math.min(w * 0.86, ctx.measureText(ayahRangeText.toUpperCase()).width + 40 * scaleMod);
      const pillH = 34 * scaleMod;
      roundRect(ctx, centerX - pillW / 2, badgeY - pillH / 2, pillW, pillH, pillH / 2);
      ctx.fillStyle = 'rgba(10, 15, 26, 0.85)';
      ctx.fill();
      ctx.strokeStyle = `${themeColor}88`;
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(ayahRangeText.toUpperCase(), centerX, badgeY, pillW - 24);
      ctx.restore();
    }

    if (config.showHookTitle && !hookT.hidden) {
      ctx.save();
      const hx = centerX + hookT.offsetX;
      const hookText = config.hookTitleText.toUpperCase();
      ctx.font = `900 ${config.hookTitleFontSize * scaleMod * hookT.scale}px Inter, sans-serif`;
      const cardW = Math.min(w * 0.88, ctx.measureText(hookText).width + 60 * scaleMod);
      const cardH = (config.hookTitleSubtitle ? 76 : 56) * scaleMod;
      roundRect(ctx, hx - cardW / 2, hookY - cardH / 2, cardW, cardH, 20 * scaleMod);
      ctx.fillStyle = config.hookTitleBgColor || 'rgba(12, 17, 29, 0.85)';
      ctx.fill();
      ctx.strokeStyle = config.hookTitleStrokeColor || `${themeColor}88`;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = config.hookTitleColor || '#FDE68A';
      const titleY = config.hookTitleSubtitle ? hookY - 12 * scaleMod : hookY;
      ctx.fillText(hookText, hx, titleY, cardW - 32);
      if (config.hookTitleSubtitle) {
        ctx.font = `600 ${14 * scaleMod}px Inter, sans-serif`;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.fillText(config.hookTitleSubtitle, hx, hookY + 18 * scaleMod, cardW - 32);
      }
      ctx.restore();
      boundsOut.push({ id: 'hook-card', label: 'Hook Banner', kind: 'builtin', x: hx - cardW / 2, y: hookY - cardH / 2, width: cardW, height: cardH, locked: hookT.locked });
    }

    const footerY = h - (isPortrait ? 100 : 54);
    if (config.showReciterBadge || (config.showTranslationBadge && translationBook)) {
      ctx.save();
      let footerText = '';
      if (config.showReciterBadge) footerText += `🎙️ ${reciterName}${reciterStyle ? ` (${reciterStyle})` : ''}`;
      if (config.showTranslationBadge && translationBook) {
        if (footerText) footerText += '   •   ';
        footerText += `📖 ${translationBook}`;
      }
      ctx.font = `700 ${13 * scaleMod}px Inter, sans-serif`;
      const pillW = Math.min(w * 0.9, ctx.measureText(footerText).width + 44 * scaleMod);
      const pillH = 34 * scaleMod;
      roundRect(ctx, centerX - pillW / 2, footerY - pillH / 2, pillW, pillH, pillH / 2);
      ctx.fillStyle = 'rgba(10, 15, 26, 0.85)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
      ctx.lineWidth = 1.0;
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(footerText, centerX, footerY, pillW - 28);
      ctx.restore();
    }
  }

  // =========================================================================
  // 9. FEATURED SACRED AYAH QUOTE LAYER
  // =========================================================================
  const quoteT = getLayerTransform(config, 'ayah-quote');
  if (config.showAyahQuote && !quoteT.hidden) {
    const positiveAyahs = (ayahs || []).filter((a) => !a.isInterstitial && a.ayah > 0);
    const chosenIdx = Math.max(0, Math.min(positiveAyahs.length - 1, config.ayahQuoteIndex ?? 0));
    const chosenAyah = positiveAyahs[chosenIdx];
    const arabicQuote =
      config.ayahQuoteArabicText?.trim() ||
      (chosenAyah
        ? (chosenAyah.words || []).filter((word) => !word.isAyahEnd).map((word) => word.text).join(' ').trim()
        : '');
    const translationQuote =
      config.ayahQuoteShowTranslation !== false
        ? config.ayahQuoteTranslationText?.trim() || chosenAyah?.primaryTranslation?.trim() || ''
        : '';

    if (arabicQuote) {
      ctx.save();
      const qFont = `'${config.ayahQuoteFontFamily || 'Amiri'}', 'KFGQPC Uthmanic Script HAFS', serif`;
      const baseSize = (config.ayahQuoteFontSize || 28) * quoteT.scale;
      const boxW = Math.min(w * 0.62, 680);
      const qLayout = layoutAutoFitText(ctx, `﴿ ${arabicQuote} ﴾`, baseSize, 700, qFont, boxW - 44, 2, 18);
      const tLayout = translationQuote
        ? layoutAutoFitText(ctx, `"${translationQuote}"`, Math.round(baseSize * 0.56), 500, `'Hind Siliguri', 'Inter', sans-serif`, boxW - 44, 2, 12)
        : null;

      const totalH = qLayout.height + (tLayout ? tLayout.height + 10 : 0) + 28;
      const qCenterX = w * 0.5 + quoteT.offsetX;
      const qCenterY = (isPortrait ? h * 0.56 : h * 0.80) + quoteT.offsetY;
      const qx = qCenterX - boxW / 2;
      const qy = qCenterY - totalH / 2;

      const style = config.ayahQuoteStyle || 'glass-plaque';
      if (style === 'glass-plaque' || style === 'mushaf-ribbon') {
        roundRect(ctx, qx, qy, boxW, totalH, style === 'mushaf-ribbon' ? 8 : 16);
        ctx.fillStyle = style === 'mushaf-ribbon' ? 'rgba(18, 13, 6, 0.88)' : 'rgba(8, 12, 22, 0.84)';
        ctx.shadowColor = 'rgba(0,0,0,0.75)';
        ctx.shadowBlur = 18;
        ctx.fill();
        ctx.strokeStyle = style === 'mushaf-ribbon' ? createLiquidGoldGradient(ctx, qx, qy, qx + boxW, qy + totalH) : `${themeColor}66`;
        ctx.lineWidth = style === 'mushaf-ribbon' ? 1.8 : 1.2;
        ctx.stroke();
      } else {
        // clean-divider
        ctx.strokeStyle = `${themeColor}77`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(qx + 40, qy);
        ctx.lineTo(qx + boxW - 40, qy);
        ctx.stroke();
      }

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `700 ${qLayout.fontSize}px ${qFont}`;
      ctx.fillStyle = '#FEF3C7';
      ctx.shadowColor = 'rgba(0,0,0,0.95)';
      ctx.shadowBlur = 10;
      const firstArY = qy + 16 + qLayout.lineHeight * 0.5;
      qLayout.lines.forEach((line, idx) => {
        ctx.fillText(line, qCenterX, firstArY + idx * qLayout.lineHeight);
      });

      if (tLayout) {
        ctx.font = `500 ${tLayout.fontSize}px 'Hind Siliguri', 'Inter', sans-serif`;
        ctx.fillStyle = 'rgba(241, 245, 249, 0.9)';
        const firstTrY = qy + 22 + qLayout.height + tLayout.lineHeight * 0.45;
        tLayout.lines.forEach((line, idx) => {
          ctx.fillText(line, qCenterX, firstTrY + idx * tLayout.lineHeight);
        });
      }

      ctx.restore();
      boundsOut.push({
        id: 'ayah-quote',
        label: 'Featured Ayah Quote',
        kind: 'builtin',
        x: qx,
        y: qy,
        width: boxW,
        height: totalH,
        locked: quoteT.locked,
      });
    }
  }

  // =========================================================================
  // 10. CHANNEL LOGO WATERMARK LAYER
  // =========================================================================
  const logoT = getLayerTransform(config, 'channel-logo');
  if (config.showChannelLogo && videoConfig.logoPath && !logoT.hidden) {
    try {
      const logoImg = await loadCachedImage(videoConfig.logoPath);
      if (logoImg && logoImg.naturalWidth > 0) {
        const size = (config.channelLogoSize || 54) * logoT.scale;
        const margin = 32;
        const pos = config.channelLogoPosition || 'top-left';
        const baseX = pos === 'top-right' ? w - margin - size : margin;
        const baseY = pos === 'bottom-left' ? h - margin - size : margin;
        const lx = baseX + logoT.offsetX;
        const ly = baseY + logoT.offsetY;
        const cx = lx + size / 2;
        const cy = ly + size / 2;

        ctx.save();
        ctx.globalAlpha = config.channelLogoOpacity ?? 0.92;
        ctx.beginPath();
        ctx.arc(cx, cy, size / 2, 0, Math.PI * 2);
        ctx.save();
        ctx.clip();
        ctx.drawImage(logoImg, lx, ly, size, size);
        ctx.restore();

        if (config.channelLogoGoldRing !== false) {
          ctx.strokeStyle = createLiquidGoldGradient(ctx, lx, ly, lx + size, ly + size);
          ctx.lineWidth = 2.2;
          ctx.stroke();
        }

        let totalW = size;
        if (config.channelLogoShowHandle && videoConfig.channelHandle?.trim()) {
          const handle = videoConfig.channelHandle.trim();
          ctx.font = '700 13px Inter, sans-serif';
          const hw = ctx.measureText(handle).width + 20;
          const hx = pos === 'top-right' ? lx - hw - 8 : lx + size + 8;
          roundRect(ctx, hx, cy - 13, hw, 26, 13);
          ctx.fillStyle = 'rgba(10, 15, 26, 0.78)';
          ctx.fill();
          ctx.strokeStyle = `${themeColor}55`;
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.fillStyle = '#F8FAFC';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(handle, hx + hw / 2, cy);
          totalW += hw + 8;
        }
        ctx.restore();

        boundsOut.push({
          id: 'channel-logo',
          label: 'Channel Logo',
          kind: 'builtin',
          x: pos === 'top-right' ? lx - (totalW - size) : lx,
          y: ly,
          width: totalW,
          height: size,
          locked: logoT.locked,
        });
      }
    } catch {
      // Ignore missing logo image gracefully
    }
  }

  // =========================================================================
  // 11. CUSTOM INTERACTIVE LAYERS (Text, Calligraphy SVG, Custom Images)
  // =========================================================================
  for (const layer of config.customLayers || []) {
    if (!layer.visible) continue;
    const cx = layer.x * w;
    const cy = layer.y * h;

    if (layer.kind === 'text' && layer.text) {
      ctx.save();
      ctx.globalAlpha = layer.opacity ?? 1;
      const fSize = Math.round((layer.fontSize || 34) * (layer.scale || 1));
      const fFamily = `'${layer.fontFamily || 'Hind Siliguri'}', 'Inter', sans-serif`;
      const fWeight = layer.fontWeight || 700;
      const maxW = w * 0.8;
      const layout = layoutAutoFitText(ctx, layer.text, fSize, fWeight, fFamily, maxW, 3, 14);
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
        ctx.fillStyle = layer.bgColor || 'rgba(10, 15, 26, 0.82)';
        ctx.fill();
        ctx.strokeStyle = `${themeColor}66`;
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }

      const firstY = cy - ((layout.lines.length - 1) * layout.lineHeight) / 2;
      layout.lines.forEach((line, idx) => {
        const ly = firstY + idx * layout.lineHeight;
        if (layer.stroke !== false) {
          ctx.strokeStyle = 'rgba(0,0,0,0.9)';
          ctx.lineWidth = Math.max(2, Math.round(layout.fontSize * 0.06));
          ctx.lineJoin = 'round';
          ctx.shadowBlur = 0;
          ctx.strokeText(line, cx, ly);
        }
        ctx.shadowColor = 'rgba(0,0,0,0.9)';
        ctx.shadowBlur = 16;
        ctx.fillStyle = resolveMaterialFill(
          ctx,
          layer.materialFinish || 'custom',
          boxX,
          ly - layout.fontSize * 0.5,
          boxX + boxW,
          ly + layout.fontSize * 0.5,
          layer.color || '#FFFFFF'
        );
        ctx.fillText(line, cx, ly);
      });
      ctx.restore();

      boundsOut.push({
        id: layer.id,
        label: layer.name || 'Text Layer',
        kind: 'custom',
        x: boxX,
        y: boxY,
        width: Math.max(40, boxW),
        height: Math.max(28, boxH),
        locked: layer.locked,
      });
    } else if (layer.kind === 'calligraphy-svg' && layer.svgAssetId) {
      const asset = CALLIGRAPHY_SVG_ASSETS.find((a) => a.id === layer.svgAssetId);
      if (asset) {
        try {
          const svgImg = await loadCachedImage(asset.path);
          const natW = svgImg.naturalWidth || 420;
          const natH = svgImg.naturalHeight || 160;
          const targetW = 300 * (layer.scale || 1);
          const targetH = (natH / natW) * targetW;

          const off = document.createElement('canvas');
          off.width = Math.max(1, Math.ceil(targetW));
          off.height = Math.max(1, Math.ceil(targetH));
          const octx = off.getContext('2d');
          if (octx) {
            octx.drawImage(svgImg, 0, 0, targetW, targetH);
            octx.globalCompositeOperation = 'source-in';
            octx.fillStyle =
              layer.tintColor === 'gold' || !layer.tintColor
                ? createLiquidGoldGradient(octx, 0, 0, targetW, targetH)
                : layer.tintColor;
            octx.fillRect(0, 0, targetW, targetH);

            ctx.save();
            ctx.globalAlpha = layer.opacity ?? 0.95;
            ctx.shadowColor = layer.glow ? themeColor : 'rgba(0,0,0,0.9)';
            ctx.shadowBlur = layer.glow ? 20 : 12;
            ctx.drawImage(off, cx - targetW / 2, cy - targetH / 2);
            ctx.restore();

            boundsOut.push({
              id: layer.id,
              label: layer.name || asset.label,
              kind: 'custom',
              x: cx - targetW / 2,
              y: cy - targetH / 2,
              width: targetW,
              height: targetH,
              locked: layer.locked,
            });
          }
        } catch {
          // Ignore failed SVG load
        }
      }
    } else if (layer.kind === 'image' && layer.imageUrl) {
      try {
        const img = await loadCachedImage(layer.imageUrl);
        if (img && img.naturalWidth > 0) {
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
