import React, { useEffect, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import {
  Check,
  Clock,
  Film,
  Maximize2,
  Shield,
  Sparkles,
  Star,
  Upload,
} from 'lucide-react';
import { useStudioStore } from '../../store/studio-store';
import { AccordionSection } from '../common/AccordionSection';
import { ProFeatureNotice } from '../common/ProFeatureNotice';
import { BumperConfigSection } from './BumperConfigSection';
import { getMediaUrl } from '../../../shared/media-url';
import { TITLE_CARD_PRESET_OPTIONS } from '../../../shared/constants';
import { TransitionType, VideoTemplateConfig } from '../../../shared/types';
import { resolveActiveReciterInfo } from '../../../shared/reciter-utils';

type BrandingSectionKey = 'intro' | 'titleCard' | 'watermark' | 'outro';

interface HeaderSwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  accent?: 'amber' | 'emerald';
}

const HeaderSwitch: React.FC<HeaderSwitchProps> = ({
  checked,
  onChange,
  accent = 'amber',
}) => {
  const activeText = accent === 'emerald' ? 'text-emerald-300' : 'text-amber-300';
  const checkboxAccent = accent === 'emerald' ? 'accent-emerald-500' : 'accent-amber-500';

  return (
    <label className="flex items-center gap-1.5 cursor-pointer text-[11px]">
      <span className={checked ? `${activeText} font-semibold` : 'text-gray-500'}>
        {checked ? 'ON' : 'OFF'}
      </span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className={`w-4 h-4 ${checkboxAccent} rounded cursor-pointer`}
      />
    </label>
  );
};

const ActiveReciterTitleCardChip: React.FC = () => {
  const { config, reciters, navigateToTabSection } = useStudioStore(
    useShallow((s) => ({
      config: s.config,
      reciters: s.reciters,
      navigateToTabSection: s.navigateToTabSection,
    }))
  );
  const active = resolveActiveReciterInfo(config, reciters);
  if (!active) return null;

  return (
    <div className="pt-2 mt-2 border-t border-gray-800/70 flex items-center justify-between gap-2 text-[11px]">
      <div className="min-w-0 truncate text-gray-400">
        <span>Showing: </span>
        <strong className="text-gray-200">{active.name}</strong>
        {active.style && <span className="text-amber-300/90"> • {active.style}</span>}
        {active.isCustom && (
          <span className="ml-1.5 text-[9px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
            Custom
          </span>
        )}
      </div>
      <button
        type="button"
        onClick={() => navigateToTabSection('audio', 'audio-reciter-identity')}
        className="text-[10px] px-2 py-1 rounded-md bg-gray-900 hover:bg-gray-800 border border-gray-700 text-amber-300 transition shrink-0"
      >
        Edit Reciter
      </button>
    </div>
  );
};

export const BrandingTab: React.FC = () => {
  const {
    config,
    updateConfig,
    searchFilterQuery,
    isProMode,
    brandingSubView,
    setBrandingSubView,
  } = useStudioStore(
    useShallow((s) => ({
      config: s.config,
      updateConfig: s.updateConfig,
      searchFilterQuery: s.searchFilterQuery,
      isProMode: s.isProMode,
      brandingSubView: s.brandingSubView,
      setBrandingSubView: s.setBrandingSubView,
    }))
  );
  const [imageError, setImageError] = useState(false);

  const [openSections, setOpenSections] = useState<Record<BrandingSectionKey, boolean>>({
    intro: Boolean(config.enableIntroVideo),
    titleCard: config.enableSurahTitleCard !== false,
    watermark: true,
    outro: Boolean(config.enableOutroVideo),
  });

  useEffect(() => {
    setImageError(false);
  }, [config.logoPath]);

  const toggleSection = (key: BrandingSectionKey) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSelectLogo = async () => {
    const filePath = await window.electronAPI?.selectMediaFile('image');
    if (filePath) {
      updateConfig({ logoPath: filePath });
    }
  };

  const introEnabled = Boolean(config.enableIntroVideo);
  const titleCardEnabled = config.enableSurahTitleCard !== false;
  const outroEnabled = Boolean(config.enableOutroVideo);
  const showAllSections = searchFilterQuery.trim().length >= 2;

  return (
    <div className="space-y-3 text-sm">
      {/* Sticky Sub-View Navigation Segmented Control */}
      <div className="sticky top-0 z-20 -mx-1 px-1 py-1 bg-gray-900/95 backdrop-blur-md">
        <div className="flex p-1 bg-gray-950/90 border border-gray-800 rounded-xl gap-1">
          {[
            {
              id: 'identity' as const,
              label: 'Title & Logo',
              icon: Sparkles,
              activeDot: titleCardEnabled || Boolean(config.showBranding),
            },
            {
              id: 'bumpers' as const,
              label: 'Intro & Outro',
              icon: Film,
              activeDot: introEnabled || outroEnabled,
            },
          ].map((sub) => {
            const Icon = sub.icon;
            const isActive = brandingSubView === sub.id;
            return (
              <button
                key={sub.id}
                type="button"
                onClick={() => setBrandingSubView(sub.id)}
                className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-amber-500 text-black shadow-md shadow-amber-500/20 font-bold'
                    : 'text-gray-400 hover:text-gray-200 hover:bg-gray-900/60'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{sub.label}</span>
                {sub.activeDot && (
                  <span
                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                      isActive ? 'bg-black/60' : 'bg-emerald-400'
                    }`}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {(brandingSubView === 'bumpers' || showAllSections) && (
      /* ─── 1. Starting Intro Clip ─── */
      <AccordionSection
        id="branding-intro"
        title="Starting Intro Clip"
        subtitle="Optional opening bumper motion preset or custom MP4"
        keywords="intro bumper opening video mp4 mute preset title subtitle logo accent duration shorts skip"
        icon={Film}
        searchQuery={searchFilterQuery}
        isOpen={openSections.intro}
        onToggle={() => toggleSection('intro')}
        headerAction={
          <HeaderSwitch
            checked={introEnabled}
            onChange={(checked) => {
              updateConfig({ enableIntroVideo: checked });
              setOpenSections((prev) => ({ ...prev, intro: checked }));
            }}
          />
        }
      >
        <BumperConfigSection variant="intro" />
      </AccordionSection>
      )}

      {(brandingSubView === 'identity' || showAllSections) && (
        <div className="space-y-3">
      {/* ─── 2. Surah Title & Reciter Info Screen ─── */}
      <AccordionSection
        id="branding-title-card"
        title="Surah Title & Reciter Info Card"
        subtitle="Opening Surah calligraphy, meaning & reciter card"
        keywords="title card screen surah calligraphy reciter style verse range translation width scale duration shorts"
        icon={Sparkles}
        searchQuery={searchFilterQuery}
        isOpen={openSections.titleCard}
        onToggle={() => toggleSection('titleCard')}
        headerAction={
          <HeaderSwitch
            checked={titleCardEnabled}
            onChange={(checked) => {
              updateConfig({ enableSurahTitleCard: checked });
              setOpenSections((prev) => ({ ...prev, titleCard: checked }));
            }}
          />
        }
      >
        {!titleCardEnabled ? (
          <p className="text-[11px] text-gray-400 leading-relaxed">
            Surah Title Card is turned off. Toggle ON above to show Surah calligraphy, verse range, and reciter details before recitation starts.
          </p>
        ) : (
          <div className="space-y-4">
            <p className="text-[11px] text-gray-400 leading-relaxed">
              Plays right after the intro clip (or at video start), revealing Surah calligraphy, transliteration, English meaning, and reciter details.
            </p>

            {/* Title Card Presets */}
            <div className="space-y-2">
              <label className="text-xs text-gray-300 font-semibold block">
                Choose Title Screen Preset Style
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {TITLE_CARD_PRESET_OPTIONS.map((item) => {
                  const isSelected = (config.titleCardPreset || 'royal-gold') === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() =>
                        updateConfig({
                          titleCardPreset: item.id,
                          titleCardThemeColor: item.accentColor,
                        })
                      }
                      className={`p-3 rounded-xl border transition text-left flex flex-col justify-between ${
                        isSelected
                          ? 'bg-amber-500/15 border-amber-500/70 ring-1 ring-amber-500/30'
                          : 'bg-gray-950/70 border-gray-800 hover:border-gray-700 hover:bg-gray-900/60'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2 mb-1.5">
                        <span className="text-xs font-bold text-white flex items-center gap-1.5">
                          <Star className="w-3.5 h-3.5" style={{ color: item.accentColor }} />
                          {item.name}
                        </span>
                        {isSelected && (
                          <span className="p-0.5 rounded-full bg-amber-500/30 text-amber-300">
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

            {/* Title Card Duration Slider */}
            <div className="space-y-1.5 bg-gray-950/60 p-3 rounded-xl border border-gray-800">
              <div className="flex justify-between text-xs text-gray-300">
                <span className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-amber-400" />
                  Screen Display Duration
                </span>
                <span className="text-amber-400 font-mono font-semibold">
                  {(config.titleCardDurationSeconds || 3.5).toFixed(1)}s
                </span>
              </div>
              <input
                type="range"
                min={2.0}
                max={6.0}
                step={0.5}
                value={config.titleCardDurationSeconds || 3.5}
                onChange={(e) => updateConfig({ titleCardDurationSeconds: Number(e.target.value) })}
                className="w-full accent-amber-500 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-gray-500 font-mono">
                <span>2.0s (Brisk)</span>
                <span>3.5s (Balanced)</span>
                <span>6.0s (Contemplative)</span>
              </div>
            </div>

            {isProMode ? (
              <div className="space-y-4 pt-1">
                {/* Information & Badges to Display */}
                <div className="space-y-2 bg-gray-950/60 p-3 rounded-xl border border-gray-800">
                  <label className="text-xs text-gray-300 font-medium block">
                    Information & Badges to Display
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="flex items-center gap-2 text-xs text-gray-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={config.showReciterInTitleCard !== false}
                        onChange={(e) => updateConfig({ showReciterInTitleCard: e.target.checked })}
                        className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
                      />
                      <span>Reciter Name</span>
                    </label>

                    <label className="flex items-center gap-2 text-xs text-gray-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={config.showStyleInTitleCard !== false}
                        onChange={(e) => updateConfig({ showStyleInTitleCard: e.target.checked })}
                        className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
                      />
                      <span>Recitation Style</span>
                    </label>

                    <label className="flex items-center gap-2 text-xs text-gray-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={config.showVerseRangeInTitleCard !== false}
                        onChange={(e) => updateConfig({ showVerseRangeInTitleCard: e.target.checked })}
                        className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
                      />
                      <span>Verse Range</span>
                    </label>

                    <label className="flex items-center gap-2 text-xs text-gray-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={config.showTranslationInTitleCard !== false}
                        onChange={(e) => updateConfig({ showTranslationInTitleCard: e.target.checked })}
                        className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
                      />
                      <span>Translation Book</span>
                    </label>
                    <label className="flex items-center gap-2 text-xs text-gray-300 cursor-pointer col-span-2">
                      <input
                        type="checkbox"
                        checked={config.showPracticeBadgeInTitleCard !== false}
                        onChange={(e) =>
                          updateConfig({ showPracticeBadgeInTitleCard: e.target.checked })
                        }
                        className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
                      />
                      <span>Islamic Practice / Occasion Badge (when selected)</span>
                    </label>
                  </div>
                  <ActiveReciterTitleCardChip />
                </div>

                {/* Theme Accent Color */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs text-gray-300 font-medium">Screen Theme Accent</label>
                    <span className="font-mono text-xs text-amber-400">
                      {config.titleCardThemeColor || '#F59E0B'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={config.titleCardThemeColor || '#F59E0B'}
                      onChange={(e) => updateConfig({ titleCardThemeColor: e.target.value })}
                      className="w-8 h-8 rounded-lg border border-gray-700 bg-transparent cursor-pointer"
                    />
                    <div className="flex items-center gap-1.5">
                      {[
                        { color: '#F59E0B', label: 'Gold' },
                        { color: '#10B981', label: 'Emerald' },
                        { color: '#38BDF8', label: 'Celestial' },
                        { color: '#818CF8', label: 'Medina' },
                        { color: '#E2E8F0', label: 'Pearl' },
                      ].map((swatch) => (
                        <button
                          key={swatch.color}
                          type="button"
                          onClick={() => updateConfig({ titleCardThemeColor: swatch.color })}
                          style={{ backgroundColor: swatch.color }}
                          className={`w-6 h-6 rounded-full border transition transform hover:scale-110 ${
                            (config.titleCardThemeColor || '').toLowerCase() ===
                            swatch.color.toLowerCase()
                              ? 'ring-2 ring-white scale-110'
                              : 'border-gray-800'
                          }`}
                          title={swatch.label}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                {/* Card Size & Screen Coverage */}
                <div className="space-y-3 bg-gray-950/60 p-3.5 rounded-xl border border-gray-800">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-xs text-gray-300 font-semibold">
                      <Maximize2 className="w-3.5 h-3.5 text-amber-400" />
                      <span>Card Size & Screen Coverage</span>
                    </div>
                    <span className="text-[11px] font-mono text-amber-400 font-medium">
                      {config.titleCardWidthPercent || 86}% width •{' '}
                      {((config.titleCardScale || 1.0) * 100).toFixed(0)}% scale
                    </span>
                  </div>

                  {/* Width Slider */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs text-gray-300">
                      <span>Screen Width Coverage</span>
                      <span className="text-amber-400 font-mono font-semibold">
                        {config.titleCardWidthPercent || 86}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={65}
                      max={98}
                      step={1}
                      value={config.titleCardWidthPercent || 86}
                      onChange={(e) =>
                        updateConfig({ titleCardWidthPercent: Number(e.target.value) })
                      }
                      className="w-full accent-amber-500 cursor-pointer"
                    />
                    <div className="flex gap-2 pt-0.5">
                      {[
                        { label: 'Compact', val: 75 },
                        { label: 'Wide (Default)', val: 86 },
                        { label: 'Cinematic Max', val: 94 },
                      ].map((btn) => (
                        <button
                          key={btn.val}
                          type="button"
                          onClick={() => updateConfig({ titleCardWidthPercent: btn.val })}
                          className={`px-2.5 py-1 text-[10px] rounded-lg border transition ${
                            (config.titleCardWidthPercent || 86) === btn.val
                              ? 'bg-amber-500/20 border-amber-500/60 text-amber-300'
                              : 'bg-gray-900 border-gray-800 text-gray-400 hover:text-gray-200'
                          }`}
                        >
                          {btn.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Typography & Badge Scale Slider */}
                  <div className="space-y-1.5 pt-2 border-t border-gray-800/60">
                    <div className="flex justify-between text-xs text-gray-300">
                      <span>Typography & Content Scale</span>
                      <span className="text-amber-400 font-mono font-semibold">
                        {((config.titleCardScale || 1.0) * 100).toFixed(0)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.8}
                      max={1.3}
                      step={0.05}
                      value={config.titleCardScale || 1.0}
                      onChange={(e) => updateConfig({ titleCardScale: Number(e.target.value) })}
                      className="w-full accent-amber-500 cursor-pointer"
                    />
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {[
                        { label: '90%', val: 0.9 },
                        { label: '100% (Default)', val: 1.0 },
                        { label: '115% (Grand)', val: 1.15 },
                        { label: '125% (Ultra)', val: 1.25 },
                      ].map((btn) => (
                        <button
                          key={btn.val}
                          type="button"
                          onClick={() => updateConfig({ titleCardScale: btn.val })}
                          className={`px-2.5 py-1 text-[10px] rounded-lg border transition ${
                            Math.abs((config.titleCardScale || 1.0) - btn.val) < 0.02
                              ? 'bg-amber-500/20 border-amber-500/60 text-amber-300'
                              : 'bg-gray-900 border-gray-800 text-gray-400 hover:text-gray-200'
                          }`}
                        >
                          {btn.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Common Transition and Skip Settings */}
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div className="space-y-1">
                    <label className="text-xs text-gray-400">Transition into Recitation</label>
                    <select
                      value={config.titleCardTransition || 'dip-black'}
                      onChange={(e) =>
                        updateConfig({ titleCardTransition: e.target.value as TransitionType })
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
                        {config.skipTitleCardForShorts ? 'Enabled' : 'Disabled'}
                      </span>
                      <input
                        type="checkbox"
                        checked={Boolean(config.skipTitleCardForShorts)}
                        onChange={(e) =>
                          updateConfig({ skipTitleCardForShorts: e.target.checked })
                        }
                        className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
                      />
                    </label>
                  </div>
                </div>
              </div>
            ) : (
              <ProFeatureNotice label="Title badge toggles, coverage sliders & transitions live in Pro Mode" />
            )}
          </div>
        )}
      </AccordionSection>

      {/* ─── 3. Channel Attribution & Watermark ─── */}
      <AccordionSection
        id="branding-watermark"
        title="Channel Attribution & Watermark"
        subtitle="Channel logo & YouTube handle watermark badge"
        keywords="watermark logo channel handle youtube badge position scale branding"
        icon={Shield}
        searchQuery={searchFilterQuery}
        isOpen={openSections.watermark}
        onToggle={() => toggleSection('watermark')}
        headerAction={
          <HeaderSwitch
            checked={config.showBranding}
            onChange={(checked) => {
              updateConfig({ showBranding: checked });
              setOpenSections((prev) => ({ ...prev, watermark: checked }));
            }}
          />
        }
      >
        {!config.showBranding ? (
          <p className="text-[11px] text-gray-400 leading-relaxed">
            Branding watermark badge is currently turned off. Toggle ON above to upload your channel logo and set your YouTube handle.
          </p>
        ) : (
          <div className="space-y-4">
            {/* Setup Guidance Banner */}
            {(!config.logoPath || !config.channelHandle?.trim()) && (
              <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-3">
                <Sparkles className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <div className="space-y-0.5 text-xs">
                  <p className="font-semibold text-amber-300">Set Up Your Channel Branding</p>
                  <p className="text-gray-300 text-[11px] leading-relaxed">
                    Please upload your channel logo and enter your YouTube handle below so your watermark badge appears on the video.
                  </p>
                </div>
              </div>
            )}

            {/* Channel Handle */}
            <div className="space-y-1.5">
              <label className="text-xs text-gray-400">
                Channel Handle / YouTube Creator Name
              </label>
              <input
                type="text"
                value={config.channelHandle}
                onChange={(e) => updateConfig({ channelHandle: e.target.value })}
                placeholder="@YourChannelHandle (e.g. @QuranRecitations)"
                className="w-full bg-gray-950 border border-gray-800 rounded-xl px-3.5 py-2.5 text-white text-xs focus:ring-1 focus:ring-amber-500 focus:outline-none"
              />
            </div>

            {/* Channel Logo Upload */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs text-gray-400">Channel Logo / Icon</label>
                <button
                  type="button"
                  onClick={handleSelectLogo}
                  className="flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-300 hover:text-white transition"
                >
                  <Upload className="w-3.5 h-3.5 text-amber-400" />
                  {config.logoPath ? 'Change Logo' : 'Upload Logo'}
                </button>
              </div>

              {config.logoPath ? (
                <div className="flex items-center justify-between p-3 rounded-xl bg-gray-950/80 border border-gray-800">
                  <div className="flex items-center gap-3 min-w-0">
                    {!imageError ? (
                      <img
                        src={getMediaUrl(config.logoPath)}
                        alt="Logo"
                        onError={() => setImageError(true)}
                        className="w-9 h-9 rounded-full object-cover ring-1 ring-white/20 shrink-0"
                      />
                    ) : (
                      <div className="w-9 h-9 rounded-full bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
                        <Shield className="w-4 h-4" />
                      </div>
                    )}
                    <div className="space-y-0.5 min-w-0">
                      <p className="text-xs font-medium text-white truncate max-w-[200px]">
                        {config.logoPath.split(/[/\\]/).pop()}
                      </p>
                      <p className="text-[10px] text-emerald-400">Custom logo active</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => updateConfig({ logoPath: undefined })}
                    className="text-xs text-rose-400 hover:text-rose-300 px-2 py-1 rounded hover:bg-rose-500/10 transition shrink-0"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleSelectLogo}
                  className="w-full p-5 text-center border border-dashed border-gray-800/80 hover:border-amber-500/50 rounded-xl bg-gray-950/40 text-xs text-gray-400 cursor-pointer transition flex flex-col items-center gap-1.5"
                >
                  <Upload className="w-5 h-5 text-amber-400/80 mx-auto" />
                  <span className="font-medium text-gray-300">
                    Click to upload channel logo (PNG / SVG)
                  </span>
                  <span className="text-[10px] text-gray-500">
                    Transparent square or circular images look best
                  </span>
                </button>
              )}
            </div>

            {/* Position & Scale (Pro Mode) */}
            {isProMode ? (
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs text-gray-400">Badge Position</label>
                  <select
                    value={config.brandingPosition}
                    onChange={(e) =>
                      updateConfig({
                        brandingPosition: e.target.value as VideoTemplateConfig['brandingPosition'],
                      })
                    }
                    className="w-full bg-gray-950 border border-gray-800 rounded-xl px-3 py-2 text-white text-xs cursor-pointer focus:outline-none"
                  >
                    <option value="top-right">Top Right</option>
                    <option value="top-left">Top Left</option>
                    <option value="bottom-right">Bottom Right</option>
                    <option value="bottom-left">Bottom Left</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-xs text-gray-400">
                    <span>Badge Scale</span>
                    <span className="text-amber-400 font-mono">{config.brandingScale}x</span>
                  </div>
                  <input
                    type="range"
                    min={0.6}
                    max={1.5}
                    step={0.1}
                    value={config.brandingScale}
                    onChange={(e) => updateConfig({ brandingScale: Number(e.target.value) })}
                    className="w-full accent-amber-500 cursor-pointer"
                  />
                </div>
              </div>
            ) : (
              <ProFeatureNotice label="Watermark corner position & scale live in Pro Mode" />
            )}
          </div>
        )}
      </AccordionSection>
        </div>
      )}

      {(brandingSubView === 'bumpers' || showAllSections) && (
      /* ─── 4. Ending Outro Clip ─── */
      <AccordionSection
        id="branding-outro"
        title="Ending Outro Clip"
        subtitle="Closing Dua / Sadaqallah card or custom MP4"
        keywords="outro ending bumper sadaqallah dua subscribe mute custom mp4 duration shorts skip"
        icon={Film}
        searchQuery={searchFilterQuery}
        isOpen={openSections.outro}
        onToggle={() => toggleSection('outro')}
        headerAction={
          <HeaderSwitch
            accent="emerald"
            checked={outroEnabled}
            onChange={(checked) => {
              updateConfig({ enableOutroVideo: checked });
              setOpenSections((prev) => ({ ...prev, outro: checked }));
            }}
          />
        }
      >
        <BumperConfigSection variant="outro" />
      </AccordionSection>
      )}
    </div>
  );
};
