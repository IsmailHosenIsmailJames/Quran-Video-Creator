import React, { useEffect, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import {
  Check,
  Clock,
  Film,
  Sparkles,
  Star,
  Upload,
  Volume2,
  VolumeX,
  Wand2,
} from 'lucide-react';
import { useStudioStore } from '../../store/studio-store';
import { ProFeatureNotice } from '../common/ProFeatureNotice';
import { getMediaUrl } from '../../../shared/media-url';
import { INTRO_PRESET_OPTIONS, OUTRO_PRESET_OPTIONS } from '../../../shared/constants';
import {
  IntroMode,
  IntroPresetId,
  OutroMode,
  OutroPresetId,
  TransitionType,
} from '../../../shared/types';

export type BumperVariant = 'intro' | 'outro';

interface BumperConfigSectionProps {
  variant: BumperVariant;
}

const ACCENT_CLASSES = {
  amber: {
    tabActive: 'bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-sm',
    icon: 'text-amber-400',
    cardActive: 'bg-amber-500/15 border-amber-500/70 ring-1 ring-amber-500/30',
    badgeActive: 'bg-amber-500/30 text-amber-300',
    inputFocus: 'focus:ring-1 focus:ring-amber-500 focus:outline-none',
    chipHover: 'hover:text-amber-300 hover:border-amber-500/40',
    monoText: 'text-amber-400',
    rangeAccent: 'accent-amber-500',
    dropHover: 'hover:border-amber-500/50',
    dropIcon: 'text-amber-400/70',
  },
  emerald: {
    tabActive: 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-sm',
    icon: 'text-emerald-400',
    cardActive: 'bg-emerald-500/15 border-emerald-500/70 ring-1 ring-emerald-500/30',
    badgeActive: 'bg-emerald-500/30 text-emerald-300',
    inputFocus: 'focus:ring-1 focus:ring-emerald-500 focus:outline-none',
    chipHover: 'hover:text-emerald-300 hover:border-emerald-500/40',
    monoText: 'text-emerald-400',
    rangeAccent: 'accent-emerald-500',
    dropHover: 'hover:border-emerald-500/50',
    dropIcon: 'text-emerald-400/70',
  },
} as const;

const SWATCH_MAP = {
  intro: [
    { color: '#F59E0B', label: 'Gold' },
    { color: '#10B981', label: 'Emerald' },
    { color: '#38BDF8', label: 'Celestial' },
    { color: '#A855F7', label: 'Velvet' },
    { color: '#E2E8F0', label: 'Pearl' },
  ],
  outro: [
    { color: '#F59E0B', label: 'Gold' },
    { color: '#10B981', label: 'Emerald' },
    { color: '#38BDF8', label: 'Celestial' },
    { color: '#F43F5E', label: 'Rose' },
    { color: '#E2E8F0', label: 'Pearl' },
  ],
} as const;

const OUTRO_TITLE_SUGGESTIONS = [
  'صَدَقَ اللهُ العَظِيمُ',
  'رَبَّنَا تَقَبَّلْ مِنَّا',
  'جَزَاكُمُ اللهُ خَيْرًا',
  'سُبْحَانَ اللهِ وَبِحَمْدِهِ',
];

const SUBTITLE_SUGGESTIONS = {
  intro: [
    'Holy Quran Recitation',
    'Sacred Recitation & Reflections',
    'Heart-Soothing Recitation',
    'Peace of the Soul',
  ],
  outro: [
    'Like, Share & Subscribe for more Quran recitations',
    'May Allah accept this recitation from us and you',
    'Peace and blessings upon the Prophet (ﷺ)',
    'Reflect upon the words of the Creator',
  ],
} as const;

/**
 * Shared configuration form for Opening Intro and Ending Outro video bumpers.
 * Supports built-in motion presets, custom MP4 uploads with mute toggle, and
 * Simple vs. Pro progressive disclosure.
 */
export const BumperConfigSection: React.FC<BumperConfigSectionProps> = ({ variant }) => {
  const { config, updateConfig, isProMode } = useStudioStore(
    useShallow((s) => ({
      config: s.config,
      updateConfig: s.updateConfig,
      isProMode: s.isProMode,
    }))
  );
  const [logoError, setLogoError] = useState(false);

  const isIntro = variant === 'intro';
  const styles = isIntro ? ACCENT_CLASSES.amber : ACCENT_CLASSES.emerald;

  const enabled = isIntro ? Boolean(config.enableIntroVideo) : Boolean(config.enableOutroVideo);
  const mode: IntroMode | OutroMode = isIntro
    ? config.introMode || 'preset'
    : config.outroMode || 'preset';
  const presetOptions = isIntro ? INTRO_PRESET_OPTIONS : OUTRO_PRESET_OPTIONS;
  const selectedPreset = isIntro
    ? config.introPreset || 'golden-elegance'
    : config.outroPreset || 'golden-sadaqallah';
  const title = isIntro
    ? config.introTitle ?? ''
    : config.outroTitle ?? 'صَدَقَ اللهُ العَظِيمُ';
  const subtitle = isIntro
    ? config.introSubtitle ?? ''
    : config.outroSubtitle ?? 'Like, Share & Subscribe for more Quran recitations';
  const customLogo = isIntro ? config.introCustomLogo : config.outroCustomLogo;
  const themeColor = isIntro
    ? config.introThemeColor || '#F59E0B'
    : config.outroThemeColor || '#10B981';
  const duration = isIntro
    ? config.introVideoDurationSeconds || 4.0
    : config.outroVideoDurationSeconds || 4.5;
  const videoPath = isIntro ? config.introVideoPath : config.outroVideoPath;
  const videoMuted = isIntro ? Boolean(config.introMuted) : Boolean(config.outroMuted);
  const transition = isIntro
    ? config.introTransition || 'dip-black'
    : config.outroTransition || 'dip-black';
  const skipForShorts = isIntro
    ? Boolean(config.skipIntroForShorts)
    : Boolean(config.skipOutroForShorts);

  useEffect(() => {
    setLogoError(false);
  }, [customLogo]);

  const handleModeChange = (nextMode: 'preset' | 'custom-video') => {
    updateConfig(isIntro ? { introMode: nextMode } : { outroMode: nextMode });
  };

  const handleSelectCustomLogo = async () => {
    const filePath = await window.electronAPI?.selectMediaFile('image');
    if (!filePath) return;
    updateConfig(isIntro ? { introCustomLogo: filePath } : { outroCustomLogo: filePath });
  };

  const handleSelectVideo = async () => {
    const api = window.electronAPI;
    if (!api) return;
    const filePath = await api.selectMediaFile('video');
    if (!filePath) return;

    const durationSec = await api.probeMediaDuration(filePath);
    const resolvedDuration = durationSec
      ? Number(durationSec.toFixed(2))
      : isIntro
        ? 4.0
        : 4.5;

    if (isIntro) {
      updateConfig({
        enableIntroVideo: true,
        introMode: 'custom-video',
        introVideoPath: filePath,
        introVideoDurationSeconds: resolvedDuration,
      });
    } else {
      updateConfig({
        enableOutroVideo: true,
        outroMode: 'custom-video',
        outroVideoPath: filePath,
        outroVideoDurationSeconds: resolvedDuration,
      });
    }
  };

  if (!enabled) {
    return (
      <p className="text-[11px] text-gray-400 leading-relaxed">
        {isIntro
          ? 'Starting intro bumper is turned off. Toggle ON above to prepend a motion intro card or custom MP4.'
          : 'Ending outro bumper is turned off. Toggle ON above to append a closing Dua / subscriber card or custom MP4.'}
      </p>
    );
  }

  const channelHandleFallback = config.channelHandle
    ? config.channelHandle.replace(/^@/, '')
    : 'e.g. An-Nafee Official';

  return (
    <div className="space-y-4">
      <p className="text-[11px] text-gray-400 leading-relaxed">
        {isIntro
          ? 'Prepend a sleek motion intro graphic or custom MP4 video at the start before recitation begins.'
          : 'Append a cinematic closing bumper, Dua card, or subscriber callout at the end of the video.'}
      </p>

      {/* Mode Selector Tabs (Preset vs Upload) */}
      <div className="grid grid-cols-2 p-1 bg-gray-950 border border-gray-800 rounded-xl gap-1">
        <button
          type="button"
          onClick={() => handleModeChange('preset')}
          className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-medium transition ${
            mode === 'preset' ? styles.tabActive : 'text-gray-400 hover:text-gray-200'
          }`}
        >
          <Wand2 className={`w-3.5 h-3.5 ${styles.icon}`} />
          <span>Motion Presets</span>
        </button>
        <button
          type="button"
          onClick={() => handleModeChange('custom-video')}
          className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-medium transition ${
            mode === 'custom-video' ? styles.tabActive : 'text-gray-400 hover:text-gray-200'
          }`}
        >
          <Film className={`w-3.5 h-3.5 ${styles.icon}`} />
          <span>Upload Custom MP4</span>
        </button>
      </div>

      {/* ─── PROGRAMMATIC PRESET MODE ─── */}
      {mode === 'preset' && (
        <div className="space-y-4">
          {/* Preset Selection Grid */}
          <div className="space-y-2">
            <label className="text-xs text-gray-300 font-semibold block">
              {isIntro ? 'Choose Intro Preset Style' : 'Choose Outro Preset Style'}
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {presetOptions.map((item) => {
                const isSelected = selectedPreset === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() =>
                      updateConfig(
                        isIntro
                          ? {
                              introPreset: item.id as IntroPresetId,
                              introThemeColor: item.accentColor,
                            }
                          : {
                              outroPreset: item.id as OutroPresetId,
                              outroThemeColor: item.accentColor,
                            }
                      )
                    }
                    className={`p-3 rounded-xl border transition text-left flex flex-col justify-between ${
                      isSelected
                        ? styles.cardActive
                        : 'bg-gray-950/70 border-gray-800 hover:border-gray-700 hover:bg-gray-900/60'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-1.5">
                      <span className="text-xs font-bold text-white flex items-center gap-1.5">
                        <Star className="w-3.5 h-3.5" style={{ color: item.accentColor }} />
                        {item.name}
                      </span>
                      {isSelected && (
                        <span className={`p-0.5 rounded-full ${styles.badgeActive}`}>
                          <Check className="w-3 h-3" />
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] text-gray-400 leading-relaxed mb-2">
                      {item.description}
                    </p>
                    <div className="flex items-center gap-1.5 pt-1 border-t border-gray-800/60 w-full">
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: item.accentColor }}
                      />
                      <span className="text-[10px] font-mono text-gray-500 uppercase">
                        Theme Accent
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Primary Title Input */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs text-gray-300 font-medium">
                {isIntro ? 'Channel Title / Main Name' : 'Closing Title / Sadaqallah Text'}
              </label>
              <span className="text-[10px] text-gray-500">
                {isIntro ? 'Centerpiece heading' : 'Arabic or English'}
              </span>
            </div>
            <input
              type="text"
              value={title}
              onChange={(e) =>
                updateConfig(isIntro ? { introTitle: e.target.value } : { outroTitle: e.target.value })
              }
              placeholder={isIntro ? channelHandleFallback : 'e.g. صَدَقَ اللهُ العَظِيمُ'}
              className={`w-full bg-gray-950 border border-gray-800 rounded-xl px-3.5 py-2 text-white text-xs ${styles.inputFocus}`}
            />
            {!isIntro && (
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {OUTRO_TITLE_SUGGESTIONS.map((text) => (
                  <button
                    key={text}
                    type="button"
                    onClick={() => updateConfig({ outroTitle: text })}
                    className={`text-[10px] px-2 py-0.5 rounded-lg bg-gray-950 border border-gray-800 text-gray-400 transition ${styles.chipHover}`}
                  >
                    {text}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Subtitle / Tagline Input */}
          <div className="space-y-1.5">
            <label className="text-xs text-gray-300 font-medium block">
              {isIntro ? 'Tagline / Subtitle' : 'Subtitle / Call-to-Action Message'}
            </label>
            <input
              type="text"
              value={subtitle}
              onChange={(e) =>
                updateConfig(
                  isIntro ? { introSubtitle: e.target.value } : { outroSubtitle: e.target.value }
                )
              }
              placeholder={
                isIntro
                  ? 'e.g. Holy Quran Recitation'
                  : 'e.g. Like, Share & Subscribe for more Quran recitations'
              }
              className={`w-full bg-gray-950 border border-gray-800 rounded-xl px-3.5 py-2 text-white text-xs ${styles.inputFocus}`}
            />
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {SUBTITLE_SUGGESTIONS[variant].map((text) => (
                <button
                  key={text}
                  type="button"
                  onClick={() =>
                    updateConfig(
                      isIntro ? { introSubtitle: text } : { outroSubtitle: text }
                    )
                  }
                  className={`text-[10px] px-2 py-0.5 rounded-lg bg-gray-950 border border-gray-800 text-gray-400 transition ${styles.chipHover}`}
                >
                  {text}
                </button>
              ))}
            </div>
          </div>

          {/* Center Logo Upload / Fallback */}
          <div className="p-3 rounded-xl bg-gray-950/70 border border-gray-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs text-gray-300 font-medium">
                {isIntro ? 'Intro Center Logo / Icon' : 'Outro Center Logo / Icon'}
              </span>
              <button
                type="button"
                onClick={handleSelectCustomLogo}
                className="flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-300 hover:text-white transition"
              >
                <Upload className={`w-3 h-3 ${styles.icon}`} />
                {customLogo
                  ? isIntro
                    ? 'Change Intro Logo'
                    : 'Change Outro Logo'
                  : isIntro
                    ? 'Upload Intro Logo'
                    : 'Upload Outro Logo'}
              </button>
            </div>

            {customLogo ? (
              <div className="flex items-center justify-between p-2 rounded-lg bg-gray-900 border border-gray-800">
                <div className="flex items-center gap-2.5 min-w-0">
                  {!logoError ? (
                    <img
                      src={getMediaUrl(customLogo)}
                      alt={isIntro ? 'Intro Logo' : 'Outro Logo'}
                      onError={() => setLogoError(true)}
                      className="w-7 h-7 rounded-full object-cover ring-1 ring-white/20 shrink-0"
                    />
                  ) : (
                    <div className="w-7 h-7 rounded-full bg-gray-800 flex items-center justify-center text-gray-400 shrink-0">
                      <Sparkles className="w-3.5 h-3.5" />
                    </div>
                  )}
                  <span className="text-[11px] text-white truncate max-w-[180px]">
                    {customLogo.split(/[/\\]/).pop()}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    updateConfig(
                      isIntro ? { introCustomLogo: undefined } : { outroCustomLogo: undefined }
                    )
                  }
                  className="text-[10px] text-rose-400 hover:underline shrink-0"
                >
                  Reset to Branding Logo
                </button>
              </div>
            ) : config.logoPath ? (
              <p className="text-[11px] text-emerald-400 flex items-center gap-1.5">
                <Check className="w-3 h-3 shrink-0" />
                <span>Using your uploaded Channel Logo ({config.logoPath.split(/[/\\]/).pop()})</span>
              </p>
            ) : (
              <p className={`text-[11px] leading-relaxed ${styles.monoText}/90`}>
                {isIntro
                  ? 'No logo uploaded. The intro will feature the preset’s glowing sacred Islamic emblem.'
                  : 'No logo uploaded. The outro will showcase the preset’s glowing closing star emblem.'}
              </p>
            )}
          </div>

          {/* Pro Mode Controls for Preset Mode: Theme Accent + Duration */}
          {isProMode && (
            <>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs text-gray-300 font-medium">Theme Accent Color</label>
                  <span className={`font-mono text-xs ${styles.monoText}`}>{themeColor}</span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={themeColor}
                    onChange={(e) =>
                      updateConfig(
                        isIntro
                          ? { introThemeColor: e.target.value }
                          : { outroThemeColor: e.target.value }
                      )
                    }
                    className="w-8 h-8 rounded-lg border border-gray-700 bg-transparent cursor-pointer"
                  />
                  <div className="flex items-center gap-1.5">
                    {SWATCH_MAP[variant].map((swatch) => (
                      <button
                        key={swatch.color}
                        type="button"
                        onClick={() =>
                          updateConfig(
                            isIntro
                              ? { introThemeColor: swatch.color }
                              : { outroThemeColor: swatch.color }
                          )
                        }
                        style={{ backgroundColor: swatch.color }}
                        className={`w-6 h-6 rounded-full border transition transform hover:scale-110 ${
                          themeColor.toLowerCase() === swatch.color.toLowerCase()
                            ? 'ring-2 ring-white scale-110'
                            : 'border-gray-800'
                        }`}
                        title={swatch.label}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-1.5 bg-gray-950/60 p-3 rounded-xl border border-gray-800">
                <div className="flex justify-between text-xs text-gray-300">
                  <span className="flex items-center gap-1.5">
                    <Clock className={`w-3.5 h-3.5 ${styles.icon}`} />
                    {isIntro ? 'Intro Duration' : 'Outro Duration'}
                  </span>
                  <span className={`${styles.monoText} font-mono font-semibold`}>
                    {duration.toFixed(1)}s
                  </span>
                </div>
                <input
                  type="range"
                  min={2.0}
                  max={isIntro ? 7.0 : 10.0}
                  step={0.5}
                  value={duration}
                  onChange={(e) =>
                    updateConfig(
                      isIntro
                        ? { introVideoDurationSeconds: Number(e.target.value) }
                        : { outroVideoDurationSeconds: Number(e.target.value) }
                    )
                  }
                  className={`w-full ${styles.rangeAccent} cursor-pointer`}
                />
                <div className="flex justify-between text-[10px] text-gray-500 font-mono">
                  <span>{isIntro ? '2.0s (Fast)' : '2.0s (Brisk)'}</span>
                  <span>{isIntro ? '4.0s (Standard)' : '4.5s (Standard)'}</span>
                  <span>{isIntro ? '7.0s (Majestic)' : '10.0s (Extended)'}</span>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* ─── CUSTOM VIDEO FILE MODE ─── */}
      {mode === 'custom-video' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-xs text-gray-300 font-medium">
              {isIntro
                ? 'Intro Video File (MP4 / WebM / MOV)'
                : 'Outro Video File (MP4 / WebM / MOV)'}
            </label>
            <button
              type="button"
              onClick={handleSelectVideo}
              className="flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-300 hover:text-white transition"
            >
              <Upload className={`w-3.5 h-3.5 ${styles.icon}`} />
              {videoPath ? 'Change Video' : 'Choose Video'}
            </button>
          </div>

          {videoPath ? (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between p-3 rounded-xl bg-gray-950/80 border border-gray-800">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-indigo-500/20 border border-indigo-500/40 flex items-center justify-center text-indigo-400 shrink-0">
                    <Film className="w-4 h-4" />
                  </div>
                  <div className="space-y-0.5 min-w-0">
                    <p className="text-xs font-medium text-white truncate max-w-[210px]">
                      {videoPath.split(/[/\\]/).pop()}
                    </p>
                    <p className="text-[10px] text-emerald-400">
                      Duration: {duration}s • Ready
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    updateConfig(
                      isIntro ? { introVideoPath: undefined } : { outroVideoPath: undefined }
                    )
                  }
                  className="text-xs text-rose-400 hover:text-rose-300 px-2 py-1 rounded hover:bg-rose-500/10 transition shrink-0"
                >
                  Remove
                </button>
              </div>

              {/* Mute Custom Video Audio Toggle */}
              <label className="flex items-center justify-between p-2.5 rounded-xl bg-gray-950/70 border border-gray-800 cursor-pointer hover:border-gray-700 transition">
                <div className="flex items-center gap-2 min-w-0">
                  {videoMuted ? (
                    <VolumeX className={`w-4 h-4 ${styles.icon} shrink-0`} />
                  ) : (
                    <Volume2 className="w-4 h-4 text-gray-400 shrink-0" />
                  )}
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-gray-200">
                      Mute Custom Video Audio
                    </div>
                    <div className="text-[10px] text-gray-500">
                      Silence embedded bumper audio track so recitation stays clean
                    </div>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={videoMuted}
                  onChange={(e) =>
                    updateConfig(
                      isIntro
                        ? { introMuted: e.target.checked }
                        : { outroMuted: e.target.checked }
                    )
                  }
                  className={`w-4 h-4 ${styles.rangeAccent} rounded cursor-pointer shrink-0`}
                />
              </label>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleSelectVideo}
              className={`w-full p-5 text-center border border-dashed border-gray-800/80 ${styles.dropHover} rounded-xl bg-gray-950/40 text-xs text-gray-400 cursor-pointer transition flex flex-col items-center gap-1.5`}
            >
              <Film className={`w-5 h-5 ${styles.dropIcon}`} />
              <span className="font-medium text-gray-300">
                {isIntro ? 'Click to upload custom intro video' : 'Click to upload custom outro video'}
              </span>
              <span className="text-[10px] text-gray-500">Supports MP4, WebM, MOV clips</span>
            </button>
          )}
        </div>
      )}

      {/* Pro Mode Controls: Transition + Skip for Shorts */}
      {isProMode ? (
        <div className="grid grid-cols-2 gap-3 pt-1">
          <div className="space-y-1">
            <label className="text-xs text-gray-400">
              {isIntro ? 'Transition into Next Section' : 'Transition into Outro'}
            </label>
            <select
              value={transition}
              onChange={(e) =>
                updateConfig(
                  isIntro
                    ? { introTransition: e.target.value as TransitionType }
                    : { outroTransition: e.target.value as TransitionType }
                )
              }
              className="w-full bg-gray-950 border border-gray-800 rounded-xl px-2.5 py-2 text-white text-xs cursor-pointer focus:outline-none"
            >
              <option value="dip-black">Dip to Black</option>
              <option value="crossfade">Crossfade</option>
              <option value="zoom-fade">Zoom Fade</option>
              <option value="cut">Hard Cut</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-xs text-gray-400">Skip for 9:16 Shorts</label>
            <label className="flex items-center justify-between p-2 rounded-xl bg-gray-950 border border-gray-800 cursor-pointer">
              <span className="text-[11px] text-gray-300">
                {skipForShorts ? 'Enabled' : 'Disabled'}
              </span>
              <input
                type="checkbox"
                checked={skipForShorts}
                onChange={(e) =>
                  updateConfig(
                    isIntro
                      ? { skipIntroForShorts: e.target.checked }
                      : { skipOutroForShorts: e.target.checked }
                  )
                }
                className={`w-4 h-4 ${styles.rangeAccent} rounded cursor-pointer`}
              />
            </label>
          </div>
        </div>
      ) : (
        <ProFeatureNotice
          label={
            isIntro
              ? 'Custom accent color, exact intro duration & Shorts skip live in Pro Mode'
              : 'Custom accent color, exact outro duration & Shorts skip live in Pro Mode'
          }
        />
      )}
    </div>
  );
};
