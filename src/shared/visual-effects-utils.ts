import { BackgroundClip, ColorGradePresetId, VideoTemplateConfig } from './types';

export const MIN_AUTO_FIT_PLAYBACK_RATE = 0.5;

export interface ResolvedVideoClipPlayback {
  isLoop: boolean;
  effectivePlaybackRate: number;
  availableSourceSeconds?: number;
}

/**
 * Picks a calm slow-motion playback rate in [0.5, 0.7] for short clips that loop
 * across a longer slot, keeping frame cadence smooth while cutting repeat frequency.
 */
function computeCalmLoopPlaybackRate(availableSourceSeconds?: number): number {
  if (availableSourceSeconds === undefined) return 0.6;
  if (availableSourceSeconds >= 18) return 0.5;
  if (availableSourceSeconds >= 10) return 0.6;
  return 0.7;
}

/**
 * Resolves seamless looping and playback speed for a background video clip.
 * - Clips >= 50% of slot length stretch smoothly in one pass (>= 0.5x) without repeating.
 * - Shorter clips use calm slow-motion (0.5x-0.7x) + seamless looping instead of fast jump cuts.
 * - Explicit `loopVideo === false` disables looping and caps auto slow-mo at 0.5x.
 */
export function resolveVideoClipPlayback(
  clip: Pick<
    BackgroundClip,
    | 'speed'
    | 'loopVideo'
    | 'autoFitSpeed'
    | 'sourceDurationSeconds'
    | 'trimStartSeconds'
    | 'trimEndSeconds'
  >,
  slotDurationSeconds: number
): ResolvedVideoClipPlayback {
  const trimStart = clip.trimStartSeconds || 0;
  let availableSourceSeconds: number | undefined = undefined;

  if (clip.sourceDurationSeconds && clip.sourceDurationSeconds > trimStart) {
    availableSourceSeconds = clip.sourceDurationSeconds - trimStart;
    if (clip.trimEndSeconds && clip.trimEndSeconds > trimStart) {
      availableSourceSeconds = Math.min(availableSourceSeconds, clip.trimEndSeconds - trimStart);
    }
    availableSourceSeconds = Math.max(0.1, availableSourceSeconds);
  }

  const baseSpeed = clip.speed && clip.speed > 0 ? clip.speed : 1.0;
  const shouldAutoFit = clip.autoFitSpeed !== false;

  // Explicit opt-out of looping: play once, capping slow-motion at 0.5x
  if (clip.loopVideo === false) {
    let effectivePlaybackRate = baseSpeed;
    if (
      shouldAutoFit &&
      availableSourceSeconds !== undefined &&
      slotDurationSeconds > availableSourceSeconds
    ) {
      effectivePlaybackRate = Math.max(
        MIN_AUTO_FIT_PLAYBACK_RATE,
        Math.min(1.0, availableSourceSeconds / slotDurationSeconds)
      );
    }
    return {
      isLoop: false,
      effectivePlaybackRate,
      availableSourceSeconds,
    };
  }

  // If clip is unset (auto) and already >= 50% of the slot, stretch smoothly in one pass with zero repeats
  if (
    clip.loopVideo === undefined &&
    shouldAutoFit &&
    availableSourceSeconds !== undefined &&
    slotDurationSeconds > availableSourceSeconds &&
    availableSourceSeconds >= slotDurationSeconds * MIN_AUTO_FIT_PLAYBACK_RATE
  ) {
    return {
      isLoop: false,
      effectivePlaybackRate: Math.max(
        MIN_AUTO_FIT_PLAYBACK_RATE,
        Math.min(1.0, Number((availableSourceSeconds / slotDurationSeconds).toFixed(3)))
      ),
      availableSourceSeconds,
    };
  }

  const autoLoopTriggered =
    availableSourceSeconds !== undefined && slotDurationSeconds > availableSourceSeconds;

  if (clip.loopVideo === true || autoLoopTriggered) {
    const effectivePlaybackRate =
      shouldAutoFit && Math.abs(baseSpeed - 1.0) < 0.001 && autoLoopTriggered
        ? computeCalmLoopPlaybackRate(availableSourceSeconds)
        : baseSpeed;
    return {
      isLoop: true,
      effectivePlaybackRate,
      availableSourceSeconds,
    };
  }

  return {
    isLoop: false,
    effectivePlaybackRate: baseSpeed,
    availableSourceSeconds,
  };
}

export interface ColorGradePresetDefinition {
  id: ColorGradePresetId;
  name: string;
  description: string;
  swatch: string;
  cssFilter: string;
  cssTintRgba: string | null;
  ffmpegFilter: string;
}

type Matrix3x3 = [
  [number, number, number],
  [number, number, number],
  [number, number, number],
];

interface CssFilterSpec {
  brightness?: number;
  contrast?: number;
  saturate?: number;
  sepia?: number;
  hueRotateDeg?: number;
  grayscale?: number;
}

function multiplyMatrices3x3(a: Matrix3x3, b: Matrix3x3): Matrix3x3 {
  const out: Matrix3x3 = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ];
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      out[i][j] = a[i][0] * b[0][j] + a[i][1] * b[1][j] + a[i][2] * b[2][j];
    }
  }
  return out;
}

/**
 * Generates an FFmpeg `gbrp` filter chain matching W3C Filter Effects Level 1 CSS shorthand filters
 * (`brightness`, `contrast`, `saturate`, `sepia`, `hue-rotate`, `grayscale`) in sRGB.
 */
function buildCssEquivalentFfmpegFilter(spec: CssFilterSpec): string {
  const filters: string[] = [];
  const b = spec.brightness ?? 1;
  const c = spec.contrast ?? 1;

  if (Math.abs(b - 1) > 1e-4 || Math.abs(c - 1) > 1e-4) {
    const channelExpr = `clip(clip(val*${b.toFixed(4)},0,255)*${c.toFixed(4)}+${(255 * 0.5 * (1 - c)).toFixed(4)},0,255)`;
    filters.push(`lutrgb=r='${channelExpr}':g='${channelExpr}':b='${channelExpr}'`);
  }

  let m: Matrix3x3 = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ];

  const applySaturateMatrix = (s: number) => {
    const sat: Matrix3x3 = [
      [0.213 + 0.787 * s, 0.715 - 0.715 * s, 0.072 - 0.072 * s],
      [0.213 - 0.213 * s, 0.715 + 0.285 * s, 0.072 - 0.072 * s],
      [0.213 - 0.213 * s, 0.715 - 0.715 * s, 0.072 + 0.928 * s],
    ];
    m = multiplyMatrices3x3(sat, m);
  };

  if (spec.saturate !== undefined && Math.abs(spec.saturate - 1) > 1e-4) {
    applySaturateMatrix(spec.saturate);
  }
  if (spec.grayscale !== undefined && spec.grayscale > 1e-4) {
    applySaturateMatrix(1 - spec.grayscale);
  }
  if (spec.sepia !== undefined && spec.sepia > 1e-4) {
    const p = spec.sepia;
    const inv = 1 - p;
    const sepiaMat: Matrix3x3 = [
      [inv + p * 0.393, p * 0.769, p * 0.189],
      [p * 0.349, inv + p * 0.686, p * 0.168],
      [p * 0.272, p * 0.534, inv + p * 0.131],
    ];
    m = multiplyMatrices3x3(sepiaMat, m);
  }
  if (spec.hueRotateDeg !== undefined && Math.abs(spec.hueRotateDeg) > 1e-4) {
    const rad = (spec.hueRotateDeg * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    const hueMat: Matrix3x3 = [
      [0.213 + cos * 0.787 - sin * 0.213, 0.715 - cos * 0.715 - sin * 0.715, 0.072 - cos * 0.072 + sin * 0.928],
      [0.213 - cos * 0.213 + sin * 0.143, 0.715 + cos * 0.285 + sin * 0.14, 0.072 - cos * 0.072 - sin * 0.283],
      [0.213 - cos * 0.213 - sin * 0.787, 0.715 - cos * 0.715 + sin * 0.715, 0.072 + cos * 0.928 + sin * 0.072],
    ];
    m = multiplyMatrices3x3(hueMat, m);
  }

  const isIdentity =
    Math.abs(m[0][0] - 1) < 1e-4 &&
    Math.abs(m[0][1]) < 1e-4 &&
    Math.abs(m[0][2]) < 1e-4 &&
    Math.abs(m[1][0]) < 1e-4 &&
    Math.abs(m[1][1] - 1) < 1e-4 &&
    Math.abs(m[1][2]) < 1e-4 &&
    Math.abs(m[2][0]) < 1e-4 &&
    Math.abs(m[2][1]) < 1e-4 &&
    Math.abs(m[2][2] - 1) < 1e-4;

  if (!isIdentity) {
    filters.push(
      `colorchannelmixer=rr=${m[0][0].toFixed(4)}:rg=${m[0][1].toFixed(4)}:rb=${m[0][2].toFixed(4)}:gr=${m[1][0].toFixed(4)}:gg=${m[1][1].toFixed(4)}:gb=${m[1][2].toFixed(4)}:br=${m[2][0].toFixed(4)}:bg=${m[2][1].toFixed(4)}:bb=${m[2][2].toFixed(4)}`
    );
  }

  return filters.join(',');
}

/**
 * Parses `rgba(r, g, b, a)` CSS strings and combines the color-grade mood tint
 * with the dark dimming overlay into a single exact sRGB `lutrgb` pass.
 */
export function buildPostGradeTintAndOverlayFilter(
  cssTintRgba: string | null,
  overlayOpacity: number
): string | null {
  let tr = 0;
  let tg = 0;
  let tb = 0;
  let ta = 0;

  if (cssTintRgba) {
    const match = cssTintRgba.match(
      /rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)/i
    );
    if (match) {
      tr = Math.max(0, Math.min(255, Number(match[1]) || 0));
      tg = Math.max(0, Math.min(255, Number(match[2]) || 0));
      tb = Math.max(0, Math.min(255, Number(match[3]) || 0));
      ta = Math.max(0, Math.min(1, match[4] !== undefined ? Number(match[4]) : 1));
    }
  }

  const ao = Math.max(0, Math.min(0.95, overlayOpacity || 0));
  if (ta <= 0.001 && ao <= 0.005) {
    return null;
  }

  const scale = (1 - ta) * (1 - ao);
  const offR = tr * ta * (1 - ao);
  const offG = tg * ta * (1 - ao);
  const offB = tb * ta * (1 - ao);

  const fmt = (off: number) =>
    off > 1e-3
      ? `clip(val*${scale.toFixed(5)}+${off.toFixed(3)},0,255)`
      : `clip(val*${scale.toFixed(5)},0,255)`;

  return `lutrgb=r='${fmt(offR)}':g='${fmt(offG)}':b='${fmt(offB)}'`;
}

export const COLOR_GRADE_PRESETS: ColorGradePresetDefinition[] = [
  {
    id: 'natural',
    name: 'Natural',
    description: 'Clean balanced cinema look preserving original atmosphere',
    swatch: '#94A3B8',
    cssFilter: 'brightness(0.9) contrast(1.05) saturate(0.92)',
    cssTintRgba: null,
    ffmpegFilter: buildCssEquivalentFfmpegFilter({
      brightness: 0.9,
      contrast: 1.05,
      saturate: 0.92,
    }),
  },
  {
    id: 'midnight-tahajjud',
    name: 'Midnight Tahajjud',
    description: 'Deep tranquil indigo shadows for late-night reflection',
    swatch: '#3B82F6',
    cssFilter: 'brightness(0.84) contrast(1.08) saturate(0.75) hue-rotate(-8deg)',
    cssTintRgba: 'rgba(12, 26, 66, 0.22)',
    ffmpegFilter: buildCssEquivalentFfmpegFilter({
      brightness: 0.84,
      contrast: 1.08,
      saturate: 0.75,
      hueRotateDeg: -8,
    }),
  },
  {
    id: 'madinah-gold',
    name: 'Madinah Warm Gold',
    description: 'Warm amber highlights and serene muted midtones',
    swatch: '#F59E0B',
    cssFilter: 'brightness(0.90) contrast(1.06) saturate(0.90) sepia(0.18)',
    cssTintRgba: 'rgba(120, 72, 12, 0.14)',
    ffmpegFilter: buildCssEquivalentFfmpegFilter({
      brightness: 0.9,
      contrast: 1.06,
      saturate: 0.9,
      sepia: 0.18,
    }),
  },
  {
    id: 'fajr-mist',
    name: 'Fajr Mist',
    description: 'Soft dawn slate-teal atmosphere with gentle contrast',
    swatch: '#14B8A6',
    cssFilter: 'brightness(0.92) contrast(0.96) saturate(0.78)',
    cssTintRgba: 'rgba(14, 52, 68, 0.18)',
    ffmpegFilter: buildCssEquivalentFfmpegFilter({
      brightness: 0.92,
      contrast: 0.96,
      saturate: 0.78,
    }),
  },
  {
    id: 'desert-parchment',
    name: 'Desert Parchment',
    description: 'Timeless muted manuscript sand & matte earthy tones',
    swatch: '#D97706',
    cssFilter: 'brightness(0.92) contrast(0.98) saturate(0.72) sepia(0.28)',
    cssTintRgba: 'rgba(92, 66, 38, 0.16)',
    ffmpegFilter: buildCssEquivalentFfmpegFilter({
      brightness: 0.92,
      contrast: 0.98,
      saturate: 0.72,
      sepia: 0.28,
    }),
  },
  {
    id: 'sacred-noir',
    name: 'Sacred Noir',
    description: 'Restrained desaturated monochrome for deep calligraphic focus',
    swatch: '#E5E7EB',
    cssFilter: 'brightness(0.88) contrast(1.12) grayscale(0.92)',
    cssTintRgba: null,
    ffmpegFilter: buildCssEquivalentFfmpegFilter({
      brightness: 0.88,
      contrast: 1.12,
      grayscale: 0.92,
    }),
  },
];

export function getColorGradePreset(id?: ColorGradePresetId): ColorGradePresetDefinition {
  if (!id) return COLOR_GRADE_PRESETS[0];
  return COLOR_GRADE_PRESETS.find((p) => p.id === id) || COLOR_GRADE_PRESETS[0];
}

export function buildAudioMasteringFilters(
  config: Partial<VideoTemplateConfig>,
  totalDurationSeconds: number,
  isSystemFfmpeg: boolean
): string[] {
  const filters: string[] = [];

  if (!isSystemFfmpeg) {
    // Remotion bundled FFmpeg only compiles loudnorm among mastering filters
    if (config.audioLoudnessNorm) {
      filters.push('loudnorm=I=-14:TP=-1.5:LRA=11');
    }
    return filters;
  }

  if (config.audioVoiceWarmth) {
    filters.push(
      'highpass=f=75',
      'equalizer=f=220:t=q:w=1.2:g=2.2',
      'equalizer=f=3200:t=q:w=1.4:g=1.4'
    );
  }

  if (config.audioReverbPreset === 'studio-soft') {
    filters.push('aecho=0.85:0.88:45|90:0.18|0.10');
  } else if (config.audioReverbPreset === 'masjid-gentle') {
    filters.push('aecho=0.80:0.86:65|135|210:0.26|0.16|0.09');
  }

  if (
    config.audioVoiceWarmth ||
    (config.audioReverbPreset && config.audioReverbPreset !== 'none')
  ) {
    filters.push('alimiter=limit=0.95');
  }

  if (config.audioLoudnessNorm) {
    filters.push('loudnorm=I=-14:TP=-1.5:LRA=11');
  }

  const fadeOutSec = config.audioFadeOutSeconds || 0;
  if (fadeOutSec > 0.1 && totalDurationSeconds > 0.5) {
    const d = Math.min(fadeOutSec, Math.max(0.2, totalDurationSeconds * 0.4));
    const st = Math.max(0, totalDurationSeconds - d);
    filters.push(`afade=t=out:st=${st.toFixed(3)}:d=${d.toFixed(3)}`);
  }

  return filters;
}
