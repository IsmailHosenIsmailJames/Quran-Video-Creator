import React, { useRef, useState, useEffect, useMemo } from 'react';
import { useStudioStore, StudioTabId } from '../../store/studio-store';
import { ScriptureTab } from '../tabs/ScriptureTab';
import { TypographyTab } from '../tabs/TypographyTab';
import { VisualsTab } from '../tabs/VisualsTab';
import { AudioTab } from '../tabs/AudioTab';
import { BrandingTab } from '../tabs/BrandingTab';
import { ThumbnailTab } from '../thumbnail/ThumbnailTab';
import { ThumbnailCanvas } from '../thumbnail/ThumbnailCanvas';
import { YouTubeSeoTab } from '../tabs/YouTubeSeoTab';
import { ThumbnailPreviewView } from '../thumbnail/ThumbnailPreviewView';
import { LivePreview } from '../LivePreview';
import { ExportDialog } from '../modals/ExportDialog';
import { SearchInput } from '../common/SearchInput';
import { SETTINGS_SEARCH_INDEX, matchesSearchQuery } from '../common/settings-search';
import { VIDEO_STYLE_PRESETS } from '../../../shared/video-presets';
import { getMediaUrl } from '../../../shared/media-url';
import { isSalatJammatManifest } from '../../../shared/types';
import {
  BookOpen,
  Type,
  Image,
  Music,
  Shield,
  Sparkles,
  Youtube,
  PanelLeftClose,
  PanelLeftOpen,
  Film,
  CheckCircle2,
  Sliders,
  Wand2,
  ChevronDown,
  ArrowRight,
} from 'lucide-react';
import { getSurahByNumber } from '../../../shared/surahs';

export const StudioLayout: React.FC = () => {
  const {
    workspaceMode,
    setWorkspaceMode,
    activeTab,
    setActiveTab,
    isSidebarCollapsed,
    toggleSidebarCollapsed,
    sidebarWidth,
    setSidebarWidth,
    searchFilterQuery,
    setSearchFilterQuery,
    config,
    totalDurationInFrames,
    setExportModalOpen,
    isProMode,
    toggleProMode,
    activeVideoPresetId,
    applyVideoStylePreset,
    navigateToTabSection,
    thumbnailConfig,
    reciters,
    customTimestamp,
    seoTitle,
  } = useStudioStore();

  const [isResizing, setIsResizing] = useState(false);
  const [showPresetsDrawer, setShowPresetsDrawer] = useState(false);
  const [publishAvatarError, setPublishAvatarError] = useState(false);

  useEffect(() => {
    setPublishAvatarError(false);
  }, [config.logoPath]);
  const resizeStartX = useRef<number>(0);
  const resizeStartWidth = useRef<number>(sidebarWidth);

  // Video Editor Activity Tabs
  const videoTabs: Array<{ id: StudioTabId; label: string; short: string; icon: React.ElementType }> = [
    { id: 'scripture', label: 'Scripture & Verses', short: 'Scripture', icon: BookOpen },
    { id: 'typography', label: 'Typography & Subtitles', short: 'Typography', icon: Type },
    { id: 'visuals', label: 'Visuals & Media', short: 'Visuals', icon: Image },
    { id: 'audio', label: 'Audio & Waveform', short: 'Audio', icon: Music },
    { id: 'branding', label: 'Branding & Motion', short: 'Branding', icon: Shield },
  ];

  // Mouse handlers for dragging the inspector sidebar width
  useEffect(() => {
    if (!isResizing) return;

    const handleMouseMove = (e: MouseEvent) => {
      const delta = e.clientX - resizeStartX.current;
      const newWidth = Math.max(340, Math.min(640, resizeStartWidth.current + delta));
      setSidebarWidth(newWidth);
    };

    const handleMouseUp = () => {
      setIsResizing(false);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isResizing, setSidebarWidth]);

  const handleStartResize = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsResizing(true);
    resizeStartX.current = e.clientX;
    resizeStartWidth.current = sidebarWidth;
  };

  const currentSurah = getSurahByNumber(config.surahNumber);
  const durationSec = (totalDurationInFrames / config.fps).toFixed(1);

  // Determine active tab title for the inspector header
  const normalizedActiveTab: StudioTabId = activeTab === 'subtitles' ? 'typography' : activeTab;
  const activeTabMeta = videoTabs.find((t) => t.id === normalizedActiveTab) || {
    id: activeTab,
    label: activeTab === 'thumbnail' ? 'Thumbnail Designer' : 'Publish & SEO',
    short: activeTab === 'thumbnail' ? 'Thumbnail' : 'Publish',
    icon: activeTab === 'thumbnail' ? Sparkles : Youtube,
  };
  const ActiveTabIcon = activeTabMeta.icon;

  const activePreset = VIDEO_STYLE_PRESETS.find((p) => p.id === activeVideoPresetId) || null;

  const isSearching = searchFilterQuery.trim().length >= 2;
  const { currentTabMatches, otherTabMatches } = useMemo(() => {
    if (!isSearching) return { currentTabMatches: [], otherTabMatches: [] };
    const allMatches = SETTINGS_SEARCH_INDEX.filter((entry) =>
      matchesSearchQuery(searchFilterQuery, entry.title, entry.keywords)
    );
    return {
      currentTabMatches: allMatches.filter((m) => m.tab === normalizedActiveTab),
      otherTabMatches: allMatches.filter((m) => m.tab !== normalizedActiveTab),
    };
  }, [isSearching, searchFilterQuery, normalizedActiveTab]);

  return (
    <div className="flex-1 flex overflow-hidden relative">
      {/* ========================================================
          1. VIDEO EDITOR WORKSPACE
          ======================================================== */}
      {workspaceMode === 'video' && (
        <>
          {/* Vertical Slim Activity Bar (58px) */}
          <div className="w-[58px] flex-shrink-0 flex flex-col items-center justify-between py-3.5 bg-gray-950 border-r border-gray-800/80 z-20 select-none">
            {/* Top Navigation Icons */}
            <div className="flex flex-col items-center gap-2 w-full px-1">
              {videoTabs.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id || (tab.id === 'typography' && activeTab === 'subtitles');
                return (
                  <button
                    key={tab.id}
                    onClick={() => {
                      setActiveTab(tab.id);
                      if (isSidebarCollapsed) toggleSidebarCollapsed();
                    }}
                    title={tab.label}
                    className={`relative w-11 h-11 rounded-xl flex flex-col items-center justify-center gap-0.5 transition-all group ${
                      isActive && !isSidebarCollapsed
                        ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30 shadow-md shadow-amber-500/10'
                        : 'text-gray-400 hover:text-gray-200 hover:bg-gray-900/80 border border-transparent'
                    }`}
                  >
                    {/* Active Accent Bar */}
                    {isActive && !isSidebarCollapsed && (
                      <span className="absolute -left-[5px] top-2.5 bottom-2.5 w-1 bg-amber-400 rounded-r-full shadow-sm shadow-amber-400/50" />
                    )}
                    <Icon className={`w-4 h-4 ${isActive && !isSidebarCollapsed ? 'text-amber-400' : 'text-gray-400 group-hover:text-gray-200'}`} />
                    <span className="text-[9px] font-medium tracking-tight truncate max-w-[44px]">
                      {tab.short}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Bottom Activity Bar Controls: Sidebar Collapse Toggle */}
            <div className="flex flex-col items-center gap-2">
              <button
                onClick={toggleSidebarCollapsed}
                className="w-10 h-10 rounded-xl flex items-center justify-center text-gray-400 hover:text-white hover:bg-gray-900 border border-gray-850 transition"
                title={isSidebarCollapsed ? 'Expand Inspector Panel (Ctrl+B)' : 'Collapse Inspector (Ctrl+B)'}
              >
                {isSidebarCollapsed ? <PanelLeftOpen className="w-4 h-4 text-amber-400" /> : <PanelLeftClose className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Inspector Panel (Collapsible & Resizable) */}
          {!isSidebarCollapsed && (
            <div
              style={{ width: `${sidebarWidth}px` }}
              className="flex-shrink-0 flex flex-col bg-gray-950/95 border-r border-gray-800/80 relative z-10 transition-[width] duration-100 ease-out"
            >
              {/* Inspector Header with Title, Mode Toggle & Quick Search */}
              <div className="p-3.5 border-b border-gray-800/80 bg-gray-950 space-y-2.5">
                <div className="flex items-center justify-between gap-1.5">
                  <div className="flex items-center gap-2 text-white min-w-0">
                    <div className="w-6 h-6 rounded-lg bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
                      <ActiveTabIcon className="w-3.5 h-3.5" />
                    </div>
                    <span className="text-xs font-bold tracking-wide truncate">{activeTabMeta.label}</span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {/* 1-Click Style Looks Toggle Pill */}
                    <button
                      type="button"
                      onClick={() => setShowPresetsDrawer(!showPresetsDrawer)}
                      className={`flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-semibold transition border ${
                        showPresetsDrawer
                          ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                          : 'bg-gray-900 text-gray-300 border-gray-800 hover:border-gray-700'
                      }`}
                      title="Toggle 1-Click Video Style Presets"
                    >
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: activePreset ? activePreset.color : '#6B7280' }}
                      />
                      <span className="max-w-[74px] truncate">
                        {activePreset ? activePreset.name.split('&')[0].trim() : 'Looks'}
                      </span>
                      <ChevronDown className={`w-3 h-3 transition-transform ${showPresetsDrawer ? 'rotate-180' : ''}`} />
                    </button>

                    {/* Simple vs Pro Mode Switch */}
                    <button
                      type="button"
                      onClick={toggleProMode}
                      className={`flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold transition border ${
                        isProMode
                          ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 shadow-sm'
                          : 'bg-gray-900 text-gray-400 border-gray-800 hover:text-gray-200'
                      }`}
                      title={
                        isProMode
                          ? 'Pro Mode active (all deep technical controls shown)'
                          : 'Simple Mode active (clean core workflow — click for Pro controls)'
                      }
                    >
                      <Sliders className="w-3 h-3" />
                      <span>{isProMode ? 'Pro' : 'Simple'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={toggleSidebarCollapsed}
                      className="p-1 rounded-lg text-gray-500 hover:text-gray-300 hover:bg-gray-900 transition"
                      title="Collapse Inspector (Ctrl+B)"
                    >
                      <PanelLeftClose className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Instant Cross-Tab Search Filter Bar */}
                <SearchInput
                  value={searchFilterQuery}
                  onChange={setSearchFilterQuery}
                  placeholder="Search settings (e.g. glow, urdu, intro, speed)..."
                />

                {/* Cross-tab jump chips when search matches other tabs */}
                {isSearching && otherTabMatches.length > 0 && (
                  <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                    <span className="text-[10px] text-gray-500">Also in:</span>
                    {otherTabMatches.slice(0, 4).map((match) => (
                      <button
                        key={`${match.tab}-${match.sectionId}`}
                        type="button"
                        onClick={() => navigateToTabSection(match.tab, match.sectionId)}
                        className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-gray-900 hover:bg-amber-500/15 border border-gray-800 hover:border-amber-500/40 text-[10px] text-amber-300 transition"
                      >
                        <span className="font-semibold">{match.tabLabel}:</span>
                        <span className="text-gray-300 truncate max-w-[120px]">{match.title}</span>
                        <ArrowRight className="w-2.5 h-2.5" />
                      </button>
                    ))}
                  </div>
                )}

                {/* Collapsible 1-Click Video Style Presets Drawer */}
                {showPresetsDrawer && (
                  <div className="pt-2 border-t border-gray-900 space-y-2 animate-fade-in">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1">
                        <Wand2 className="w-3 h-3 text-amber-400" />
                        1-Click Video Style Presets
                      </span>
                      <span className="text-[10px] text-gray-500">Applies font, wave & look</span>
                    </div>

                    <div className="grid grid-cols-1 gap-1.5 max-h-52 overflow-y-auto pr-0.5 scrollbar-thin">
                      {VIDEO_STYLE_PRESETS.map((preset) => {
                        const isSelected = activeVideoPresetId === preset.id;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => {
                              applyVideoStylePreset(preset.id);
                              setShowPresetsDrawer(false);
                            }}
                            className={`flex items-center justify-between gap-2 p-2 rounded-xl text-left border transition ${
                              isSelected
                                ? 'bg-amber-500/15 text-amber-200 border-amber-500/50 shadow-sm'
                                : 'bg-gray-900/60 text-gray-300 border-gray-800 hover:text-white hover:bg-gray-850'
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span
                                className="w-2.5 h-2.5 rounded-full shrink-0"
                                style={{ backgroundColor: preset.color }}
                              />
                              <div className="min-w-0">
                                <div className="text-[11px] font-semibold truncate">{preset.name}</div>
                                <div className="text-[10px] text-gray-400 truncate">{preset.tagline}</div>
                              </div>
                            </div>
                            <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-gray-950 border border-gray-800 text-amber-300 shrink-0">
                              {preset.badge}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Scrollable Inspector Tab Panel Body */}
              <div className="flex-1 overflow-y-auto p-4 scrollbar-thin scrollbar-thumb-gray-800 scrollbar-track-transparent">
                {isSearching && currentTabMatches.length === 0 ? (
                  <div className="p-6 rounded-2xl bg-gray-900/60 border border-gray-800 text-center space-y-2">
                    <p className="text-xs text-gray-300 font-medium">
                      No settings in <span className="text-amber-300">{activeTabMeta.short}</span> match "{searchFilterQuery}".
                    </p>
                    <p className="text-[11px] text-gray-500">
                      {otherTabMatches.length > 0
                        ? 'Click one of the matching tabs above to jump directly to that setting.'
                        : 'Try keywords like font, translation, waveform, intro, or overlay.'}
                    </p>
                  </div>
                ) : (
                  <>
                    {activeTab === 'scripture' && <ScriptureTab />}
                    {(activeTab === 'typography' || activeTab === 'subtitles') && <TypographyTab />}
                    {activeTab === 'visuals' && <VisualsTab />}
                    {activeTab === 'audio' && <AudioTab />}
                    {activeTab === 'branding' && <BrandingTab />}
                  </>
                )}
              </div>

              {/* Drag handle to resize panel */}
              <div
                onMouseDown={handleStartResize}
                className="absolute top-0 right-0 w-1.5 h-full cursor-col-resize hover:bg-amber-500/40 transition-colors z-30"
                title="Drag to resize inspector width"
              />
            </div>
          )}

          {/* Right Canvas: Live Remotion Preview & Timeline */}
          <div className="flex-1 flex flex-col min-w-0 bg-[#070a12] relative overflow-hidden">
            <LivePreview />
          </div>
        </>
      )}

      {/* ========================================================
          2. THUMBNAIL STUDIO WORKSPACE (Dedicated Clean Stage)
          ======================================================== */}
      {workspaceMode === 'thumbnail' && (
        <div className="flex-1 flex overflow-hidden">
          {/* Left Inspector: Thumbnail Controls */}
          <div className="w-[460px] flex-shrink-0 flex flex-col bg-gray-950 border-r border-gray-800/80">
            <div className="p-3.5 border-b border-gray-800/80 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-400" />
                <span className="text-xs font-bold text-white uppercase tracking-wider">
                  Thumbnail Studio Inspector
                </span>
              </div>
              <span className="text-[10px] font-mono bg-amber-500/10 text-amber-400 border border-amber-500/20 px-2 py-0.5 rounded-md">
                1280×720 HD
              </span>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              <ThumbnailTab />
            </div>
          </div>

          {/* Right Canvas: Thumbnail Canvas Preview & Export */}
          <div className="flex-1 flex flex-col min-w-0 bg-[#070a12]">
            <ThumbnailPreviewView />
          </div>
        </div>
      )}

      {/* ========================================================
          3. PUBLISH & SEO WORKSPACE (Publishing Command Center)
          ======================================================== */}
      {workspaceMode === 'publish' && (
        <div className="flex-1 flex overflow-hidden">
          {/* Left Panel: YouTube SEO Generator Kit */}
          <div className="w-[520px] flex-shrink-0 flex flex-col bg-gray-950 border-r border-gray-800/80">
            <div className="p-3.5 border-b border-gray-800/80 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Youtube className="w-4 h-4 text-rose-500" />
                <span className="text-xs font-bold text-white uppercase tracking-wider">
                  YouTube Metadata & SEO Kit
                </span>
              </div>
              <span className="text-[10px] font-mono bg-rose-500/10 text-rose-300 border border-rose-500/20 px-2 py-0.5 rounded-md">
                Copy Ready
              </span>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              <YouTubeSeoTab />
            </div>
          </div>

          {/* Right Stage: Publishing Summary & Video Export Launchpad */}
          <div className="flex-1 flex flex-col items-center justify-center p-8 bg-[#070a12] overflow-y-auto">
            <div className="max-w-xl w-full bg-gray-950 border border-gray-800/90 rounded-2xl p-6 shadow-2xl space-y-6">
              <div className="flex items-center gap-3 pb-4 border-b border-gray-800">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-500 to-amber-600 flex items-center justify-center text-black shadow-lg shadow-amber-500/20">
                  <Film className="w-6 h-6 stroke-[2.5]" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-white">Publishing & Export Center</h2>
                  <p className="text-xs text-gray-400">
                    Review specifications and export cinematic Quran recitation video
                  </p>
                </div>
              </div>

              {/* YouTube Live Video Feed Card Mockup (Live ThumbnailCanvas + Live SEO Title) */}
              <div className="rounded-xl overflow-hidden bg-gray-900 border border-gray-800 shadow-lg group">
                <div className="relative aspect-video bg-black flex items-center justify-center border-b border-gray-800/80 overflow-hidden">
                  <ThumbnailCanvas
                    config={thumbnailConfig}
                    videoConfig={config}
                    reciterInfo={reciters[config.reciterIndex]}
                    customTimestamp={customTimestamp}
                    className="max-h-full max-w-full"
                  />
                  <div className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-black/85 text-[10px] font-mono font-bold text-white shadow z-20">
                    {Math.floor(Number(durationSec) / 60)}:{String(Math.floor(Number(durationSec) % 60)).padStart(2, '0')}
                  </div>
                  <div className="absolute top-2 left-2 px-2 py-0.5 rounded bg-black/75 backdrop-blur-sm text-amber-300 text-[10px] font-mono border border-amber-500/30 z-20">
                    Live Thumbnail Preview
                  </div>
                  <button
                    type="button"
                    onClick={() => setWorkspaceMode('thumbnail')}
                    className="absolute top-2 right-2 flex items-center gap-1 px-2 py-0.5 rounded bg-black/80 hover:bg-amber-500 text-gray-200 hover:text-black border border-gray-700 hover:border-amber-400 text-[10px] font-semibold transition opacity-90 group-hover:opacity-100 z-20"
                    title="Customize thumbnail in Thumbnail Studio (Ctrl+2)"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>Edit Thumbnail</span>
                  </button>
                </div>

                <div className="p-3.5 flex gap-3">
                  {config.logoPath && !publishAvatarError ? (
                    <img
                      src={getMediaUrl(config.logoPath)}
                      alt="Channel Logo"
                      onError={() => setPublishAvatarError(true)}
                      className="w-9 h-9 rounded-full object-cover ring-1 ring-amber-500/40 flex-shrink-0 shadow-sm"
                    />
                  ) : (
                    <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-amber-500 to-amber-400 flex items-center justify-center text-black font-bold text-xs flex-shrink-0 shadow-sm">
                      {config.channelHandle ? config.channelHandle.replace('@', '').slice(0, 2).toUpperCase() : 'QC'}
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <h4 className="text-xs font-bold text-white leading-snug line-clamp-2">
                      {seoTitle?.trim() ||
                        `Surah ${currentSurah.nameTransliterated} (${config.fromAyah}–${config.toAyah}) | Heart-Touching Quran Recitation`}
                    </h4>
                    <div className="flex items-center gap-1.5 text-[11px] text-gray-400 mt-1 flex-wrap">
                      <span>{config.channelHandle || '@QuranRecitationStudio'}</span>
                      {reciters[config.reciterIndex]?.name && (
                        <>
                          <span>•</span>
                          <span className="truncate max-w-[180px]">{reciters[config.reciterIndex].name}</span>
                        </>
                      )}
                      <span>•</span>
                      <span className="text-emerald-400">Preview Ready</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Video Specifications Summary Grid */}
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-gray-900/60 border border-gray-800 space-y-1">
                  <span className="text-gray-400 text-[11px]">Chapter / Surah</span>
                  <div className="font-semibold text-white truncate">
                    {currentSurah.number}. {currentSurah.nameTransliterated}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-gray-900/60 border border-gray-800 space-y-1">
                  <span className="text-gray-400 text-[11px]">Verses Sequence</span>
                  <div className="font-semibold text-white">
                    Verses {config.fromAyah} to {config.toAyah}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-gray-900/60 border border-gray-800 space-y-1">
                  <span className="text-gray-400 text-[11px]">Aspect Ratio & Canvas</span>
                  <div className="font-semibold text-amber-400 font-mono">
                    {config.aspectRatio} • {config.fps} FPS
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-gray-900/60 border border-gray-800 space-y-1">
                  <span className="text-gray-400 text-[11px]">Total Estimated Duration</span>
                  <div className="font-semibold text-white font-mono">
                    {durationSec}s ({totalDurationInFrames} frames)
                  </div>
                </div>
              </div>

              {/* Pre-Publish Readiness Checklist */}
              <div className="p-3.5 rounded-xl bg-gradient-to-r from-emerald-500/10 to-transparent border border-emerald-500/20 space-y-2.5">
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                  <div className="text-xs">
                    <span className="font-semibold text-white">Production Readiness: </span>
                    <span className="text-gray-400 text-[11px]">
                      {customTimestamp
                        ? isSalatJammatManifest(customTimestamp)
                          ? "Salat Jama'ah Alignment Active"
                          : 'Whisper Word-Level Sync Active'
                        : 'CDN Verse Audio & Timings Active'}
                    </span>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5 text-[10px]">
                  <button
                    type="button"
                    onClick={() => navigateToTabSection('audio', customTimestamp ? 'audio-ai-alignment' : 'audio-source')}
                    className="px-2 py-0.5 rounded-md bg-gray-900 hover:bg-gray-800 border border-gray-800 text-emerald-300 transition"
                  >
                    ✓ Audio: {config.recitationSpeed || 1.0}×
                  </button>
                  <button
                    type="button"
                    onClick={() => setWorkspaceMode('thumbnail')}
                    className="px-2 py-0.5 rounded-md bg-gray-900 hover:bg-gray-800 border border-gray-800 text-amber-300 transition"
                  >
                    ✓ Thumbnail: {thumbnailConfig.aspectRatio}
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateToTabSection('branding', 'branding-watermark')}
                    className={`px-2 py-0.5 rounded-md bg-gray-900 hover:bg-gray-800 border border-gray-800 transition ${
                      config.channelHandle?.trim() ? 'text-emerald-300' : 'text-amber-300'
                    }`}
                  >
                    {config.channelHandle?.trim() ? `✓ ${config.channelHandle}` : '+ Add @ChannelHandle'}
                  </button>
                </div>
              </div>

              {/* Action Row: Edit Thumbnail + Export Video */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={() => setWorkspaceMode('thumbnail')}
                  className="flex items-center justify-center gap-2 py-3 px-3 rounded-xl bg-gray-900 hover:bg-gray-850 border border-gray-800 text-gray-200 hover:text-amber-300 font-semibold text-xs transition"
                >
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  <span>Edit Thumbnail</span>
                </button>
                <button
                  type="button"
                  onClick={() => setExportModalOpen(true)}
                  className="sm:col-span-2 flex items-center justify-center gap-2 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-black font-bold text-sm shadow-xl shadow-amber-500/20 hover:shadow-amber-500/30 transition-all transform active:scale-[0.98]"
                >
                  <Film className="w-4 h-4 stroke-[2.5]" />
                  <span>Start Video Export (Ctrl+E)</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Global Export Progress Modal */}
      <ExportDialog />
    </div>
  );
};
