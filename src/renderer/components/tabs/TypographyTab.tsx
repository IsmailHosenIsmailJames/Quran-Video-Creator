import React, { useState, useMemo } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useStudioStore } from '../../store/studio-store';
import { AccordionSection } from '../common/AccordionSection';
import { ProFeatureNotice } from '../common/ProFeatureNotice';
import {
  FONT_OPTIONS,
  TEXT_ANIMATION_IN_OPTIONS,
  TEXT_ANIMATION_OUT_OPTIONS,
  TYPOGRAPHY_LOOK_PRESETS,
  ARABIC_SURFACE_EFFECT_OPTIONS,
  ARABIC_PLATE_STYLE_OPTIONS,
  SUBTITLE_TEXT_EFFECT_OPTIONS,
} from '../../../shared/constants';
import {
  ScriptBlockType,
  TextAnimationIn,
  TextAnimationOut,
  ArabicHighlightStyle,
  ArabicSurfaceEffect,
  ArabicPlateStyle,
  SubtitleTextEffect,
  AyahEndMarkerStyle,
  ArabicShadowStrength,
  MushafFrameStyle,
} from '../../../shared/types';
import { computeAdaptiveFontSizes } from '../../../shared/typography-utils';
import {
  SUPPORTED_LOCALIZATION_LANGUAGES,
  LOCALIZATION_META_MAP,
  isLocalizationSupported,
  resolveLocalizationCode,
} from '../../../shared/surah-localization';
import {
  Type,
  Sparkles,
  Smartphone,
  Languages,
  Square,
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowUp,
  ArrowDown,
  RotateCcw,
  Scissors,
  SlidersHorizontal,
  Sliders,
  Film,
  ChevronDown,
  ChevronUp,
  Layout,
  Search,
  ShieldCheck,
} from 'lucide-react';

export const TypographyTab: React.FC = () => {
  const {
    config,
    updateConfig,
    availableLanguages,
    translatorsPrimary,
    translatorsSecondary,
    refreshAyahSequence,
    ayahs,
    updateAyahFontOverride,
    resetAyahFontOverride,
    searchFilterQuery,
    isProMode,
    setProMode,
    typographySubView,
    setTypographySubView,
    isSafeZoneOverlayEnabled,
    toggleSafeZoneOverlay,
  } = useStudioStore(
    useShallow((s) => ({
      config: s.config,
      updateConfig: s.updateConfig,
      availableLanguages: s.availableLanguages,
      translatorsPrimary: s.translatorsPrimary,
      translatorsSecondary: s.translatorsSecondary,
      refreshAyahSequence: s.refreshAyahSequence,
      ayahs: s.ayahs,
      updateAyahFontOverride: s.updateAyahFontOverride,
      resetAyahFontOverride: s.resetAyahFontOverride,
      searchFilterQuery: s.searchFilterQuery,
      isProMode: s.isProMode,
      setProMode: s.setProMode,
      typographySubView: s.typographySubView,
      setTypographySubView: s.setTypographySubView,
      isSafeZoneOverlayEnabled: s.isSafeZoneOverlayEnabled,
      toggleSafeZoneOverlay: s.toggleSafeZoneOverlay,
    }))
  );

  const [showAyahList, setShowAyahList] = useState(true);
  const [ayahSearchQuery, setAyahSearchQuery] = useState('');
  const [showCustomizedOnly, setShowCustomizedOnly] = useState(false);
  const [typoPresetFull, setTypoPresetFull] = useState(false);

  // Script Layout Order
  const currentOrder: ScriptBlockType[] = config.scriptLayoutOrder || ['arabic', 'secondary', 'primary'];

  const moveOrder = (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= currentOrder.length) return;
    const newOrder = [...currentOrder];
    const [moved] = newOrder.splice(index, 1);
    newOrder.splice(targetIndex, 0, moved);
    updateConfig({ scriptLayoutOrder: newOrder });
  };

  const handlePrimaryLangChange = async (lang: string) => {
    const api = window.electronAPI;
    if (!api) return;
    const translators = await api.getTranslatorsForLanguage(lang);
    useStudioStore.setState({ translatorsPrimary: translators });
    updateConfig({
      primaryTranslationLang: lang,
      primaryTranslationFile: translators[0] || '',
    });
    refreshAyahSequence();
  };

  const handleSecondaryLangChange = async (lang: string) => {
    const api = window.electronAPI;
    if (!api) return;
    const translators = await api.getTranslatorsForLanguage(lang);
    useStudioStore.setState({ translatorsSecondary: translators });
    updateConfig({
      secondaryTranslationLang: lang,
      secondaryTranslationFile: translators[0] || '',
    });
    refreshAyahSequence();
  };

  const secondaryLangLabel = config.secondaryTranslationLang || 'English';
  const primaryLangLabel = config.primaryTranslationLang || 'Primary';

  const BLOCK_NAMES: Record<ScriptBlockType, { label: string; desc: string }> = {
    arabic: { label: 'Arabic Quran Scripture', desc: 'Word-by-word Quranic text' },
    secondary: { label: `${secondaryLangLabel} Translation`, desc: 'Secondary subtitle track' },
    primary: { label: `${primaryLangLabel} Subtitle`, desc: 'Primary subtitle track' },
  };

  const customizedCount = useMemo(() => {
    return ayahs.filter((ayah) => {
      const override = config.ayahFontOverrides?.[`${ayah.surah}:${ayah.ayah}`];
      if (!override) return false;
      return (
        override.arabicFontSize !== undefined ||
        override.secondaryFontSize !== undefined ||
        override.primaryFontSize !== undefined ||
        override.verticalOffset !== undefined ||
        override.contentWidthPercent !== undefined ||
        (override.animationIn !== undefined && override.animationIn !== 'inherit') ||
        (override.animationOut !== undefined && override.animationOut !== 'inherit')
      );
    }).length;
  }, [ayahs, config.ayahFontOverrides]);

  const filteredAyahs = useMemo(() => {
    const q = ayahSearchQuery.trim().toLowerCase();
    return ayahs.filter((ayah) => {
      const key = `${ayah.surah}:${ayah.ayah}`;
      const override = config.ayahFontOverrides?.[key];
      const hasOverride = Boolean(
        override &&
          (override.arabicFontSize !== undefined ||
            override.secondaryFontSize !== undefined ||
            override.primaryFontSize !== undefined ||
            override.verticalOffset !== undefined ||
            override.contentWidthPercent !== undefined ||
            (override.animationIn !== undefined && override.animationIn !== 'inherit') ||
            (override.animationOut !== undefined && override.animationOut !== 'inherit'))
      );

      if (ayah.isInterstitial) return false;
      if (showCustomizedOnly && !hasOverride) return false;
      if (!q) return true;
      const label =
        ayah.ayah === -1
          ? "taawwudh auzu -1"
          : ayah.ayah === 0
          ? 'bismillah 0'
          : `verse ayah ${ayah.ayah} ${ayah.surah}:${ayah.ayah}`;
      return label.includes(q);
    });
  }, [ayahs, ayahSearchQuery, showCustomizedOnly, config.ayahFontOverrides]);

  return (
    <div className="space-y-4 animate-fade-in pb-10">
      {/* Sub-View Navigation Segmented Control */}
      <div className="flex p-1 bg-gray-950/90 border border-gray-800 rounded-xl gap-1">
        {[
          { id: 'arabic' as const, label: 'Arabic & Layout', icon: Type },
          { id: 'translations' as const, label: 'Translations & Box', icon: Languages },
          { id: 'overrides' as const, label: isProMode ? 'Verse Overrides' : 'Per-Verse', icon: SlidersHorizontal },
        ].map((sub) => {
          const Icon = sub.icon;
          const isActive = typographySubView === sub.id;
          return (
            <button
              key={sub.id}
              type="button"
              onClick={() => setTypographySubView(sub.id)}
              className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-xs font-semibold transition-all ${
                isActive
                  ? 'bg-amber-500 text-black shadow-md shadow-amber-500/20 font-bold'
                  : 'text-gray-400 hover:text-gray-200 hover:bg-gray-900/60'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{sub.label}</span>
              {sub.id === 'overrides' && customizedCount > 0 && (
                <span
                  className={`text-[9px] px-1.5 py-0.2 rounded-full font-mono ${
                    isActive ? 'bg-black/20 text-black' : 'bg-amber-500/20 text-amber-300'
                  }`}
                >
                  {customizedCount}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* =========================================================
          1. ARABIC SCRIPT, COLORS, LAYOUT & MOTION SUB-VIEW
         ========================================================= */}
      {(typographySubView === 'arabic' || searchFilterQuery) && (
        <div className="space-y-4">
          <AccordionSection
            id="arabic-font-family"
            title="Arabic Font, Scale & Karaoke Colors"
            subtitle="Quranic typeface, look presets, highlight modes, and verse markers"
            keywords="arabic font family quran size line spacing karaoke active color glow neon tint dim underline scale shadow scrim medallion ayah marker waqf preset"
            icon={Type}
            searchQuery={searchFilterQuery}
            defaultOpen={true}
          >
            {/* Scoped Typography & Highlight Presets */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs text-gray-400">Quick Look Presets</label>
                <div className="flex items-center bg-gray-900 p-0.5 rounded-md border border-gray-800 text-[9px]">
                  <button
                    type="button"
                    onClick={() => setTypoPresetFull(false)}
                    className={`px-1.5 py-0.5 rounded font-semibold transition ${
                      !typoPresetFull
                        ? 'bg-amber-500 text-black'
                        : 'text-gray-400 hover:text-white'
                    }`}
                  >
                    Colors & Highlight
                  </button>
                  <button
                    type="button"
                    onClick={() => setTypoPresetFull(true)}
                    className={`px-1.5 py-0.5 rounded font-semibold transition ${
                      typoPresetFull
                        ? 'bg-amber-500 text-black'
                        : 'text-gray-400 hover:text-white'
                    }`}
                  >
                    Full Text Look
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {TYPOGRAPHY_LOOK_PRESETS.map((preset) => {
                  const currentHighlight =
                    config.arabicHighlightStyle || (config.arabicActiveGlow === false ? 'tint' : 'glow');
                  const isActive =
                    preset.config.arabicHighlightStyle === currentHighlight &&
                    preset.config.arabicActiveColor?.toLowerCase() ===
                      (config.arabicActiveColor || '#FBBF24').toLowerCase() &&
                    (!typoPresetFull ||
                      (preset.config.ayahEndMarkerStyle || 'ornate') ===
                        (config.ayahEndMarkerStyle || 'ornate'));
                  const handleApplyTypoPreset = () => {
                    if (typoPresetFull) {
                      updateConfig(preset.config);
                      return;
                    }
                    const colorHighlightPatch: Partial<typeof config> = {};
                    const safeKeys = [
                      'arabicTextColor',
                      'arabicActiveColor',
                      'arabicActiveGlow',
                      'arabicHighlightStyle',
                      'arabicActiveScale',
                      'arabicHighlightTransitionMs',
                    ] as const;
                    for (const key of safeKeys) {
                      if (preset.config[key] !== undefined) {
                        (colorHighlightPatch as Record<string, unknown>)[key] = preset.config[key];
                      }
                    }
                    updateConfig(colorHighlightPatch);
                  };
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={handleApplyTypoPreset}
                      title={
                        typoPresetFull
                          ? preset.description
                          : `${preset.description} (Colors & highlight only — keeps markers, plate, frame & shadow)`
                      }
                      className={`flex items-center gap-2 px-2.5 py-2 rounded-xl border text-left transition ${
                        isActive
                          ? 'bg-amber-500/15 border-amber-500/60 text-amber-200'
                          : 'bg-gray-950/90 border-gray-800 text-gray-300 hover:border-gray-700 hover:text-white'
                      }`}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/25"
                        style={{ backgroundColor: preset.accentColor }}
                      />
                      <span className="text-[11px] font-semibold truncate">{preset.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Font Family Selection */}
            <div className="space-y-1.5">
              <label className="text-xs text-gray-400">Quran Font Family</label>
              <select
                value={config.selectedQuranFont}
                onChange={(e) => updateConfig({ selectedQuranFont: e.target.value })}
                className="w-full bg-gray-950 border border-gray-800 rounded-xl px-3 py-2 text-white text-xs focus:ring-1 focus:ring-amber-500 focus:outline-none cursor-pointer"
              >
                {FONT_OPTIONS.map((font) => (
                  <option key={font.id} value={font.id} className="bg-gray-900 text-white">
                    {font.name}
                  </option>
                ))}
              </select>
            </div>

            {isProMode && (
              <>
                {/* Auto-Fit Font Size Toggle */}
                <div className="flex items-center justify-between p-3 rounded-xl bg-gray-950/80 border border-gray-800/80">
                  <div className="space-y-0.5 pr-2">
                    <span className="text-xs text-gray-200 font-semibold flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                      Auto-Fit Font Size by Ayah Length
                    </span>
                    <p className="text-[11px] text-gray-400 leading-relaxed">
                      Dynamically scales Arabic and subtitle text so long verses fit the viewport automatically
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={config.autoAdjustFontSizeByLength !== false}
                    onChange={(e) => updateConfig({ autoAdjustFontSizeByLength: e.target.checked })}
                    className="w-4 h-4 accent-amber-500 rounded cursor-pointer flex-shrink-0"
                  />
                </div>
              </>
            )}

            {/* Global Text Scale & Mobile Optimization */}
            <div className="p-3.5 rounded-xl bg-gray-950/80 border border-gray-800 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs text-gray-200 font-semibold flex items-center gap-1.5">
                  <Smartphone className="w-3.5 h-3.5 text-amber-400" />
                  Mobile Readability Text Scale
                </span>
                <span className="text-amber-400 font-mono text-xs font-bold">
                  {(config.textScaleMultiplier ?? 1.0).toFixed(2)}x
                </span>
              </div>

              {/* Quick Preset Buttons */}
              <div className="grid grid-cols-4 gap-1.5">
                {[
                  { label: '1.0x', val: 1.0 },
                  { label: '1.25x', val: 1.25 },
                  { label: '1.50x ⭐', val: 1.5 },
                  { label: '1.75x', val: 1.75 },
                ].map((p) => {
                  const active = Math.abs((config.textScaleMultiplier ?? 1.0) - p.val) < 0.03;
                  return (
                    <button
                      key={p.val}
                      type="button"
                      onClick={() => updateConfig({ textScaleMultiplier: p.val })}
                      className={`px-2 py-1.5 rounded-lg text-[10px] font-medium transition-all ${
                        active
                          ? 'bg-amber-500 text-gray-950 font-bold shadow-md shadow-amber-500/20'
                          : 'bg-gray-900 hover:bg-gray-800 text-gray-300 border border-gray-800'
                      }`}
                    >
                      {p.label}
                    </button>
                  );
                })}
              </div>

              <input
                type="range"
                min={0.8}
                max={2.0}
                step={0.05}
                value={config.textScaleMultiplier ?? 1.0}
                onChange={(e) => updateConfig({ textScaleMultiplier: Number(e.target.value) })}
                className="w-full accent-amber-500 cursor-pointer h-1.5 bg-gray-800 rounded-lg"
              />
            </div>

            {isProMode && (
              /* Arabic Font Size & Line Height */
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-gray-400">Default Size</span>
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        min={10}
                        max={100}
                        value={config.arabicFontSize}
                        onChange={(e) =>
                          updateConfig({
                            arabicFontSize: Math.max(10, Math.min(100, Number(e.target.value) || 10)),
                          })
                        }
                        className="w-12 bg-gray-950 border border-gray-700 rounded px-1 py-0.5 text-amber-400 font-mono text-xs text-right"
                      />
                      <span className="text-gray-500 text-[10px]">px</span>
                    </div>
                  </div>
                  <input
                    type="range"
                    min={10}
                    max={100}
                    value={config.arabicFontSize}
                    onChange={(e) => updateConfig({ arabicFontSize: Number(e.target.value) })}
                    className="w-full accent-amber-500 cursor-pointer h-1.5 bg-gray-800 rounded-lg"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-gray-400">Line Spacing</span>
                    <span className="text-amber-400 font-mono text-xs">{config.arabicLineHeight}</span>
                  </div>
                  <input
                    type="range"
                    min={1.8}
                    max={3.2}
                    step={0.1}
                    value={config.arabicLineHeight}
                    onChange={(e) => updateConfig({ arabicLineHeight: Number(e.target.value) })}
                    className="w-full accent-amber-500 cursor-pointer h-1.5 bg-gray-800 rounded-lg"
                  />
                </div>
              </div>
            )}

            {/* Colors & Karaoke Glow */}
            <div className="pt-2 border-t border-gray-800/60 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs text-gray-400 block">Resting Word Color</label>
                  <div className="flex items-center gap-2 p-2 rounded-xl bg-gray-950/80 border border-gray-800">
                    <input
                      type="color"
                      value={config.arabicTextColor || '#FFFFFF'}
                      onChange={(e) => updateConfig({ arabicTextColor: e.target.value })}
                      className="w-7 h-7 rounded border border-gray-700 bg-transparent cursor-pointer"
                    />
                    <span className="text-[11px] font-mono text-gray-300 uppercase">
                      {config.arabicTextColor || '#FFFFFF'}
                    </span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs text-gray-400 block">Karaoke Active Color</label>
                  <div className="flex items-center gap-2 p-2 rounded-xl bg-gray-950/80 border border-gray-800">
                    <input
                      type="color"
                      value={config.arabicActiveColor || '#FBBF24'}
                      onChange={(e) => updateConfig({ arabicActiveColor: e.target.value })}
                      className="w-7 h-7 rounded border border-gray-700 bg-transparent cursor-pointer"
                    />
                    <span className="text-[11px] font-mono text-amber-400 uppercase">
                      {config.arabicActiveColor || '#FBBF24'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Word Highlight Mode */}
              <div className="space-y-1.5">
                <label className="text-xs text-gray-400 block">Word Highlight Style</label>
                <div className="grid grid-cols-4 gap-1.5">
                  {(
                    [
                      { id: 'glow', label: 'Glow' },
                      { id: 'tint', label: 'Soft Tint' },
                      { id: 'focus-dim', label: 'Focus Dim' },
                      { id: 'underline', label: 'Underline' },
                      { id: 'gold-leaf', label: 'Gold Leaf' },
                      { id: 'spotlight-pill', label: 'Pill Halo' },
                      { id: 'warm-halo', label: 'Warm Halo' },
                      { id: 'double-shimmer', label: '2x Shimmer' },
                    ] as Array<{ id: ArabicHighlightStyle; label: string }>
                  ).map((item) => {
                    const currentStyle =
                      config.arabicHighlightStyle ||
                      (config.arabicActiveGlow === false ? 'tint' : 'glow');
                    const isSelected = currentStyle === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() =>
                          updateConfig({
                            arabicHighlightStyle: item.id,
                            arabicActiveGlow: item.id === 'glow',
                          })
                        }
                        className={`py-1.5 px-1 rounded-xl border text-[10px] font-semibold transition truncate ${
                          isSelected
                            ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                            : 'bg-gray-950 border-gray-800 text-gray-400 hover:text-white'
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Arabic Sentence Surface Effect */}
              <div className="space-y-1.5">
                <label className="text-xs text-gray-400 block">Arabic Sentence Effect</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {ARABIC_SURFACE_EFFECT_OPTIONS.map((item) => {
                    const isSelected = (config.arabicSurfaceEffect || 'none') === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() =>
                          updateConfig({ arabicSurfaceEffect: item.id as ArabicSurfaceEffect })
                        }
                        title={item.description}
                        className={`py-1.5 px-1.5 rounded-xl border text-[10px] font-semibold transition truncate ${
                          isSelected
                            ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                            : 'bg-gray-950 border-gray-800 text-gray-400 hover:text-white'
                        }`}
                      >
                        {item.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Arabic Backdrop Plate Style */}
              <div className="space-y-1.5">
                <label className="text-xs text-gray-400 block">Arabic Backdrop Frame / Plate</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {ARABIC_PLATE_STYLE_OPTIONS.map((item) => {
                    const isSelected = (config.arabicPlateStyle || 'none') === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() =>
                          updateConfig({ arabicPlateStyle: item.id as ArabicPlateStyle })
                        }
                        title={item.description}
                        className={`py-1.5 px-1.5 rounded-xl border text-[10px] font-semibold transition truncate ${
                          isSelected
                            ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                            : 'bg-gray-950 border-gray-800 text-gray-400 hover:text-white'
                        }`}
                      >
                        {item.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 3-State Recited Word Flow & Mushaf Framing */}
              <label className="flex items-center justify-between p-2.5 rounded-xl bg-gray-950/80 border border-gray-800/80 cursor-pointer">
                <div>
                  <span className="text-xs text-gray-200 font-medium block">
                    3-State Word Flow (Upcoming → Active → Recited)
                  </span>
                  <span className="text-[10px] text-gray-500">
                    Gently dims upcoming words while settling already-recited text
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={Boolean(config.enableRecitedWordTrail)}
                  onChange={(e) => updateConfig({ enableRecitedWordTrail: e.target.checked })}
                  className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
                />
              </label>

              <div className="space-y-1.5">
                <label className="text-xs text-gray-400 block">Mushaf Framing & Divider</label>
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      { id: 'none', label: 'Clean (None)' },
                      { id: 'hairline-divider', label: 'Gold Divider' },
                      { id: 'corner-arabesque', label: 'Corner Arabesque' },
                      { id: 'illuminated-arch', label: 'Sacred Arch Border' },
                    ] as Array<{ id: MushafFrameStyle; label: string }>
                  ).map((item) => {
                    const isSelected = (config.mushafFrameStyle || 'none') === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => updateConfig({ mushafFrameStyle: item.id })}
                        className={`py-1.5 px-2 rounded-xl border text-[11px] font-semibold transition ${
                          isSelected
                            ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                            : 'bg-gray-950 border-gray-800 text-gray-400 hover:text-white'
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Verse End Marker Style */}
              <div className="space-y-1.5">
                <label className="text-xs text-gray-400 block">Verse End Number Style</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: 'ornate', label: 'Ornate (۝١)' },
                      { id: 'plain', label: 'Plain Digit (١)' },
                      { id: 'hidden', label: 'Hidden Clean' },
                    ] as Array<{ id: AyahEndMarkerStyle; label: string }>
                  ).map((item) => {
                    const isSelected = (config.ayahEndMarkerStyle || 'ornate') === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => updateConfig({ ayahEndMarkerStyle: item.id })}
                        className={`py-1.5 px-2 rounded-xl border text-[11px] font-semibold transition ${
                          isSelected
                            ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                            : 'bg-gray-950 border-gray-800 text-gray-400 hover:text-white'
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Shadow Depth & Optional Active Scale */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs text-gray-400 block">Edge Shadow Depth</label>
                  <div className="grid grid-cols-3 gap-1">
                    {(
                      [
                        { id: 'soft', label: 'Soft' },
                        { id: 'crisp', label: 'Crisp' },
                        { id: 'deep', label: 'Deep' },
                      ] as Array<{ id: ArabicShadowStrength; label: string }>
                    ).map((s) => {
                      const active = (config.arabicShadowStrength || 'crisp') === s.id;
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => updateConfig({ arabicShadowStrength: s.id })}
                          className={`py-1.5 rounded-lg border text-[10px] font-semibold transition ${
                            active
                              ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                              : 'bg-gray-950 border-gray-800 text-gray-400 hover:text-white'
                          }`}
                        >
                          {s.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-gray-400">Active Scale</span>
                    <span className="text-amber-400 font-mono text-[11px]">
                      {(config.arabicActiveScale ?? 1.05) <= 1.002
                        ? 'None'
                        : `${(config.arabicActiveScale ?? 1.05).toFixed(2)}x`}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={1.0}
                    max={1.12}
                    step={0.01}
                    value={config.arabicActiveScale ?? 1.05}
                    onChange={(e) => updateConfig({ arabicActiveScale: Number(e.target.value) })}
                    className="w-full accent-amber-500 cursor-pointer h-1.5 bg-gray-800 rounded-lg"
                  />
                </div>
              </div>

              {isProMode && (
                <div className="p-3 rounded-xl bg-gray-950/70 border border-gray-800/80 space-y-2.5">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-gray-400">Highlight Fade</span>
                        <span className="text-amber-400 font-mono">{config.arabicHighlightTransitionMs ?? 110}ms</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={280}
                        step={10}
                        value={config.arabicHighlightTransitionMs ?? 110}
                        onChange={(e) =>
                          updateConfig({ arabicHighlightTransitionMs: Number(e.target.value) })
                        }
                        className="w-full accent-amber-500 cursor-pointer h-1.5 bg-gray-800 rounded-lg"
                      />
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-gray-400">Pause Gap Bridge</span>
                        <span className="text-amber-400 font-mono">{config.arabicPauseBridgeMs ?? 650}ms</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={1200}
                        step={50}
                        value={config.arabicPauseBridgeMs ?? 650}
                        onChange={(e) =>
                          updateConfig({ arabicPauseBridgeMs: Number(e.target.value) })
                        }
                        className="w-full accent-amber-500 cursor-pointer h-1.5 bg-gray-800 rounded-lg"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-gray-400">Script Readability Scrim (Behind Text)</span>
                      <span className="text-amber-400 font-mono">
                        {Math.round((config.arabicTextScrim ?? 0) * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={0.55}
                      step={0.05}
                      value={config.arabicTextScrim ?? 0}
                      onChange={(e) => updateConfig({ arabicTextScrim: Number(e.target.value) })}
                      className="w-full accent-amber-500 cursor-pointer h-1.5 bg-gray-800 rounded-lg"
                    />
                  </div>
                </div>
              )}
            </div>
          </AccordionSection>

          {/* Screen Layout, Alignment & Top Surah Header */}
          <AccordionSection
            id="arabic-styling-animations"
            title="Screen Position, Width & Surah Badge"
            subtitle="Horizontal/vertical alignment, content boundaries, and top header"
            keywords="alignment horizontal vertical top middle bottom split nudge offset width compact wide surah badge header language"
            icon={Layout}
            searchQuery={searchFilterQuery}
            defaultOpen={true}
          >
            {/* Horizontal Alignment */}
            <div className="space-y-1.5">
              <label className="text-xs text-gray-400">Horizontal Alignment (All Layers)</label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'left' as const, label: 'Left', icon: AlignLeft },
                  { id: 'center' as const, label: 'Center', icon: AlignCenter },
                  { id: 'right' as const, label: 'Right', icon: AlignRight },
                ].map((item) => {
                  const Icon = item.icon;
                  const isSelected = (config.textAlignment || 'center') === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => updateConfig({ textAlignment: item.id })}
                      className={`flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold border transition ${
                        isSelected
                          ? 'bg-amber-500/20 text-amber-300 border-amber-500/50'
                          : 'bg-gray-950 text-gray-400 border-gray-800 hover:text-white hover:bg-gray-900'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Vertical Alignment (Screen Position) */}
            <div className="space-y-2 pt-2 border-t border-gray-800/60">
              <div className="flex items-center justify-between">
                <span className="text-xs text-gray-400">Vertical Alignment (Screen Position)</span>
                <span className="text-[10px] text-amber-400 font-mono capitalize">
                  {config.verticalAlignment || 'middle'}
                </span>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {[
                  { id: 'middle' as const, label: 'Middle', desc: 'Center' },
                  { id: 'bottom' as const, label: 'Bottom', desc: 'Lower' },
                  { id: 'top' as const, label: 'Top', desc: 'Upper' },
                  { id: 'split' as const, label: 'Split', desc: 'Mid/Bot' },
                ].map((item) => {
                  const isSelected = (config.verticalAlignment || 'middle') === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => updateConfig({ verticalAlignment: item.id })}
                      className={`py-1.5 px-1 rounded-xl border text-xs font-medium transition flex flex-col items-center justify-center ${
                        isSelected
                          ? 'bg-amber-500/20 border-amber-500 text-amber-300 shadow-sm'
                          : 'bg-gray-950 border-gray-800 text-gray-400 hover:text-white hover:bg-gray-900'
                      }`}
                    >
                      <span className="font-semibold">{item.label}</span>
                      <span className="text-[9px] text-gray-500">{item.desc}</span>
                    </button>
                  );
                })}
              </div>

              {(() => {
                const isShorts = config.aspectRatio === '9:16';
                const maxOffset = isShorts ? 650 : 350;
                const currentOffset = config.verticalCustomOffset || 0;
                const clampOffset = (val: number) => Math.max(-maxOffset, Math.min(maxOffset, val));
                return (
                  <div className="space-y-2.5 pt-2">
                    {/* Vertical Fine-Tune Offset (Always Visible — Wide Range for Shorts & Desktop) */}
                    <div className="p-2.5 rounded-xl bg-gray-950/80 border border-gray-800 space-y-2">
                      <div className="flex items-center justify-between text-xs gap-2">
                        <span className="text-gray-200 font-medium text-[11px]">
                          Move Text Up / Down (Vertical Offset)
                        </span>
                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            min={-maxOffset}
                            max={maxOffset}
                            step={4}
                            value={currentOffset}
                            onChange={(e) =>
                              updateConfig({ verticalCustomOffset: clampOffset(Number(e.target.value) || 0) })
                            }
                            className="w-16 bg-gray-900 border border-gray-700 rounded px-1.5 py-0.5 text-amber-300 font-mono text-[11px] text-right"
                          />
                          <span className="text-[10px] text-gray-500 font-mono">px</span>
                          {currentOffset !== 0 && (
                            <button
                              type="button"
                              onClick={() => updateConfig({ verticalCustomOffset: 0 })}
                              className="p-0.5 hover:text-amber-400 text-gray-500 transition"
                              title="Reset vertical offset to 0"
                            >
                              <RotateCcw className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>

                      <input
                        type="range"
                        min={-maxOffset}
                        max={maxOffset}
                        step={4}
                        value={clampOffset(currentOffset)}
                        onChange={(e) => updateConfig({ verticalCustomOffset: Number(e.target.value) })}
                        className="w-full accent-amber-500 cursor-pointer h-1.5 bg-gray-800 rounded-lg"
                      />

                      <div className="flex items-center justify-between gap-1.5 text-[10px]">
                        <button
                          type="button"
                          onClick={() => updateConfig({ verticalCustomOffset: clampOffset(currentOffset - 40) })}
                          className="flex-1 flex items-center justify-center gap-1 py-1 rounded-lg bg-gray-900 hover:bg-gray-800 border border-gray-800 text-gray-200 font-semibold transition"
                        >
                          <ArrowUp className="w-3 h-3 text-amber-400" />
                          <span>Move Up</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => updateConfig({ verticalCustomOffset: 0 })}
                          className="px-2.5 py-1 rounded-lg bg-gray-900 hover:bg-gray-800 border border-gray-800 text-gray-400 hover:text-white font-mono transition"
                        >
                          0px
                        </button>
                        <button
                          type="button"
                          onClick={() => updateConfig({ verticalCustomOffset: clampOffset(currentOffset + 40) })}
                          className="flex-1 flex items-center justify-center gap-1 py-1 rounded-lg bg-gray-900 hover:bg-gray-800 border border-gray-800 text-gray-200 font-semibold transition"
                        >
                          <ArrowDown className="w-3 h-3 text-amber-400" />
                          <span>Move Down</span>
                        </button>
                      </div>
                    </div>

                    {/* Dedicated 9:16 Shorts Safe-Zone Clearance & Quick Presets */}
                    {isShorts && (
                      <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <span className="text-[11px] font-bold text-amber-300 flex items-center gap-1">
                              <Smartphone className="w-3.5 h-3.5" />
                              <span>Shorts UI Safe Zone (9:16)</span>
                            </span>
                            <span className="text-[10px] text-gray-400 block">
                              Prevents text from overlapping YouTube Shorts title & Share icons
                            </span>
                          </div>
                          <input
                            type="checkbox"
                            checked={config.shortsSafePadding !== false}
                            onChange={(e) => updateConfig({ shortsSafePadding: e.target.checked })}
                            className="w-4 h-4 accent-amber-500 rounded cursor-pointer flex-shrink-0"
                            title="Reserve top & bottom safe margins for YouTube Shorts UI"
                          />
                        </div>

                        <div className="grid grid-cols-3 gap-1.5 text-[10px]">
                          {[
                            { label: 'Upper Safe', align: 'top' as const, offset: 0 },
                            { label: 'Center Safe', align: 'middle' as const, offset: -40 },
                            { label: 'Above Title', align: 'bottom' as const, offset: 0 },
                          ].map((preset) => {
                            const active =
                              (config.verticalAlignment || 'middle') === preset.align &&
                              Math.abs(currentOffset - preset.offset) <= 8;
                            return (
                              <button
                                key={preset.label}
                                type="button"
                                onClick={() =>
                                  updateConfig({
                                    verticalAlignment: preset.align,
                                    verticalCustomOffset: preset.offset,
                                    shortsSafePadding: true,
                                  })
                                }
                                className={`py-1.5 px-1.5 rounded-lg border font-semibold transition ${
                                  active
                                    ? 'bg-amber-500 text-black border-amber-400'
                                    : 'bg-gray-950 border-gray-800 text-gray-200 hover:border-amber-500/50'
                                }`}
                              >
                                {preset.label}
                              </button>
                            );
                          })}
                        </div>

                        <button
                          type="button"
                          onClick={toggleSafeZoneOverlay}
                          className={`w-full flex items-center justify-center gap-1.5 py-1.5 rounded-lg border text-[10px] font-semibold transition ${
                            isSafeZoneOverlayEnabled
                              ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                              : 'bg-gray-950 border-gray-800 text-gray-300 hover:text-white'
                          }`}
                        >
                          <ShieldCheck className="w-3.5 h-3.5" />
                          <span>
                            {isSafeZoneOverlayEnabled
                              ? 'Hide Shorts Safe Zone Guide on Canvas'
                              : 'Preview Shorts Safe Zone Guide on Canvas'}
                          </span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>

            {/* Content & Subtitle Width */}
            <div className="space-y-2 pt-2 border-t border-gray-800/60">
              <div className="flex items-center justify-between">
                <span className="text-xs text-gray-400">Content & Subtitle Width</span>
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-mono text-amber-400">
                    {config.contentWidthPercent ?? 75}%
                  </span>
                  {config.contentWidthPercent !== undefined && config.contentWidthPercent !== 75 && (
                    <button
                      type="button"
                      onClick={() => updateConfig({ contentWidthPercent: 75 })}
                      className="p-0.5 hover:text-amber-400 text-gray-500 transition"
                      title="Reset width to default (75%)"
                    >
                      <RotateCcw className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {[
                  { val: 65, label: 'Compact', sub: '65%' },
                  { val: 75, label: 'Standard', sub: '75%' },
                  { val: 85, label: 'Wide', sub: '85%' },
                  { val: 95, label: 'Ultra Wide', sub: '95%' },
                ].map((item) => {
                  const isSelected = (config.contentWidthPercent ?? 75) === item.val;
                  return (
                    <button
                      key={item.val}
                      type="button"
                      onClick={() => updateConfig({ contentWidthPercent: item.val })}
                      className={`py-1.5 px-1 rounded-lg border text-[11px] font-medium transition flex flex-col items-center justify-center ${
                        isSelected
                          ? 'bg-amber-500/20 border-amber-500 text-amber-300 shadow-sm'
                          : 'bg-gray-950 border-gray-800 text-gray-400 hover:text-white'
                      }`}
                    >
                      <span>{item.label}</span>
                      <span className="text-[9px] text-gray-500">{item.sub}</span>
                    </button>
                  );
                })}
              </div>
              {isProMode && (
                <input
                  type="range"
                  min={50}
                  max={98}
                  step={1}
                  value={config.contentWidthPercent ?? 75}
                  onChange={(e) => updateConfig({ contentWidthPercent: Number(e.target.value) })}
                  className="w-full accent-amber-500 cursor-pointer h-1.5 bg-gray-800 rounded-lg"
                />
              )}
            </div>

            {/* Top Surah Header Badge Toggle & Language */}
            <div className="space-y-2.5 pt-2 border-t border-gray-800/60">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs text-gray-200 font-medium block">
                    Show Surah Title Badge at Top
                  </span>
                  <span className="text-[10px] text-gray-500">
                    Floating calligraphic Surah & Ayah pill at top center
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={config.showSurahHeader !== false}
                  onChange={(e) => updateConfig({ showSurahHeader: e.target.checked })}
                  className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
                />
              </div>

              {isProMode && config.showSurahHeader !== false && (
                <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-gray-950/80 border border-gray-800">
                  <div className="space-y-0.5 min-w-0">
                    <span className="text-xs text-gray-300 block">Top Badge Language</span>
                    <span className="text-[10px] text-gray-500 font-mono block truncate">
                      {config.headerLanguage && config.headerLanguage !== 'auto'
                        ? `Pinned: ${LOCALIZATION_META_MAP[config.headerLanguage]?.name || config.headerLanguage}`
                        : `Auto (${primaryLangLabel})`}
                    </span>
                  </div>
                  <select
                    value={config.headerLanguage || 'auto'}
                    onChange={(e) => {
                      updateConfig({ headerLanguage: e.target.value });
                      refreshAyahSequence();
                    }}
                    className="bg-gray-900 border border-gray-800 rounded-lg px-2.5 py-1.5 text-xs text-white cursor-pointer max-w-[180px]"
                  >
                    <option value="auto">Auto (Follows Subtitle — {primaryLangLabel})</option>
                    {SUPPORTED_LOCALIZATION_LANGUAGES.map((lang) => (
                      <option key={lang.code} value={lang.code}>
                        {lang.nativeName} ({lang.name})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          </AccordionSection>

          {/* Verse Motion & Entrance/Exit Animations */}
          <AccordionSection
            id="arabic-motion"
            title="Verse Motion & Transitions"
            subtitle="Entrance/exit animation, duration, and subtitle stagger"
            keywords="entrance exit animation float blur fade scale duration stagger subtitles"
            icon={Film}
            searchQuery={searchFilterQuery}
            defaultOpen={false}
          >
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs text-gray-400">Entrance Animation (In)</label>
                <select
                  value={config.animationIn || 'float-up'}
                  onChange={(e) => updateConfig({ animationIn: e.target.value as TextAnimationIn })}
                  className="w-full bg-gray-950 border border-gray-800 rounded-xl px-2.5 py-2 text-white text-xs focus:ring-1 focus:ring-amber-500 focus:outline-none cursor-pointer"
                >
                  {TEXT_ANIMATION_IN_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id} className="bg-gray-900 text-white">
                      {opt.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs text-gray-400">Exit Animation (Out)</label>
                <select
                  value={config.animationOut || 'fade'}
                  onChange={(e) => updateConfig({ animationOut: e.target.value as TextAnimationOut })}
                  className="w-full bg-gray-950 border border-gray-800 rounded-xl px-2.5 py-2 text-white text-xs focus:ring-1 focus:ring-amber-500 focus:outline-none cursor-pointer"
                >
                  {TEXT_ANIMATION_OUT_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id} className="bg-gray-900 text-white">
                      {opt.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {isProMode && (
              <>
                {/* Transition Duration Slider */}
                <div className="space-y-1.5 pt-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-gray-400">Transition Duration</span>
                    <span className="font-mono text-amber-300 font-semibold">
                      {config.animationDurationFrames || 18} frames (~
                      {((config.animationDurationFrames || 18) / (config.fps || 30)).toFixed(2)}s)
                    </span>
                  </div>
                  <input
                    type="range"
                    min={6}
                    max={36}
                    step={2}
                    value={config.animationDurationFrames || 18}
                    onChange={(e) => updateConfig({ animationDurationFrames: Number(e.target.value) })}
                    className="w-full accent-amber-500 cursor-pointer h-1.5 bg-gray-800 rounded-lg"
                  />
                </div>

                {/* Stagger Subtitles */}
                <div className="flex items-center justify-between p-2.5 rounded-xl bg-gray-950/80 border border-gray-800/80">
                  <div>
                    <div className="text-xs text-gray-200 font-medium">Stagger Subtitles</div>
                    <div className="text-[10px] text-gray-500">
                      Translations glide in shortly after Arabic script
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={config.staggerSubtitles !== false}
                    onChange={(e) => updateConfig({ staggerSubtitles: e.target.checked })}
                    className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
                  />
                </div>
              </>
            )}
          </AccordionSection>

          {/* Smart Ayah Chunking / Waqf Section (Pro Mode or Search) */}
          {(isProMode || searchFilterQuery.trim().length >= 2) && (
            <AccordionSection
              id="arabic-chunking"
              title="Smart Ayah Chunking (Waqf Phrases)"
              subtitle="Paginates long verses into natural pause phrases"
              keywords="waqf chunking paginate split phrases max words chunk transition"
              icon={Scissors}
              searchQuery={searchFilterQuery}
              badge={
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    config.enableAyahChunking === true
                      ? 'bg-amber-500/20 text-amber-300'
                      : 'bg-gray-800 text-gray-400'
                  }`}
                >
                  {config.enableAyahChunking === true ? 'ON' : 'OFF'}
                </span>
              }
              defaultOpen={false}
            >
            <div className="flex items-center justify-between p-3 rounded-xl bg-gray-950/80 border border-gray-800/80">
              <span className="text-xs text-white font-medium">Enable Natural Waqf Chunking</span>
              <input
                type="checkbox"
                checked={config.enableAyahChunking === true}
                onChange={(e) => updateConfig({ enableAyahChunking: e.target.checked })}
                className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
              />
            </div>

            {config.enableAyahChunking === true && (
              <div className="space-y-3 pt-1">
                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-400">Max Words Per Chunk</span>
                    <span className="text-amber-400 font-mono">
                      {config.maxWordsPerChunk ?? 10} words
                    </span>
                  </div>
                  <input
                    type="range"
                    min={6}
                    max={24}
                    value={config.maxWordsPerChunk ?? 10}
                    onChange={(e) => updateConfig({ maxWordsPerChunk: Number(e.target.value) })}
                    className="w-full accent-amber-500 cursor-pointer h-1.5 bg-gray-800 rounded-lg"
                  />
                </div>

                <div className="flex items-center justify-between p-2.5 rounded-xl bg-gray-950/80 border border-gray-800/80">
                  <div>
                    <span className="text-xs text-gray-200 font-medium block">
                      Sync Translations With Chunks
                    </span>
                    <span className="text-[10px] text-gray-500">
                      Hold complete sentences or split long translations safely
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={config.splitTranslationsWithChunks !== false}
                    onChange={(e) => updateConfig({ splitTranslationsWithChunks: e.target.checked })}
                    className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
                  />
                </div>

                {config.splitTranslationsWithChunks !== false && (
                  <div className="space-y-1.5">
                    <label className="text-xs text-gray-400">Translation Sync Mode</label>
                    <select
                      value={config.translationChunkMode || 'sentence-hold'}
                      onChange={(e) =>
                        updateConfig({
                          translationChunkMode: e.target.value as 'sentence-hold' | 'weighted-clause',
                        })
                      }
                      className="w-full bg-gray-950 border border-gray-800 rounded-xl px-3 py-2 text-white text-xs focus:ring-1 focus:ring-amber-500 focus:outline-none cursor-pointer"
                    >
                      <option value="sentence-hold">Sentence Hold (Recommended)</option>
                      <option value="weighted-clause">Weighted Clause Split</option>
                    </select>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label className="text-xs text-gray-400">Phrase Switch Transition</label>
                  <select
                    value={config.chunkTransition || 'fade'}
                    onChange={(e) => updateConfig({ chunkTransition: e.target.value as any })}
                    className="w-full bg-gray-950 border border-gray-800 rounded-xl px-3 py-2 text-white text-xs focus:ring-1 focus:ring-amber-500 focus:outline-none cursor-pointer"
                  >
                    <option value="fade">Smooth Crossfade</option>
                    <option value="float-up">Soft Float Up</option>
                    <option value="none">Instant Switch</option>
                  </select>
                </div>
              </div>
            )}
            </AccordionSection>
          )}

          <ProFeatureNotice label="Font px/line-height, Waqf chunking & fine offsets are in Pro Mode" />
        </div>
      )}

      {/* =========================================================
          2. TRANSLATIONS & SUBTITLE BOX SUB-VIEW
         ========================================================= */}
      {(typographySubView === 'translations' || searchFilterQuery) && (
        <div className="space-y-4">
          <AccordionSection
            id="translations-config"
            title="Primary & Secondary Translations"
            subtitle="Enable/disable languages, font sizes, colors & display order"
            keywords="translation subtitle bengali english urdu language translator font size color stacking order"
            icon={Languages}
            searchQuery={searchFilterQuery}
            defaultOpen={true}
          >
            {/* Primary Translation */}
            <div className="space-y-3 p-3 rounded-xl bg-gray-950/70 border border-gray-800">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-amber-300">
                  Primary Subtitle ({primaryLangLabel})
                </span>
                <label className="flex items-center gap-2 cursor-pointer text-[11px] text-gray-400">
                  <span>{config.showPrimaryTranslation ? 'Shown' : 'Hidden'}</span>
                  <input
                    type="checkbox"
                    checked={config.showPrimaryTranslation}
                    onChange={(e) => {
                      updateConfig({ showPrimaryTranslation: e.target.checked });
                      refreshAyahSequence();
                    }}
                    className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
                  />
                </label>
              </div>

              {config.showPrimaryTranslation && (
                <div className="space-y-3 pt-1">
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={config.primaryTranslationLang || 'Bengali'}
                      onChange={(e) => handlePrimaryLangChange(e.target.value)}
                      className="bg-gray-900 border border-gray-800 rounded-lg px-2.5 py-2 text-white text-xs focus:ring-1 focus:ring-amber-500 focus:outline-none cursor-pointer"
                    >
                      {availableLanguages.map((l) => (
                        <option key={l} value={l}>
                          {l}
                        </option>
                      ))}
                    </select>

                    <select
                      value={config.primaryTranslationFile || ''}
                      onChange={(e) => {
                        updateConfig({ primaryTranslationFile: e.target.value });
                        refreshAyahSequence();
                      }}
                      className="bg-gray-900 border border-gray-800 rounded-lg px-2.5 py-2 text-white text-xs focus:ring-1 focus:ring-amber-500 focus:outline-none cursor-pointer truncate"
                    >
                      {translatorsPrimary.map((t) => (
                        <option key={t} value={t}>
                          {t.replace(/\.json\.txt$/, '').replace(/_/g, ' ')}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Localization Status Indicator */}
                  {(() => {
                    const isLocalized = isLocalizationSupported(config.primaryTranslationLang);
                    const code = resolveLocalizationCode(config.primaryTranslationLang);
                    const meta = code ? LOCALIZATION_META_MAP[code] : null;
                    return (
                      <div className="flex items-center gap-2 p-2 rounded-lg bg-gray-900/60 border border-gray-800 text-[11px]">
                        <span
                          className={`w-2 h-2 rounded-full shrink-0 ${
                            isLocalized && meta ? 'bg-emerald-400' : 'bg-gray-500'
                          }`}
                        />
                        <span className="text-gray-300">
                          {isLocalized && meta ? (
                            <>
                              Top badge localized to{' '}
                              <span className="text-amber-300 font-semibold">
                                {meta.nativeName} ({meta.name})
                              </span>
                            </>
                          ) : (
                            'Top badge uses English default for this language'
                          )}
                        </span>
                      </div>
                    );
                  })()}

                  {/* Primary Font Size & Color (Pro Mode) */}
                  {isProMode && (
                    <div className="grid grid-cols-[1fr_auto] gap-3 items-end">
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-gray-400">Default Size</span>
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            min={10}
                            max={100}
                            value={config.primaryFontSize}
                            onChange={(e) =>
                              updateConfig({
                                primaryFontSize: Math.max(10, Math.min(100, Number(e.target.value) || 10)),
                              })
                            }
                            className="w-12 bg-gray-900 border border-gray-700 rounded px-1 py-0.5 text-amber-300 font-mono text-xs text-right"
                          />
                          <span className="text-gray-500 text-[10px]">px</span>
                        </div>
                      </div>
                      <input
                        type="range"
                        min={10}
                        max={100}
                        value={config.primaryFontSize}
                        onChange={(e) => updateConfig({ primaryFontSize: Number(e.target.value) })}
                        className="w-full accent-amber-500 cursor-pointer h-1.5 bg-gray-800 rounded-lg"
                      />
                    </div>

                    <div className="space-y-1">
                      <span className="text-[10px] text-gray-400 block">Color</span>
                      <input
                        type="color"
                        value={config.primaryTextColor || '#E5E7EB'}
                        onChange={(e) => updateConfig({ primaryTextColor: e.target.value })}
                        className="w-8 h-7 rounded border border-gray-700 bg-transparent cursor-pointer"
                        title="Primary translation text color"
                      />
                    </div>
                  </div>
                  )}
                </div>
              )}
            </div>

            {/* Secondary Translation */}
            <div className="space-y-3 p-3 rounded-xl bg-gray-950/70 border border-gray-800">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-sky-300">
                  Secondary Subtitle ({secondaryLangLabel})
                </span>
                <label className="flex items-center gap-2 cursor-pointer text-[11px] text-gray-400">
                  <span>{config.showSecondaryTranslation ? 'Shown' : 'Hidden'}</span>
                  <input
                    type="checkbox"
                    checked={config.showSecondaryTranslation}
                    onChange={(e) => {
                      updateConfig({ showSecondaryTranslation: e.target.checked });
                      refreshAyahSequence();
                    }}
                    className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
                  />
                </label>
              </div>

              {config.showSecondaryTranslation && (
                <div className="space-y-3 pt-1">
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={config.secondaryTranslationLang || 'English'}
                      onChange={(e) => handleSecondaryLangChange(e.target.value)}
                      className="bg-gray-900 border border-gray-800 rounded-lg px-2.5 py-2 text-white text-xs focus:ring-1 focus:ring-sky-500 focus:outline-none cursor-pointer"
                    >
                      {availableLanguages.map((l) => (
                        <option key={l} value={l}>
                          {l}
                        </option>
                      ))}
                    </select>

                    <select
                      value={config.secondaryTranslationFile || ''}
                      onChange={(e) => {
                        updateConfig({ secondaryTranslationFile: e.target.value });
                        refreshAyahSequence();
                      }}
                      className="bg-gray-900 border border-gray-800 rounded-lg px-2.5 py-2 text-white text-xs focus:ring-1 focus:ring-sky-500 focus:outline-none cursor-pointer truncate"
                    >
                      {translatorsSecondary.map((t) => (
                        <option key={t} value={t}>
                          {t.replace(/\.json\.txt$/, '').replace(/_/g, ' ')}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Secondary Font Size & Color (Pro Mode) */}
                  {isProMode && (
                    <div className="grid grid-cols-[1fr_auto] gap-3 items-end">
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-gray-400">Default Size</span>
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            min={10}
                            max={100}
                            value={config.secondaryFontSize}
                            onChange={(e) =>
                              updateConfig({
                                secondaryFontSize: Math.max(10, Math.min(100, Number(e.target.value) || 10)),
                              })
                            }
                            className="w-12 bg-gray-900 border border-gray-700 rounded px-1 py-0.5 text-sky-300 font-mono text-xs text-right"
                          />
                          <span className="text-gray-500 text-[10px]">px</span>
                        </div>
                      </div>
                      <input
                        type="range"
                        min={10}
                        max={100}
                        value={config.secondaryFontSize}
                        onChange={(e) => updateConfig({ secondaryFontSize: Number(e.target.value) })}
                        className="w-full accent-sky-500 cursor-pointer h-1.5 bg-gray-800 rounded-lg"
                      />
                    </div>

                    <div className="space-y-1">
                      <span className="text-[10px] text-gray-400 block">Color</span>
                      <input
                        type="color"
                        value={config.secondaryTextColor || '#9CA3AF'}
                        onChange={(e) => updateConfig({ secondaryTextColor: e.target.value })}
                        className="w-8 h-7 rounded border border-gray-700 bg-transparent cursor-pointer"
                        title="Secondary translation text color"
                      />
                    </div>
                  </div>
                  )}
                </div>
              )}
            </div>

            {/* Subtitle Order Stacking (Pro Mode) */}
            {isProMode && (
              <div className="space-y-2 pt-2 border-t border-gray-800/60">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-gray-300">Script Layout Stacking Order</span>
                  <button
                    type="button"
                    onClick={() => updateConfig({ scriptLayoutOrder: ['arabic', 'secondary', 'primary'] })}
                    className="text-[11px] text-gray-400 hover:text-amber-400 transition"
                  >
                    Reset Order
                  </button>
                </div>
                <div className="space-y-1.5">
                  {currentOrder.map((blockType, idx) => {
                    const meta = BLOCK_NAMES[blockType] || { label: blockType, desc: '' };
                    return (
                      <div
                        key={blockType}
                        className="flex items-center justify-between p-2.5 rounded-xl bg-gray-950/80 border border-gray-800/80 text-xs"
                      >
                        <div className="flex items-center gap-2">
                          <span className="w-5 h-5 rounded-full bg-gray-900 text-amber-400 text-[10px] flex items-center justify-center font-bold">
                            {idx + 1}
                          </span>
                          <div>
                            <div className="font-medium text-white">{meta.label}</div>
                            <div className="text-[10px] text-gray-400">{meta.desc}</div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => moveOrder(idx, 'up')}
                            disabled={idx === 0}
                            className="p-1 rounded hover:bg-gray-800 text-gray-400 hover:text-white disabled:opacity-20 transition"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveOrder(idx, 'down')}
                            disabled={idx === currentOrder.length - 1}
                            className="p-1 rounded hover:bg-gray-800 text-gray-400 hover:text-white disabled:opacity-20 transition"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </AccordionSection>

          <AccordionSection
            id="subtitle-box-styling"
            title="Subtitle Background Container Box"
            subtitle="Backdrop card framing and legibility box"
            keywords="subtitle box container backdrop blur card legibility"
            icon={Square}
            searchQuery={searchFilterQuery}
            badge={
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  config.showTranslationContainer !== false
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                    : 'bg-gray-800 text-gray-400'
                }`}
              >
                {config.showTranslationContainer !== false ? 'Enabled' : 'Disabled'}
              </span>
            }
            defaultOpen={true}
          >
            <div className="flex items-center justify-between p-3 rounded-xl bg-gray-950/80 border border-gray-800/80">
              <div className="space-y-0.5 pr-2">
                <span className="text-xs text-white font-semibold">Enable Subtitle Box Container</span>
                <p className="text-[11px] text-gray-400">
                  Renders a blurred dark card behind translations (uncheck to float text directly over video)
                </p>
              </div>
              <input
                type="checkbox"
                checked={config.showTranslationContainer !== false}
                onChange={(e) => updateConfig({ showTranslationContainer: e.target.checked })}
                className="w-4 h-4 accent-amber-500 rounded cursor-pointer flex-shrink-0"
              />
            </div>

            {/* Translation Line Effect */}
            <div className="space-y-1.5 pt-2 border-t border-gray-800/60">
              <label className="text-xs font-semibold text-gray-300 block">
                Translation Text Effect
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {SUBTITLE_TEXT_EFFECT_OPTIONS.map((item) => {
                  const isSelected = (config.subtitleTextEffect || 'clean') === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() =>
                        updateConfig({ subtitleTextEffect: item.id as SubtitleTextEffect })
                      }
                      title={item.description}
                      className={`py-1.5 px-2 rounded-xl border text-[11px] font-semibold transition ${
                        isSelected
                          ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                          : 'bg-gray-950 border-gray-800 text-gray-400 hover:text-white'
                      }`}
                    >
                      {item.name}
                    </button>
                  );
                })}
              </div>
            </div>
          </AccordionSection>

          <ProFeatureNotice label="Subtitle px sizes, colors & layer order are in Pro Mode" />
        </div>
      )}

      {/* =========================================================
          3. PER-AYAH OVERRIDES SUB-VIEW
         ========================================================= */}
      {(typographySubView === 'overrides' || searchFilterQuery) && (
        <div className="space-y-4">
          <AccordionSection
            id="ayah-typography-overrides"
            title="Individual Ayah Fine-Tuning"
            subtitle="Custom font sizes, vertical nudge, box width & animations per verse"
            keywords="per verse ayah override custom font size offset width animation"
            icon={SlidersHorizontal}
            searchQuery={searchFilterQuery}
            badge={
              <span className="text-[10px] bg-amber-500/20 text-amber-300 border border-amber-500/30 px-2 py-0.5 rounded-full font-bold">
                {customizedCount > 0 ? `${customizedCount} Custom` : `${ayahs.length} Verses`}
              </span>
            }
            defaultOpen={true}
          >
            {!isProMode && !searchFilterQuery.trim() ? (
              <div className="p-4 rounded-xl bg-gray-950/80 border border-gray-800 text-center space-y-3">
                <p className="text-xs text-gray-300 font-medium">
                  Per-verse font sizes, vertical nudges, and entrance/exit overrides are part of Pro Mode.
                </p>
                <p className="text-[11px] text-gray-500">
                  Tip: Clicking any verse block directly on the bottom Timeline also unlocks and jumps to that verse automatically.
                </p>
                <button
                  type="button"
                  onClick={() => setProMode(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs shadow-md shadow-amber-500/20 transition"
                >
                  <Sliders className="w-3.5 h-3.5" />
                  <span>Enable Pro Mode</span>
                </button>
              </div>
            ) : (
            <div className="space-y-3">
              {/* Filter & Expand Controls */}
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
                  <input
                    type="text"
                    value={ayahSearchQuery}
                    onChange={(e) => setAyahSearchQuery(e.target.value)}
                    placeholder="Filter verse (e.g. 5, 255, bismillah)..."
                    className="w-full bg-gray-950 border border-gray-800 rounded-lg pl-8 pr-2.5 py-1.5 text-[11px] text-gray-200 placeholder-gray-500 focus:outline-none focus:border-amber-500/50"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setShowCustomizedOnly(!showCustomizedOnly)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium border transition shrink-0 ${
                    showCustomizedOnly
                      ? 'bg-amber-500/20 border-amber-500/50 text-amber-300'
                      : 'bg-gray-950 border-gray-800 text-gray-400 hover:text-gray-200'
                  }`}
                >
                  Custom ({customizedCount})
                </button>
                <button
                  type="button"
                  onClick={() => setShowAyahList(!showAyahList)}
                  className="p-1.5 rounded-lg bg-gray-950 border border-gray-800 text-amber-400 hover:text-amber-300 transition shrink-0"
                  title={showAyahList ? 'Collapse list' : 'Expand list'}
                >
                  {showAyahList ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                </button>
              </div>

              {showAyahList && (
                <div className="space-y-2.5 max-h-[460px] overflow-y-auto pr-1 scrollbar-thin">
                  {filteredAyahs.length === 0 ? (
                    <div className="p-6 text-center text-xs text-gray-500 rounded-xl bg-gray-950/60 border border-gray-800">
                      {showCustomizedOnly
                        ? 'No verses have custom overrides yet.'
                        : 'No verses match your filter.'}
                    </div>
                  ) : (
                    filteredAyahs.map((ayah, index) => {
                      const isTaawwudh = !ayah.isInterstitial && ayah.ayah === -1;
                      const isBismillah = !ayah.isInterstitial && ayah.ayah === 0;
                      const overrideKey = `${ayah.surah}:${ayah.ayah}`;
                      const override = config.ayahFontOverrides?.[overrideKey];
                      const hasOverride = Boolean(
                        override &&
                          (override.arabicFontSize !== undefined ||
                            override.secondaryFontSize !== undefined ||
                            override.primaryFontSize !== undefined ||
                            override.verticalOffset !== undefined ||
                            override.contentWidthPercent !== undefined ||
                            (override.animationIn !== undefined && override.animationIn !== 'inherit') ||
                            (override.animationOut !== undefined && override.animationOut !== 'inherit'))
                      );

                      const computed = computeAdaptiveFontSizes(config, ayah, override);

                      const curArabic = override?.arabicFontSize ?? computed.arabicFontSize;
                      const curSecondary = override?.secondaryFontSize ?? computed.secondaryFontSize;
                      const curPrimary = override?.primaryFontSize ?? computed.primaryFontSize;
                      const curOffset = override?.verticalOffset ?? config.verticalCustomOffset ?? 0;
                      const curWidth = override?.contentWidthPercent ?? config.contentWidthPercent ?? 75;
                      const curAnimIn = override?.animationIn ?? 'inherit';
                      const curAnimOut = override?.animationOut ?? 'inherit';

                      return (
                        <div
                          key={`${overrideKey}_${index}`}
                          id={`ayah-override-${ayah.surah}-${ayah.ayah}`}
                          className={`p-3 rounded-xl border text-xs transition-all ${
                            hasOverride
                              ? 'bg-amber-500/5 border-amber-500/30 shadow-md'
                              : 'bg-gray-950/70 border-gray-800/80 hover:border-gray-750'
                          }`}
                        >
                          <div className="flex items-center justify-between pb-2 mb-2 border-b border-gray-800/50">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-white">
                                {isTaawwudh ? "Ta'awwudh" : isBismillah ? 'Bismillah' : `Verse ${ayah.ayah}`}
                              </span>
                              <span className="text-[10px] text-gray-500 font-mono">
                                {ayah.words?.length || 0}w • {(ayah.durationInFrames / (config.fps || 30)).toFixed(1)}s
                              </span>
                              {hasOverride && (
                                <span className="text-[9px] bg-amber-500/20 text-amber-300 px-1.5 py-0.5 rounded font-semibold border border-amber-500/30">
                                  Customized
                                </span>
                              )}
                            </div>
                            {hasOverride && (
                              <button
                                type="button"
                                onClick={() => resetAyahFontOverride(ayah.surah, ayah.ayah)}
                                className="text-[10px] text-rose-400 hover:text-rose-300 flex items-center gap-1 transition"
                              >
                                <RotateCcw className="w-3 h-3" />
                                <span>Reset</span>
                              </button>
                            )}
                          </div>

                          {/* Font Sliders */}
                          <div className="grid grid-cols-2 gap-2.5 text-[11px]">
                            {/* Arabic Size */}
                            <div className="space-y-1">
                              <div className="flex justify-between text-gray-400">
                                <span>Arabic Size</span>
                                <span className="font-mono text-amber-300">{Math.round(curArabic)}px</span>
                              </div>
                              <input
                                type="range"
                                min={10}
                                max={100}
                                value={curArabic}
                                onChange={(e) =>
                                  updateAyahFontOverride(ayah.surah, ayah.ayah, {
                                    arabicFontSize: Number(e.target.value),
                                  })
                                }
                                className="w-full accent-amber-500 cursor-pointer h-1 bg-gray-800 rounded"
                              />
                            </div>

                            {/* Primary Subtitle Size */}
                            <div className="space-y-1">
                              <div className="flex justify-between text-gray-400">
                                <span className="truncate pr-1">{primaryLangLabel} Size</span>
                                <span className="font-mono text-purple-300 shrink-0">
                                  {Math.round(curPrimary)}px
                                </span>
                              </div>
                              <input
                                type="range"
                                min={10}
                                max={100}
                                value={curPrimary}
                                onChange={(e) =>
                                  updateAyahFontOverride(ayah.surah, ayah.ayah, {
                                    primaryFontSize: Number(e.target.value),
                                  })
                                }
                                className="w-full accent-purple-500 cursor-pointer h-1 bg-gray-800 rounded"
                              />
                            </div>

                            {/* Secondary Subtitle Size */}
                            <div className="space-y-1">
                              <div className="flex justify-between text-gray-400">
                                <span className="truncate pr-1">{secondaryLangLabel} Size</span>
                                <span className="font-mono text-sky-300 shrink-0">
                                  {Math.round(curSecondary)}px
                                </span>
                              </div>
                              <input
                                type="range"
                                min={10}
                                max={100}
                                value={curSecondary}
                                onChange={(e) =>
                                  updateAyahFontOverride(ayah.surah, ayah.ayah, {
                                    secondaryFontSize: Number(e.target.value),
                                  })
                                }
                                className="w-full accent-sky-500 cursor-pointer h-1 bg-gray-800 rounded"
                              />
                            </div>

                            {/* Width Percent */}
                            <div className="space-y-1">
                              <div className="flex justify-between text-gray-400">
                                <span>Width %</span>
                                <span className="font-mono text-amber-300">{curWidth}%</span>
                              </div>
                              <input
                                type="range"
                                min={50}
                                max={98}
                                step={1}
                                value={curWidth}
                                onChange={(e) =>
                                  updateAyahFontOverride(ayah.surah, ayah.ayah, {
                                    contentWidthPercent: Number(e.target.value),
                                  })
                                }
                                className="w-full accent-amber-500 cursor-pointer h-1 bg-gray-800 rounded"
                              />
                            </div>

                            {/* Vertical Nudge */}
                            <div className="space-y-1 col-span-2">
                              <div className="flex justify-between text-gray-400">
                                <span>Vertical Nudge</span>
                                <span className="font-mono text-amber-300">
                                  {curOffset > 0 ? `+${curOffset}` : curOffset}px
                                </span>
                              </div>
                              <input
                                type="range"
                                min={-650}
                                max={650}
                                step={4}
                                value={curOffset}
                                onChange={(e) =>
                                  updateAyahFontOverride(ayah.surah, ayah.ayah, {
                                    verticalOffset: Number(e.target.value),
                                  })
                                }
                                className="w-full accent-amber-500 cursor-pointer h-1 bg-gray-800 rounded"
                              />
                            </div>
                          </div>

                          {/* Per-Ayah Entrance & Exit Animation Overrides */}
                          <div className="grid grid-cols-2 gap-2 pt-2 mt-2 border-t border-gray-800/50 text-[10px]">
                            <div className="flex items-center gap-1.5">
                              <span className="text-gray-500 shrink-0">In:</span>
                              <select
                                value={curAnimIn}
                                onChange={(e) =>
                                  updateAyahFontOverride(ayah.surah, ayah.ayah, {
                                    animationIn: e.target.value as TextAnimationIn | 'inherit',
                                  })
                                }
                                className="flex-1 min-w-0 bg-gray-900 border border-gray-800 rounded px-1.5 py-1 text-gray-300 text-[10px] focus:outline-none cursor-pointer"
                              >
                                <option value="inherit">Default ({config.animationIn || 'float-up'})</option>
                                {TEXT_ANIMATION_IN_OPTIONS.map((opt) => (
                                  <option key={opt.id} value={opt.id}>
                                    {opt.name}
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div className="flex items-center gap-1.5">
                              <span className="text-gray-500 shrink-0">Out:</span>
                              <select
                                value={curAnimOut}
                                onChange={(e) =>
                                  updateAyahFontOverride(ayah.surah, ayah.ayah, {
                                    animationOut: e.target.value as TextAnimationOut | 'inherit',
                                  })
                                }
                                className="flex-1 min-w-0 bg-gray-900 border border-gray-800 rounded px-1.5 py-1 text-gray-300 text-[10px] focus:outline-none cursor-pointer"
                              >
                                <option value="inherit">Default ({config.animationOut || 'fade'})</option>
                                {TEXT_ANIMATION_OUT_OPTIONS.map((opt) => (
                                  <option key={opt.id} value={opt.id}>
                                    {opt.name}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </div>
            )}
          </AccordionSection>
        </div>
      )}
    </div>
  );
};
