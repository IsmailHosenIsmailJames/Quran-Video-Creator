import React, { useState, useMemo } from 'react';
import { useStudioStore } from '../../store/studio-store';
import {
  THUMBNAIL_PRESET_OPTIONS,
  THUMBNAIL_HOOK_SUGGESTIONS,
  THUMBNAIL_BADGE_PRESETS,
  ThumbnailLayoutMode,
} from '../../../shared/thumbnail-types';
import { BACKGROUND_PRESETS } from '../../../shared/constants';
import { getSurahByNumber } from '../../../shared/surahs';
import {
  Sparkles,
  Camera,
  Upload,
  Image as ImageIcon,
  Type,
  Sliders,
  Check,
  Star,
  Columns,
  Maximize,
  Compass,
  Zap,
  UserCheck,
  User,
  Mic,
  RotateCcw,
  Award,
  Loader2,
} from 'lucide-react';
import { getBengaliSurahTitle, getBengaliReciterName } from '../../../shared/surah-localization';
import { isSalatJammatManifest } from '../../../shared/types';
import { extractSalatMetadata } from '../../../shared/youtube-seo-generator';
import { captureBackgroundFrameForThumbnail } from '../../utils/capture-video-frame';

export const ThumbnailTab: React.FC = () => {
  const {
    thumbnailConfig,
    updateThumbnailConfig,
    applyThumbnailPreset,
    config,
    currentFrame,
    totalDurationInFrames,
    reciters,
    customTimestamp,
  } = useStudioStore();

  const isSalat = isSalatJammatManifest(customTimestamp);
  const surahMeta = getSurahByNumber(config.surahNumber);
  const salatMeta = useMemo(
    () =>
      isSalat
        ? extractSalatMetadata(customTimestamp, {
            salatPrayerType: thumbnailConfig.salatPrayerType || 'taraweeh',
            salatImamTitle: thumbnailConfig.salatImamLabel || 'imam-qari',
          })
        : null,
    [isSalat, customTimestamp, thumbnailConfig.salatPrayerType, thumbnailConfig.salatImamLabel]
  );

  const [activeSection, setActiveSection] = useState<
    'presets' | 'reciter' | 'layout' | 'background' | 'scripture' | 'hook' | 'badges'
  >('reciter');
  const [isCapturingFrame, setIsCapturingFrame] = useState(false);

  // File picker for custom background image
  const handleSelectCustomImage = async () => {
    const api = window.electronAPI;
    if (!api) return;
    const selected = await api.selectMediaFile('image');
    if (selected) {
      updateThumbnailConfig({
        bgType: 'custom',
        bgCustomUrl: selected,
      });
    }
  };

  // File picker for custom reciter portrait image
  const handleSelectCustomReciterImage = async () => {
    const api = window.electronAPI;
    if (!api) return;
    const selected = await api.selectMediaFile('image');
    if (selected) {
      updateThumbnailConfig({
        reciterPortraitSource: 'custom',
        reciterPortraitCustomUrl: selected,
      });
    }
  };

  // Capture current video player frame or active background at playhead
  const handleCaptureVideoFrame = async () => {
    setIsCapturingFrame(true);
    try {
      const captured = await captureBackgroundFrameForThumbnail(
        config,
        currentFrame,
        totalDurationInFrames
      );
      if (captured) {
        updateThumbnailConfig(captured);
      }
    } finally {
      setIsCapturingFrame(false);
    }
  };

  const currentLayout = thumbnailConfig.layoutMode || 'reciter-focus';

  return (
    <div className="space-y-4 pb-8 select-none">
      {/* Header Banner */}
      <div className="p-3.5 rounded-2xl bg-gradient-to-r from-amber-500/15 via-amber-500/5 to-transparent border border-amber-500/30">
        <div className="flex items-center justify-between mb-1.5">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-amber-500 to-amber-300 flex items-center justify-center text-black font-extrabold shadow-sm">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                YouTube Thumbnail Studio
              </h3>
              <p className="text-[10px] text-gray-400">
                Reciter Portraits & 3D Gold Typography
              </p>
            </div>
          </div>
          <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
            {thumbnailConfig.aspectRatio}
          </span>
        </div>

        {/* Quick Capture Button */}
        <button
          type="button"
          onClick={handleCaptureVideoFrame}
          disabled={isCapturingFrame}
          className="w-full mt-2 flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-gray-900/90 hover:bg-gray-850 border border-gray-750 text-amber-300 font-semibold text-xs shadow-sm transition active:scale-[0.98] disabled:opacity-60"
          title="Grab the current visual frame from the video timeline as your thumbnail background"
        >
          {isCapturingFrame ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Camera className="w-3.5 h-3.5" />
          )}
          <span>
            {isCapturingFrame ? 'Capturing Video Frame...' : 'Capture Video Frame as Background'}
          </span>
        </button>
      </div>

      {/* Salat Jama'ah 1-Click Prayer Thumbnail Sync Card */}
      {isSalat && salatMeta && (
        <div className="p-3.5 rounded-2xl bg-gradient-to-r from-emerald-950/80 via-indigo-950/70 to-gray-950 border border-emerald-500/40 space-y-2.5 shadow-md">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xl">🕌</span>
              <div>
                <span className="text-xs font-bold text-white uppercase tracking-wider block">
                  Salat Jama'ah Prayer Thumbnail Sync
                </span>
                <p className="text-[10px] text-emerald-300 font-medium">
                  {salatMeta.combinedSurahsBn} • {salatMeta.rakahsTextBn}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                updateThumbnailConfig({
                  isSalatMode: true,
                  preset: 'taraweeh-emerald',
                  activeBadge: 'taraweeh',
                  badgeCustomText: '🌙 তারাবীহ সালাত • TARAWEEH',
                  bengaliSurahTitleText: salatMeta.combinedSurahsBn,
                  englishSurahNameText: salatMeta.combinedSurahsEn,
                  hookTitleText: 'মন জুড়ানো তারাবীহ সালাত',
                  hookTitleSubtitle: `${salatMeta.rakahsTextBn} • মন দিয়ে শুনুন`,
                  titleLanguageMode: 'bengali',
                  salatImamLabel: 'imam-qari',
                });
              }}
              className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs shadow-md shadow-emerald-950/50 transition active:scale-95 flex items-center gap-1.5 cursor-pointer"
              title="1-Click apply Taraweeh & Congregational prayer typography and badges to thumbnail"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>1-Click Salat Sync</span>
            </button>
          </div>
        </div>
      )}

      {/* Sub-Section Navigation Pills */}
      <div className="flex flex-wrap gap-1 p-1 rounded-xl bg-gray-950 border border-gray-800 text-[11px] font-medium">
        {[
          { id: 'presets', label: 'Presets', icon: Star },
          { id: 'reciter', label: 'Reciter (কারি)', icon: UserCheck },
          { id: 'scripture', label: 'Title & বাংলা', icon: Type },
          { id: 'background', label: 'Backdrop', icon: ImageIcon },
          { id: 'layout', label: 'Layouts', icon: Columns },
          { id: 'hook', label: 'Hooks', icon: Sliders },
          { id: 'badges', label: 'Badges & Art', icon: Award },
        ].map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveSection(item.id as typeof activeSection)}
              className={`flex-1 min-w-[23%] flex items-center justify-center gap-1 py-1.5 px-1.5 rounded-lg transition ${
                isActive
                  ? 'bg-amber-500 text-black font-bold shadow-sm'
                  : 'text-gray-400 hover:text-white hover:bg-gray-900'
              }`}
            >
              <Icon className="w-3 h-3 shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* ========================================================= */}
      {/* 1. PRESETS GALLERY                                        */}
      {/* ========================================================= */}
      {activeSection === 'presets' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-gray-200">
              Modern 2026 Thumbnail Presets
            </label>
            <span className="text-[10px] text-amber-400 font-medium">1-Click Pro Design</span>
          </div>

          <div className="grid grid-cols-1 gap-2.5">
            {THUMBNAIL_PRESET_OPTIONS.map((preset) => {
              const isSelected = thumbnailConfig.preset === preset.id;
              return (
                <div
                  key={preset.id}
                  onClick={() => applyThumbnailPreset(preset.id)}
                  className={`p-3 rounded-xl border transition cursor-pointer flex flex-col justify-between ${
                    isSelected
                      ? 'bg-amber-500/15 border-amber-500/70 ring-1 ring-amber-500/40 shadow-lg'
                      : 'bg-gray-950/70 border-gray-800 hover:border-gray-700 hover:bg-gray-900/60'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <div>
                      <div className="text-xs font-bold text-white flex items-center gap-1.5">
                        <span
                          className="w-2.5 h-2.5 rounded-full shadow-sm"
                          style={{ backgroundColor: preset.accentColor }}
                        />
                        {preset.name}
                      </div>
                      <div className="text-[10px] text-amber-400/90 font-medium">
                        {preset.subtitle}
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="text-[9px] uppercase font-mono px-1.5 py-0.5 rounded bg-gray-900 border border-gray-750 text-gray-300">
                        {preset.layoutMode === 'reciter-focus'
                          ? 'RECITER #1'
                          : preset.layoutMode === 'split-screen'
                          ? 'SPLIT #1 CTR'
                          : preset.layoutMode === 'centerpiece'
                          ? 'ROYAL'
                          : preset.layoutMode === 'cinematic-hero'
                          ? 'CINEMATIC'
                          : 'VIRAL'}
                      </span>
                      {isSelected && (
                        <span className="p-0.5 rounded-full bg-amber-500/30 text-amber-300">
                          <Check className="w-3 h-3" />
                        </span>
                      )}
                    </div>
                  </div>
                  <p className="text-[10px] text-gray-400 leading-relaxed mb-2">
                    {preset.description}
                  </p>
                  <div className="flex items-center justify-between text-[10px] pt-1.5 border-t border-gray-800/60">
                    <span className="text-gray-300 font-semibold font-mono">
                      {preset.badgeText}
                    </span>
                    <span className="text-amber-400/90 font-mono truncate max-w-[180px]">
                      {preset.hookTitle}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Aspect Ratio Selector */}
          <div className="p-3 rounded-xl bg-gray-950/80 border border-gray-800 space-y-2">
            <label className="text-xs font-semibold text-gray-300 block">
              Canvas Dimension & Aspect Ratio
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: '16:9', label: '16:9 Landscape', desc: 'YouTube (1280×720)' },
                { id: '9:16', label: '9:16 Vertical', desc: 'Shorts (1080×1920)' },
                { id: '1:1', label: '1:1 Square', desc: 'Community (1080×1080)' },
              ].map((ratio) => {
                const isSelected = thumbnailConfig.aspectRatio === ratio.id;
                return (
                  <button
                    key={ratio.id}
                    type="button"
                    onClick={() =>
                      updateThumbnailConfig({
                        aspectRatio: ratio.id as any,
                      })
                    }
                    className={`p-2 rounded-lg border text-left transition ${
                      isSelected
                        ? 'bg-amber-500/15 border-amber-500 text-amber-300'
                        : 'bg-gray-900 border-gray-800 text-gray-400 hover:text-white'
                    }`}
                  >
                    <div className="text-xs font-bold">{ratio.id}</div>
                    <div className="text-[9px] text-gray-400 leading-tight">{ratio.desc}</div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 2. RECITER PORTRAIT (YOUTUBE REFERENCE STANDARD)          */}
      {/* ========================================================= */}
      {activeSection === 'reciter' && (
        <div className="space-y-4">
          {/* Main Toggle & Source Picker */}
          <div className="p-3.5 rounded-xl bg-gray-950/80 border border-gray-800 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-semibold text-white block">
                  Reciter High-Res Portrait (কারি ছবি)
                </span>
                <span className="text-[10px] text-gray-400">
                  Featured portrait with shadow ramp and bottom fade
                </span>
              </div>
              <input
                type="checkbox"
                checked={thumbnailConfig.showReciterPortrait !== false}
                onChange={(e) => updateThumbnailConfig({ showReciterPortrait: e.target.checked })}
                className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
              />
            </div>

            {thumbnailConfig.showReciterPortrait !== false && (
              <div className="space-y-3 pt-2 border-t border-gray-850">
                {/* Active Reciter Preview Chip */}
                <div className="flex items-center gap-3 p-2.5 rounded-xl bg-gray-900/80 border border-gray-800">
                  {thumbnailConfig.reciterPortraitCustomUrl ? (
                    <img
                      src={thumbnailConfig.reciterPortraitCustomUrl}
                      alt="Reciter portrait"
                      className="w-12 h-12 rounded-xl object-cover border border-amber-500/50 shadow-md flex-shrink-0 bg-gray-950"
                    />
                  ) : reciters[config.reciterIndex]?.local_img ? (
                    <img
                      src={`./${reciters[config.reciterIndex].local_img!.replace(/^\/+/, '')}`}
                      alt={reciters[config.reciterIndex].name}
                      className="w-12 h-12 rounded-xl object-cover border border-amber-500/50 shadow-md flex-shrink-0 bg-gray-950"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-xl bg-gray-800 border border-gray-700 flex items-center justify-center text-gray-400 flex-shrink-0">
                      <User className="w-6 h-6" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-bold text-white truncate">
                      {thumbnailConfig.reciterNameText || reciters[config.reciterIndex]?.name || 'Auto Reciter'}
                    </div>
                    <div className="text-[11px] text-amber-400/90 font-medium truncate">
                      {thumbnailConfig.bengaliReciterNameText || getBengaliReciterName(reciters[config.reciterIndex]?.name)}
                    </div>
                    <div className="text-[9px] text-gray-500 font-mono mt-0.5">
                      {thumbnailConfig.reciterPortraitSource === 'custom' ? 'Custom Uploaded' : 'Ultra-HD Verified'}
                    </div>
                  </div>
                </div>

                {/* Reciter Selector Dropdown */}
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-gray-300">
                    Choose from 39 Verified High-Res Reciters
                  </label>
                  <select
                    value={
                      thumbnailConfig.reciterPortraitSource === 'custom'
                        ? '__custom__'
                        : thumbnailConfig.reciterNameText || reciters[config.reciterIndex]?.name || ''
                    }
                    onChange={(e) => {
                      if (e.target.value === '__custom__') {
                        handleSelectCustomReciterImage();
                        return;
                      }
                      const found = reciters.find((r) => r.name === e.target.value);
                      if (found) {
                        updateThumbnailConfig({
                          reciterPortraitSource: 'local_img',
                          reciterPortraitCustomUrl: found.local_img ? `./${found.local_img.replace(/^\/+/, '')}` : found.img,
                          reciterNameText: found.name,
                          bengaliReciterNameText: getBengaliReciterName(found.name),
                        });
                      }
                    }}
                    className="w-full bg-gray-900 border border-gray-800 rounded-lg px-2.5 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                  >
                    <option value="">-- Use Active Reciter from Audio Tab --</option>
                    {reciters.map((r, idx) => (
                      <option key={`${r.name}-${idx}`} value={r.name}>
                        {r.name} • {getBengaliReciterName(r.name)}
                      </option>
                    ))}
                    <option value="__custom__">➕ Upload Custom Portrait Image...</option>
                  </select>
                </div>

                {/* Salat Jama'ah Imam Title Designation */}
                {isSalat && (
                  <div className="space-y-1.5 p-2.5 rounded-xl bg-gray-900/90 border border-indigo-900/40">
                    <label className="text-[11px] font-semibold text-gray-200 block">
                      সালাত ইমাম উপাধি (Imam / Qari Title Prefix)
                    </label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {[
                        { id: 'imam-qari', label: 'ইমাম ও ক্বারী' },
                        { id: 'imam', label: 'ইমাম' },
                        { id: 'qari', label: 'ক্বারী' },
                      ].map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => updateThumbnailConfig({ salatImamLabel: opt.id as any })}
                          className={`py-1 px-2 rounded-lg text-xs font-medium transition border cursor-pointer ${
                            (thumbnailConfig.salatImamLabel || 'imam-qari') === opt.id
                              ? 'bg-amber-500 text-black border-amber-400 font-bold shadow-sm'
                              : 'bg-gray-950 text-gray-300 border-gray-800 hover:bg-gray-850'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Custom Upload Button */}
                <button
                  type="button"
                  onClick={handleSelectCustomReciterImage}
                  className="w-full flex items-center justify-center gap-2 py-1.5 px-3 rounded-lg bg-gray-900 hover:bg-gray-850 border border-gray-750 text-xs text-gray-300 hover:text-white transition"
                >
                  <Upload className="w-3.5 h-3.5 text-amber-400" />
                  <span>Upload Personal / Custom Reciter Portrait</span>
                </button>
              </div>
            )}
          </div>

          {/* Reciter Position & Framing */}
          {thumbnailConfig.showReciterPortrait !== false && (
            <div className="p-3.5 rounded-xl bg-gray-950/80 border border-gray-800 space-y-3">
              <label className="text-xs font-semibold text-gray-200 block">
                Portrait Position & Alignment
              </label>

              {/* Left / Right Position Segmented Buttons */}
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'right', label: 'Right Side (Ref 1, 3)', desc: 'Standard Bengali YouTube' },
                  { id: 'left', label: 'Left Side (Ref 2, 4, 5)', desc: 'Western & Arabic Standard' },
                ].map((pos) => {
                  const isSelected = (thumbnailConfig.reciterPortraitPosition || 'right') === pos.id;
                  return (
                    <button
                      key={pos.id}
                      type="button"
                      onClick={() =>
                        updateThumbnailConfig({
                          reciterPortraitPosition: pos.id as any,
                        })
                      }
                      className={`p-2.5 rounded-xl border text-left transition ${
                        isSelected
                          ? 'bg-amber-500/15 border-amber-500 text-amber-300 ring-1 ring-amber-500/30'
                          : 'bg-gray-900/80 border-gray-800 text-gray-400 hover:text-white'
                      }`}
                    >
                      <div className="text-xs font-bold">{pos.label}</div>
                      <div className="text-[9px] text-gray-500 mt-0.5">{pos.desc}</div>
                    </button>
                  );
                })}
              </div>

              {/* Framing Archetype Selector */}
              <div className="space-y-1.5 pt-2 border-t border-gray-850">
                <label className="text-xs font-semibold text-gray-200 block">
                  Framing Archetype (ফ্রেম বা ফেড স্টাইল)
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    {
                      id: 'feathered-bleed',
                      label: 'Feathered Bleed (সফট ফেড)',
                      desc: 'Seamless edge dissolve into background (Ref 1 & 2)',
                    },
                    {
                      id: 'islamic-arch',
                      label: 'Islamic Arch (মেহরাব ফ্রেম)',
                      desc: 'Royal 24K gold Moorish arch & star finial',
                    },
                    {
                      id: 'circular-medallion',
                      label: 'Circular Medallion (স্বর্ণ মেডেল)',
                      desc: 'Luxury gold circular coin with double rims',
                    },
                    {
                      id: 'card-glow',
                      label: 'Glass Card Glow (গ্লাস কার্ড)',
                      desc: 'Modern floating rounded frosted card with aura',
                    },
                  ].map((f) => {
                    const isSelected =
                      (thumbnailConfig.reciterPortraitFrameStyle || 'feathered-bleed') === f.id;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() =>
                          updateThumbnailConfig({
                            reciterPortraitFrameStyle: f.id as any,
                          })
                        }
                        className={`p-2 rounded-xl border text-left transition ${
                          isSelected
                            ? 'bg-amber-500/15 border-amber-500 text-amber-300 ring-1 ring-amber-500/30'
                            : 'bg-gray-900/80 border-gray-800 text-gray-400 hover:text-white'
                        }`}
                      >
                        <div className="text-xs font-bold">{f.label}</div>
                        <div className="text-[9px] text-gray-500 mt-0.5 leading-tight">{f.desc}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Feather Width Slider (Only when feathered bleed is active) */}
              {(thumbnailConfig.reciterPortraitFrameStyle || 'feathered-bleed') === 'feathered-bleed' && (
                <div className="space-y-1.5 p-2.5 rounded-lg bg-gray-900/60 border border-gray-800">
                  <div className="flex justify-between text-xs text-gray-300">
                    <span>Edge Feather Dissolve Width</span>
                    <span className="font-mono text-amber-400 font-semibold">
                      {Math.round((thumbnailConfig.reciterPortraitFeatherWidth ?? 0.38) * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.15}
                    max={0.65}
                    step={0.02}
                    value={thumbnailConfig.reciterPortraitFeatherWidth ?? 0.38}
                    onChange={(e) =>
                      updateThumbnailConfig({
                        reciterPortraitFeatherWidth: parseFloat(e.target.value),
                      })
                    }
                    className="w-full accent-amber-500 cursor-pointer"
                  />
                  <p className="text-[9px] text-gray-400">
                    Smoothly dissolves the inner edge of the reciter photo so it invisibly merges with the background with zero hard cutoff.
                  </p>
                </div>
              )}

              {/* Scale Slider */}
              <div className="space-y-1.5 pt-1">
                <div className="flex justify-between text-xs text-gray-300">
                  <span>Portrait Scale / Zoom</span>
                  <span className="font-mono text-amber-400 font-semibold">
                    {Math.round((thumbnailConfig.reciterPortraitScale || 1.15) * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.7}
                  max={1.6}
                  step={0.02}
                  value={thumbnailConfig.reciterPortraitScale ?? 1.15}
                  onChange={(e) => updateThumbnailConfig({ reciterPortraitScale: parseFloat(e.target.value) })}
                  className="w-full accent-amber-500 cursor-pointer"
                />
              </div>

              {/* Offset X Slider */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs text-gray-300">
                  <span>Horizontal Offset (X)</span>
                  <span className="font-mono text-amber-400 font-semibold">
                    {thumbnailConfig.reciterPortraitOffsetX || 0}px
                  </span>
                </div>
                <input
                  type="range"
                  min={-200}
                  max={200}
                  step={5}
                  value={thumbnailConfig.reciterPortraitOffsetX ?? 0}
                  onChange={(e) => updateThumbnailConfig({ reciterPortraitOffsetX: parseInt(e.target.value, 10) })}
                  className="w-full accent-amber-500 cursor-pointer"
                />
              </div>

              {/* Offset Y Slider */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs text-gray-300">
                  <span>Vertical Offset (Y)</span>
                  <span className="font-mono text-amber-400 font-semibold">
                    {thumbnailConfig.reciterPortraitOffsetY || 0}px
                  </span>
                </div>
                <input
                  type="range"
                  min={-150}
                  max={150}
                  step={5}
                  value={thumbnailConfig.reciterPortraitOffsetY ?? 0}
                  onChange={(e) => updateThumbnailConfig({ reciterPortraitOffsetY: parseInt(e.target.value, 10) })}
                  className="w-full accent-amber-500 cursor-pointer"
                />
              </div>

              {/* Toggles: Flip, Bottom Fade, Drop Shadow */}
              <div className="space-y-2 pt-2 border-t border-gray-850">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-xs text-gray-300 block">Flip Horizontally</span>
                    <span className="text-[10px] text-gray-500">Face toward text side</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={thumbnailConfig.reciterPortraitFlip || false}
                    onChange={(e) => updateThumbnailConfig({ reciterPortraitFlip: e.target.checked })}
                    className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-xs text-gray-300 block">Soft Bottom Fade</span>
                    <span className="text-[10px] text-gray-500">Dissolve torso cut at bottom</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={thumbnailConfig.reciterPortraitBottomFade !== false}
                    onChange={(e) => updateThumbnailConfig({ reciterPortraitBottomFade: e.target.checked })}
                    className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-xs text-gray-300 block">Ambient Drop Shadow</span>
                    <span className="text-[10px] text-gray-500">Separate subject from background</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={thumbnailConfig.reciterPortraitShadow !== false}
                    onChange={(e) => updateThumbnailConfig({ reciterPortraitShadow: e.target.checked })}
                    className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-xs text-gray-300 block">Backlight Rim Glow</span>
                    <span className="text-[10px] text-gray-500">Golden aura behind portrait</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={thumbnailConfig.reciterPortraitGlow || false}
                    onChange={(e) => updateThumbnailConfig({ reciterPortraitGlow: e.target.checked })}
                    className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Directional Shadow Ramp Card */}
          <div className="p-3.5 rounded-xl bg-gray-950/80 border border-gray-800 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-semibold text-white block">
                  Directional Shadow Ramp (টেক্সট শ্যাডো র‍্যাম্প)
                </span>
                <span className="text-[10px] text-gray-400">
                  Dark gradient behind text area for 100% legibility (Ref 1, 3)
                </span>
              </div>
              <input
                type="checkbox"
                checked={thumbnailConfig.directionalShadowRamp !== false}
                onChange={(e) => updateThumbnailConfig({ directionalShadowRamp: e.target.checked })}
                className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
              />
            </div>

            {thumbnailConfig.directionalShadowRamp !== false && (
              <div className="space-y-3 pt-2 border-t border-gray-850">
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs text-gray-300">
                    <span>Shadow Darkness</span>
                    <span className="font-mono text-amber-400 font-semibold">
                      {Math.round((thumbnailConfig.directionalShadowOpacity ?? 0.88) * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.3}
                    max={1.0}
                    step={0.02}
                    value={thumbnailConfig.directionalShadowOpacity ?? 0.88}
                    onChange={(e) => updateThumbnailConfig({ directionalShadowOpacity: parseFloat(e.target.value) })}
                    className="w-full accent-amber-500 cursor-pointer"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs text-gray-300">
                    <span>Shadow Spread Width</span>
                    <span className="font-mono text-amber-400 font-semibold">
                      {Math.round((thumbnailConfig.directionalShadowWidth ?? 0.62) * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.35}
                    max={0.85}
                    step={0.02}
                    value={thumbnailConfig.directionalShadowWidth ?? 0.62}
                    onChange={(e) => updateThumbnailConfig({ directionalShadowWidth: parseFloat(e.target.value) })}
                    className="w-full accent-amber-500 cursor-pointer"
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 3. LAYOUT ARCHETYPES                                      */}
      {/* ========================================================= */}
      {activeSection === 'layout' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-gray-200">
              Modern Thumbnail Layout Archetype
            </label>
            <span className="text-[10px] text-gray-400">Structure</span>
          </div>

          <div className="grid grid-cols-1 gap-2.5">
            {[
              {
                id: 'reciter-focus' as ThumbnailLayoutMode,
                name: 'Reciter Portrait & Viral Gold',
                badge: 'YOUTUBE TOP VIRAL',
                desc: 'Prominent high-res reciter portrait on one side with directional shadow ramp and high-contrast Bengali/Calligraphy typography.',
                icon: UserCheck,
              },
              {
                id: 'split-screen' as ThumbnailLayoutMode,
                name: 'Split-Screen Masterclass',
                badge: '#1 CALLIGRAPHY',
                desc: 'Left side features a grand glowing calligraphy medallion; right side features stacked high-impact typography with frosted glass badges.',
                icon: Columns,
              },
              {
                id: 'centerpiece' as ThumbnailLayoutMode,
                name: 'Centerpiece Majesty',
                badge: 'ROYAL SACRED',
                desc: 'Symmetrical, iconic centered layout with radiant sunbeams, monumental Surah lettering, and sleek glassmorphic intention banner.',
                icon: Maximize,
              },
              {
                id: 'cinematic-hero' as ThumbnailLayoutMode,
                name: 'Cinematic Widescreen',
                badge: 'EDITORIAL & LUXURY',
                desc: 'Deep atmospheric vignette with wide letter-spacing, delicate 1px gold hairline divider, and modern minimalist typography.',
                icon: Compass,
              },
              {
                id: 'high-impact-focus' as ThumbnailLayoutMode,
                name: 'Mobile Viral Contrast',
                badge: 'SMALL SCREEN FOCUS',
                desc: 'Extra-large title fonts and high-contrast punchy hook banners specifically tuned to grab attention on 5-inch smartphone screens.',
                icon: Zap,
              },
            ].map((layout) => {
              const isSelected = currentLayout === layout.id;
              const Icon = layout.icon;
              return (
                <div
                  key={layout.id}
                  onClick={() => updateThumbnailConfig({ layoutMode: layout.id })}
                  className={`p-3 rounded-xl border transition cursor-pointer flex flex-col justify-between ${
                    isSelected
                      ? 'bg-amber-500/15 border-amber-500/70 ring-1 ring-amber-500/40 shadow-sm'
                      : 'bg-gray-950/70 border-gray-800 hover:border-gray-700 hover:bg-gray-900/60'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2">
                      <div className={`p-1.5 rounded-lg ${isSelected ? 'bg-amber-500 text-black' : 'bg-gray-900 text-amber-400'}`}>
                        <Icon className="w-4 h-4" />
                      </div>
                      <span className="text-xs font-bold text-white">{layout.name}</span>
                    </div>
                    <span className="text-[9px] font-mono font-bold px-2 py-0.5 rounded bg-gray-900 border border-gray-750 text-amber-300">
                      {layout.badge}
                    </span>
                  </div>
                  <p className="text-[10px] text-gray-400 leading-relaxed">
                    {layout.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 3. BACKGROUND & ATMOSPHERE                                */}
      {/* ========================================================= */}
      {activeSection === 'background' && (
        <div className="space-y-4">
          {/* Background Source Type */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-gray-300 block">
              Background Source
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleCaptureVideoFrame}
                disabled={isCapturingFrame}
                className="flex items-center justify-center gap-1.5 p-2 rounded-lg bg-gray-900 border border-gray-800 hover:border-gray-700 text-xs text-white transition active:scale-[0.98] disabled:opacity-60"
              >
                {isCapturingFrame ? (
                  <Loader2 className="w-3.5 h-3.5 text-amber-400 animate-spin" />
                ) : (
                  <Camera className="w-3.5 h-3.5 text-amber-400" />
                )}
                <span>{isCapturingFrame ? 'Capturing...' : 'Video Frame'}</span>
              </button>
              <button
                type="button"
                onClick={handleSelectCustomImage}
                className="flex items-center justify-center gap-1.5 p-2 rounded-lg bg-gray-900 border border-gray-800 hover:border-gray-700 text-xs text-white transition active:scale-98"
              >
                <Upload className="w-3.5 h-3.5 text-amber-400" />
                <span>Upload Custom</span>
              </button>
            </div>
          </div>

          {/* Built-in Presets Carousel */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-gray-300 block">
              Curated High-Res Islamic Backdrops
            </label>
            <div className="grid grid-cols-2 gap-2">
              {BACKGROUND_PRESETS.map((bg) => {
                const isSelected =
                  thumbnailConfig.bgType === 'preset' && thumbnailConfig.bgPresetUrl === bg.url;
                return (
                  <div
                    key={bg.id}
                    onClick={() =>
                      updateThumbnailConfig({
                        bgType: 'preset',
                        bgPresetUrl: bg.url,
                      })
                    }
                    className={`relative rounded-xl overflow-hidden border cursor-pointer h-20 group transition ${
                      isSelected ? 'border-amber-500 ring-2 ring-amber-500/40' : 'border-gray-800'
                    }`}
                  >
                    <img
                      src={bg.url}
                      alt={bg.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                    />
                    <div className="absolute inset-0 bg-black/40 group-hover:bg-black/20 transition" />
                    <span className="absolute bottom-1.5 left-2 right-2 text-[10px] font-semibold text-white drop-shadow truncate">
                      {bg.name}
                    </span>
                    {isSelected && (
                      <span className="absolute top-1.5 right-1.5 p-0.5 rounded-full bg-amber-500 text-black">
                        <Check className="w-2.5 h-2.5 stroke-[3]" />
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Background Darkness & Blur Adjustments */}
          <div className="p-3.5 rounded-xl bg-gray-950/80 border border-gray-800 space-y-3">
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs text-gray-300">
                <span>Dimming / Darkness Overlay</span>
                <span className="font-mono text-amber-400 font-semibold">
                  {Math.round((thumbnailConfig.bgOverlayOpacity || 0.5) * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={0.9}
                step={0.05}
                value={thumbnailConfig.bgOverlayOpacity ?? 0.5}
                onChange={(e) => updateThumbnailConfig({ bgOverlayOpacity: parseFloat(e.target.value) })}
                className="w-full accent-amber-500 cursor-pointer"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs text-gray-300">
                <span>Background Bokeh Blur</span>
                <span className="font-mono text-amber-400 font-semibold">
                  {thumbnailConfig.bgBlur || 0}px
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={16}
                step={1}
                value={thumbnailConfig.bgBlur ?? 0}
                onChange={(e) => updateThumbnailConfig({ bgBlur: parseInt(e.target.value, 10) })}
                className="w-full accent-amber-500 cursor-pointer"
              />
            </div>

            <div className="pt-2 border-t border-gray-850 flex items-center justify-between">
              <span className="text-xs text-gray-300">Edge Vignette Darkness</span>
              <input
                type="checkbox"
                checked={thumbnailConfig.bgVignette !== false}
                onChange={(e) => updateThumbnailConfig({ bgVignette: e.target.checked })}
                className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
              />
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 4. SCRIPTURE & CALLIGRAPHY                                */}
      {/* ========================================================= */}
      {activeSection === 'scripture' && (
        <div className="space-y-4">
          {/* Title Language & Style Mode Segmented Picker */}
          <div className="p-3.5 rounded-xl bg-gray-950/80 border border-gray-800 space-y-2.5">
            <label className="text-xs font-semibold text-gray-200 block">
              Title Language & Typography Archetype
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'bengali', label: 'বাংলা (Bengali)', desc: 'Ref 1, 2, 3 Viral' },
                { id: 'calligraphy-english', label: 'Calligraphy + EN', desc: 'Ref 4, 5 Standard' },
                { id: 'english', label: 'English Only', desc: 'Minimal Editorial' },
              ].map((m) => {
                const isSelected = (thumbnailConfig.titleLanguageMode || 'bengali') === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() =>
                      updateThumbnailConfig({
                        titleLanguageMode: m.id as any,
                      })
                    }
                    className={`p-2 rounded-xl border text-left transition ${
                      isSelected
                        ? 'bg-amber-500/15 border-amber-500 text-amber-300 ring-1 ring-amber-500/30'
                        : 'bg-gray-900 border-gray-800 text-gray-400 hover:text-white'
                    }`}
                  >
                    <div className="text-xs font-bold truncate">{m.label}</div>
                    <div className="text-[9px] text-gray-500 mt-0.5">{m.desc}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Bengali Typography Controls (Active when Bengali or Reciter-Focus) */}
          {(thumbnailConfig.titleLanguageMode === 'bengali' || !thumbnailConfig.titleLanguageMode) && (
            <div className="p-3.5 rounded-xl bg-gradient-to-br from-amber-500/10 via-gray-950/90 to-gray-950 border border-amber-500/40 space-y-3.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="p-1 rounded-lg bg-amber-500 text-black">
                    <Sparkles className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <span className="text-xs font-bold text-white block">বাংলা ইউটিউব টাইটেল (Ref 1, 2, 3)</span>
                    <span className="text-[10px] text-amber-400/90">সূরা ও কারির গোল্ডেন টেক্সট</span>
                  </div>
                </div>
              </div>

              {/* Surah Title Input */}
              <div className="space-y-1.5 pt-1 border-t border-gray-850">
                <div className="flex justify-between items-center text-xs text-gray-300">
                  <span>সূরা টাইটেল (Surah Title)</span>
                  <button
                    type="button"
                    onClick={() => {
                      const autoTitle =
                        isSalat && salatMeta
                          ? salatMeta.combinedSurahsBn
                          : getBengaliSurahTitle(
                              config.surahNumber,
                              thumbnailConfig.bengaliSurahPrefix ?? 'সূরা: '
                            );
                      updateThumbnailConfig({ bengaliSurahTitleText: autoTitle });
                    }}
                    className="text-[10px] text-amber-400 hover:text-amber-300 flex items-center gap-1 font-mono transition"
                    title="Auto-fetch Surah name in Bengali from project data"
                  >
                    <RotateCcw className="w-2.5 h-2.5" />
                    <span>Auto Fill</span>
                  </button>
                </div>
                <input
                  type="text"
                  value={
                    thumbnailConfig.bengaliSurahTitleText !== undefined
                      ? thumbnailConfig.bengaliSurahTitleText
                      : isSalat && salatMeta
                      ? salatMeta.combinedSurahsBn
                      : getBengaliSurahTitle(config.surahNumber, thumbnailConfig.bengaliSurahPrefix ?? 'সূরা: ')
                  }
                  onChange={(e) => updateThumbnailConfig({ bengaliSurahTitleText: e.target.value })}
                  placeholder={isSalat && salatMeta ? salatMeta.combinedSurahsBn : "যেমন: সূরা: আল-আন'আম"}
                  className="w-full bg-gray-900 border border-gray-800 rounded-lg px-3 py-2 text-sm text-white font-medium focus:outline-none focus:border-amber-500"
                />
              </div>

              {/* Reciter Name Input */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-center text-xs text-gray-300">
                  <span>কারির বাংলা নাম (Reciter Name)</span>
                  <button
                    type="button"
                    onClick={() => {
                      const autoReciter = getBengaliReciterName(reciters[config.reciterIndex]?.name);
                      updateThumbnailConfig({ bengaliReciterNameText: autoReciter });
                    }}
                    className="text-[10px] text-amber-400 hover:text-amber-300 flex items-center gap-1 font-mono transition"
                    title="Auto-translate reciter name into authentic Bengali script"
                  >
                    <RotateCcw className="w-2.5 h-2.5" />
                    <span>Auto Fill</span>
                  </button>
                </div>
                <input
                  type="text"
                  value={
                    thumbnailConfig.bengaliReciterNameText !== undefined
                      ? thumbnailConfig.bengaliReciterNameText
                      : getBengaliReciterName(reciters[config.reciterIndex]?.name)
                  }
                  onChange={(e) => updateThumbnailConfig({ bengaliReciterNameText: e.target.value })}
                  placeholder="যেমন: আহমদ আল নুফাইস"
                  className="w-full bg-gray-900 border border-gray-800 rounded-lg px-3 py-2 text-sm text-white font-medium focus:outline-none focus:border-amber-500"
                />
              </div>

              {/* Toggles: Mic Icon & 3D Liquid Gold */}
              <div className="space-y-2 pt-2 border-t border-gray-850">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Mic className="w-3.5 h-3.5 text-amber-400" />
                    <div>
                      <span className="text-xs text-gray-300 block">Show Microphone Icon (🎤)</span>
                      <span className="text-[10px] text-gray-500">Adds 🎤 badge before reciter name (Ref 1)</span>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={thumbnailConfig.showMicIcon !== false}
                    onChange={(e) => updateThumbnailConfig({ showMicIcon: e.target.checked })}
                    className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                    <div>
                      <span className="text-xs text-gray-300 block">3D Liquid Gold Metallic Gradient</span>
                      <span className="text-[10px] text-gray-500">Luxury metallic gradient with specular shine</span>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={thumbnailConfig.titleMetallicGold !== false}
                    onChange={(e) => updateThumbnailConfig({ titleMetallicGold: e.target.checked })}
                    className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
                  />
                </div>

                {/* Font Size Multiplier Slider */}
                <div className="space-y-1.5 pt-1">
                  <div className="flex justify-between text-xs text-gray-300">
                    <span>Title Font Size Multiplier</span>
                    <span className="font-mono text-amber-400 font-semibold">
                      {(thumbnailConfig.titleFontSizeMultiplier || 1.0).toFixed(2)}x
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.8}
                    max={1.4}
                    step={0.05}
                    value={thumbnailConfig.titleFontSizeMultiplier ?? 1.0}
                    onChange={(e) => updateThumbnailConfig({ titleFontSizeMultiplier: parseFloat(e.target.value) })}
                    className="w-full accent-amber-500 cursor-pointer"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Calligraphy Emblem */}
          <div className="p-3.5 rounded-xl bg-gray-950/80 border border-gray-800 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="surah-calligraphy-title text-2xl text-amber-400">
                  {`surah${String(config.surahNumber).padStart(3, '0')}`}
                </span>
                <div>
                  <span className="text-xs font-semibold text-white block">Calligraphy Emblem</span>
                  <span className="text-[10px] text-gray-400">Sacred vector calligraphy glyph</span>
                </div>
              </div>
              <input
                type="checkbox"
                checked={thumbnailConfig.showSurahCalligraphy !== false}
                onChange={(e) => updateThumbnailConfig({ showSurahCalligraphy: e.target.checked })}
                className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
              />
            </div>

            {thumbnailConfig.showSurahCalligraphy !== false && (
              <div className="space-y-2.5 pt-2 border-t border-gray-850">
                <div className="flex justify-between text-xs text-gray-300">
                  <span>Calligraphy Size Scale</span>
                  <span className="font-mono text-amber-400 font-semibold">
                    {(thumbnailConfig.surahCalligraphyScale || 1.15).toFixed(2)}x
                  </span>
                </div>
                <input
                  type="range"
                  min={0.7}
                  max={1.6}
                  step={0.05}
                  value={thumbnailConfig.surahCalligraphyScale ?? 1.15}
                  onChange={(e) => updateThumbnailConfig({ surahCalligraphyScale: parseFloat(e.target.value) })}
                  className="w-full accent-amber-500 cursor-pointer"
                />

                <div className="flex items-center justify-between pt-1">
                  <span className="text-xs text-gray-300">Glowing Frosted Medallion Frame</span>
                  <input
                    type="checkbox"
                    checked={thumbnailConfig.calligraphyMedallion !== false}
                    onChange={(e) => updateThumbnailConfig({ calligraphyMedallion: e.target.checked })}
                    className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
                  />
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="text-xs text-gray-300">24K Liquid Gold Metallic Gradient</span>
                  <input
                    type="checkbox"
                    checked={thumbnailConfig.goldGradientText !== false}
                    onChange={(e) => updateThumbnailConfig({ goldGradientText: e.target.checked })}
                    className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Vocalized Arabic Surah Title */}
          <div className="p-3.5 rounded-xl bg-gray-950/80 border border-gray-800 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-semibold text-white block">Vocalized Arabic Name</span>
                <span className="text-[10px] text-gray-400 font-amiri">سُورَةُ ...</span>
              </div>
              <input
                type="checkbox"
                checked={thumbnailConfig.showArabicSurahName !== false}
                onChange={(e) => updateThumbnailConfig({ showArabicSurahName: e.target.checked })}
                className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
              />
            </div>

            {thumbnailConfig.showArabicSurahName !== false && (
              <div className="space-y-2 pt-1 border-t border-gray-850">
                <div className="flex justify-between text-xs text-gray-300">
                  <span>Arabic Font Size</span>
                  <span className="font-mono text-amber-400 font-semibold">
                    {thumbnailConfig.arabicSurahNameSize || 34}px
                  </span>
                </div>
                <input
                  type="range"
                  min={24}
                  max={52}
                  step={2}
                  value={thumbnailConfig.arabicSurahNameSize ?? 34}
                  onChange={(e) => updateThumbnailConfig({ arabicSurahNameSize: parseInt(e.target.value, 10) })}
                  className="w-full accent-amber-500 cursor-pointer"
                />
              </div>
            )}
          </div>

          {/* English Surah Title */}
          <div className="p-3.5 rounded-xl bg-gray-950/80 border border-gray-800 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-white">English Surah Title</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const autoEn =
                      isSalat && salatMeta
                        ? salatMeta.combinedSurahsEn
                        : `Surah ${surahMeta?.nameTransliterated || config.surahNumber}`;
                    updateThumbnailConfig({ englishSurahNameText: autoEn });
                  }}
                  className="text-[10px] text-amber-400 hover:text-amber-300 flex items-center gap-1 font-mono transition"
                  title="Auto-fetch English Surah name from project data"
                >
                  <RotateCcw className="w-2.5 h-2.5" />
                  <span>Auto Fill</span>
                </button>
                <input
                  type="checkbox"
                  checked={thumbnailConfig.showEnglishSurahName !== false}
                  onChange={(e) => updateThumbnailConfig({ showEnglishSurahName: e.target.checked })}
                  className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
                />
              </div>
            </div>

            {thumbnailConfig.showEnglishSurahName !== false && (
              <div className="space-y-2 pt-1 border-t border-gray-850">
                <input
                  type="text"
                  value={
                    thumbnailConfig.englishSurahNameText !== undefined
                      ? thumbnailConfig.englishSurahNameText
                      : isSalat && salatMeta
                      ? salatMeta.combinedSurahsEn
                      : ''
                  }
                  onChange={(e) => updateThumbnailConfig({ englishSurahNameText: e.target.value })}
                  placeholder={isSalat && salatMeta ? salatMeta.combinedSurahsEn : 'e.g. SURAH AL-MULK'}
                  className="w-full bg-gray-900 border border-gray-800 rounded-lg px-3 py-1.5 text-xs text-white focus:ring-1 focus:ring-amber-500 focus:outline-none"
                />

                <div className="flex items-center justify-between">
                  <span className="text-xs text-gray-400">Show English Meaning</span>
                  <input
                    type="checkbox"
                    checked={thumbnailConfig.showEnglishMeaning !== false}
                    onChange={(e) => updateThumbnailConfig({ showEnglishMeaning: e.target.checked })}
                    className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Ayah Range Badge */}
          <div className="p-3.5 rounded-xl bg-gray-950/80 border border-gray-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-white">Verse / Ayah Range Badge</span>
              <input
                type="checkbox"
                checked={thumbnailConfig.showAyahRangeBadge !== false}
                onChange={(e) => updateThumbnailConfig({ showAyahRangeBadge: e.target.checked })}
                className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
              />
            </div>
            {thumbnailConfig.showAyahRangeBadge !== false && (
              <input
                type="text"
                value={thumbnailConfig.ayahRangeBadgeText ?? ''}
                onChange={(e) => updateThumbnailConfig({ ayahRangeBadgeText: e.target.value })}
                placeholder={`e.g. SURAH 67 • FULL SURAH (30 VERSES)`}
                className="w-full bg-gray-900 border border-gray-800 rounded-lg px-3 py-1.5 text-xs text-white focus:ring-1 focus:ring-amber-500 focus:outline-none"
              />
            )}
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 5. HIGH-IMPACT HOOK TITLE                                */}
      {/* ========================================================= */}
      {activeSection === 'hook' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-white">High-CTR Hook Banner</span>
            <input
              type="checkbox"
              checked={thumbnailConfig.showHookTitle !== false}
              onChange={(e) => updateThumbnailConfig({ showHookTitle: e.target.checked })}
              className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
            />
          </div>

          {thumbnailConfig.showHookTitle !== false && (
            <div className="space-y-3">
              {/* Hook Text Input */}
              <div className="space-y-1.5">
                <label className="text-xs text-gray-300 font-medium">Primary Hook Title</label>
                <input
                  type="text"
                  value={thumbnailConfig.hookTitleText ?? 'HEART SOOTHING RECITATION'}
                  onChange={(e) => updateThumbnailConfig({ hookTitleText: e.target.value })}
                  placeholder="e.g. HEART SOOTHING RECITATION"
                  className="w-full bg-gray-950 border border-gray-800 rounded-xl px-3.5 py-2 text-white text-xs font-bold text-amber-300 focus:ring-1 focus:ring-amber-500 focus:outline-none"
                />
              </div>

              {/* Quick Suggestion Chips */}
              <div className="space-y-1.5">
                <span className="text-[10px] text-gray-400 font-medium block">
                  Quick High-Converting Suggestions:
                </span>
                <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto">
                  {THUMBNAIL_HOOK_SUGGESTIONS.map((hook) => (
                    <button
                      key={hook}
                      type="button"
                      onClick={() => updateThumbnailConfig({ hookTitleText: hook })}
                      className="text-[10px] px-2 py-0.5 rounded-lg bg-gray-950 border border-gray-800 text-gray-300 hover:text-amber-300 hover:border-amber-500/40 transition"
                    >
                      {hook}
                    </button>
                  ))}
                </div>
              </div>

              {/* Hook Subtitle */}
              <div className="space-y-1.5">
                <label className="text-xs text-gray-300 font-medium">Secondary Subtitle / Hook</label>
                <input
                  type="text"
                  value={thumbnailConfig.hookTitleSubtitle ?? 'Listen With Presence of Heart'}
                  onChange={(e) => updateThumbnailConfig({ hookTitleSubtitle: e.target.value })}
                  placeholder="e.g. Listen With Presence of Heart"
                  className="w-full bg-gray-950 border border-gray-800 rounded-xl px-3.5 py-1.5 text-white text-xs focus:ring-1 focus:ring-amber-500 focus:outline-none"
                />
              </div>

              {/* Banner Style & Colors */}
              <div className="p-3.5 rounded-xl bg-gray-950/80 border border-gray-800 space-y-3">
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <div className="space-y-1">
                    <span className="text-[11px] text-gray-400">Accent Text Color</span>
                    <input
                      type="color"
                      value={thumbnailConfig.hookTitleColor || '#FDE68A'}
                      onChange={(e) => updateThumbnailConfig({ hookTitleColor: e.target.value })}
                      className="w-full h-8 rounded border border-gray-700 bg-transparent cursor-pointer"
                    />
                  </div>
                  <div className="space-y-1">
                    <span className="text-[11px] text-gray-400">Glow Aura</span>
                    <div className="flex items-center gap-1.5 pt-1.5">
                      <input
                        type="checkbox"
                        checked={thumbnailConfig.hookTitleGlow !== false}
                        onChange={(e) => updateThumbnailConfig({ hookTitleGlow: e.target.checked })}
                        className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
                      />
                      <span className="text-[11px] text-gray-300">Enable Glow</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========================================================= */}
      {/* 6. BADGES & ISLAMIC ART OVERLAYS                          */}
      {/* ========================================================= */}
      {activeSection === 'badges' && (
        <div className="space-y-4">
          {/* Eye-Catching Status Badge */}
          <div className="p-3.5 rounded-xl bg-gray-950/80 border border-gray-800 space-y-2.5">
            <label className="text-xs font-semibold text-white block">
              Frosted Glass Status Chip
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {THUMBNAIL_BADGE_PRESETS.map((badge) => {
                const isSelected = thumbnailConfig.activeBadge === badge.id;
                return (
                  <button
                    key={badge.id}
                    type="button"
                    onClick={() =>
                      updateThumbnailConfig({
                        activeBadge: badge.id,
                        badgeCustomText: badge.id === 'none' ? '' : badge.label,
                      })
                    }
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold text-left border transition truncate flex items-center gap-1.5 ${
                      isSelected
                        ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                        : 'bg-gray-900 border-gray-800 text-gray-400 hover:text-white'
                    }`}
                  >
                    <span
                      className="w-2 h-2 rounded-full flex-shrink-0"
                      style={{ backgroundColor: badge.dot }}
                    />
                    <span className="truncate">{badge.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Islamic Frame & Art Toggles */}
          <div className="p-3.5 rounded-xl bg-gray-950/80 border border-gray-800 space-y-2.5">
            <label className="text-xs font-semibold text-white block">
              Islamic Decorative Ornaments
            </label>
            <div className="grid grid-cols-2 gap-2 text-xs text-gray-300">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={thumbnailConfig.showArabesqueCorners !== false}
                  onChange={(e) => updateThumbnailConfig({ showArabesqueCorners: e.target.checked })}
                  className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
                />
                <span>Arabesque Corners</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={thumbnailConfig.showIslamicArchFrame || false}
                  onChange={(e) => updateThumbnailConfig({ showIslamicArchFrame: e.target.checked })}
                  className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
                />
                <span>Moorish Arch Frame</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={thumbnailConfig.showSunRays !== false}
                  onChange={(e) => updateThumbnailConfig({ showSunRays: e.target.checked })}
                  className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
                />
                <span>Divine Sunbeams</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={thumbnailConfig.showGoldenSparks !== false}
                  onChange={(e) => updateThumbnailConfig({ showGoldenSparks: e.target.checked })}
                  className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
                />
                <span>Golden Sparks</span>
              </label>
            </div>
          </div>

          {/* Reciter & Translation Attributions */}
          <div className="p-3.5 rounded-xl bg-gray-950/80 border border-gray-800 space-y-2">
            <label className="text-xs font-semibold text-white block">
              Reciter & Translation Badges
            </label>
            <div className="space-y-2 text-xs text-gray-300">
              <label className="flex items-center justify-between cursor-pointer">
                <span>Display Reciter Badge</span>
                <input
                  type="checkbox"
                  checked={thumbnailConfig.showReciterBadge !== false}
                  onChange={(e) => updateThumbnailConfig({ showReciterBadge: e.target.checked })}
                  className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between cursor-pointer">
                <span>Display Translation Badge</span>
                <input
                  type="checkbox"
                  checked={thumbnailConfig.showTranslationBadge !== false}
                  onChange={(e) => updateThumbnailConfig({ showTranslationBadge: e.target.checked })}
                  className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
                />
              </label>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
