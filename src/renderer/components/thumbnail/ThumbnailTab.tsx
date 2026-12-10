import React, { useState, useMemo } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useStudioStore } from '../../store/studio-store';
import {
  THUMBNAIL_PRESET_OPTIONS,
  THUMBNAIL_HOOK_SUGGESTIONS,
  THUMBNAIL_BADGE_PRESETS,
  CALLIGRAPHY_SVG_ASSETS,
  THUMBNAIL_FONT_OPTIONS,
  TEXT_MATERIAL_FINISH_OPTIONS,
  THUMBNAIL_SCENE_OPTIONS,
  ThumbnailLayoutMode,
  ThumbnailPresetCategory,
  ThumbnailPresetOption,
  MushafThumbnailBorder,
  TextMaterialFinish,
  CalligraphySvgId,
} from '../../../shared/thumbnail-types';
import { BACKGROUND_PRESETS } from '../../../shared/constants';
import { COLOR_GRADE_PRESETS } from '../../../shared/visual-effects-utils';
import { getSurahByNumber } from '../../../shared/surahs';
import {
  resolveActiveReciterInfo,
  getResolvedReciterDisplayName,
} from '../../../shared/reciter-utils';
import { getMediaUrl } from '../../../shared/media-url';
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
  Layers,
  Eye,
  EyeOff,
  Lock,
  Unlock,
  Trash2,
  ArrowUp,
  ArrowDown,
  Palette,
  BookOpen,
  Wand2,
  Bookmark,
  Plus,
} from 'lucide-react';
import { getBengaliSurahTitle, getBengaliReciterName } from '../../../shared/surah-localization';
import { isSalatJammatManifest, ColorGradePresetId } from '../../../shared/types';
import { extractSalatMetadata } from '../../../shared/youtube-seo-generator';
import { captureBackgroundFrameForThumbnail } from '../../utils/capture-video-frame';

const PRESET_CATEGORY_TABS: Array<{ id: 'all' | ThumbnailPresetCategory; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'bengali', label: 'Bengali' },
  { id: 'reciter', label: 'Reciter' },
  { id: 'mushaf', label: 'Mushaf' },
  { id: 'editorial', label: 'Editorial' },
  { id: 'prayer', label: 'Prayer' },
  { id: 'shorts', label: 'Shorts' },
];

const PresetMiniPreview: React.FC<{ preset: ThumbnailPresetOption }> = ({ preset }) => {
  const { bgStart, bgEnd, accent, titleColor } = preset.previewPalette;
  const isShorts = preset.recommendedAspectRatio === '9:16';
  const showPortrait = preset.showReciterPortrait !== false;
  const isLeftPortrait = (preset.reciterPortraitPosition || 'right') === 'left';
  const hasBorder = preset.mushafBorderStyle && preset.mushafBorderStyle !== 'none';

  return (
    <div
      className="relative w-full aspect-video rounded-lg overflow-hidden border border-gray-800/90 flex items-center justify-center"
      style={{
        background: `linear-gradient(135deg, ${bgStart} 0%, ${bgEnd} 100%)`,
      }}
    >
      {/* Subtle radial glow matching focal side */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: `radial-gradient(circle at ${
            showPortrait && preset.layoutMode === 'reciter-focus'
              ? isLeftPortrait
                ? '28% 48%'
                : '72% 48%'
              : '50% 45%'
          }, ${accent}38 0%, transparent 65%)`,
        }}
      />

      {/* Inner container (cropped vertical card for 9:16 Shorts presets) */}
      <div
        className={`relative flex flex-col justify-center overflow-hidden ${
          isShorts ? 'w-[34%] h-[92%] rounded border border-white/15 bg-black/25' : 'w-full h-full'
        }`}
      >
        {/* Mushaf Gold Trim */}
        {hasBorder && (
          <div
            className="absolute inset-1 rounded-[4px] pointer-events-none"
            style={{
              border: `1px solid ${accent}88`,
              boxShadow:
                preset.mushafBorderStyle === 'double-mushaf'
                  ? `inset 0 0 0 2px ${accent}44`
                  : undefined,
            }}
          />
        )}

        {/* Islamic Arch Silhouette */}
        {preset.showArchFrame && (
          <div
            className="absolute inset-x-2 top-1.5 bottom-0 rounded-t-full pointer-events-none"
            style={{ borderTop: `1.5px solid ${accent}88`, borderLeft: `1px solid ${accent}55`, borderRight: `1px solid ${accent}55` }}
          />
        )}

        {/* Portrait Silhouette for Reciter Presets */}
        {showPortrait && preset.layoutMode === 'reciter-focus' && (
          <div
            className={`absolute flex flex-col items-center justify-end pointer-events-none ${
              isShorts
                ? 'top-2 left-1/2 -translate-x-1/2 w-8 h-9'
                : isLeftPortrait
                ? 'left-2 bottom-0 w-[34%] h-[82%]'
                : 'right-2 bottom-0 w-[34%] h-[82%]'
            }`}
          >
            {preset.reciterPortraitFrameStyle === 'circular-medallion' ? (
              <div
                className="w-10 h-10 rounded-full mb-2 flex items-center justify-center"
                style={{
                  border: `2px solid ${accent}`,
                  background: `radial-gradient(circle, ${accent}44, rgba(15,23,42,0.9))`,
                }}
              >
                <div className="w-4 h-4 rounded-full bg-white/35" />
              </div>
            ) : (
              <div
                className={`w-full h-full flex flex-col items-center justify-end ${
                  preset.reciterPortraitFrameStyle === 'islamic-arch'
                    ? 'rounded-t-full border-t border-x'
                    : preset.reciterPortraitFrameStyle === 'card-glow'
                    ? 'rounded-t-lg border-t border-x'
                    : ''
                }`}
                style={{
                  borderColor: `${accent}88`,
                  background: `linear-gradient(to top, rgba(0,0,0,0.45), ${accent}30)`,
                }}
              >
                <div className="w-4 h-4 rounded-full bg-white/30 mb-0.5" />
                <div className="w-8 h-5 rounded-t-xl bg-white/20" />
              </div>
            )}
          </div>
        )}

        {/* Split-Screen Left Medallion */}
        {preset.layoutMode === 'split-screen' && (
          <div
            className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full flex items-center justify-center"
            style={{
              border: `1.5px solid ${accent}`,
              background: 'rgba(10,15,26,0.8)',
              boxShadow: `0 0 10px ${accent}55`,
            }}
          >
            <div className="w-5 h-2 rounded-full opacity-80" style={{ backgroundColor: accent }} />
          </div>
        )}

        {/* Centerpiece Composition */}
        {preset.layoutMode === 'centerpiece' && (
          <div className="flex flex-col items-center justify-center gap-1 px-3 z-10">
            <div
              className="w-7 h-7 rounded-full flex items-center justify-center"
              style={{ border: `1.5px solid ${accent}`, background: 'rgba(10,15,26,0.75)' }}
            >
              <div className="w-3.5 h-1.5 rounded-full" style={{ backgroundColor: accent }} />
            </div>
            <div className="w-20 h-2 rounded-full" style={{ backgroundColor: titleColor }} />
            <div className="w-12 h-1 rounded-full bg-white/55" />
            {preset.showAyahQuote && (
              <div
                className="mt-0.5 w-24 h-2.5 rounded-sm border"
                style={{ backgroundColor: 'rgba(18,13,6,0.85)', borderColor: `${accent}88` }}
              />
            )}
          </div>
        )}

        {/* Typography Stack (Reciter / Split / Cinematic) */}
        {preset.layoutMode !== 'centerpiece' && (
          <div
            className={`relative z-10 flex flex-col gap-1 ${
              isShorts
                ? 'mt-auto pb-2 px-1.5 items-center'
                : preset.layoutMode === 'split-screen'
                ? 'ml-[42%] mr-2.5 items-start'
                : preset.layoutMode === 'cinematic-hero'
                ? 'mx-auto items-center px-4'
                : isLeftPortrait
                ? 'ml-[42%] mr-2.5 items-start'
                : 'ml-2.5 mr-[42%] items-start'
            }`}
          >
            {preset.activeBadge && preset.activeBadge !== 'none' && (
              <span
                className="px-1.5 py-[1px] rounded-full text-[7px] font-bold"
                style={{ backgroundColor: `${accent}33`, color: accent, border: `1px solid ${accent}66` }}
              >
                •
              </span>
            )}
            <div
              className={`h-2 rounded-full ${isShorts ? 'w-11' : 'w-20'}`}
              style={{ backgroundColor: titleColor }}
            />
            <div
              className={`h-1.5 rounded-full opacity-80 ${isShorts ? 'w-8' : 'w-14'}`}
              style={{ backgroundColor: accent }}
            />
            {preset.showHookTitle && (
              <div className="mt-0.5 w-16 h-2 rounded bg-white/15 border border-white/15" />
            )}
            {preset.showAyahQuote && (
              <div
                className={`mt-0.5 h-2 rounded border ${isShorts ? 'w-12' : 'w-16'}`}
                style={{ backgroundColor: 'rgba(8,12,22,0.85)', borderColor: `${accent}66` }}
              />
            )}
          </div>
        )}
      </div>

      {/* Aspect ratio chip for Shorts presets */}
      {isShorts && (
        <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/75 border border-amber-500/40 text-[8px] font-bold text-amber-300">
          9:16
        </span>
      )}
    </div>
  );
};

export const ThumbnailTab: React.FC = () => {
  const {
    thumbnailConfig,
    updateThumbnailConfig,
    applyThumbnailPreset,
    syncThumbnailFromVideo,
    selectedThumbnailLayerId,
    setSelectedThumbnailLayerId,
    addThumbnailCustomLayer,
    updateThumbnailCustomLayer,
    removeThumbnailCustomLayer,
    reorderThumbnailCustomLayer,
    savedThumbnailTemplates,
    saveCurrentThumbnailAsTemplate,
    applySavedThumbnailTemplate,
    deleteSavedThumbnailTemplate,
    config,
    ayahs,
    totalDurationInFrames,
    reciters,
    customTimestamp,
  } = useStudioStore(
    useShallow((s) => ({
      thumbnailConfig: s.thumbnailConfig,
      updateThumbnailConfig: s.updateThumbnailConfig,
      applyThumbnailPreset: s.applyThumbnailPreset,
      syncThumbnailFromVideo: s.syncThumbnailFromVideo,
      selectedThumbnailLayerId: s.selectedThumbnailLayerId,
      setSelectedThumbnailLayerId: s.setSelectedThumbnailLayerId,
      addThumbnailCustomLayer: s.addThumbnailCustomLayer,
      updateThumbnailCustomLayer: s.updateThumbnailCustomLayer,
      removeThumbnailCustomLayer: s.removeThumbnailCustomLayer,
      reorderThumbnailCustomLayer: s.reorderThumbnailCustomLayer,
      savedThumbnailTemplates: s.savedThumbnailTemplates,
      saveCurrentThumbnailAsTemplate: s.saveCurrentThumbnailAsTemplate,
      applySavedThumbnailTemplate: s.applySavedThumbnailTemplate,
      deleteSavedThumbnailTemplate: s.deleteSavedThumbnailTemplate,
      config: s.config,
      ayahs: s.ayahs,
      totalDurationInFrames: s.totalDurationInFrames,
      reciters: s.reciters,
      customTimestamp: s.customTimestamp,
    }))
  );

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
    'presets' | 'layers' | 'reciter' | 'layout' | 'background' | 'scripture' | 'hook' | 'badges'
  >('presets');
  const [presetCategory, setPresetCategory] = useState<'all' | ThumbnailPresetCategory>('all');
  const [isCapturingFrame, setIsCapturingFrame] = useState(false);
  const [newTemplateName, setNewTemplateName] = useState('');

  const positiveAyahs = useMemo(
    () => (ayahs || []).filter((a) => !a.isInterstitial && a.ayah > 0),
    [ayahs]
  );

  const handleAddCustomImageLayer = async () => {
    const api = window.electronAPI;
    if (!api) return;
    const selected = await api.selectMediaFile('image');
    if (selected) {
      addThumbnailCustomLayer({
        id: `layer_img_${Date.now()}`,
        name: selected.split(/[/\\]/).pop() || 'Image Overlay',
        kind: 'image',
        visible: true,
        x: 0.5,
        y: 0.5,
        scale: 1,
        opacity: 1,
        imageUrl: selected,
        borderRadius: 12,
        shadow: true,
      });
    }
  };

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
      const currentFrame = useStudioStore.getState().currentFrame;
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

        {/* Quick Actions: Capture Video Frame & Sync Video Style */}
        <div className="grid grid-cols-2 gap-1.5 mt-2">
          <button
            type="button"
            onClick={handleCaptureVideoFrame}
            disabled={isCapturingFrame}
            className="flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl bg-gray-900/90 hover:bg-gray-850 border border-gray-750 text-amber-300 font-semibold text-[11px] shadow-sm transition active:scale-[0.98] disabled:opacity-60"
            title="Grab the current visual frame from the video timeline as your thumbnail background"
          >
            {isCapturingFrame ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Camera className="w-3.5 h-3.5" />
            )}
            <span className="truncate">{isCapturingFrame ? 'Capturing...' : 'Grab Video Frame'}</span>
          </button>

          <button
            type="button"
            onClick={syncThumbnailFromVideo}
            className="flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-200 font-semibold text-[11px] shadow-sm transition active:scale-[0.98]"
            title="Sync color grade, blur, film grain, lattice, border & logo from your video settings"
          >
            <Wand2 className="w-3.5 h-3.5 text-amber-400" />
            <span className="truncate">Sync Video Look</span>
          </button>
        </div>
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

      {/* Sub-Section Navigation Pills (4x2 Grid) */}
      <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-gray-950 border border-gray-800 text-[10px] font-medium">
        {[
          { id: 'presets', label: 'Presets', icon: Star },
          { id: 'layers', label: 'Layers', icon: Layers },
          { id: 'reciter', label: 'Reciter', icon: UserCheck },
          { id: 'scripture', label: 'Title & Font', icon: Type },
          { id: 'background', label: 'Grade & BG', icon: ImageIcon },
          { id: 'layout', label: 'Layouts', icon: Columns },
          { id: 'hook', label: 'Hooks', icon: Sliders },
          { id: 'badges', label: 'Badges/Art', icon: Award },
        ].map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveSection(item.id as typeof activeSection)}
              className={`flex items-center justify-center gap-1 py-1.5 px-1 rounded-lg transition ${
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
      {/* 0. INTERACTIVE LAYER STACK & ADD ELEMENTS                 */}
      {/* ========================================================= */}
      {activeSection === 'layers' && (
        <div className="space-y-3.5">
          {/* Quick Add Elements Bar */}
          <div className="p-3 rounded-xl bg-gray-950/90 border border-gray-800 space-y-2">
            <span className="text-[11px] font-bold text-gray-200 block">Add Dignified Elements</span>
            <div className="grid grid-cols-2 gap-1.5 text-[11px]">
              <button
                type="button"
                onClick={() => {
                  updateThumbnailConfig({ showAyahQuote: true });
                  setSelectedThumbnailLayerId('ayah-quote');
                }}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-gray-900 hover:bg-gray-800 border border-gray-800 text-amber-300 font-semibold transition"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>+ Ayah Quote</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  addThumbnailCustomLayer({
                    id: `layer_svg_${Date.now()}`,
                    name: 'Bismillah Calligraphy',
                    kind: 'calligraphy-svg',
                    visible: true,
                    x: 0.5,
                    y: 0.16,
                    scale: 1,
                    opacity: 0.95,
                    svgAssetId: 'bismillah-thuluth',
                    tintColor: 'gold',
                    glow: true,
                  })
                }
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-gray-900 hover:bg-gray-800 border border-gray-800 text-emerald-300 font-semibold transition"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>+ Calligraphy SVG</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  addThumbnailCustomLayer({
                    id: `layer_txt_${Date.now()}`,
                    name: 'Custom Label',
                    kind: 'text',
                    visible: true,
                    x: 0.28,
                    y: 0.78,
                    scale: 1,
                    opacity: 1,
                    text: 'পবিত্র কুরআন তিলাওয়াত',
                    fontFamily: 'Hind Siliguri',
                    fontSize: 28,
                    fontWeight: 700,
                    color: '#FFFFFF',
                    materialFinish: 'champagne-ivory',
                    align: 'center',
                    bgPill: true,
                    bgColor: 'rgba(10, 15, 26, 0.85)',
                    stroke: false,
                  })
                }
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-gray-900 hover:bg-gray-800 border border-gray-800 text-sky-300 font-semibold transition"
              >
                <Type className="w-3.5 h-3.5" />
                <span>+ Custom Text</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  updateThumbnailConfig({ showChannelLogo: true });
                  setSelectedThumbnailLayerId('channel-logo');
                }}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-gray-900 hover:bg-gray-800 border border-gray-800 text-purple-300 font-semibold transition"
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>+ Channel Logo</span>
              </button>

              <button
                type="button"
                onClick={handleAddCustomImageLayer}
                className="col-span-2 flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-gray-900 hover:bg-gray-800 border border-gray-800 text-gray-200 font-semibold transition"
              >
                <Upload className="w-3.5 h-3.5 text-amber-400" />
                <span>+ Custom Overlay Image</span>
              </button>
            </div>
          </div>

          {/* Layer Stack List */}
          <div className="p-3 rounded-xl bg-gray-950/90 border border-gray-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-gray-200">Active Canvas Layers</span>
              <span className="text-[10px] text-gray-500">Click canvas or list</span>
            </div>

            <div className="space-y-1 max-h-56 overflow-y-auto pr-0.5">
              {/* Custom Overlay Layers (Top-most first in list) */}
              {[...(thumbnailConfig.customLayers || [])].reverse().map((layer) => {
                const isSel = selectedThumbnailLayerId === layer.id;
                return (
                  <div
                    key={layer.id}
                    onClick={() => setSelectedThumbnailLayerId(layer.id)}
                    className={`flex items-center justify-between px-2 py-1.5 rounded-lg border text-xs cursor-pointer transition ${
                      isSel
                        ? 'bg-amber-500/15 border-amber-500 text-white'
                        : 'bg-gray-900/70 border-gray-800 text-gray-300 hover:border-gray-700'
                    }`}
                  >
                    <span className="truncate font-medium flex-1">{layer.name}</span>
                    <div className="flex items-center gap-1 flex-shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          reorderThumbnailCustomLayer(layer.id, 'up');
                        }}
                        className="p-0.5 text-gray-400 hover:text-white"
                        title="Move Layer Up"
                      >
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          reorderThumbnailCustomLayer(layer.id, 'down');
                        }}
                        className="p-0.5 text-gray-400 hover:text-white"
                        title="Move Layer Down"
                      >
                        <ArrowDown className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          updateThumbnailCustomLayer(layer.id, { visible: !layer.visible });
                        }}
                        className="p-0.5 text-gray-400 hover:text-amber-300"
                        title="Show/Hide Layer"
                      >
                        {layer.visible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3 text-gray-600" />}
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          updateThumbnailCustomLayer(layer.id, { locked: !layer.locked });
                        }}
                        className="p-0.5 text-gray-400 hover:text-amber-300"
                        title="Lock/Unlock Layer"
                      >
                        {layer.locked ? <Lock className="w-3 h-3 text-amber-400" /> : <Unlock className="w-3 h-3" />}
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeThumbnailCustomLayer(layer.id);
                        }}
                        className="p-0.5 text-gray-400 hover:text-rose-400"
                        title="Delete Layer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                );
              })}

              {/* Built-In Composition Layers */}
              {[
                { id: 'channel-logo', label: 'Channel Logo', active: Boolean(thumbnailConfig.showChannelLogo && config.logoPath) },
                { id: 'ayah-quote', label: 'Featured Ayah Quote', active: Boolean(thumbnailConfig.showAyahQuote) },
                { id: 'badge', label: 'Status Badge', active: thumbnailConfig.activeBadge !== 'none' || Boolean(thumbnailConfig.showHookTitle) },
                { id: 'hook-card', label: 'Hook Banner', active: Boolean(thumbnailConfig.showHookTitle) },
                { id: 'title-block', label: 'Surah Title & Reciter', active: true },
                { id: 'calligraphy', label: 'Calligraphy Emblem', active: thumbnailConfig.showSurahCalligraphy !== false },
                { id: 'reciter-portrait', label: 'Reciter Portrait', active: thumbnailConfig.showReciterPortrait !== false },
              ].map((item) => {
                const t = thumbnailConfig.layerTransforms?.[item.id];
                const isSel = selectedThumbnailLayerId === item.id;
                const hasOffset = Boolean(t && (t.offsetX !== 0 || t.offsetY !== 0 || (t.scale ?? 1) !== 1));
                return (
                  <div
                    key={item.id}
                    onClick={() => setSelectedThumbnailLayerId(item.id)}
                    className={`flex items-center justify-between px-2 py-1.5 rounded-lg border text-xs cursor-pointer transition ${
                      isSel
                        ? 'bg-amber-500/15 border-amber-500 text-white'
                        : 'bg-gray-950 border-gray-800 text-gray-300 hover:border-gray-700'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 truncate">
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          item.active && !t?.hidden ? 'bg-emerald-400' : 'bg-gray-600'
                        }`}
                      />
                      <span className="truncate">{item.label}</span>
                    </div>
                    <div className="flex items-center gap-1 flex-shrink-0">
                      {hasOffset && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            const nextTransforms = { ...(thumbnailConfig.layerTransforms || {}) };
                            delete nextTransforms[item.id];
                            updateThumbnailConfig({ layerTransforms: nextTransforms });
                          }}
                          className="p-0.5 text-amber-400 hover:text-amber-300"
                          title="Reset Position & Scale"
                        >
                          <RotateCcw className="w-3 h-3" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          const prev = thumbnailConfig.layerTransforms?.[item.id] || { offsetX: 0, offsetY: 0, scale: 1 };
                          updateThumbnailConfig({
                            layerTransforms: {
                              ...(thumbnailConfig.layerTransforms || {}),
                              [item.id]: { ...prev, hidden: !prev.hidden },
                            },
                          });
                        }}
                        className="p-0.5 text-gray-400 hover:text-amber-300"
                        title="Show/Hide Layer"
                      >
                        {t?.hidden ? <EyeOff className="w-3 h-3 text-gray-600" /> : <Eye className="w-3 h-3" />}
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          const prev = thumbnailConfig.layerTransforms?.[item.id] || { offsetX: 0, offsetY: 0, scale: 1 };
                          updateThumbnailConfig({
                            layerTransforms: {
                              ...(thumbnailConfig.layerTransforms || {}),
                              [item.id]: { ...prev, locked: !prev.locked },
                            },
                          });
                        }}
                        className="p-0.5 text-gray-400 hover:text-amber-300"
                        title="Lock/Unlock Drag"
                      >
                        {t?.locked ? <Lock className="w-3 h-3 text-amber-400" /> : <Unlock className="w-3 h-3" />}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Context-Sensitive Selected Layer Inspector */}
          {selectedThumbnailLayerId && (() => {
            const custom = (thumbnailConfig.customLayers || []).find((l) => l.id === selectedThumbnailLayerId);
            if (custom) {
              return (
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/40 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-amber-300">Selected: {custom.name}</span>
                    <button
                      type="button"
                      onClick={() => updateThumbnailCustomLayer(custom.id, { x: 0.5, y: 0.5, scale: 1 })}
                      className="text-[10px] text-amber-300 hover:underline"
                    >
                      Center
                    </button>
                  </div>

                  {custom.kind === 'text' && (
                    <div className="space-y-2">
                      <input
                        value={custom.text || ''}
                        onChange={(e) => updateThumbnailCustomLayer(custom.id, { text: e.target.value })}
                        className="w-full bg-gray-900 border border-gray-800 rounded-lg px-2.5 py-1.5 text-xs text-white"
                      />
                      <div className="grid grid-cols-2 gap-1.5">
                        <select
                          value={custom.fontFamily || 'Hind Siliguri'}
                          onChange={(e) => updateThumbnailCustomLayer(custom.id, { fontFamily: e.target.value })}
                          className="bg-gray-900 border border-gray-800 rounded-lg px-2 py-1 text-[11px] text-white"
                        >
                          {THUMBNAIL_FONT_OPTIONS.map((f) => (
                            <option key={f.id} value={f.id}>
                              {f.label}
                            </option>
                          ))}
                        </select>
                        <select
                          value={custom.materialFinish || 'liquid-gold'}
                          onChange={(e) =>
                            updateThumbnailCustomLayer(custom.id, { materialFinish: e.target.value as TextMaterialFinish })
                          }
                          className="bg-gray-900 border border-gray-800 rounded-lg px-2 py-1 text-[11px] text-white"
                        >
                          {TEXT_MATERIAL_FINISH_OPTIONS.map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="flex items-center justify-between text-[11px]">
                        <label className="flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(custom.bgPill)}
                            onChange={(e) => updateThumbnailCustomLayer(custom.id, { bgPill: e.target.checked })}
                            className="accent-amber-500"
                          />
                          <span>Backdrop Pill</span>
                        </label>
                        {custom.materialFinish === 'custom' && (
                          <input
                            type="color"
                            value={custom.color || '#FFFFFF'}
                            onChange={(e) => updateThumbnailCustomLayer(custom.id, { color: e.target.value })}
                            className="w-7 h-6 bg-transparent cursor-pointer"
                          />
                        )}
                      </div>
                    </div>
                  )}

                  {custom.kind === 'calligraphy-svg' && (
                    <div className="space-y-2">
                      <select
                        value={custom.svgAssetId || 'bismillah-thuluth'}
                        onChange={(e) => {
                          const asset = CALLIGRAPHY_SVG_ASSETS.find((a) => a.id === e.target.value);
                          updateThumbnailCustomLayer(custom.id, {
                            svgAssetId: e.target.value as CalligraphySvgId,
                            name: asset?.label || custom.name,
                          });
                        }}
                        className="w-full bg-gray-900 border border-gray-800 rounded-lg px-2 py-1.5 text-xs text-white"
                      >
                        {CALLIGRAPHY_SVG_ASSETS.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.label}
                          </option>
                        ))}
                      </select>
                      <div className="flex items-center justify-between text-[11px]">
                        <button
                          type="button"
                          onClick={() => updateThumbnailCustomLayer(custom.id, { tintColor: 'gold' })}
                          className={`px-2 py-1 rounded border ${
                            custom.tintColor === 'gold'
                              ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                              : 'bg-gray-900 border-gray-800 text-gray-300'
                          }`}
                        >
                          24K Gold Tint
                        </button>
                        <input
                          type="color"
                          value={custom.tintColor && custom.tintColor !== 'gold' ? custom.tintColor : '#FFFFFF'}
                          onChange={(e) => updateThumbnailCustomLayer(custom.id, { tintColor: e.target.value })}
                          className="w-8 h-6 bg-transparent cursor-pointer"
                          title="Custom SVG Tint Color"
                        />
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <div>
                      <span className="text-[10px] text-gray-400 block">Scale ({Math.round(custom.scale * 100)}%)</span>
                      <input
                        type="range"
                        min={0.4}
                        max={2.4}
                        step={0.05}
                        value={custom.scale}
                        onChange={(e) => updateThumbnailCustomLayer(custom.id, { scale: parseFloat(e.target.value) })}
                        className="w-full accent-amber-500"
                      />
                    </div>
                    <div>
                      <span className="text-[10px] text-gray-400 block">Opacity ({Math.round(custom.opacity * 100)}%)</span>
                      <input
                        type="range"
                        min={0.15}
                        max={1.0}
                        step={0.05}
                        value={custom.opacity}
                        onChange={(e) => updateThumbnailCustomLayer(custom.id, { opacity: parseFloat(e.target.value) })}
                        className="w-full accent-amber-500"
                      />
                    </div>
                  </div>
                </div>
              );
            }

            if (selectedThumbnailLayerId === 'ayah-quote') {
              return (
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/40 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-amber-300">Featured Ayah Quote</span>
                    <input
                      type="checkbox"
                      checked={Boolean(thumbnailConfig.showAyahQuote)}
                      onChange={(e) => updateThumbnailConfig({ showAyahQuote: e.target.checked })}
                      className="accent-amber-500"
                    />
                  </div>
                  {positiveAyahs.length > 0 && (
                    <select
                      value={thumbnailConfig.ayahQuoteIndex ?? 0}
                      onChange={(e) =>
                        updateThumbnailConfig({
                          ayahQuoteIndex: parseInt(e.target.value, 10),
                          ayahQuoteArabicText: undefined,
                          ayahQuoteTranslationText: undefined,
                        })
                      }
                      className="w-full bg-gray-900 border border-gray-800 rounded-lg px-2 py-1.5 text-[11px] text-white"
                    >
                      {positiveAyahs.map((a, idx) => (
                        <option key={`${a.surah}-${a.ayah}-${idx}`} value={idx}>
                          Surah {a.surah} : Ayah {a.ayah} — {(a.primaryTranslation || '').slice(0, 38)}
                        </option>
                      ))}
                    </select>
                  )}
                  <div className="grid grid-cols-3 gap-1 text-[10px]">
                    {(['glass-plaque', 'mushaf-ribbon', 'clean-divider'] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => updateThumbnailConfig({ ayahQuoteStyle: st })}
                        className={`py-1 rounded border font-semibold ${
                          (thumbnailConfig.ayahQuoteStyle || 'glass-plaque') === st
                            ? 'bg-amber-500 text-black border-amber-400'
                            : 'bg-gray-900 border-gray-800 text-gray-300'
                        }`}
                      >
                        {st === 'glass-plaque' ? 'Glass' : st === 'mushaf-ribbon' ? 'Mushaf' : 'Minimal'}
                      </button>
                    ))}
                  </div>
                  <label className="flex items-center justify-between text-[11px] text-gray-300 cursor-pointer">
                    <span>Include Translation Line</span>
                    <input
                      type="checkbox"
                      checked={thumbnailConfig.ayahQuoteShowTranslation !== false}
                      onChange={(e) => updateThumbnailConfig({ ayahQuoteShowTranslation: e.target.checked })}
                      className="accent-amber-500"
                    />
                  </label>
                </div>
              );
            }

            if (selectedThumbnailLayerId === 'channel-logo') {
              return (
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/40 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-amber-300">Channel Logo Watermark</span>
                    <input
                      type="checkbox"
                      checked={Boolean(thumbnailConfig.showChannelLogo)}
                      onChange={(e) => updateThumbnailConfig({ showChannelLogo: e.target.checked })}
                      className="accent-amber-500"
                    />
                  </div>
                  {!config.logoPath && (
                    <p className="text-[10px] text-amber-200">
                      Set your channel logo in the Branding tab to display it here.
                    </p>
                  )}
                  <div className="grid grid-cols-3 gap-1 text-[10px]">
                    {(['top-left', 'top-right', 'bottom-left'] as const).map((pos) => (
                      <button
                        key={pos}
                        type="button"
                        onClick={() => updateThumbnailConfig({ channelLogoPosition: pos })}
                        className={`py-1 rounded border font-semibold ${
                          (thumbnailConfig.channelLogoPosition || 'top-left') === pos
                            ? 'bg-amber-500 text-black border-amber-400'
                            : 'bg-gray-900 border-gray-800 text-gray-300'
                        }`}
                      >
                        {pos}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-gray-300">
                    <span>24K Gold Ring</span>
                    <input
                      type="checkbox"
                      checked={thumbnailConfig.channelLogoGoldRing !== false}
                      onChange={(e) => updateThumbnailConfig({ channelLogoGoldRing: e.target.checked })}
                      className="accent-amber-500"
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-gray-300">
                    <span>Show @Handle Chip</span>
                    <input
                      type="checkbox"
                      checked={Boolean(thumbnailConfig.channelLogoShowHandle)}
                      onChange={(e) => updateThumbnailConfig({ channelLogoShowHandle: e.target.checked })}
                      className="accent-amber-500"
                    />
                  </div>
                </div>
              );
            }

            return null;
          })()}
        </div>
      )}

      {/* ========================================================= */}
      {/* 1. PRESETS GALLERY                                        */}
      {/* ========================================================= */}
      {activeSection === 'presets' && (
        <div className="space-y-4">
          {/* My Saved Channel Templates */}
          <div className="p-3 rounded-xl bg-gray-900/70 border border-gray-800 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Bookmark className="w-3.5 h-3.5 text-amber-400" />
                <span className="text-xs font-semibold text-gray-200">
                  My Saved Channel Templates
                </span>
              </div>
              <span className="text-[10px] text-gray-500">
                {savedThumbnailTemplates.length} saved
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={newTemplateName}
                onChange={(e) => setNewTemplateName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && newTemplateName.trim()) {
                    saveCurrentThumbnailAsTemplate(newTemplateName.trim());
                    setNewTemplateName('');
                  }
                }}
                placeholder="Template name (e.g. Channel Gold Look)"
                className="flex-1 min-w-0 bg-gray-950 border border-gray-800 rounded-lg px-2.5 py-1.5 text-xs text-gray-200 placeholder-gray-600 focus:outline-none focus:border-amber-500/60"
              />
              <button
                type="button"
                onClick={() => {
                  const trimmed = newTemplateName.trim() || `Template ${savedThumbnailTemplates.length + 1}`;
                  saveCurrentThumbnailAsTemplate(trimmed);
                  setNewTemplateName('');
                }}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-bold text-[11px] transition flex-shrink-0"
              >
                <Plus className="w-3 h-3 stroke-[2.5]" />
                <span>Save Look</span>
              </button>
            </div>

            {savedThumbnailTemplates.length > 0 && (
              <div className="space-y-1.5 max-h-40 overflow-y-auto pr-0.5">
                {savedThumbnailTemplates.map((tpl) => (
                  <div
                    key={tpl.id}
                    className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-gray-950/90 border border-gray-800/80"
                  >
                    <div className="min-w-0">
                      <div className="text-[11px] font-medium text-gray-200 truncate">
                        {tpl.name}
                      </div>
                      <div className="text-[9px] text-gray-500 truncate">
                        {tpl.config.preset || 'custom'} • {tpl.config.layoutMode || 'layout'}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 flex-shrink-0">
                      <button
                        type="button"
                        onClick={() => applySavedThumbnailTemplate(tpl.id)}
                        className="px-2 py-1 rounded bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 text-[10px] font-semibold transition"
                      >
                        Apply
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteSavedThumbnailTemplate(tpl.id)}
                        className="p-1 rounded text-gray-500 hover:text-red-400 hover:bg-gray-900 transition"
                        title="Delete saved template"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-gray-200">
              Ready-to-Go Thumbnail Presets
            </label>
            <span className="text-[10px] text-amber-400 font-medium">1-Click Pro Design</span>
          </div>

          {/* Preset Category Filter Pills */}
          <div className="flex flex-wrap gap-1">
            {PRESET_CATEGORY_TABS.map((cat) => {
              const count =
                cat.id === 'all'
                  ? THUMBNAIL_PRESET_OPTIONS.length
                  : THUMBNAIL_PRESET_OPTIONS.filter((p) => p.category === cat.id).length;
              const isActive = presetCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setPresetCategory(cat.id)}
                  className={`px-2 py-1 rounded-lg text-[10px] font-medium border transition ${
                    isActive
                      ? 'bg-amber-500 text-black border-amber-400 font-bold shadow-sm'
                      : 'bg-gray-950 border-gray-800 text-gray-400 hover:text-gray-200 hover:border-gray-700'
                  }`}
                >
                  {cat.label} ({count})
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {THUMBNAIL_PRESET_OPTIONS.filter(
              (p) => presetCategory === 'all' || p.category === presetCategory
            ).map((preset) => {
              const isSelected = thumbnailConfig.preset === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyThumbnailPreset(preset.id)}
                  title={preset.description}
                  className={`p-2 rounded-xl border text-left transition flex flex-col gap-2 ${
                    isSelected
                      ? 'bg-amber-500/15 border-amber-500/80 ring-1 ring-amber-500/40 shadow-lg'
                      : 'bg-gray-950/75 border-gray-800 hover:border-gray-700 hover:bg-gray-900/60'
                  }`}
                >
                  <div className="relative w-full">
                    <PresetMiniPreview preset={preset} />
                    {isSelected && (
                      <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-amber-500 text-black flex items-center justify-center shadow">
                        <Check className="w-2.5 h-2.5 stroke-[3]" />
                      </span>
                    )}
                  </div>

                  <div className="min-w-0 space-y-0.5">
                    <div className="text-[11px] font-bold text-white truncate flex items-center gap-1.5">
                      <span
                        className="w-2 h-2 rounded-full flex-shrink-0"
                        style={{ backgroundColor: preset.accentColor }}
                      />
                      <span className="truncate">{preset.name}</span>
                    </div>
                    <div className="text-[9px] text-gray-400 truncate">
                      {preset.subtitle}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1 mt-auto">
                    {preset.tags.slice(0, 3).map((tag) => (
                      <span
                        key={tag}
                        className="px-1.5 py-0.5 rounded bg-gray-900 border border-gray-800 text-[8.5px] text-gray-300 font-medium"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </button>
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
                  {(() => {
                    const activeReciter = resolveActiveReciterInfo(config, reciters);
                    const previewImg =
                      thumbnailConfig.reciterPortraitCustomUrl ||
                      (activeReciter?.local_img
                        ? `./${activeReciter.local_img.replace(/^\/+/, '')}`
                        : activeReciter?.img
                        ? getMediaUrl(activeReciter.img)
                        : undefined);
                    return previewImg ? (
                      <img
                        src={previewImg}
                        alt={activeReciter?.name || 'Reciter portrait'}
                        className="w-12 h-12 rounded-xl object-cover border border-amber-500/50 shadow-md flex-shrink-0 bg-gray-950"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-xl bg-gray-800 border border-gray-700 flex items-center justify-center text-gray-400 flex-shrink-0">
                        <User className="w-6 h-6" />
                      </div>
                    );
                  })()}
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-bold text-white truncate">
                      {thumbnailConfig.reciterNameText ||
                        resolveActiveReciterInfo(config, reciters)?.name ||
                        'Auto Reciter'}
                    </div>
                    <div className="text-[11px] text-amber-400/90 font-medium truncate">
                      {thumbnailConfig.bengaliReciterNameText ||
                        getResolvedReciterDisplayName(
                          resolveActiveReciterInfo(config, reciters),
                          'bn'
                        )}
                    </div>
                    <div className="text-[9px] text-gray-500 font-mono mt-0.5">
                      {thumbnailConfig.reciterPortraitSource === 'custom'
                        ? 'Custom Uploaded'
                        : resolveActiveReciterInfo(config, reciters)?.isCustom
                        ? 'Custom Reciter Profile'
                        : 'Ultra-HD Verified'}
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
                        : thumbnailConfig.reciterNameText ||
                          resolveActiveReciterInfo(config, reciters)?.name ||
                          ''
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
                  { id: 'right', label: 'Right Side', desc: 'Standard Bengali YouTube' },
                  { id: 'left', label: 'Left Side', desc: 'Classic Editorial Balance' },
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
                      desc: 'Seamless edge dissolve into background',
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
                  Dark gradient behind text area for clear legibility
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

          {/* Portrait Lighting & Warmth Match Card */}
          {thumbnailConfig.showReciterPortrait !== false && (
            <div className="p-3.5 rounded-xl bg-gray-950/80 border border-gray-800 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-white">Portrait Lighting Match</span>
                <button
                  type="button"
                  onClick={() =>
                    updateThumbnailConfig({
                      reciterPortraitExposure: 1.0,
                      reciterPortraitContrast: 1.0,
                      reciterPortraitSaturation: 1.0,
                      reciterPortraitWarmth: 0,
                      reciterPortraitRimColor: undefined,
                    })
                  }
                  className="text-[10px] text-amber-400 hover:underline flex items-center gap-1"
                >
                  <RotateCcw className="w-2.5 h-2.5" />
                  <span>Reset</span>
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2.5 text-[11px]">
                <div>
                  <span className="text-gray-400 block">Exposure ({Math.round((thumbnailConfig.reciterPortraitExposure ?? 1) * 100)}%)</span>
                  <input
                    type="range"
                    min={0.65}
                    max={1.35}
                    step={0.02}
                    value={thumbnailConfig.reciterPortraitExposure ?? 1.0}
                    onChange={(e) => updateThumbnailConfig({ reciterPortraitExposure: parseFloat(e.target.value) })}
                    className="w-full accent-amber-500"
                  />
                </div>
                <div>
                  <span className="text-gray-400 block">Contrast ({Math.round((thumbnailConfig.reciterPortraitContrast ?? 1) * 100)}%)</span>
                  <input
                    type="range"
                    min={0.75}
                    max={1.35}
                    step={0.02}
                    value={thumbnailConfig.reciterPortraitContrast ?? 1.0}
                    onChange={(e) => updateThumbnailConfig({ reciterPortraitContrast: parseFloat(e.target.value) })}
                    className="w-full accent-amber-500"
                  />
                </div>
                <div>
                  <span className="text-gray-400 block">Saturation ({Math.round((thumbnailConfig.reciterPortraitSaturation ?? 1) * 100)}%)</span>
                  <input
                    type="range"
                    min={0.4}
                    max={1.4}
                    step={0.02}
                    value={thumbnailConfig.reciterPortraitSaturation ?? 1.0}
                    onChange={(e) => updateThumbnailConfig({ reciterPortraitSaturation: parseFloat(e.target.value) })}
                    className="w-full accent-amber-500"
                  />
                </div>
                <div>
                  <span className="text-gray-400 block">Warmth ({thumbnailConfig.reciterPortraitWarmth ?? 0})</span>
                  <input
                    type="range"
                    min={-30}
                    max={30}
                    step={2}
                    value={thumbnailConfig.reciterPortraitWarmth ?? 0}
                    onChange={(e) => updateThumbnailConfig({ reciterPortraitWarmth: parseInt(e.target.value, 10) })}
                    className="w-full accent-amber-500"
                  />
                </div>
              </div>
            </div>
          )}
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
                name: 'Reciter Portrait & Liquid Gold',
                badge: 'RECITER FOCUS',
                desc: 'Prominent high-res reciter portrait on one side with directional shadow ramp and high-contrast Bengali/Arabic/Calligraphy typography.',
                icon: UserCheck,
              },
              {
                id: 'split-screen' as ThumbnailLayoutMode,
                name: 'Split-Screen Masterclass',
                badge: 'CALLIGRAPHY SPLIT',
                desc: 'Left side features a grand glowing calligraphy medallion; right side features stacked typography with frosted glass badges.',
                icon: Columns,
              },
              {
                id: 'centerpiece' as ThumbnailLayoutMode,
                name: 'Centerpiece Majesty',
                badge: 'ROYAL SACRED',
                desc: 'Symmetrical, iconic centered layout with radiant sunbeams, monumental Surah lettering, and sleek glassmorphic banner.',
                icon: Maximize,
              },
              {
                id: 'cinematic-hero' as ThumbnailLayoutMode,
                name: 'Cinematic Widescreen',
                badge: 'EDITORIAL LUXURY',
                desc: 'Deep atmospheric lower band with wide letter-spacing, delicate 1px gold hairline divider, and minimalist typography.',
                icon: Compass,
              },
              {
                id: 'high-impact-focus' as ThumbnailLayoutMode,
                name: 'Mobile Editorial Contrast',
                badge: 'MOBILE CLARITY',
                desc: 'Left vertical gold pillar, oversized auto-fit title fonts, and high-contrast banners tuned for 5-inch smartphone screens.',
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
          {/* Offline Studio Scene Backdrop Selector */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-gray-300 block">
                Offline Studio Scene Backdrop
              </label>
              <span className="text-[10px] text-emerald-400 font-medium">100% Procedural</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {THUMBNAIL_SCENE_OPTIONS.map((scene) => {
                const isSelected =
                  thumbnailConfig.bgType === 'gradient' &&
                  (thumbnailConfig.bgSceneStyle || 'mosque-bokeh') === scene.id;
                return (
                  <button
                    key={scene.id}
                    type="button"
                    onClick={() =>
                      updateThumbnailConfig({
                        bgType: 'gradient',
                        bgSceneStyle: scene.id,
                      })
                    }
                    title={scene.description}
                    className={`p-2 rounded-xl border text-left transition flex items-center gap-2 ${
                      isSelected
                        ? 'bg-amber-500/15 border-amber-500 text-amber-200 ring-1 ring-amber-500/30'
                        : 'bg-gray-900/75 border-gray-800 text-gray-300 hover:border-gray-700'
                    }`}
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-full flex-shrink-0 border border-white/20"
                      style={{ backgroundColor: scene.swatch }}
                    />
                    <span className="text-[11px] font-semibold truncate">{scene.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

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

          {/* Cinematic Color Grading & Sacred Atmosphere */}
          <div className="p-3.5 rounded-xl bg-gray-950/80 border border-gray-800 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-white flex items-center gap-1.5">
                <Palette className="w-3.5 h-3.5 text-amber-400" />
                <span>Color Grading & Atmosphere</span>
              </span>
              <button
                type="button"
                onClick={syncThumbnailFromVideo}
                className="text-[10px] text-amber-400 hover:underline flex items-center gap-1"
              >
                <Wand2 className="w-2.5 h-2.5" />
                <span>Sync Video</span>
              </button>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {COLOR_GRADE_PRESETS.map((g) => {
                const isSelected = (thumbnailConfig.bgColorGrade || 'natural') === g.id;
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => updateThumbnailConfig({ bgColorGrade: g.id as ColorGradePresetId })}
                    className={`p-1.5 rounded-lg border text-left transition flex items-center gap-1.5 ${
                      isSelected
                        ? 'bg-amber-500/15 border-amber-500 text-amber-200'
                        : 'bg-gray-900 border-gray-800 text-gray-400 hover:text-white'
                    }`}
                  >
                    <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: g.swatch }} />
                    <span className="text-[10px] font-semibold truncate">{g.name}</span>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-[11px] pt-1">
              <div>
                <span className="text-gray-400 block">Exposure ({Math.round((thumbnailConfig.bgExposure ?? 1) * 100)}%)</span>
                <input
                  type="range"
                  min={0.6}
                  max={1.4}
                  step={0.02}
                  value={thumbnailConfig.bgExposure ?? 1.0}
                  onChange={(e) => updateThumbnailConfig({ bgExposure: parseFloat(e.target.value) })}
                  className="w-full accent-amber-500"
                />
              </div>
              <div>
                <span className="text-gray-400 block">Contrast ({Math.round((thumbnailConfig.bgContrast ?? 1) * 100)}%)</span>
                <input
                  type="range"
                  min={0.7}
                  max={1.4}
                  step={0.02}
                  value={thumbnailConfig.bgContrast ?? 1.0}
                  onChange={(e) => updateThumbnailConfig({ bgContrast: parseFloat(e.target.value) })}
                  className="w-full accent-amber-500"
                />
              </div>
              <div>
                <span className="text-gray-400 block">Film Grain ({Math.round((thumbnailConfig.bgFilmGrain ?? 0) * 100)}%)</span>
                <input
                  type="range"
                  min={0}
                  max={0.25}
                  step={0.01}
                  value={thumbnailConfig.bgFilmGrain ?? 0}
                  onChange={(e) => updateThumbnailConfig({ bgFilmGrain: parseFloat(e.target.value) })}
                  className="w-full accent-amber-500"
                />
              </div>
              <div>
                <span className="text-gray-400 block">Lattice ({Math.round((thumbnailConfig.geometricLatticeOpacity ?? 0) * 100)}%)</span>
                <input
                  type="range"
                  min={0}
                  max={0.2}
                  step={0.01}
                  value={thumbnailConfig.geometricLatticeOpacity ?? 0}
                  onChange={(e) => updateThumbnailConfig({ geometricLatticeOpacity: parseFloat(e.target.value) })}
                  className="w-full accent-amber-500"
                />
              </div>
            </div>

            <div className="space-y-1 pt-1">
              <span className="text-[11px] text-gray-300 block">Manuscript Frame Border</span>
              <div className="grid grid-cols-3 gap-1.5 text-[10px]">
                {[
                  { id: 'none' as MushafThumbnailBorder, label: 'None' },
                  { id: 'hairline-gold' as MushafThumbnailBorder, label: 'Hairline Gold' },
                  { id: 'double-mushaf' as MushafThumbnailBorder, label: 'Double Mushaf' },
                ].map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => updateThumbnailConfig({ mushafBorderStyle: b.id })}
                    className={`py-1 rounded-lg border font-semibold ${
                      (thumbnailConfig.mushafBorderStyle || 'none') === b.id
                        ? 'bg-amber-500 text-black border-amber-400'
                        : 'bg-gray-900 border-gray-800 text-gray-300'
                    }`}
                  >
                    {b.label}
                  </button>
                ))}
              </div>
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
            <div className="grid grid-cols-2 gap-1.5">
              {[
                { id: 'bengali', label: 'বাংলা (Bengali)', desc: 'Classic Bengali Title' },
                { id: 'arabic', label: 'العربية (Arabic)', desc: 'RTL Uthmani Title' },
                { id: 'calligraphy-english', label: 'Calligraphy + EN', desc: 'Arabic Crest + English' },
                { id: 'english', label: 'English Only', desc: 'Clean Editorial' },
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

          {/* Bundled Font & Material Finish Controls */}
          <div className="p-3.5 rounded-xl bg-gray-950/80 border border-gray-800 space-y-3">
            <span className="text-xs font-semibold text-white block">Material Finish & Font Family</span>
            <div className="flex flex-wrap gap-1.5">
              {TEXT_MATERIAL_FINISH_OPTIONS.map((mat) => {
                const isSel = (thumbnailConfig.titleMaterialFinish || 'liquid-gold') === mat.id;
                return (
                  <button
                    key={mat.id}
                    type="button"
                    onClick={() =>
                      updateThumbnailConfig({
                        titleMaterialFinish: mat.id,
                        titleMetallicGold: mat.id === 'liquid-gold' || mat.id === 'champagne-ivory',
                        goldGradientText: mat.id === 'liquid-gold' || mat.id === 'champagne-ivory',
                      })
                    }
                    className={`px-2 py-1 rounded-lg border text-[10px] font-semibold flex items-center gap-1.5 transition ${
                      isSel
                        ? 'bg-amber-500/20 border-amber-500 text-white'
                        : 'bg-gray-900 border-gray-800 text-gray-400 hover:text-white'
                    }`}
                  >
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: mat.swatch }} />
                    <span>{mat.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div>
                <span className="text-gray-400 block mb-1">Display Font</span>
                <select
                  value={thumbnailConfig.titleFontFamily || 'Hind Siliguri'}
                  onChange={(e) => updateThumbnailConfig({ titleFontFamily: e.target.value })}
                  className="w-full bg-gray-900 border border-gray-800 rounded-lg px-2 py-1.5 text-[11px] text-white"
                >
                  {THUMBNAIL_FONT_OPTIONS.filter((f) => f.category !== 'arabic').map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <span className="text-gray-400 block mb-1">Arabic Script Font</span>
                <select
                  value={thumbnailConfig.arabicFontFamily || 'Amiri'}
                  onChange={(e) => updateThumbnailConfig({ arabicFontFamily: e.target.value })}
                  className="w-full bg-gray-900 border border-gray-800 rounded-lg px-2 py-1.5 text-[11px] text-white"
                >
                  {THUMBNAIL_FONT_OPTIONS.filter((f) => f.category === 'arabic').map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[11px] text-gray-300">
                <span>Letter Spacing</span>
                <span className="font-mono text-amber-400">{thumbnailConfig.titleLetterSpacing || 0}px</span>
              </div>
              <input
                type="range"
                min={-2}
                max={8}
                step={0.5}
                value={thumbnailConfig.titleLetterSpacing ?? 0}
                onChange={(e) => updateThumbnailConfig({ titleLetterSpacing: parseFloat(e.target.value) })}
                className="w-full accent-amber-500"
              />
            </div>
          </div>

          {/* Native Arabic Title Controls */}
          {thumbnailConfig.titleLanguageMode === 'arabic' && (
            <div className="p-3.5 rounded-xl bg-gradient-to-br from-emerald-500/10 via-gray-950/90 to-gray-950 border border-emerald-500/40 space-y-2.5">
              <span className="text-xs font-bold text-white block">العربية — Arabic Thumbnail Title</span>
              <input
                dir="rtl"
                value={
                  thumbnailConfig.arabicCustomTitleText ??
                  (isSalat && salatMeta ? salatMeta.combinedSurahsAr : `سُورَةُ ${surahMeta?.nameArabic || ''}`)
                }
                onChange={(e) => updateThumbnailConfig({ arabicCustomTitleText: e.target.value })}
                className="w-full bg-gray-900 border border-gray-800 rounded-lg px-3 py-2 text-sm text-white font-amiri focus:outline-none focus:border-emerald-500"
              />
              <input
                dir="rtl"
                value={
                  thumbnailConfig.arabicReciterNameText ??
                  getResolvedReciterDisplayName(resolveActiveReciterInfo(config, reciters), 'ar')
                }
                onChange={(e) => updateThumbnailConfig({ arabicReciterNameText: e.target.value })}
                placeholder="اسم القارئ"
                className="w-full bg-gray-900 border border-gray-800 rounded-lg px-3 py-1.5 text-xs text-white font-amiri focus:outline-none focus:border-emerald-500"
              />
            </div>
          )}

          {/* Bengali Typography Controls (Active when Bengali or Reciter-Focus) */}
          {(thumbnailConfig.titleLanguageMode === 'bengali' || !thumbnailConfig.titleLanguageMode) && (
            <div className="p-3.5 rounded-xl bg-gradient-to-br from-amber-500/10 via-gray-950/90 to-gray-950 border border-amber-500/40 space-y-3.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="p-1 rounded-lg bg-amber-500 text-black">
                    <Sparkles className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <span className="text-xs font-bold text-white block">বাংলা ইউটিউব টাইটেল (Bengali Title)</span>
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
                      const autoReciter = getResolvedReciterDisplayName(
                        resolveActiveReciterInfo(config, reciters),
                        'bn'
                      );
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
                      : getResolvedReciterDisplayName(
                          resolveActiveReciterInfo(config, reciters),
                          'bn'
                        )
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
                      <span className="text-[10px] text-gray-500">Adds 🎤 badge before reciter name</span>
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
            <span className="text-xs font-semibold text-white">Subtitle & Reflection Banner</span>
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
