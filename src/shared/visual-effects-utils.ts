import { ColorGradePresetId, VideoTemplateConfig } from './types';

export interface ColorGradePresetDefinition {
  id: ColorGradePresetId;
  name: string;
  description: string;
  swatch: string;
  cssFilter: string;
  cssTintRgba: string | null;
  ffmpegFilter: string;
}

export const COLOR_GRADE_PRESETS: ColorGradePresetDefinition[] = [
  {
    id: 'natural',
    name: 'Natural',
    description: 'Clean balanced cinema look preserving original atmosphere',
    swatch: '#94A3B8',
    cssFilter: 'brightness(0.9) contrast(1.05) saturate(0.92)',
    cssTintRgba: null,
    ffmpegFilter: 'eq=brightness=-0.05:contrast=1.05:saturation=0.92',
  },
  {
    id: 'midnight-tahajjud',
    name: 'Midnight Tahajjud',
    description: 'Deep tranquil indigo shadows for late-night reflection',
    swatch: '#3B82F6',
    cssFilter: 'brightness(0.84) contrast(1.08) saturate(0.75) hue-rotate(-8deg)',
    cssTintRgba: 'rgba(12, 26, 66, 0.22)',
    ffmpegFilter: 'eq=brightness=-0.08:contrast=1.08:saturation=0.75,colorbalance=bs=0.14:bm=0.06:rs=-0.06',
  },
  {
    id: 'madinah-gold',
    name: 'Madinah Warm Gold',
    description: 'Warm amber highlights and serene muted midtones',
    swatch: '#F59E0B',
    cssFilter: 'brightness(0.90) contrast(1.06) saturate(0.90) sepia(0.18)',
    cssTintRgba: 'rgba(120, 72, 12, 0.14)',
    ffmpegFilter: 'eq=brightness=-0.05:contrast=1.06:saturation=0.90,colorbalance=rs=0.08:rm=0.07:gs=0.03:bs=-0.08:bm=-0.06',
  },
  {
    id: 'fajr-mist',
    name: 'Fajr Mist',
    description: 'Soft dawn slate-teal atmosphere with gentle contrast',
    swatch: '#14B8A6',
    cssFilter: 'brightness(0.92) contrast(0.96) saturate(0.78)',
    cssTintRgba: 'rgba(14, 52, 68, 0.18)',
    ffmpegFilter: 'eq=brightness=-0.04:contrast=0.96:saturation=0.78,colorbalance=gs=0.06:bs=0.10:rs=-0.05',
  },
  {
    id: 'desert-parchment',
    name: 'Desert Parchment',
    description: 'Timeless muted manuscript sand & matte earthy tones',
    swatch: '#D97706',
    cssFilter: 'brightness(0.92) contrast(0.98) saturate(0.72) sepia(0.28)',
    cssTintRgba: 'rgba(92, 66, 38, 0.16)',
    ffmpegFilter: 'eq=brightness=-0.04:contrast=0.98:saturation=0.72,colorbalance=rs=0.10:rm=0.08:gs=0.04:bs=-0.10:bm=-0.08',
  },
  {
    id: 'sacred-noir',
    name: 'Sacred Noir',
    description: 'Restrained desaturated monochrome for deep calligraphic focus',
    swatch: '#E5E7EB',
    cssFilter: 'brightness(0.88) contrast(1.12) grayscale(0.92)',
    cssTintRgba: null,
    ffmpegFilter: 'eq=brightness=-0.06:contrast=1.12:saturation=0.08',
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
