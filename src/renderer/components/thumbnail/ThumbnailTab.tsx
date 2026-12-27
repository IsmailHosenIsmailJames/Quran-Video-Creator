import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useStudioStore, ThumbnailPresetScope } from '../../store/studio-store';
import {
  THUMBNAIL_PRESET_OPTIONS,
  THUMBNAIL_HOOK_SUGGESTIONS,
  THUMBNAIL_BADGE_PRESETS,
  CALLIGRAPHY_SVG_ASSETS,
  THUMBNAIL_FONT_OPTIONS,
  TEXT_STYLE_PRESETS,
  resolveLegacyFinishToTextStyle,
  THUMBNAIL_SCENE_OPTIONS,
  GLASS_EFFECT_OPTIONS,
  GlassEffectStyle,
  ThumbnailLayoutMode,
  ThumbnailPresetCategory,
  ThumbnailPresetOption,
  MushafThumbnailBorder,
  TextStyleConfig,
  CalligraphySvgId,
} from '../../../shared/thumbnail-types';
import { TextStyleStudioPanel } from './TextStyleStudioPanel';
import { BACKGROUND_PRESETS } from '../../../shared/constants';
import { COLOR_GRADE_PRESETS } from '../../../shared/visual-effects-utils';
import { getSurahByNumber, SURAHS_LIST } from '../../../shared/surahs';
import {
  resolveActiveReciterInfo,
  getResolvedReciterDisplayName,
} from '../../../shared/reciter-utils';
import { getMediaUrl } from '../../../shared/media-url';
import {
  ISLAMIC_PRACTICE_PRESETS,
  AUTHENTICITY_GRADE_META,
  getIslamicPracticeById,
} from '../../../shared/islamic-practices';
import {
  Sparkles,
  Camera,
  Upload,
  Image as ImageIcon,
  Type,
  Check,
  Columns,
  Maximize,
  Compass,
  Zap,
  UserCheck,
  User,
  RotateCcw,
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
  Droplets,
  LayoutGrid,
  Mountain,
  Square,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Move,
  Search,
} from 'lucide-react';
import { InspectorShell } from './inspector/InspectorShell';
import {
  ThumbnailPrimaryTab,
  getLayerDisplayLabel,
  isBuiltinLayerId,
  isThumbnailLayerHidden,
  isThumbnailLayerLocked,
} from './thumbnail-shortcuts';
import { getBengaliSurahTitle, getBengaliReciterName } from '../../../shared/surah-localization';
import { isSalatJammatManifest, ColorGradePresetId } from '../../../shared/types';
import { extractSalatMetadata } from '../../../shared/youtube-seo-generator';
import {
  captureBackgroundFrameWithStatus,
  sampleVideoFramesForPicker,
  SampledVideoFrame,
} from '../../utils/capture-video-frame';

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

        {/* Centerpiece / Scenic / Glass-Card / Spotlight Compositions */}
        {(preset.layoutMode === 'centerpiece' ||
          preset.layoutMode === 'scenic-hero' ||
          preset.layoutMode === 'glass-hero-card' ||
          preset.layoutMode === 'spotlight-aurora') && (
          <div
            className={`flex flex-col items-center justify-center gap-1 px-3 z-10 ${
              preset.layoutMode === 'glass-hero-card' || preset.glassHeroFrame
                ? 'mx-3 py-2 rounded-lg border border-white/25 bg-white/10 backdrop-blur-sm'
                : ''
            }`}
          >
            {preset.layoutMode === 'centerpiece' && (
              <div
                className="w-7 h-7 rounded-full flex items-center justify-center"
                style={{ border: `1.5px solid ${accent}`, background: 'rgba(10,15,26,0.75)' }}
              >
                <div className="w-3.5 h-1.5 rounded-full" style={{ backgroundColor: accent }} />
              </div>
            )}
            {preset.layoutMode === 'scenic-hero' && (
              <div className="w-8 h-1.5 rounded-full opacity-90" style={{ backgroundColor: '#FFFFFF' }} />
            )}
            <div className="w-20 h-2 rounded-full" style={{ backgroundColor: titleColor }} />
            <div className="w-12 h-1 rounded-full bg-white/60" />
            {preset.showAyahQuote && (
              <div
                className="mt-0.5 w-24 h-2.5 rounded-sm border"
                style={{ backgroundColor: 'rgba(18,13,6,0.85)', borderColor: `${accent}88` }}
              />
            )}
            {preset.channelLogoPosition === 'bottom-center' && (
              <div className="mt-1 w-10 h-1 rounded-full bg-white/45" />
            )}
          </div>
        )}

        {/* Bento Grid Preview */}
        {preset.layoutMode === 'bento-grid-hero' && (
          <div className="absolute inset-1.5 grid grid-cols-3 gap-1 z-10 pointer-events-none">
            <div className="col-span-2 rounded border border-white/20 bg-white/10 p-1.5 flex flex-col justify-center gap-1">
              <div className="w-14 h-2 rounded-full" style={{ backgroundColor: titleColor }} />
              <div className="w-10 h-1 rounded-full" style={{ backgroundColor: accent }} />
            </div>
            <div className="flex flex-col gap-1">
              <div className="flex-1 rounded border border-white/20 bg-white/10 flex items-center justify-center">
                <div className="w-4 h-4 rounded-full bg-white/30" />
              </div>
              <div className="flex-1 rounded border border-white/20 bg-white/10" />
            </div>
          </div>
        )}

        {/* Typography Stack (Reciter / Split / Cinematic / Split-Glass) */}
        {preset.layoutMode !== 'centerpiece' &&
          preset.layoutMode !== 'scenic-hero' &&
          preset.layoutMode !== 'glass-hero-card' &&
          preset.layoutMode !== 'spotlight-aurora' &&
          preset.layoutMode !== 'bento-grid-hero' && (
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
    sidebarAutoFollowSelection,
    setSidebarAutoFollowSelection,
    thumbnailFocusField,
    setThumbnailFocusField,
    removeOrHideThumbnailLayer,
    toggleThumbnailLayerVisibility,
    toggleThumbnailLayerLock,
    duplicateThumbnailLayer,
    resetThumbnailLayerTransform,
    centerThumbnailLayer,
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
      sidebarAutoFollowSelection: s.sidebarAutoFollowSelection,
      setSidebarAutoFollowSelection: s.setSidebarAutoFollowSelection,
      thumbnailFocusField: s.thumbnailFocusField,
      setThumbnailFocusField: s.setThumbnailFocusField,
      removeOrHideThumbnailLayer: s.removeOrHideThumbnailLayer,
      toggleThumbnailLayerVisibility: s.toggleThumbnailLayerVisibility,
      toggleThumbnailLayerLock: s.toggleThumbnailLayerLock,
      duplicateThumbnailLayer: s.duplicateThumbnailLayer,
      resetThumbnailLayerTransform: s.resetThumbnailLayerTransform,
      centerThumbnailLayer: s.centerThumbnailLayer,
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
  const [lastPrimaryTab, setLastPrimaryTab] = useState<ThumbnailPrimaryTab>('design');
  const [menuSearch, setMenuSearch] = useState('');
  const [presetCategory, setPresetCategory] = useState<'all' | ThumbnailPresetCategory>('all');
  const [thumbnailPresetScope, setThumbnailPresetScope] = useState<ThumbnailPresetScope>('design');
  const [practiceApplyAccentColor, setPracticeApplyAccentColor] = useState(false);

  const resetThumbnailLayerPositions = () => {
    const existing = thumbnailConfig.layerTransforms || {};
    const preserved: NonNullable<typeof thumbnailConfig.layerTransforms> = {};
    for (const [id, tr] of Object.entries(existing)) {
      if (tr?.hidden || tr?.locked) {
        preserved[id] = {
          offsetX: 0,
          offsetY: 0,
          scale: 1,
          ...(tr.hidden ? { hidden: true } : {}),
          ...(tr.locked ? { locked: true } : {}),
        };
      }
    }
    updateThumbnailConfig({ layerTransforms: preserved });
  };
  const [isCapturingFrame, setIsCapturingFrame] = useState(false);
  const [captureError, setCaptureError] = useState<string | null>(null);
  const [isSamplingFilmstrip, setIsSamplingFilmstrip] = useState(false);
  const [sampledFrames, setSampledFrames] = useState<SampledVideoFrame[]>([]);
  const [newTemplateName, setNewTemplateName] = useState('');
  const customTextInputRef = useRef<HTMLInputElement | null>(null);
  const primaryTitleInputRef = useRef<HTMLDivElement | null>(null);

  const openPrimaryTab = (tab: ThumbnailPrimaryTab) => {
    setLastPrimaryTab(tab);
    if (tab === 'design') setActiveSection('presets');
    else if (tab === 'elements') setActiveSection('layers');
    else if (tab === 'background') setActiveSection('background');
    else setActiveSection('reciter');
  };

  // AUTO-FOLLOW CANVAS SELECTION: Clicking any component on the canvas immediately jumps to its inspector!
  useEffect(() => {
    if (!sidebarAutoFollowSelection) return;
    if (!selectedThumbnailLayerId) return;

    if (selectedThumbnailLayerId === 'title-block' || selectedThumbnailLayerId === 'calligraphy') {
      setActiveSection('scripture');
    } else if (selectedThumbnailLayerId === 'reciter-portrait') {
      setActiveSection('reciter');
    } else if (selectedThumbnailLayerId === 'badge') {
      setActiveSection('badges');
    } else if (selectedThumbnailLayerId === 'hook-card') {
      setActiveSection('hook');
    } else if (
      selectedThumbnailLayerId === 'ayah-quote' ||
      selectedThumbnailLayerId === 'channel-logo' ||
      selectedThumbnailLayerId.startsWith('layer_')
    ) {
      setActiveSection('layers');
    }
  }, [selectedThumbnailLayerId, sidebarAutoFollowSelection]);

  // Double-click text auto-focus support
  useEffect(() => {
    if (thumbnailFocusField === 'text') {
      const t = setTimeout(() => {
        if (selectedThumbnailLayerId?.startsWith('layer_')) {
          customTextInputRef.current?.focus();
          customTextInputRef.current?.select();
        } else {
          primaryTitleInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
        setThumbnailFocusField(null);
      }, 60);
      return () => clearTimeout(t);
    }
  }, [thumbnailFocusField, selectedThumbnailLayerId, setThumbnailFocusField]);

  const QUICK_JUMP_ITEMS: Array<{ label: string; keywords: string; section: typeof activeSection; tab: ThumbnailPrimaryTab }> = [
    { label: 'Templates & Presets', keywords: 'template preset look design style starter', section: 'presets', tab: 'design' },
    { label: 'Layout & Glass Blur', keywords: 'layout glass blur frosted liquid deep hero card', section: 'layout', tab: 'design' },
    { label: 'Reciter Name & Portrait', keywords: 'reciter portrait photo qari face feather warmth rim', section: 'reciter', tab: 'brand' },
    { label: 'Surah Title, Font & 3D Gold', keywords: 'title surah font arabic bengali english pbr gold metal 3d shadow', section: 'scripture', tab: 'elements' },
    { label: 'Reflection Banner / Hook', keywords: 'banner hook subtitle quote card', section: 'hook', tab: 'elements' },
    { label: 'Background Photo & Grading', keywords: 'background backdrop photo filmstrip grain blur exposure contrast saturation gradient tint', section: 'background', tab: 'background' },
    { label: 'Badges, Arch & Atmosphere', keywords: 'badge status arch frame border corner watermark rays sparks decor', section: 'badges', tab: 'background' },
    { label: 'Layers & Custom Elements', keywords: 'layer add text image svg ayah logo stack order', section: 'layers', tab: 'elements' },
  ];

  const matchingJumps = menuSearch.trim()
    ? QUICK_JUMP_ITEMS.filter((item) => {
        const q = menuSearch.trim().toLowerCase();
        return item.label.toLowerCase().includes(q) || item.keywords.includes(q);
      })
    : [];

  const activePrimaryTab: ThumbnailPrimaryTab =
    activeSection === 'presets' || activeSection === 'layout'
      ? 'design'
      : activeSection === 'background' || activeSection === 'badges'
      ? 'background'
      : activeSection === 'reciter'
      ? 'brand'
      : 'elements';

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
    setCaptureError(null);
    try {
      const currentFrame = useStudioStore.getState().currentFrame;
      const result = await captureBackgroundFrameWithStatus(
        config,
        currentFrame,
        totalDurationInFrames
      );
      if (result.patch) {
        updateThumbnailConfig(result.patch);
      } else {
        setCaptureError(result.error || 'Could not capture a video frame at playhead.');
      }
    } catch (err: any) {
      setCaptureError(err?.message || 'Frame capture failed.');
    } finally {
      setIsCapturingFrame(false);
    }
  };

  const handleSampleFilmstrip = async () => {
    setIsSamplingFilmstrip(true);
    setCaptureError(null);
    try {
      const result = await sampleVideoFramesForPicker(config, totalDurationInFrames, 6);
      if (result.frames.length > 0) {
        setSampledFrames(result.frames);
      } else {
        setCaptureError(result.error || 'No video frames could be sampled.');
      }
    } catch (err: any) {
      setCaptureError(err?.message || 'Failed to sample video frames.');
    } finally {
      setIsSamplingFilmstrip(false);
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

        {/* Quick Actions: Capture Video Frame & Sync All from Video */}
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
            onClick={() => syncThumbnailFromVideo('all')}
            className="flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-200 font-semibold text-[11px] shadow-sm transition active:scale-[0.98]"
            title="Sync Surah, custom reciter names, portrait, aspect ratio, color grade, blur, border & logo from Video Editor"
          >
            <RefreshCw className="w-3.5 h-3.5 text-amber-400" />
            <span className="truncate">Sync All from Video</span>
          </button>
        </div>

        {/* Live Video Sync Status & Auto-Sync Toggle */}
        <div className="mt-2 pt-2 border-t border-amber-500/20 flex items-center justify-between gap-2 text-[10px]">
          <div className="min-w-0 text-gray-300 truncate">
            <span className="text-amber-300 font-semibold">Video:</span>{' '}
            <span>S{config.surahNumber}</span> •{' '}
            <span className="text-white font-medium">
              {resolveActiveReciterInfo(config, reciters)?.name || 'Reciter'}
            </span>
          </div>
          <label
            className="flex items-center gap-1.5 cursor-pointer flex-shrink-0 text-gray-300 hover:text-white"
            title="Automatically sync thumbnail when Surah or Custom Reciter Name changes in Video Editor"
          >
            <input
              type="checkbox"
              checked={thumbnailConfig.autoSyncWithVideo !== false}
              onChange={(e) => updateThumbnailConfig({ autoSyncWithVideo: e.target.checked })}
              className="w-3.5 h-3.5 accent-amber-500 rounded cursor-pointer"
            />
            <span className="font-semibold text-[10px]">Auto-Sync</span>
          </label>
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

      {/* Quick-Jump Search */}
      <div className="relative">
        <Search className="w-3.5 h-3.5 text-gray-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={menuSearch}
          onChange={(e) => setMenuSearch(e.target.value)}
          placeholder="Jump to setting (blur, gold, portrait, badge, font...)"
          className="w-full bg-gray-950/90 border border-gray-800 rounded-xl pl-8 pr-3 py-1.5 text-[11px] text-white placeholder-gray-500 focus:outline-none focus:border-amber-500/60"
        />
        {matchingJumps.length > 0 && (
          <div className="absolute left-0 right-0 mt-1 rounded-xl bg-gray-950/95 backdrop-blur-xl border border-gray-700 shadow-2xl z-30 py-1">
            {matchingJumps.map((item) => (
              <button
                key={item.section}
                type="button"
                onClick={() => {
                  setLastPrimaryTab(item.tab);
                  setActiveSection(item.section);
                  setMenuSearch('');
                }}
                className="w-full text-left px-3 py-1.5 text-[11px] text-gray-200 hover:bg-amber-500/20 hover:text-amber-200 flex items-center justify-between transition"
              >
                <span className="font-medium">{item.label}</span>
                <span className="text-[9px] uppercase text-gray-500">{item.tab}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Clean 4-Tab Primary Navigation */}
      <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-gray-950 border border-gray-800 text-[11px] font-semibold">
        {(
          [
            { id: 'design', label: 'Design', title: 'Templates, Layout & Global Glass Blur', icon: LayoutGrid },
            { id: 'elements', label: 'Elements', title: 'Add Elements, Title, Banner & Layer Tree', icon: Layers },
            { id: 'background', label: 'Backdrop', title: 'Background Photo, Filmstrip, Grading & Frames', icon: ImageIcon },
            { id: 'brand', label: 'Brand', title: 'Reciter Identity, Portrait & Channel Logo', icon: UserCheck },
          ] as Array<{ id: ThumbnailPrimaryTab; label: string; title: string; icon: any }>
        ).map((item) => {
          const Icon = item.icon;
          const isActive = activePrimaryTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setSelectedThumbnailLayerId(null);
                openPrimaryTab(item.id);
              }}
              title={item.title}
              className={`flex items-center justify-center gap-1 py-1.5 px-1 rounded-lg transition ${
                isActive
                  ? 'bg-amber-500 text-black font-bold shadow-sm'
                  : 'text-gray-400 hover:text-white hover:bg-gray-900'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Contextual Sub-Bar inside active primary tab (keeps every setting 1 click away with zero clutter) */}
      {!selectedThumbnailLayerId && activePrimaryTab === 'design' && (
        <div className="grid grid-cols-2 gap-1 bg-gray-900/70 p-0.5 rounded-lg border border-gray-800/80 text-[10px] font-semibold">
          <button
            type="button"
            onClick={() => setActiveSection('presets')}
            className={`py-1 rounded-md transition ${activeSection === 'presets' ? 'bg-gray-800 text-amber-300' : 'text-gray-400 hover:text-white'}`}
          >
            Templates & Saved Looks
          </button>
          <button
            type="button"
            onClick={() => setActiveSection('layout')}
            className={`py-1 rounded-md transition ${activeSection === 'layout' ? 'bg-gray-800 text-amber-300' : 'text-gray-400 hover:text-white'}`}
          >
            Layout & Glass Blur
          </button>
        </div>
      )}

      {!selectedThumbnailLayerId && activePrimaryTab === 'background' && (
        <div className="grid grid-cols-2 gap-1 bg-gray-900/70 p-0.5 rounded-lg border border-gray-800/80 text-[10px] font-semibold">
          <button
            type="button"
            onClick={() => setActiveSection('background')}
            className={`py-1 rounded-md transition ${activeSection === 'background' ? 'bg-gray-800 text-amber-300' : 'text-gray-400 hover:text-white'}`}
          >
            Scene, Photo & Grade
          </button>
          <button
            type="button"
            onClick={() => setActiveSection('badges')}
            className={`py-1 rounded-md transition ${activeSection === 'badges' ? 'bg-gray-800 text-amber-300' : 'text-gray-400 hover:text-white'}`}
          >
            Frames, Badges & Glow
          </button>
        </div>
      )}

      {!selectedThumbnailLayerId && activePrimaryTab === 'elements' && (
        <div className="grid grid-cols-3 gap-1 bg-gray-900/70 p-0.5 rounded-lg border border-gray-800/80 text-[10px] font-semibold">
          <button
            type="button"
            onClick={() => setActiveSection('layers')}
            className={`py-1 rounded-md transition ${activeSection === 'layers' ? 'bg-gray-800 text-amber-300' : 'text-gray-400 hover:text-white'}`}
          >
            Layers & Add
          </button>
          <button
            type="button"
            onClick={() => setActiveSection('scripture')}
            className={`py-1 rounded-md transition ${activeSection === 'scripture' ? 'bg-gray-800 text-amber-300' : 'text-gray-400 hover:text-white'}`}
          >
            Title & 3D Text
          </button>
          <button
            type="button"
            onClick={() => setActiveSection('hook')}
            className={`py-1 rounded-md transition ${activeSection === 'hook' ? 'bg-gray-800 text-amber-300' : 'text-gray-400 hover:text-white'}`}
          >
            Banner
          </button>
        </div>
      )}

      {/* Sticky Auto-Inspector Header whenever a Canvas Component is Selected */}
      {selectedThumbnailLayerId && (
        <InspectorShell
          title={getLayerDisplayLabel(selectedThumbnailLayerId, thumbnailConfig.customLayers)}
          subtitle={
            selectedThumbnailLayerId.startsWith('layer_')
              ? 'Custom Layer • Double-click text or use keyboard shortcuts'
              : 'Built-in Component • Press Del to hide, Ctrl+Z to undo'
          }
          isCustom={selectedThumbnailLayerId.startsWith('layer_')}
          isLocked={isThumbnailLayerLocked(thumbnailConfig, selectedThumbnailLayerId)}
          isHidden={isThumbnailLayerHidden(thumbnailConfig, selectedThumbnailLayerId)}
          autoFollow={sidebarAutoFollowSelection}
          onToggleAutoFollow={() => setSidebarAutoFollowSelection(!sidebarAutoFollowSelection)}
          onBack={() => {
            setSelectedThumbnailLayerId(null);
            openPrimaryTab(lastPrimaryTab);
          }}
          onCenter={() => centerThumbnailLayer(selectedThumbnailLayerId, 'both')}
          onDuplicate={() => duplicateThumbnailLayer(selectedThumbnailLayerId)}
          canDuplicate={
            selectedThumbnailLayerId.startsWith('layer_') ||
            ['title-block', 'badge', 'hook-card'].includes(selectedThumbnailLayerId)
          }
          onToggleLock={() => toggleThumbnailLayerLock(selectedThumbnailLayerId)}
          onToggleHide={() => toggleThumbnailLayerVisibility(selectedThumbnailLayerId)}
          onReset={() => resetThumbnailLayerTransform(selectedThumbnailLayerId)}
          onDelete={() => removeOrHideThumbnailLayer(selectedThumbnailLayerId)}
        >
          {isBuiltinLayerId(selectedThumbnailLayerId) && (
            <div className="flex flex-wrap gap-1">
              {selectedThumbnailLayerId === 'title-block' && (
                <span className="px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-[10px] text-amber-200">
                  Editing Surah Title & 3D PBR
                </span>
              )}
              {selectedThumbnailLayerId === 'calligraphy' && (
                <span className="px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-[10px] text-amber-200">
                  Editing Arabic Calligraphy
                </span>
              )}
              {selectedThumbnailLayerId === 'reciter-portrait' && (
                <span className="px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-[10px] text-amber-200">
                  Editing Reciter Portrait & Lighting
                </span>
              )}
            </div>
          )}
        </InspectorShell>
      )}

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
                        ref={customTextInputRef}
                        value={custom.text || ''}
                        onChange={(e) => updateThumbnailCustomLayer(custom.id, { text: e.target.value })}
                        className="w-full bg-gray-900 border border-gray-800 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500"
                      />
                        <select
                          value={custom.fontFamily || 'Hind Siliguri'}
                          onChange={(e) => updateThumbnailCustomLayer(custom.id, { fontFamily: e.target.value })}
                          className="w-full bg-gray-900 border border-gray-800 rounded-lg px-2 py-1 text-[11px] text-white"
                        >
                          {THUMBNAIL_FONT_OPTIONS.map((f) => (
                            <option key={f.id} value={f.id}>
                              {f.label}
                            </option>
                          ))}
                        </select>
                      <div className="pt-1 border-t border-gray-800/80">
                        <TextStyleStudioPanel
                          compact
                          sampleText={custom.text?.slice(0, 6) || 'সূরা'}
                          value={
                            custom.textStyle ||
                            resolveLegacyFinishToTextStyle(
                              custom.materialFinish || 'custom',
                              custom.color || '#FFFFFF'
                            )
                          }
                          onChange={(nextStyle: TextStyleConfig) =>
                            updateThumbnailCustomLayer(custom.id, {
                              textStyle: nextStyle,
                              materialFinish:
                                nextStyle.fillMode === 'solid'
                                  ? 'custom'
                                  : nextStyle.metallicKind === 'emerald-foil'
                                  ? 'emerald-jade'
                                  : 'liquid-gold',
                              color: nextStyle.solidColor || custom.color,
                            })
                          }
                        />
                      </div>
                      <div className="grid grid-cols-3 gap-1.5 text-[10px]">
                        <div>
                          <span className="text-gray-400 block">Size ({custom.fontSize || 34}px)</span>
                          <input
                            type="range"
                            min={14}
                            max={140}
                            step={2}
                            value={custom.fontSize || 34}
                            onChange={(e) =>
                              updateThumbnailCustomLayer(custom.id, { fontSize: parseInt(e.target.value, 10) })
                            }
                            className="w-full accent-amber-500"
                          />
                        </div>
                        <div>
                          <span className="text-gray-400 block">Weight</span>
                          <select
                            value={custom.fontWeight || 700}
                            onChange={(e) =>
                              updateThumbnailCustomLayer(custom.id, { fontWeight: parseInt(e.target.value, 10) })
                            }
                            className="w-full bg-gray-900 border border-gray-800 rounded px-1 py-0.5 text-[10px] text-white"
                          >
                            <option value={400}>Regular</option>
                            <option value={600}>SemiBold</option>
                            <option value={700}>Bold</option>
                            <option value={800}>ExtraBold</option>
                          </select>
                        </div>
                        <div>
                          <span className="text-gray-400 block">Align</span>
                          <select
                            value={custom.align || 'center'}
                            onChange={(e) =>
                              updateThumbnailCustomLayer(custom.id, {
                                align: e.target.value as 'left' | 'center' | 'right',
                              })
                            }
                            className="w-full bg-gray-900 border border-gray-800 rounded px-1 py-0.5 text-[10px] text-white"
                          >
                            <option value="left">Left</option>
                            <option value="center">Center</option>
                            <option value="right">Right</option>
                          </select>
                        </div>
                      </div>
                      <div className="flex items-center justify-between text-[11px] gap-2">
                        <label className="flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(custom.bgPill)}
                            onChange={(e) => updateThumbnailCustomLayer(custom.id, { bgPill: e.target.checked })}
                            className="accent-amber-500"
                          />
                          <span>Backdrop Pill</span>
                        </label>
                        <label className="flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(custom.isRtl)}
                            onChange={(e) => updateThumbnailCustomLayer(custom.id, { isRtl: e.target.checked })}
                            className="accent-amber-500"
                          />
                          <span>RTL</span>
                        </label>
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
              const qt = thumbnailConfig.layerTransforms?.['ayah-quote'] || { offsetX: 0, offsetY: 0, scale: 1 };
              const updateQuoteT = (patch: Partial<typeof qt>) =>
                updateThumbnailConfig({
                  layerTransforms: {
                    ...(thumbnailConfig.layerTransforms || {}),
                    'ayah-quote': { ...qt, ...patch },
                  },
                });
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
                  <div className="pt-2 border-t border-amber-500/20 space-y-1.5">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="text-amber-200 font-semibold">Position & Scale</span>
                      <button type="button" onClick={() => updateQuoteT({ offsetX: 0, offsetY: 0, scale: 1 })} className="text-amber-300 hover:underline">Reset</button>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-[10px]">
                      <div>
                        <span className="text-gray-400 block">X ({qt.offsetX}px)</span>
                        <input type="range" min={-300} max={300} step={4} value={qt.offsetX} onChange={(e) => updateQuoteT({ offsetX: parseInt(e.target.value, 10) })} className="w-full accent-amber-500" />
                      </div>
                      <div>
                        <span className="text-gray-400 block">Y ({qt.offsetY}px)</span>
                        <input type="range" min={-250} max={250} step={4} value={qt.offsetY} onChange={(e) => updateQuoteT({ offsetY: parseInt(e.target.value, 10) })} className="w-full accent-amber-500" />
                      </div>
                      <div>
                        <span className="text-gray-400 block">Scale ({Math.round((qt.scale ?? 1) * 100)}%)</span>
                        <input type="range" min={0.45} max={2.2} step={0.05} value={qt.scale ?? 1} onChange={(e) => updateQuoteT({ scale: parseFloat(e.target.value) })} className="w-full accent-amber-500" />
                      </div>
                    </div>
                  </div>
                </div>
              );
            }

            if (selectedThumbnailLayerId === 'channel-logo') {
              const lt = thumbnailConfig.layerTransforms?.['channel-logo'] || { offsetX: 0, offsetY: 0, scale: 1 };
              const updateLogoT = (patch: Partial<typeof lt>) =>
                updateThumbnailConfig({
                  layerTransforms: {
                    ...(thumbnailConfig.layerTransforms || {}),
                    'channel-logo': { ...lt, ...patch },
                  },
                });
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
                  <div className="grid grid-cols-4 gap-1 text-[10px]">
                    {(['top-left', 'top-right', 'bottom-left', 'bottom-center'] as const).map((pos) => (
                      <button
                        key={pos}
                        type="button"
                        onClick={() => updateThumbnailConfig({ channelLogoPosition: pos })}
                        className={`py-1 rounded border font-semibold truncate px-1 ${
                          (thumbnailConfig.channelLogoPosition || 'top-left') === pos
                            ? 'bg-amber-500 text-black border-amber-400'
                            : 'bg-gray-900 border-gray-800 text-gray-300'
                        }`}
                      >
                        {pos === 'bottom-center' ? 'bottom' : pos}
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
                  <div className="pt-2 border-t border-amber-500/20 space-y-1.5">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="text-amber-200 font-semibold">Position & Scale</span>
                      <button type="button" onClick={() => updateLogoT({ offsetX: 0, offsetY: 0, scale: 1 })} className="text-amber-300 hover:underline">Reset</button>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-[10px]">
                      <div>
                        <span className="text-gray-400 block">X ({lt.offsetX}px)</span>
                        <input type="range" min={-300} max={300} step={4} value={lt.offsetX} onChange={(e) => updateLogoT({ offsetX: parseInt(e.target.value, 10) })} className="w-full accent-amber-500" />
                      </div>
                      <div>
                        <span className="text-gray-400 block">Y ({lt.offsetY}px)</span>
                        <input type="range" min={-250} max={250} step={4} value={lt.offsetY} onChange={(e) => updateLogoT({ offsetY: parseInt(e.target.value, 10) })} className="w-full accent-amber-500" />
                      </div>
                      <div>
                        <span className="text-gray-400 block">Scale ({Math.round((lt.scale ?? 1) * 100)}%)</span>
                        <input type="range" min={0.45} max={2.2} step={0.05} value={lt.scale ?? 1} onChange={(e) => updateLogoT({ scale: parseFloat(e.target.value) })} className="w-full accent-amber-500" />
                      </div>
                    </div>
                  </div>
                </div>
              );
            }

            if (
              ['title-block', 'calligraphy', 'badge', 'hook-card', 'reciter-portrait', 'ayah-quote', 'channel-logo'].includes(
                selectedThumbnailLayerId
              )
            ) {
              const t = thumbnailConfig.layerTransforms?.[selectedThumbnailLayerId] || {
                offsetX: 0,
                offsetY: 0,
                scale: 1,
              };
              const labelMap: Record<string, string> = {
                'title-block': 'Surah Title & Reciter Block',
                calligraphy: 'Arabic Surah Calligraphy',
                badge: 'Status Eyebrow Badge',
                'hook-card': 'Hook / Subtitle Banner',
                'reciter-portrait': 'Reciter Portrait',
                'ayah-quote': 'Featured Ayah Quote',
                'channel-logo': 'Channel Logo & Dock',
              };
              const updateBuiltinTransform = (patch: Partial<typeof t>) => {
                updateThumbnailConfig({
                  layerTransforms: {
                    ...(thumbnailConfig.layerTransforms || {}),
                    [selectedThumbnailLayerId]: { ...t, ...patch },
                  },
                });
              };
              const calligNum = Math.max(
                1,
                Math.min(114, thumbnailConfig.surahCalligraphySurahNumber || config.surahNumber)
              );

              return (
                <div className="space-y-2.5">
                  {/* Universal Transform Sliders for Any Built-In Component */}
                  <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/40 space-y-2.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-amber-300 flex items-center gap-1.5 truncate">
                        <Move className="w-3.5 h-3.5 flex-shrink-0" />
                        <span className="truncate">{labelMap[selectedThumbnailLayerId] || selectedThumbnailLayerId}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => updateBuiltinTransform({ offsetX: 0, offsetY: 0, scale: 1 })}
                        className="text-[10px] text-amber-300 hover:underline flex-shrink-0"
                      >
                        Reset
                      </button>
                    </div>

                    <div className="grid grid-cols-3 gap-2 text-[10px]">
                      <div>
                        <span className="text-gray-400 block">X ({t.offsetX}px)</span>
                        <input
                          type="range"
                          min={-300}
                          max={300}
                          step={4}
                          value={t.offsetX}
                          onChange={(e) => updateBuiltinTransform({ offsetX: parseInt(e.target.value, 10) })}
                          className="w-full accent-amber-500"
                        />
                      </div>
                      <div>
                        <span className="text-gray-400 block">Y ({t.offsetY}px)</span>
                        <input
                          type="range"
                          min={-250}
                          max={250}
                          step={4}
                          value={t.offsetY}
                          onChange={(e) => updateBuiltinTransform({ offsetY: parseInt(e.target.value, 10) })}
                          className="w-full accent-amber-500"
                        />
                      </div>
                      <div>
                        <span className="text-gray-400 block">Scale ({Math.round((t.scale ?? 1) * 100)}%)</span>
                        <input
                          type="range"
                          min={0.45}
                          max={2.2}
                          step={0.05}
                          value={t.scale ?? 1}
                          onChange={(e) => updateBuiltinTransform({ scale: parseFloat(e.target.value) })}
                          className="w-full accent-amber-500"
                        />
                      </div>
                    </div>

                    {/* Layer-specific quick actions */}
                    {selectedThumbnailLayerId === 'calligraphy' && (
                      <div className="pt-2 border-t border-amber-500/20 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] text-gray-200 font-semibold">Calligraphy Surah (1–114)</span>
                          <button
                            type="button"
                            onClick={() =>
                              updateThumbnailConfig({
                                surahCalligraphyMode: 'ligature',
                                surahCalligraphySurahNumber: undefined,
                              })
                            }
                            className="text-[10px] text-amber-300 hover:underline"
                          >
                            Match Video (S{config.surahNumber})
                          </button>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              updateThumbnailConfig({
                                surahCalligraphyMode: 'ligature',
                                surahCalligraphySurahNumber: calligNum <= 1 ? 114 : calligNum - 1,
                              })
                            }
                            className="p-1.5 rounded bg-gray-900 border border-gray-800 text-gray-300 hover:text-white"
                          >
                            <ChevronLeft className="w-3.5 h-3.5" />
                          </button>
                          <select
                            value={calligNum}
                            onChange={(e) =>
                              updateThumbnailConfig({
                                surahCalligraphyMode: 'ligature',
                                surahCalligraphySurahNumber: Number(e.target.value),
                              })
                            }
                            className="flex-1 min-w-0 bg-gray-900 border border-gray-800 rounded px-2 py-1 text-[11px] text-white"
                          >
                            {SURAHS_LIST.map((s) => (
                              <option key={s.number} value={s.number}>
                                {s.number}. {s.nameTransliterated} ({s.nameArabic})
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() =>
                              updateThumbnailConfig({
                                surahCalligraphyMode: 'ligature',
                                surahCalligraphySurahNumber: calligNum >= 114 ? 1 : calligNum + 1,
                              })
                            }
                            className="p-1.5 rounded bg-gray-900 border border-gray-800 text-gray-300 hover:text-white"
                          >
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    )}

                    {selectedThumbnailLayerId === 'title-block' && (
                      <div className="pt-2 border-t border-amber-500/20 flex items-center justify-between gap-2">
                        <span className="text-[11px] text-gray-300">
                          Title Size ({(thumbnailConfig.titleFontSizeMultiplier || 1).toFixed(2)}x)
                        </span>
                        <input
                          type="range"
                          min={0.65}
                          max={1.5}
                          step={0.05}
                          value={thumbnailConfig.titleFontSizeMultiplier ?? 1.0}
                          onChange={(e) =>
                            updateThumbnailConfig({ titleFontSizeMultiplier: parseFloat(e.target.value) })
                          }
                          className="w-32 accent-amber-500"
                        />
                      </div>
                    )}

                    {selectedThumbnailLayerId === 'badge' && (
                      <div className="pt-2 border-t border-amber-500/20 space-y-1.5">
                        <input
                          type="text"
                          value={thumbnailConfig.badgeCustomText ?? ''}
                          onChange={(e) => updateThumbnailConfig({ badgeCustomText: e.target.value })}
                          placeholder="Custom badge text..."
                          className="w-full bg-gray-900 border border-gray-800 rounded px-2 py-1 text-[11px] text-white"
                        />
                      </div>
                    )}

                    {selectedThumbnailLayerId === 'hook-card' && (
                      <div className="pt-2 border-t border-amber-500/20 space-y-1.5">
                        <input
                          type="text"
                          value={thumbnailConfig.hookTitleText ?? ''}
                          onChange={(e) => updateThumbnailConfig({ hookTitleText: e.target.value })}
                          placeholder="Hook title..."
                          className="w-full bg-gray-900 border border-gray-800 rounded px-2 py-1 text-[11px] text-white"
                        />
                        <input
                          type="text"
                          value={thumbnailConfig.hookTitleSubtitle ?? ''}
                          onChange={(e) => updateThumbnailConfig({ hookTitleSubtitle: e.target.value })}
                          placeholder="Hook subtitle..."
                          className="w-full bg-gray-900 border border-gray-800 rounded px-2 py-1 text-[11px] text-white"
                        />
                      </div>
                    )}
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
          {/* 1-Click Match Video Look */}
          <div className="p-3 rounded-xl bg-gradient-to-r from-amber-500/12 via-gray-900/90 to-gray-900/70 border border-amber-500/35 flex items-center justify-between gap-2.5">
            <div className="min-w-0">
              <div className="text-xs font-bold text-white flex items-center gap-1.5">
                <RefreshCw className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>Match Video Look</span>
              </div>
              <p className="text-[10px] text-gray-400 mt-0.5 truncate">
                Pulls colors, frame, blur, grade & ratio from Video Editor (keeps your custom text).
              </p>
            </div>
            <button
              type="button"
              onClick={() => syncThumbnailFromVideo('look')}
              className="px-2.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-bold text-[11px] transition shrink-0 active:scale-95"
            >
              Match Look
            </button>
          </div>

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

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-semibold text-gray-200">
                Ready-to-Go Thumbnail Presets
              </label>
              <div className="flex items-center bg-gray-900 p-0.5 rounded-md border border-gray-800 text-[9px]">
                {(
                  [
                    { id: 'design', label: 'Layout + Style' },
                    { id: 'style', label: 'Style Only' },
                    { id: 'full', label: 'Full Reset' },
                  ] as Array<{ id: ThumbnailPresetScope; label: string }>
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setThumbnailPresetScope(opt.id)}
                    className={`px-1.5 py-0.5 rounded font-semibold transition ${
                      thumbnailPresetScope === opt.id
                        ? 'bg-amber-500 text-black'
                        : 'text-gray-400 hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
            <p className="text-[10px] text-gray-500 leading-tight">
              {thumbnailPresetScope === 'design'
                ? 'Applies the preset layout, portrait side, alignment, fonts & colors — keeps your text, aspect ratio & custom photo.'
                : thumbnailPresetScope === 'style'
                ? 'Updates colors, glass & glow only — keeps your layout, alignment, text, aspect ratio & photo.'
                : 'Replaces everything including text, layout, language mode, aspect ratio & photo adjustments.'}
            </p>

            {/* Quick Alignment, Vertical Anchor & Ratio Bar */}
            <div className="p-2 rounded-xl bg-gray-950/90 border border-gray-800/90 space-y-1.5">
              <div className="flex items-center justify-between gap-1.5 flex-wrap">
                <div className="flex items-center gap-1">
                  <span className="text-[9px] text-gray-500 font-semibold uppercase tracking-wide">Align</span>
                  <div className="flex items-center bg-gray-900 p-0.5 rounded-md border border-gray-800 text-[9px]">
                    {(['auto', 'left', 'center', 'right'] as const).map((al) => (
                      <button
                        key={al}
                        type="button"
                        onClick={() => updateThumbnailConfig({ titleTextAlign: al })}
                        className={`px-1.5 py-0.5 rounded font-semibold capitalize transition ${
                          (thumbnailConfig.titleTextAlign || 'auto') === al
                            ? 'bg-amber-500 text-black'
                            : 'text-gray-400 hover:text-white'
                        }`}
                      >
                        {al}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <span className="text-[9px] text-gray-500 font-semibold uppercase tracking-wide">V-Pos</span>
                  <div className="flex items-center bg-gray-900 p-0.5 rounded-md border border-gray-800 text-[9px]">
                    {(['top', 'center', 'bottom'] as const).map((vp) => (
                      <button
                        key={vp}
                        type="button"
                        onClick={() => updateThumbnailConfig({ titleVerticalAlign: vp })}
                        className={`px-1.5 py-0.5 rounded font-semibold capitalize transition ${
                          (thumbnailConfig.titleVerticalAlign || 'center') === vp
                            ? 'bg-amber-500 text-black'
                            : 'text-gray-400 hover:text-white'
                        }`}
                      >
                        {vp === 'center' ? 'Mid' : vp}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <div className="flex items-center justify-between gap-1.5 flex-wrap">
                <div className="flex items-center gap-1">
                  <span className="text-[9px] text-gray-500 font-semibold uppercase tracking-wide">Ratio</span>
                  <div className="flex items-center bg-gray-900 p-0.5 rounded-md border border-gray-800 text-[9px]">
                    {(
                      [
                        { id: '16:9', w: 1280, h: 720 },
                        { id: '9:16', w: 1080, h: 1920 },
                        { id: '1:1', w: 1080, h: 1080 },
                      ] as const
                    ).map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() =>
                          updateThumbnailConfig({ aspectRatio: r.id, width: r.w, height: r.h })
                        }
                        className={`px-1.5 py-0.5 rounded font-mono font-semibold transition ${
                          thumbnailConfig.aspectRatio === r.id
                            ? 'bg-amber-500 text-black'
                            : 'text-gray-400 hover:text-white'
                        }`}
                      >
                        {r.id}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  {(thumbnailConfig.layoutMode === 'reciter-focus' ||
                    thumbnailConfig.layoutMode === 'split-glass-hero' ||
                    thumbnailConfig.layoutMode === 'high-impact-focus') && (
                    <button
                      type="button"
                      onClick={() =>
                        updateThumbnailConfig({
                          reciterPortraitPosition:
                            (thumbnailConfig.reciterPortraitPosition || 'right') === 'right'
                              ? 'left'
                              : 'right',
                        })
                      }
                      className="px-1.5 py-0.5 rounded bg-gray-900 hover:bg-gray-800 border border-gray-800 text-[9px] font-semibold text-amber-300 transition"
                      title="Swap portrait and text column sides"
                    >
                      Swap Side
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={resetThumbnailLayerPositions}
                    className="px-1.5 py-0.5 rounded bg-gray-900 hover:bg-gray-800 border border-gray-800 text-[9px] font-semibold text-gray-300 hover:text-white transition"
                    title="Clear dragged offsets while keeping visibility, lock state, style & text"
                  >
                    Re-align
                  </button>
                </div>
              </div>
            </div>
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
                  onClick={() => applyThumbnailPreset(preset.id, { scope: thumbnailPresetScope })}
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
      {activeSection === 'reciter' && (() => {
        const langMode = thumbnailConfig.titleLanguageMode || 'bengali';
        const activeReciter = resolveActiveReciterInfo(config, reciters);
        const autoReciterBn = getResolvedReciterDisplayName(activeReciter, 'bn');
        const autoReciterAr = getResolvedReciterDisplayName(activeReciter, 'ar');
        const autoReciterEn = activeReciter?.name || 'Mishari Rashid Alafasy';

        const activeReciterFieldValue =
          langMode === 'bengali'
            ? thumbnailConfig.bengaliReciterNameText ?? autoReciterBn
            : langMode === 'arabic'
            ? thumbnailConfig.arabicReciterNameText ?? autoReciterAr
            : thumbnailConfig.reciterNameText ?? autoReciterEn;

        const handleActiveReciterNameChange = (val: string) => {
          if (langMode === 'bengali') {
            updateThumbnailConfig({ bengaliReciterNameText: val });
          } else if (langMode === 'arabic') {
            updateThumbnailConfig({ arabicReciterNameText: val });
          } else {
            updateThumbnailConfig({ reciterNameText: val || undefined });
          }
        };

        return (
        <div className="space-y-4">
          {/* Brand Sync & Language Mode Status Header */}
          <div className="px-3 py-2.5 rounded-xl bg-gray-900/80 border border-gray-800 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[11px] font-semibold text-gray-200 truncate">
                Video Reciter:{' '}
                <span className="text-amber-300">{activeReciter?.name || 'Not selected'}</span>
              </div>
              <div className="text-[10px] text-gray-400 mt-0.5">
                Editing mode:{' '}
                <span className="text-gray-200 font-medium capitalize">
                  {langMode === 'calligraphy-english' ? 'English' : langMode}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => syncThumbnailFromVideo('content')}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-200 font-semibold text-[11px] transition shrink-0"
              title="Re-sync Surah title, verses, reciter name & portrait from Video Editor"
            >
              <RefreshCw className="w-3 h-3 text-amber-400" />
              <span>Sync Content</span>
            </button>
          </div>

          {/* 1. Reciter Name & Subtitle Editor (Always visible, works in every language mode) */}
          <div className="p-3.5 rounded-xl bg-gradient-to-br from-amber-500/10 via-gray-950/90 to-gray-950 border border-amber-500/35 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-white block">
                  Reciter Name & Subtitle (রিসাইটারের নাম ও সাবটাইটেল)
                </span>
                <span className="text-[10px] text-gray-400">
                  Directly edits the reciter text shown on your thumbnail
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    updateThumbnailConfig({
                      reciterNameText: undefined,
                      reciterStyleText: undefined,
                      bengaliReciterNameText: undefined,
                      arabicReciterNameText: undefined,
                    })
                  }
                  className="text-[10px] text-amber-400 hover:text-amber-300 flex items-center gap-1 font-mono transition"
                  title="Reset reciter name & subtitle back to Video Editor"
                >
                  <RotateCcw className="w-2.5 h-2.5" />
                  <span>Auto</span>
                </button>
                <input
                  type="checkbox"
                  checked={thumbnailConfig.showReciterBadge !== false}
                  onChange={(e) => updateThumbnailConfig({ showReciterBadge: e.target.checked })}
                  className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
                  title="Show/Hide reciter credit on thumbnail"
                />
              </div>
            </div>

            {thumbnailConfig.showReciterBadge !== false && (
              <div className="space-y-2.5 pt-2 border-t border-gray-850">
                <div className="space-y-1">
                  <label className="text-[11px] text-gray-300 font-medium flex items-center justify-between">
                    <span>
                      Reciter Name ({langMode === 'bengali' ? 'বাংলা' : langMode === 'arabic' ? 'العربية' : 'English'})
                    </span>
                  </label>
                  <input
                    dir={langMode === 'arabic' ? 'rtl' : 'ltr'}
                    type="text"
                    value={activeReciterFieldValue}
                    onChange={(e) => handleActiveReciterNameChange(e.target.value)}
                    placeholder={langMode === 'bengali' ? 'যেমন: রাদ মুহাম্মদ আল কুরদি' : 'Reciter display name...'}
                    className="w-full bg-gray-900 border border-gray-800 rounded-lg px-3 py-1.5 text-xs text-white font-medium focus:ring-1 focus:ring-amber-500 focus:outline-none"
                  />
                </div>

                {langMode === 'bilingual' && (
                  <div className="space-y-1">
                    <label className="text-[11px] text-gray-300 font-medium block">
                      Reciter Name (বাংলা — Bilingual Second Part)
                    </label>
                    <input
                      type="text"
                      value={thumbnailConfig.bengaliReciterNameText ?? autoReciterBn}
                      onChange={(e) => updateThumbnailConfig({ bengaliReciterNameText: e.target.value })}
                      placeholder="বাংলা নাম..."
                      className="w-full bg-gray-900 border border-gray-800 rounded-lg px-3 py-1.5 text-xs text-white focus:ring-1 focus:ring-amber-500 focus:outline-none"
                    />
                  </div>
                )}

                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] text-gray-300 font-medium">
                      Reciter Subtitle / Style (সাবটাইটেল)
                    </label>
                    <label className="flex items-center gap-1.5 text-[10px] text-gray-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={thumbnailConfig.showReciterStyle !== false}
                        onChange={(e) => updateThumbnailConfig({ showReciterStyle: e.target.checked })}
                        className="accent-amber-500"
                      />
                      <span>Show</span>
                    </label>
                  </div>
                  <input
                    type="text"
                    value={thumbnailConfig.reciterStyleText ?? ''}
                    onChange={(e) =>
                      updateThumbnailConfig({ reciterStyleText: e.target.value || undefined })
                    }
                    placeholder="e.g. Murattal / হৃদয় জুড়ানো তিলাওয়াত / Imam & Qari"
                    className="w-full bg-gray-900 border border-gray-800 rounded-lg px-3 py-1.5 text-xs text-white focus:ring-1 focus:ring-amber-500 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-3 gap-2 items-center pt-1 text-[11px]">
                  <label className="flex items-center justify-between bg-gray-900/70 px-2 py-1.5 rounded-lg border border-gray-800 cursor-pointer">
                    <span className="text-gray-300">Mic 🎤</span>
                    <input
                      type="checkbox"
                      checked={thumbnailConfig.showMicIcon !== false}
                      onChange={(e) => updateThumbnailConfig({ showMicIcon: e.target.checked })}
                      className="accent-amber-500"
                    />
                  </label>
                  <div>
                    <div className="flex justify-between text-[10px] text-gray-400">
                      <span>Size</span>
                      <span className="font-mono text-amber-400">
                        {Math.round((thumbnailConfig.reciterFontSizeScale ?? 1.0) * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.7}
                      max={1.45}
                      step={0.05}
                      value={thumbnailConfig.reciterFontSizeScale ?? 1.0}
                      onChange={(e) =>
                        updateThumbnailConfig({ reciterFontSizeScale: parseFloat(e.target.value) })
                      }
                      className="w-full accent-amber-500"
                    />
                  </div>
                  <div className="flex items-center justify-between bg-gray-900/70 px-2 py-1 rounded-lg border border-gray-800">
                    <span className="text-[10px] text-gray-400">Color</span>
                    <input
                      type="color"
                      value={thumbnailConfig.reciterTextColor || '#F8FAFC'}
                      onChange={(e) => updateThumbnailConfig({ reciterTextColor: e.target.value })}
                      className="w-7 h-5 rounded border border-gray-700 bg-transparent cursor-pointer"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 2. Main Toggle & Portrait Source Picker */}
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
        );
      })()}

      {/* ========================================================= */}
      {/* 3. HERO ARCHETYPES & GLASS BLUR STUDIO                    */}
      {/* ========================================================= */}
      {activeSection === 'layout' && (
        <div className="space-y-4">
          {/* Title Alignment, Vertical Position & Quick Reset */}
          <div className="p-3.5 rounded-xl bg-gray-950/90 border border-gray-800 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-white">Title Alignment & Placement</span>
              <button
                type="button"
                onClick={resetThumbnailLayerPositions}
                className="px-2 py-0.5 rounded-md bg-gray-900 hover:bg-gray-800 border border-gray-700 text-[10px] font-semibold text-amber-300 transition"
              >
                Reset Positions
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <span className="text-[10px] text-gray-400">Horizontal Alignment</span>
                <div className="grid grid-cols-4 gap-0.5 bg-gray-900 p-0.5 rounded-lg border border-gray-800 text-[10px]">
                  {(['auto', 'left', 'center', 'right'] as const).map((al) => (
                    <button
                      key={al}
                      type="button"
                      onClick={() => updateThumbnailConfig({ titleTextAlign: al })}
                      className={`py-1 rounded font-semibold capitalize transition ${
                        (thumbnailConfig.titleTextAlign || 'auto') === al
                          ? 'bg-amber-500 text-black'
                          : 'text-gray-400 hover:text-white'
                      }`}
                    >
                      {al}
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-1">
                <span className="text-[10px] text-gray-400">Vertical Position</span>
                <div className="grid grid-cols-3 gap-0.5 bg-gray-900 p-0.5 rounded-lg border border-gray-800 text-[10px]">
                  {(['top', 'center', 'bottom'] as const).map((vp) => (
                    <button
                      key={vp}
                      type="button"
                      onClick={() => updateThumbnailConfig({ titleVerticalAlign: vp })}
                      className={`py-1 rounded font-semibold capitalize transition ${
                        (thumbnailConfig.titleVerticalAlign || 'center') === vp
                          ? 'bg-amber-500 text-black'
                          : 'text-gray-400 hover:text-white'
                      }`}
                    >
                      {vp === 'center' ? 'Mid' : vp}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Glass Blur Effects Studio */}
          <div className="p-3.5 rounded-xl bg-gray-950/90 border border-gray-800 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-white flex items-center gap-1.5">
                <Droplets className="w-3.5 h-3.5 text-sky-400" />
                <span>Glass Blur Effects Studio</span>
              </span>
              <span className="text-[10px] font-mono text-sky-300">
                Backdrop Blur
              </span>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {GLASS_EFFECT_OPTIONS.map((glass) => {
                const isSelected = (thumbnailConfig.glassStyle || 'deep-glass') === glass.id;
                return (
                  <button
                    key={glass.id}
                    type="button"
                    onClick={() =>
                      updateThumbnailConfig({
                        glassStyle: glass.id as GlassEffectStyle,
                        glassBlur: glass.defaultBlur,
                        glassOpacity: glass.defaultOpacity,
                        glassBorderOpacity: glass.defaultBorderOpacity,
                        glassGrainIntensity: glass.defaultGrain,
                      })
                    }
                    title={glass.description}
                    className={`p-2 rounded-xl border text-left transition flex items-center gap-2 ${
                      isSelected
                        ? 'bg-sky-500/15 border-sky-400 text-white ring-1 ring-sky-400/30'
                        : 'bg-gray-900/80 border-gray-800 text-gray-300 hover:border-gray-700'
                    }`}
                  >
                    <span
                      className="w-6 h-6 rounded-lg flex-shrink-0 border border-white/25 shadow-inner"
                      style={{ background: glass.swatchGradient }}
                    />
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold truncate">{glass.label}</div>
                      <div className="text-[9px] text-gray-400 truncate">{glass.subtitle}</div>
                    </div>
                  </button>
                );
              })}
            </div>

            {(thumbnailConfig.glassStyle || 'deep-glass') !== 'none' && (
              <div className="space-y-2.5 pt-2 border-t border-gray-800/80 text-[11px]">
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <div className="flex justify-between text-gray-400 mb-0.5">
                      <span>Blur Radius</span>
                      <span className="font-mono text-sky-300">{thumbnailConfig.glassBlur ?? 22}px</span>
                    </div>
                    <input
                      type="range"
                      min={4}
                      max={40}
                      step={1}
                      value={thumbnailConfig.glassBlur ?? 22}
                      onChange={(e) => updateThumbnailConfig({ glassBlur: parseInt(e.target.value, 10) })}
                      className="w-full accent-sky-400 cursor-pointer"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-gray-400 mb-0.5">
                      <span>Glass Opacity</span>
                      <span className="font-mono text-sky-300">
                        {Math.round((thumbnailConfig.glassOpacity ?? 0.42) * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.05}
                      max={0.85}
                      step={0.02}
                      value={thumbnailConfig.glassOpacity ?? 0.42}
                      onChange={(e) => updateThumbnailConfig({ glassOpacity: parseFloat(e.target.value) })}
                      className="w-full accent-sky-400 cursor-pointer"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-gray-400 mb-0.5">
                      <span>Rim Specular</span>
                      <span className="font-mono text-sky-300">
                        {Math.round((thumbnailConfig.glassBorderOpacity ?? 0.55) * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={thumbnailConfig.glassBorderOpacity ?? 0.55}
                      onChange={(e) => updateThumbnailConfig({ glassBorderOpacity: parseFloat(e.target.value) })}
                      className="w-full accent-sky-400 cursor-pointer"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-gray-400 mb-0.5">
                      <span>Corner Radius</span>
                      <span className="font-mono text-sky-300">{thumbnailConfig.glassCornerRadius ?? 20}px</span>
                    </div>
                    <input
                      type="range"
                      min={6}
                      max={38}
                      step={2}
                      value={thumbnailConfig.glassCornerRadius ?? 20}
                      onChange={(e) => updateThumbnailConfig({ glassCornerRadius: parseInt(e.target.value, 10) })}
                      className="w-full accent-sky-400 cursor-pointer"
                    />
                  </div>
                </div>

                {(thumbnailConfig.glassStyle === 'grainy-glass' ||
                  (thumbnailConfig.glassGrainIntensity ?? 0) > 0.1) && (
                  <div>
                    <div className="flex justify-between text-gray-400 mb-0.5">
                      <span>Frosted Grain Texture</span>
                      <span className="font-mono text-sky-300">
                        {Math.round((thumbnailConfig.glassGrainIntensity ?? 0.35) * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={thumbnailConfig.glassGrainIntensity ?? 0.35}
                      onChange={(e) => updateThumbnailConfig({ glassGrainIntensity: parseFloat(e.target.value) })}
                      className="w-full accent-sky-400 cursor-pointer"
                    />
                  </div>
                )}

                <div className="flex items-center justify-between gap-2 pt-1">
                  <label className="flex items-center gap-2 text-gray-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(thumbnailConfig.glassHeroFrame)}
                      onChange={(e) => updateThumbnailConfig({ glassHeroFrame: e.target.checked })}
                      className="w-3.5 h-3.5 accent-sky-400 rounded cursor-pointer"
                    />
                    <span>Wrap Center Hero in Glass Panel</span>
                  </label>

                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] text-gray-400">Tint</span>
                    <input
                      type="color"
                      value={thumbnailConfig.glassTintColor || thumbnailConfig.accentThemeColor || '#F59E0B'}
                      onChange={(e) => updateThumbnailConfig({ glassTintColor: e.target.value })}
                      className="w-7 h-5 rounded border border-gray-700 bg-transparent cursor-pointer"
                      title="Tinted Glass Color"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-gray-200">
              Web & Scenic Hero Layout Archetype
            </label>
            <span className="text-[10px] text-gray-400">10 Hero Styles</span>
          </div>

          <div className="grid grid-cols-1 gap-2.5">
            {[
              {
                id: 'scenic-hero' as ThumbnailLayoutMode,
                name: 'Scenic Nature Hero',
                badge: 'SCENIC HERO',
                desc: 'Lush waterfall/nature backdrop with Arabic calligraphy crest, massive condensed display title, wide-tracked subtitle, and centered bottom channel dock.',
                icon: Mountain,
              },
              {
                id: 'glass-hero-card' as ThumbnailLayoutMode,
                name: 'Floating Glass Hero Card',
                badge: 'LIQUID GLASS HERO',
                desc: 'Modern SaaS / Apple-inspired floating glassmorphic hero container over rich ambient light orbs with crisp typography and dividers.',
                icon: Square,
              },
              {
                id: 'bento-grid-hero' as ThumbnailLayoutMode,
                name: 'Bento Grid Hero',
                badge: 'BENTO GRID',
                desc: 'Linear/Vercel modular Bento Grid combining a main glass hero tile with stacked Reciter Portrait / Medallion and Ayah Quote glass tiles.',
                icon: LayoutGrid,
              },
              {
                id: 'split-glass-hero' as ThumbnailLayoutMode,
                name: 'Asymmetric Split Glass',
                badge: 'WEB SPLIT HERO',
                desc: 'Architectural frosted glass sidebar panel on one side paired with an open reciter portrait or scenic backdrop showcase.',
                icon: Columns,
              },
              {
                id: 'spotlight-aurora' as ThumbnailLayoutMode,
                name: 'Aurora Spotlight Hero',
                badge: 'AURORA HERO',
                desc: 'Raycast/Vercel dark spotlight beam illuminating monumental centered typography with a floating glassmorphic attribution dock.',
                icon: Sparkles,
              },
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
                desc: 'Left side features a grand glowing glass calligraphy medallion; right side features stacked typography with glass badges.',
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
                desc: 'Deep atmospheric stage with wide letter-spacing, delicate gold hairline divider, and minimalist editorial typography.',
                icon: Compass,
              },
              {
                id: 'high-impact-focus' as ThumbnailLayoutMode,
                name: 'Mobile Editorial Contrast',
                badge: 'MOBILE CLARITY',
                desc: 'Left vertical gold pillar, oversized auto-fit title fonts, and glass hook banners tuned for 5-inch smartphone screens.',
                icon: Zap,
              },
            ].map((layout) => {
              const isSelected = currentLayout === layout.id;
              const Icon = layout.icon;
              return (
                <div
                  key={layout.id}
                  onClick={() => {
                    const existing = thumbnailConfig.layerTransforms || {};
                    const preserved: NonNullable<typeof thumbnailConfig.layerTransforms> = {};
                    for (const [id, tr] of Object.entries(existing)) {
                      if (tr?.hidden || tr?.locked) {
                        preserved[id] = {
                          offsetX: 0,
                          offsetY: 0,
                          scale: 1,
                          ...(tr.hidden ? { hidden: true } : {}),
                          ...(tr.locked ? { locked: true } : {}),
                        };
                      }
                    }
                    updateThumbnailConfig({ layoutMode: layout.id, layerTransforms: preserved });
                  }}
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
            <button
              type="button"
              onClick={handleSampleFilmstrip}
              disabled={isSamplingFilmstrip}
              className="w-full flex items-center justify-center gap-1.5 py-1.5 rounded-lg bg-gray-900/90 border border-gray-800 hover:border-amber-500/40 text-[11px] text-amber-300 font-semibold transition disabled:opacity-60"
            >
              {isSamplingFilmstrip ? (
                <Loader2 className="w-3 h-3 animate-spin" />
              ) : (
                <Camera className="w-3 h-3" />
              )}
              <span>{isSamplingFilmstrip ? 'Sampling 6 frames...' : 'Pick from 6 Video Frames (Filmstrip)'}</span>
            </button>
            {captureError && (
              <p className="text-[10px] text-red-300 bg-red-950/60 border border-red-500/35 rounded-lg px-2 py-1">
                {captureError}
              </p>
            )}
            {sampledFrames.length > 0 && (
              <div className="grid grid-cols-3 gap-1.5 pt-1">
                {sampledFrames.map((f, idx) => (
                  <button
                    key={`${f.timeSec}-${idx}`}
                    type="button"
                    onClick={() => updateThumbnailConfig({ bgType: 'captured-frame', bgCapturedDataUrl: f.dataUrl })}
                    className="relative aspect-video rounded-md overflow-hidden border border-gray-800 hover:border-amber-400 transition group"
                    title={`Use frame at ${f.timeSec}s`}
                  >
                    <img src={f.dataUrl} alt={`Frame ${f.timeSec}s`} className="w-full h-full object-cover" />
                    <span className="absolute bottom-0.5 right-0.5 px-1 rounded bg-black/75 text-[9px] font-mono text-white">
                      {f.timeSec}s
                    </span>
                  </button>
                ))}
              </div>
            )}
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

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs text-gray-300">
                <span>Saturation</span>
                <span className="font-mono text-amber-400 font-semibold">
                  {Math.round((thumbnailConfig.bgSaturation ?? 1.0) * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={2}
                step={0.05}
                value={thumbnailConfig.bgSaturation ?? 1.0}
                onChange={(e) => updateThumbnailConfig({ bgSaturation: parseFloat(e.target.value) })}
                className="w-full accent-amber-500 cursor-pointer"
              />
            </div>

            <div className="pt-2 border-t border-gray-850 space-y-2">
              <div className="flex items-center justify-between text-[11px] text-gray-300">
                <span>Scene Gradient & Tint</span>
                <span className="font-mono text-amber-400">{thumbnailConfig.bgGradientAngle ?? 135}°</span>
              </div>
              <input
                type="range"
                min={0}
                max={360}
                step={5}
                value={thumbnailConfig.bgGradientAngle ?? 135}
                onChange={(e) => updateThumbnailConfig({ bgGradientAngle: parseInt(e.target.value, 10) })}
                className="w-full accent-amber-500 cursor-pointer"
              />
              <div className="grid grid-cols-3 gap-2 text-[10px] text-gray-400">
                <label className="flex items-center justify-between bg-gray-900 border border-gray-800 rounded px-1.5 py-1">
                  <span>Start</span>
                  <input
                    type="color"
                    value={thumbnailConfig.bgGradientFrom || '#0b0907'}
                    onChange={(e) => updateThumbnailConfig({ bgGradientFrom: e.target.value })}
                    className="w-4 h-4 bg-transparent cursor-pointer"
                  />
                </label>
                <label className="flex items-center justify-between bg-gray-900 border border-gray-800 rounded px-1.5 py-1">
                  <span>End</span>
                  <input
                    type="color"
                    value={thumbnailConfig.bgGradientTo || '#1c150c'}
                    onChange={(e) => updateThumbnailConfig({ bgGradientTo: e.target.value })}
                    className="w-4 h-4 bg-transparent cursor-pointer"
                  />
                </label>
                <label className="flex items-center justify-between bg-gray-900 border border-gray-800 rounded px-1.5 py-1">
                  <span>Tint</span>
                  <input
                    type="color"
                    value={thumbnailConfig.bgOverlayColor || '#050403'}
                    onChange={(e) => updateThumbnailConfig({ bgOverlayColor: e.target.value })}
                    className="w-4 h-4 bg-transparent cursor-pointer"
                  />
                </label>
              </div>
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
                onClick={() => syncThumbnailFromVideo('look')}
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
      {/* 4. TITLE, TEXT & CALLIGRAPHY                              */}
      {/* ========================================================= */}
      {activeSection === 'scripture' && (() => {
        const langMode = thumbnailConfig.titleLanguageMode || 'bengali';
        const activeReciter = resolveActiveReciterInfo(config, reciters);
        const autoReciterBn = getResolvedReciterDisplayName(activeReciter, 'bn');
        const autoReciterAr = getResolvedReciterDisplayName(activeReciter, 'ar');
        const autoReciterEn = activeReciter?.name || 'Mishari Rashid Alafasy';

        const autoSurahBn =
          isSalat && salatMeta
            ? salatMeta.combinedSurahsBn
            : getBengaliSurahTitle(config.surahNumber, thumbnailConfig.bengaliSurahPrefix ?? 'সূরা: ');
        const autoSurahAr =
          isSalat && salatMeta ? salatMeta.combinedSurahsAr : `سُورَةُ ${surahMeta?.nameArabic || ''}`;
        const autoSurahEn =
          isSalat && salatMeta
            ? salatMeta.combinedSurahsEn
            : `SURAH ${surahMeta?.nameTransliterated?.toUpperCase() || config.surahNumber}`;

        return (
        <div className="space-y-4">
          {/* Title Language & Style Mode Segmented Picker */}
          <div className="p-3.5 rounded-xl bg-gray-950/80 border border-gray-800 space-y-2.5">
            <label className="text-xs font-semibold text-gray-200 block">
              1. Title Language & Display Mode
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {[
                { id: 'bengali', label: 'বাংলা (Bengali)', desc: 'Classic Bengali Title' },
                { id: 'bilingual', label: 'বাংলা + English', desc: 'Dual Hero Stacked' },
                { id: 'arabic', label: 'العربية (Arabic)', desc: 'RTL Uthmani Title' },
                { id: 'calligraphy-english', label: 'Calligraphy + EN', desc: 'Arabic Crest + English' },
                { id: 'english', label: 'English Only', desc: 'Clean Editorial' },
              ].map((m) => {
                const isSelected = langMode === m.id;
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

          {/* 2. Quick Title, Subtitle & Reciter Text Editor (Top-level, zero hunting!) */}
          <div className="p-3.5 rounded-xl bg-gradient-to-br from-amber-500/10 via-gray-950/90 to-gray-950 border border-amber-500/40 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-white block">
                  2. Surah Title, Subtitle & Reciter Text
                </span>
                <span className="text-[10px] text-amber-300/90">
                  Edit any text shown on the thumbnail directly here
                </span>
              </div>
              <button
                type="button"
                onClick={() =>
                  updateThumbnailConfig({
                    bengaliSurahTitleText: undefined,
                    englishSurahNameText: undefined,
                    englishMeaningText: undefined,
                    arabicCustomTitleText: undefined,
                    reciterNameText: undefined,
                    bengaliReciterNameText: undefined,
                    arabicReciterNameText: undefined,
                    reciterStyleText: undefined,
                    ayahRangeBadgeText: undefined,
                  })
                }
                className="text-[10px] text-amber-400 hover:text-amber-300 flex items-center gap-1 font-mono transition"
                title="Reset all text fields back to Video Editor values"
              >
                <RotateCcw className="w-2.5 h-2.5" />
                <span>Reset Auto</span>
              </button>
            </div>

            {/* Primary Surah Title for Active Language */}
            {(langMode === 'bengali' || langMode === 'bilingual') && (
              <div className="space-y-1">
                <span className="text-[11px] text-gray-300 font-medium block">
                  সূরা টাইটেল (Bengali Title)
                </span>
                <input
                  type="text"
                  value={thumbnailConfig.bengaliSurahTitleText ?? autoSurahBn}
                  onChange={(e) => updateThumbnailConfig({ bengaliSurahTitleText: e.target.value })}
                  placeholder={autoSurahBn}
                  className="w-full bg-gray-900 border border-gray-800 rounded-lg px-3 py-1.5 text-sm text-white font-medium focus:outline-none focus:border-amber-500"
                />
              </div>
            )}

            {langMode === 'arabic' && (
              <div className="space-y-1">
                <span className="text-[11px] text-gray-300 font-medium block">
                  العنوان العربي (Arabic Surah Title)
                </span>
                <input
                  dir="rtl"
                  value={thumbnailConfig.arabicCustomTitleText ?? autoSurahAr}
                  onChange={(e) => updateThumbnailConfig({ arabicCustomTitleText: e.target.value })}
                  className="w-full bg-gray-900 border border-gray-800 rounded-lg px-3 py-1.5 text-sm text-white font-amiri focus:outline-none focus:border-emerald-500"
                />
              </div>
            )}

            {(langMode === 'english' || langMode === 'calligraphy-english' || langMode === 'bilingual') && (
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-gray-300 font-medium">
                    English Surah Title
                  </span>
                  <input
                    type="checkbox"
                    checked={thumbnailConfig.showEnglishSurahName !== false}
                    onChange={(e) => updateThumbnailConfig({ showEnglishSurahName: e.target.checked })}
                    className="w-3.5 h-3.5 accent-amber-500 rounded cursor-pointer"
                    title="Show/Hide English Surah Title"
                  />
                </div>
                {thumbnailConfig.showEnglishSurahName !== false && (
                  <input
                    type="text"
                    value={thumbnailConfig.englishSurahNameText ?? ''}
                    onChange={(e) =>
                      updateThumbnailConfig({ englishSurahNameText: e.target.value || undefined })
                    }
                    placeholder={`Auto: ${autoSurahEn}`}
                    className="w-full bg-gray-900 border border-gray-800 rounded-lg px-3 py-1.5 text-xs text-white focus:ring-1 focus:ring-amber-500 focus:outline-none"
                  />
                )}
              </div>
            )}

            {/* Subtitle / Meaning Line (Works in all modes) */}
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-gray-300 font-medium">
                  Title Subtitle / Meaning (সাবটাইটেল)
                </span>
                <label className="flex items-center gap-1.5 text-[10px] text-gray-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={thumbnailConfig.showEnglishMeaning !== false}
                    onChange={(e) => updateThumbnailConfig({ showEnglishMeaning: e.target.checked })}
                    className="accent-amber-500"
                  />
                  <span>Show</span>
                </label>
              </div>
              {thumbnailConfig.showEnglishMeaning !== false && (
                <input
                  type="text"
                  value={thumbnailConfig.englishMeaningText ?? ''}
                  onChange={(e) =>
                    updateThumbnailConfig({ englishMeaningText: e.target.value || undefined })
                  }
                  placeholder={
                    langMode === 'bengali'
                      ? 'Optional subtitle (e.g. সম্পূর্ণ তিলাওয়াত • অর্থসহ)'
                      : `Auto: "${surahMeta?.nameEnglish || ''}"`
                  }
                  className="w-full bg-gray-900 border border-gray-800 rounded-lg px-3 py-1.5 text-xs text-white focus:ring-1 focus:ring-amber-500 focus:outline-none"
                />
              )}
            </div>

            {/* Reciter Name & Reciter Subtitle (Synced with Reciter Tab) */}
            <div className="pt-2 border-t border-gray-800/80 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-amber-200">
                  Reciter Name & Subtitle (রিসাইটারের নাম ও সাবটাইটেল)
                </span>
                <input
                  type="checkbox"
                  checked={thumbnailConfig.showReciterBadge !== false}
                  onChange={(e) => updateThumbnailConfig({ showReciterBadge: e.target.checked })}
                  className="w-3.5 h-3.5 accent-amber-500 rounded cursor-pointer"
                  title="Show/Hide Reciter Line"
                />
              </div>
              {thumbnailConfig.showReciterBadge !== false && (
                <div className="grid grid-cols-1 gap-1.5">
                  <input
                    dir={langMode === 'arabic' ? 'rtl' : 'ltr'}
                    type="text"
                    value={
                      langMode === 'bengali'
                        ? thumbnailConfig.bengaliReciterNameText ?? autoReciterBn
                        : langMode === 'arabic'
                        ? thumbnailConfig.arabicReciterNameText ?? autoReciterAr
                        : thumbnailConfig.reciterNameText ?? autoReciterEn
                    }
                    onChange={(e) => {
                      const v = e.target.value;
                      if (langMode === 'bengali') {
                        updateThumbnailConfig({ bengaliReciterNameText: v });
                      } else if (langMode === 'arabic') {
                        updateThumbnailConfig({ arabicReciterNameText: v });
                      } else {
                        updateThumbnailConfig({ reciterNameText: v || undefined });
                      }
                    }}
                    placeholder="Reciter Name..."
                    className="w-full bg-gray-900 border border-gray-800 rounded-lg px-3 py-1.5 text-xs text-white focus:ring-1 focus:ring-amber-500 focus:outline-none"
                  />
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={thumbnailConfig.reciterStyleText ?? ''}
                      onChange={(e) =>
                        updateThumbnailConfig({ reciterStyleText: e.target.value || undefined })
                      }
                      placeholder="Reciter Subtitle (e.g. Murattal / হৃদয় জুড়ানো কণ্ঠ)"
                      className="flex-1 min-w-0 bg-gray-900 border border-gray-800 rounded-lg px-3 py-1.5 text-xs text-white focus:ring-1 focus:ring-amber-500 focus:outline-none"
                    />
                    <label className="flex items-center gap-1 text-[10px] text-gray-300 cursor-pointer flex-shrink-0">
                      <input
                        type="checkbox"
                        checked={thumbnailConfig.showReciterStyle !== false}
                        onChange={(e) => updateThumbnailConfig({ showReciterStyle: e.target.checked })}
                        className="accent-amber-500"
                      />
                      <span>Show</span>
                    </label>
                  </div>
                </div>
              )}
            </div>

            {/* Ayah Range Badge */}
            <div className="pt-2 border-t border-gray-800/80 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-gray-300 font-medium">Verse / Ayah Range Label</span>
                <input
                  type="checkbox"
                  checked={thumbnailConfig.showAyahRangeBadge !== false}
                  onChange={(e) => updateThumbnailConfig({ showAyahRangeBadge: e.target.checked })}
                  className="w-3.5 h-3.5 accent-amber-500 rounded cursor-pointer"
                />
              </div>
              {thumbnailConfig.showAyahRangeBadge !== false && (
                <input
                  type="text"
                  value={thumbnailConfig.ayahRangeBadgeText ?? ''}
                  onChange={(e) => updateThumbnailConfig({ ayahRangeBadgeText: e.target.value })}
                  placeholder={`Auto: Ayah ${config.fromAyah} - ${config.toAyah}`}
                  className="w-full bg-gray-900 border border-gray-800 rounded-lg px-3 py-1.5 text-xs text-white focus:ring-1 focus:ring-amber-500 focus:outline-none"
                />
              )}
            </div>
          </div>

          {/* 3. Bundled Font, Text Style, Gradients & Metallic Reflection Controls */}
          <div className="p-3.5 rounded-xl bg-gray-950/80 border border-gray-800 space-y-3">
            <TextStyleStudioPanel
              sampleText={
                langMode === 'arabic'
                  ? 'سورة'
                  : langMode === 'english' || langMode === 'calligraphy-english'
                  ? 'Surah'
                  : 'সূরা'
              }
              value={
                thumbnailConfig.titleTextStyle ||
                resolveLegacyFinishToTextStyle(
                  thumbnailConfig.titleMaterialFinish || 'liquid-gold',
                  thumbnailConfig.englishSurahNameColor
                )
              }
              onChange={(nextStyle: TextStyleConfig) =>
                updateThumbnailConfig({
                  titleTextStyle: nextStyle,
                  titleMaterialFinish:
                    nextStyle.fillMode === 'solid'
                      ? 'custom'
                      : nextStyle.metallicKind === 'emerald-foil'
                      ? 'emerald-jade'
                      : 'liquid-gold',
                  englishSurahNameColor: nextStyle.solidColor || thumbnailConfig.englishSurahNameColor,
                  titleMetallicGold: nextStyle.fillMode === 'metallic',
                  goldGradientText: nextStyle.fillMode !== 'solid',
                })
              }
            />

            {/* Optional Independent Style for Calligraphy Crest */}
            <div className="pt-2 border-t border-gray-800/80 space-y-2">
              <label className="flex items-center justify-between text-[11px] text-gray-300 cursor-pointer">
                <span>Separate Style for Arabic Crest</span>
                <input
                  type="checkbox"
                  checked={thumbnailConfig.calligraphyInheritTitleStyle === false}
                  onChange={(e) =>
                    updateThumbnailConfig({
                      calligraphyInheritTitleStyle: !e.target.checked,
                      calligraphyTextStyle:
                        e.target.checked && !thumbnailConfig.calligraphyTextStyle
                          ? TEXT_STYLE_PRESETS[1].style
                          : thumbnailConfig.calligraphyTextStyle,
                    })
                  }
                  className="accent-amber-500"
                />
              </label>
              {thumbnailConfig.calligraphyInheritTitleStyle === false && (
                <TextStyleStudioPanel
                  compact
                  sampleText="سورة"
                  value={thumbnailConfig.calligraphyTextStyle || TEXT_STYLE_PRESETS[0].style}
                  onChange={(nextCalligStyle: TextStyleConfig) =>
                    updateThumbnailConfig({ calligraphyTextStyle: nextCalligStyle })
                  }
                />
              )}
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

            <div className="space-y-2.5 pt-1 border-t border-gray-800/80">
              <div className="grid grid-cols-2 gap-2.5 text-[11px]">
                <div>
                  <div className="flex justify-between text-gray-300 mb-0.5">
                    <span>Title Size</span>
                    <span className="font-mono text-amber-400">
                      {(thumbnailConfig.titleFontSizeMultiplier || 1.0).toFixed(2)}x
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.65}
                    max={1.5}
                    step={0.05}
                    value={thumbnailConfig.titleFontSizeMultiplier ?? 1.0}
                    onChange={(e) =>
                      updateThumbnailConfig({ titleFontSizeMultiplier: parseFloat(e.target.value) })
                    }
                    className="w-full accent-amber-500 cursor-pointer"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-gray-300 mb-0.5">
                    <span>Letter Spacing</span>
                    <span className="font-mono text-amber-400">
                      {thumbnailConfig.titleLetterSpacing || 0}px
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-2}
                    max={8}
                    step={0.5}
                    value={thumbnailConfig.titleLetterSpacing ?? 0}
                    onChange={(e) =>
                      updateThumbnailConfig({ titleLetterSpacing: parseFloat(e.target.value) })
                    }
                    className="w-full accent-amber-500 cursor-pointer"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px] text-gray-300">
                <label className="flex items-center justify-between bg-gray-900/70 px-2.5 py-1.5 rounded-lg border border-gray-800 cursor-pointer">
                  <span>Show Mic Icon</span>
                  <input
                    type="checkbox"
                    checked={thumbnailConfig.showMicIcon !== false}
                    onChange={(e) => updateThumbnailConfig({ showMicIcon: e.target.checked })}
                    className="accent-amber-500"
                  />
                </label>
                <label className="flex items-center justify-between bg-gray-900/70 px-2.5 py-1.5 rounded-lg border border-gray-800 cursor-pointer">
                  <span>Accent Divider</span>
                  <input
                    type="checkbox"
                    checked={thumbnailConfig.showOrnamentalDivider !== false}
                    onChange={(e) => updateThumbnailConfig({ showOrnamentalDivider: e.target.checked })}
                    className="accent-amber-500"
                  />
                </label>
              </div>
            </div>
          </div>

          {/* Arabic Surah Calligraphy Studio (Any Surah 1–114, Custom Arabic Text, or SVG Emblem) */}
          {(() => {
            const calligMode = thumbnailConfig.surahCalligraphyMode || 'ligature';
            const calligSurahNum = Math.max(
              1,
              Math.min(114, thumbnailConfig.surahCalligraphySurahNumber || config.surahNumber)
            );
            const calligSurahMeta = getSurahByNumber(calligSurahNum);
            const isOverridden = Boolean(
              thumbnailConfig.surahCalligraphySurahNumber &&
                thumbnailConfig.surahCalligraphySurahNumber !== config.surahNumber
            );

            return (
              <div className="p-3.5 rounded-xl bg-gray-950/90 border border-amber-500/35 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="surah-calligraphy-title text-3xl text-amber-400 leading-none">
                      {calligMode === 'custom-text'
                        ? thumbnailConfig.surahCalligraphyCustomText || `سورة ${calligSurahMeta?.nameArabic || ''}`
                        : `surah${String(calligSurahNum).padStart(3, '0')}`}
                    </span>
                    <div className="min-w-0">
                      <span className="text-xs font-bold text-white block truncate">
                        Arabic Surah Calligraphy
                      </span>
                      <span className="text-[10px] text-gray-400 block truncate">
                        {calligMode === 'ligature'
                          ? `${calligSurahNum}. ${calligSurahMeta?.nameTransliterated}${isOverridden ? ' (Custom)' : ' (Video Surah)'}`
                          : calligMode === 'custom-text'
                          ? 'Custom Arabic Script'
                          : 'Vector SVG Ornament'}
                      </span>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={thumbnailConfig.showSurahCalligraphy !== false}
                    onChange={(e) => updateThumbnailConfig({ showSurahCalligraphy: e.target.checked })}
                    className="w-4 h-4 accent-amber-500 rounded cursor-pointer flex-shrink-0"
                  />
                </div>

                {thumbnailConfig.showSurahCalligraphy !== false && (
                  <div className="space-y-3 pt-2 border-t border-gray-850">
                    {/* Calligraphy Source Mode */}
                    <div className="grid grid-cols-3 gap-1 text-[10px]">
                      {[
                        { id: 'ligature', label: '114 Surahs' },
                        { id: 'custom-text', label: 'Custom Arabic' },
                        { id: 'svg-ornament', label: 'SVG Emblem' },
                      ].map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => updateThumbnailConfig({ surahCalligraphyMode: m.id as any })}
                          className={`py-1.5 rounded-lg border font-semibold transition ${
                            calligMode === m.id
                              ? 'bg-amber-500 text-black border-amber-400'
                              : 'bg-gray-900 border-gray-800 text-gray-300 hover:text-white'
                          }`}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>

                    {/* Mode 1: Any Surah 1-114 Picker */}
                    {calligMode === 'ligature' && (
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-gray-300 font-medium">Choose Calligraphy Surah</span>
                          <button
                            type="button"
                            onClick={() => updateThumbnailConfig({ surahCalligraphySurahNumber: undefined })}
                            className="text-[10px] text-amber-400 hover:underline flex items-center gap-1"
                            title="Sync calligraphy Surah with Video Editor Surah"
                          >
                            <RotateCcw className="w-2.5 h-2.5" />
                            <span>Match Video (S{config.surahNumber})</span>
                          </button>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              updateThumbnailConfig({
                                surahCalligraphySurahNumber: calligSurahNum <= 1 ? 114 : calligSurahNum - 1,
                              })
                            }
                            className="p-1.5 rounded-lg bg-gray-900 border border-gray-800 text-gray-300 hover:text-white"
                            title="Previous Surah"
                          >
                            <ChevronLeft className="w-3.5 h-3.5" />
                          </button>
                          <select
                            value={calligSurahNum}
                            onChange={(e) =>
                              updateThumbnailConfig({ surahCalligraphySurahNumber: Number(e.target.value) })
                            }
                            className="flex-1 min-w-0 bg-gray-900 border border-gray-800 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500"
                          >
                            {SURAHS_LIST.map((s) => (
                              <option key={s.number} value={s.number}>
                                {s.number}. {s.nameTransliterated} — {s.nameArabic}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() =>
                              updateThumbnailConfig({
                                surahCalligraphySurahNumber: calligSurahNum >= 114 ? 1 : calligSurahNum + 1,
                              })
                            }
                            className="p-1.5 rounded-lg bg-gray-900 border border-gray-800 text-gray-300 hover:text-white"
                            title="Next Surah"
                          >
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Mode 2: Custom Arabic Text */}
                    {calligMode === 'custom-text' && (
                      <div className="space-y-1.5">
                        <input
                          dir="rtl"
                          type="text"
                          value={
                            thumbnailConfig.surahCalligraphyCustomText ??
                            `سورة ${calligSurahMeta?.nameArabic || ''}`
                          }
                          onChange={(e) =>
                            updateThumbnailConfig({ surahCalligraphyCustomText: e.target.value })
                          }
                          placeholder="اكتب الخط العربي..."
                          className="w-full bg-gray-900 border border-gray-800 rounded-lg px-3 py-2 text-sm text-white font-amiri focus:outline-none focus:border-amber-500"
                        />
                        <div className="flex flex-wrap gap-1">
                          {[
                            'سُورَةُ الرَّحْمَٰن',
                            'تِلاوَةٌ خَاشِعَة',
                            'القُرْآنُ الكَرِيم',
                            'صَلاةُ التَّرَاوِيح',
                            'قِيَامُ اللَّيْل',
                          ].map((phrase) => (
                            <button
                              key={phrase}
                              type="button"
                              onClick={() => updateThumbnailConfig({ surahCalligraphyCustomText: phrase })}
                              className="px-2 py-0.5 rounded bg-gray-900 border border-gray-800 text-[10px] text-amber-200 hover:border-amber-500/50 font-amiri"
                            >
                              {phrase}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Mode 3: Bundled SVG Ornament */}
                    {calligMode === 'svg-ornament' && (
                      <select
                        value={thumbnailConfig.surahCalligraphySvgId || 'bismillah-thuluth'}
                        onChange={(e) =>
                          updateThumbnailConfig({ surahCalligraphySvgId: e.target.value as CalligraphySvgId })
                        }
                        className="w-full bg-gray-900 border border-gray-800 rounded-lg px-2.5 py-1.5 text-xs text-white"
                      >
                        {CALLIGRAPHY_SVG_ASSETS.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.label}
                          </option>
                        ))}
                      </select>
                    )}

                    <div className="space-y-1">
                      <div className="flex justify-between text-xs text-gray-300">
                        <span>Calligraphy Size Scale</span>
                        <span className="font-mono text-amber-400 font-semibold">
                          {(thumbnailConfig.surahCalligraphyScale || 1.15).toFixed(2)}x
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.55}
                        max={2.0}
                        step={0.05}
                        value={thumbnailConfig.surahCalligraphyScale ?? 1.15}
                        onChange={(e) =>
                          updateThumbnailConfig({ surahCalligraphyScale: parseFloat(e.target.value) })
                        }
                        className="w-full accent-amber-500 cursor-pointer"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[11px] text-gray-300">
                      <label className="flex items-center justify-between bg-gray-900/70 px-2.5 py-1.5 rounded-lg border border-gray-800 cursor-pointer">
                        <span>Medallion Frame</span>
                        <input
                          type="checkbox"
                          checked={thumbnailConfig.calligraphyMedallion !== false}
                          onChange={(e) =>
                            updateThumbnailConfig({ calligraphyMedallion: e.target.checked })
                          }
                          className="accent-amber-500"
                        />
                      </label>
                      <label className="flex items-center justify-between bg-gray-900/70 px-2.5 py-1.5 rounded-lg border border-gray-800 cursor-pointer">
                        <span>Crest Glow</span>
                        <input
                          type="checkbox"
                          checked={thumbnailConfig.surahCalligraphyGlow !== false}
                          onChange={(e) =>
                            updateThumbnailConfig({ surahCalligraphyGlow: e.target.checked })
                          }
                          className="accent-amber-500"
                        />
                      </label>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-gray-300">
                      <span>Calligraphy Tint / Accent</span>
                      <input
                        type="color"
                        value={thumbnailConfig.surahCalligraphyColor || '#F59E0B'}
                        onChange={(e) =>
                          updateThumbnailConfig({ surahCalligraphyColor: e.target.value })
                        }
                        className="w-10 h-6 rounded border border-gray-700 bg-transparent cursor-pointer"
                      />
                    </div>
                  </div>
                )}
              </div>
            );
          })()}

          {/* Vocalized Arabic Surah Title */}
          <div className="p-3.5 rounded-xl bg-gray-950/80 border border-gray-800 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-semibold text-white block">Vocalized Arabic Name Line</span>
                <span className="text-[10px] text-gray-400 font-amiri">সুরার অতিরিক্ত আরবি নাম (سُورَةُ ...)</span>
              </div>
              <input
                type="checkbox"
                checked={Boolean(thumbnailConfig.showArabicSurahName)}
                onChange={(e) => updateThumbnailConfig({ showArabicSurahName: e.target.checked })}
                className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
              />
            </div>

            {Boolean(thumbnailConfig.showArabicSurahName) && (
              <div className="space-y-2.5 pt-1 border-t border-gray-850">
                <input
                  dir="rtl"
                  type="text"
                  value={
                    thumbnailConfig.arabicCustomTitleText ??
                    (isSalat && salatMeta ? salatMeta.combinedSurahsAr : `سُورَةُ ${surahMeta?.nameArabic || ''}`)
                  }
                  onChange={(e) => updateThumbnailConfig({ arabicCustomTitleText: e.target.value })}
                  className="w-full bg-gray-900 border border-gray-800 rounded-lg px-3 py-1.5 text-sm text-white font-amiri focus:outline-none focus:border-amber-500"
                />
                <div className="grid grid-cols-[1fr_auto] gap-3 items-center">
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs text-gray-300">
                      <span>Arabic Font Size</span>
                      <span className="font-mono text-amber-400 font-semibold">
                        {thumbnailConfig.arabicSurahNameSize || 34}px
                      </span>
                    </div>
                    <input
                      type="range"
                      min={20}
                      max={56}
                      step={2}
                      value={thumbnailConfig.arabicSurahNameSize ?? 34}
                      onChange={(e) => updateThumbnailConfig({ arabicSurahNameSize: parseInt(e.target.value, 10) })}
                      className="w-full accent-amber-500 cursor-pointer"
                    />
                  </div>
                  <div className="space-y-1">
                    <span className="text-[10px] text-gray-400 block">Color</span>
                    <input
                      type="color"
                      value={thumbnailConfig.arabicSurahNameColor || '#FEF3C7'}
                      onChange={(e) => updateThumbnailConfig({ arabicSurahNameColor: e.target.value })}
                      className="w-8 h-7 rounded border border-gray-700 bg-transparent cursor-pointer"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
        );
      })()}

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
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] text-gray-300">
                    <span>Hook / Subtitle Font Size</span>
                    <span className="font-mono text-amber-400">{thumbnailConfig.hookTitleFontSize || 24}px</span>
                  </div>
                  <input
                    type="range"
                    min={15}
                    max={34}
                    step={1}
                    value={thumbnailConfig.hookTitleFontSize ?? 24}
                    onChange={(e) =>
                      updateThumbnailConfig({ hookTitleFontSize: parseInt(e.target.value, 10) })
                    }
                    className="w-full accent-amber-500 cursor-pointer"
                  />
                </div>
                <div className="space-y-1">
                  <span className="text-[11px] text-gray-400 block">Banner Container Style</span>
                  <div className="grid grid-cols-3 gap-1.5 text-[10px]">
                    {[
                      { id: 'none', label: 'Clean Text' },
                      { id: 'glass-card', label: 'Glass Pill' },
                      { id: 'solid-banner', label: 'Solid Pill' },
                      { id: 'gradient-pill', label: 'Gradient Pill' },
                      { id: 'glow-outline', label: 'Glow Outline' },
                      { id: 'minimal-line', label: 'Minimal Card' },
                    ].map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => updateThumbnailConfig({ hookTitleBgStyle: st.id as any })}
                        className={`py-1 rounded-lg border font-semibold ${
                          (thumbnailConfig.hookTitleBgStyle || 'glass-card') === st.id
                            ? 'bg-amber-500 text-black border-amber-400'
                            : 'bg-gray-900 border-gray-800 text-gray-300'
                        }`}
                      >
                        {st.label}
                      </button>
                    ))}
                  </div>
                </div>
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
          {/* 1-Click Islamic Practice / Occasion Quick Apply */}
          <div className="p-3.5 rounded-xl bg-gradient-to-br from-amber-500/10 via-gray-950/90 to-gray-950 border border-amber-500/30 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <label className="text-xs font-bold text-white block">
                  Islamic Practice / Occasion Presets
                </label>
                <span className="text-[10px] text-gray-400">
                  Sets practice badge, hook title & subtitle (keeps colors unless enabled below)
                </span>
              </div>
              {getIslamicPracticeById(config.islamicPracticeId) && (
                <span className="text-[9px] px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 font-semibold shrink-0">
                  Synced
                </span>
              )}
            </div>
            <label className="flex items-center gap-2 text-[10px] text-gray-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={practiceApplyAccentColor}
                onChange={(e) => setPracticeApplyAccentColor(e.target.checked)}
                className="w-3.5 h-3.5 accent-amber-500 rounded cursor-pointer"
              />
              <span>Also apply recommended accent color</span>
            </label>
            <div className="grid grid-cols-2 gap-1.5 max-h-44 overflow-y-auto pr-0.5 custom-scrollbar">
              {ISLAMIC_PRACTICE_PRESETS.map((p) => {
                const thumbLang =
                  thumbnailConfig.titleLanguageMode === 'bengali'
                    ? 'bn'
                    : thumbnailConfig.titleLanguageMode === 'arabic'
                    ? 'ar'
                    : 'en';
                const badgeObj = THUMBNAIL_BADGE_PRESETS.find((b) => b.id === p.recommendedBadgeId);
                const isActive =
                  thumbnailConfig.activeBadge === p.recommendedBadgeId &&
                  thumbnailConfig.hookTitleText === p.hookTitle[thumbLang];
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() =>
                      updateThumbnailConfig({
                        activeBadge: p.recommendedBadgeId,
                        badgeCustomText: badgeObj?.label || p.occasionLabel[thumbLang],
                        showHookTitle: true,
                        hookTitleText: p.hookTitle[thumbLang],
                        hookTitleSubtitle: p.hookSubtitle[thumbLang],
                        ...(practiceApplyAccentColor
                          ? { accentThemeColor: p.recommendedThemeColor }
                          : {}),
                      })
                    }
                    className={`px-2 py-1.5 rounded-lg border text-left transition ${
                      isActive
                        ? 'bg-amber-500/20 border-amber-500 text-amber-200'
                        : 'bg-gray-900/90 border-gray-800 text-gray-300 hover:border-amber-500/40'
                    }`}
                    title={p.authenticityNote.en}
                  >
                    <div className="text-[10px] font-bold truncate">{p.occasionLabel[thumbLang]}</div>
                    <div className="flex items-center justify-between gap-1 text-[9px] text-gray-400 mt-0.5">
                      <span className="truncate">S{p.surah}:{p.fromAyah}</span>
                      <span className={`px-1 rounded border text-[8px] ${AUTHENTICITY_GRADE_META[p.authenticity].className}`}>
                        {AUTHENTICITY_GRADE_META[p.authenticity].shortLabel}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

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
            {thumbnailConfig.activeBadge !== 'none' && (
              <div className="pt-1">
                <input
                  type="text"
                  value={thumbnailConfig.badgeCustomText ?? ''}
                  onChange={(e) => updateThumbnailConfig({ badgeCustomText: e.target.value })}
                  placeholder="Custom badge chip text..."
                  className="w-full bg-gray-900 border border-gray-800 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500"
                />
              </div>
            )}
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

              <label className="col-span-2 flex items-center justify-between cursor-pointer pt-1 border-t border-gray-800/80">
                <span>Corner Calligraphy Watermarks</span>
                <input
                  type="checkbox"
                  checked={Boolean(thumbnailConfig.showCornerCalligraphyWatermark)}
                  onChange={(e) =>
                    updateThumbnailConfig({ showCornerCalligraphyWatermark: e.target.checked })
                  }
                  className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
                />
              </label>
            </div>
            {thumbnailConfig.showCornerCalligraphyWatermark && (
              <div className="pt-1">
                <div className="flex justify-between text-[11px] text-gray-400">
                  <span>Watermark Opacity</span>
                  <span className="font-mono text-amber-300">
                    {Math.round((thumbnailConfig.cornerWatermarkOpacity ?? 0.14) * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.04}
                  max={0.30}
                  step={0.02}
                  value={thumbnailConfig.cornerWatermarkOpacity ?? 0.14}
                  onChange={(e) =>
                    updateThumbnailConfig({ cornerWatermarkOpacity: parseFloat(e.target.value) })
                  }
                  className="w-full accent-amber-500 cursor-pointer"
                />
              </div>
            )}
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
