import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import {
  ArrowRight,
  Command,
  Film,
  Keyboard,
  PanelLeft,
  Rows3,
  Search,
  ShieldCheck,
  Sliders,
  Sparkles,
  Video,
  Wand2,
  X,
  Youtube,
} from 'lucide-react';
import { useStudioStore } from '../../store/studio-store';
import { SETTINGS_SEARCH_INDEX, matchesSearchQuery } from '../common/settings-search';
import { VIDEO_STYLE_PRESETS } from '../../../shared/video-presets';

type PaletteCategory = 'Workspace' | 'Settings' | 'Color Theme' | 'Action';

interface CommandItem {
  id: string;
  category: PaletteCategory;
  title: string;
  subtitle: string;
  keywords: string;
  shortcut?: string;
  badge?: string;
  colorDot?: string;
  isActive?: boolean;
  icon: React.ElementType;
  run: () => void;
}

/**
 * Global quick-jump Command Palette (Ctrl+K / Cmd+K) for jumping directly to any
 * settings section, workspace, 1-click look preset, or studio action.
 */
export const CommandPaletteModal: React.FC = () => {
  const {
    isCommandPaletteOpen,
    setCommandPaletteOpen,
    navigateToTabSection,
    setWorkspaceMode,
    workspaceMode,
    isProMode,
    toggleProMode,
    toggleSidebarCollapsed,
    toggleTimelineCollapsed,
    setExportModalOpen,
    setHelpModalOpen,
    applyVideoStylePreset,
    activeVideoPresetId,
    config,
    toggleSafeZoneOverlay,
  } = useStudioStore(
    useShallow((s) => ({
      isCommandPaletteOpen: s.isCommandPaletteOpen,
      setCommandPaletteOpen: s.setCommandPaletteOpen,
      navigateToTabSection: s.navigateToTabSection,
      setWorkspaceMode: s.setWorkspaceMode,
      workspaceMode: s.workspaceMode,
      isProMode: s.isProMode,
      toggleProMode: s.toggleProMode,
      toggleSidebarCollapsed: s.toggleSidebarCollapsed,
      toggleTimelineCollapsed: s.toggleTimelineCollapsed,
      setExportModalOpen: s.setExportModalOpen,
      setHelpModalOpen: s.setHelpModalOpen,
      applyVideoStylePreset: s.applyVideoStylePreset,
      activeVideoPresetId: s.activeVideoPresetId,
      config: s.config,
      toggleSafeZoneOverlay: s.toggleSafeZoneOverlay,
    }))
  );

  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (isCommandPaletteOpen) {
      setQuery('');
      setSelectedIndex(0);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [isCommandPaletteOpen]);

  const allItems: CommandItem[] = useMemo(() => {
    const workspaces: CommandItem[] = [
      {
        id: 'ws-video',
        category: 'Workspace',
        title: 'Video Editor Studio',
        subtitle: 'Edit verses, typography, visuals, audio, and timeline',
        keywords: 'workspace video editor studio main canvas timeline',
        shortcut: 'Ctrl+1',
        isActive: workspaceMode === 'video',
        icon: Video,
        run: () => setWorkspaceMode('video'),
      },
      {
        id: 'ws-thumbnail',
        category: 'Workspace',
        title: 'Thumbnail Studio',
        subtitle: 'Design 1280×720 HD YouTube thumbnail & export PNG/JPG',
        keywords: 'workspace thumbnail designer image hd cover art',
        shortcut: 'Ctrl+2',
        isActive: workspaceMode === 'thumbnail',
        icon: Sparkles,
        run: () => setWorkspaceMode('thumbnail'),
      },
      {
        id: 'ws-publish',
        category: 'Workspace',
        title: 'Publish & SEO Center',
        subtitle: 'Generate Bengali/English titles, chapters, description & tags',
        keywords: 'workspace publish youtube seo description tags chapters',
        shortcut: 'Ctrl+3',
        isActive: workspaceMode === 'publish',
        icon: Youtube,
        run: () => setWorkspaceMode('publish'),
      },
    ];

    const settingsItems: CommandItem[] = SETTINGS_SEARCH_INDEX.map((entry) => ({
      id: `sec-${entry.tab}-${entry.sectionId}`,
      category: 'Settings',
      title: entry.title,
      subtitle: `${entry.tabLabel} Tab`,
      keywords: `${entry.tabLabel} ${entry.title} ${entry.keywords}`,
      badge: entry.requiresPro ? 'Pro' : undefined,
      icon: Search,
      run: () => navigateToTabSection(entry.tab, entry.sectionId),
    }));

    const lookItems: CommandItem[] = VIDEO_STYLE_PRESETS.map((preset) => ({
      id: `look-${preset.id}`,
      category: 'Color Theme',
      title: `Apply Color Theme: ${preset.name}`,
      subtitle: 'Colors only — keeps fonts, script, layout & effects',
      keywords: `look preset style theme color ${preset.name} ${preset.tagline} ${preset.badge}`,
      badge: preset.badge,
      colorDot: preset.color,
      isActive: activeVideoPresetId === preset.id,
      icon: Wand2,
      run: () => {
        setWorkspaceMode('video');
        applyVideoStylePreset(preset.id, { scope: 'colors' });
      },
    }));

    const actions: CommandItem[] = [
      {
        id: 'act-pro-mode',
        category: 'Action',
        title: isProMode ? 'Switch to Simple Mode' : 'Unlock Pro Mode (All Controls)',
        subtitle: isProMode
          ? 'Hide deep tuning parameters for a cleaner view'
          : 'Reveal chunking, glow, offsets, vignette, and transition controls',
        keywords: 'mode simple pro beginner advanced unlock settings',
        badge: isProMode ? 'Pro Active' : 'Simple',
        icon: Sliders,
        run: () => toggleProMode(),
      },
      {
        id: 'act-export',
        category: 'Action',
        title: 'Export Video (Render MP4)',
        subtitle: 'Open final composition render & export settings modal',
        keywords: 'export render mp4 video output save file',
        shortcut: 'Ctrl+E',
        icon: Film,
        run: () => setExportModalOpen(true),
      },
      {
        id: 'act-sidebar',
        category: 'Action',
        title: 'Toggle Left Settings Inspector',
        subtitle: 'Show or collapse inspector sidebar to widen preview canvas',
        keywords: 'sidebar panel inspector collapse toggle hide show',
        shortcut: 'Ctrl+B',
        icon: PanelLeft,
        run: () => toggleSidebarCollapsed(),
      },
      {
        id: 'act-timeline',
        category: 'Action',
        title: 'Toggle Multi-Track Timeline / Focus Canvas',
        subtitle: 'Expand or collapse bottom timeline tracks',
        keywords: 'timeline tracks focus canvas collapse hide show',
        shortcut: 'Ctrl+T',
        icon: Rows3,
        run: () => toggleTimelineCollapsed(),
      },
      {
        id: 'act-shortcuts',
        category: 'Action',
        title: 'Keyboard Shortcuts & Cheat Sheet',
        subtitle: 'View all playback, workspace, and editing hotkeys',
        keywords: 'keyboard shortcuts help keys guide',
        shortcut: '?',
        icon: Keyboard,
        run: () => setHelpModalOpen(true),
      },
    ];

    if (config.aspectRatio === '9:16') {
      actions.splice(3, 0, {
        id: 'act-safe-zone',
        category: 'Action',
        title: 'Toggle 9:16 Shorts Safe Zone Overlay',
        subtitle: 'Check TikTok / Reels / Shorts blocked UI regions',
        keywords: 'safe zone overlay shorts tiktok reels 9:16 guide',
        icon: ShieldCheck,
        run: () => {
          setWorkspaceMode('video');
          toggleSafeZoneOverlay();
        },
      });
    }

    return [...workspaces, ...settingsItems, ...lookItems, ...actions];
  }, [
    workspaceMode,
    activeVideoPresetId,
    isProMode,
    config.aspectRatio,
    setWorkspaceMode,
    navigateToTabSection,
    applyVideoStylePreset,
    toggleProMode,
    setExportModalOpen,
    toggleSidebarCollapsed,
    toggleTimelineCollapsed,
    setHelpModalOpen,
    toggleSafeZoneOverlay,
  ]);

  const filteredItems = useMemo(() => {
    const trimmed = query.trim();
    if (!trimmed) return allItems;
    return allItems.filter((item) =>
      matchesSearchQuery(trimmed, item.category, item.title, item.subtitle, item.keywords)
    );
  }, [allItems, query]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  useEffect(() => {
    if (!listRef.current) return;
    const activeRow = listRef.current.querySelector(`[data-palette-idx="${selectedIndex}"]`);
    if (activeRow instanceof HTMLElement) {
      activeRow.scrollIntoView({ block: 'nearest' });
    }
  }, [selectedIndex]);

  if (!isCommandPaletteOpen) return null;

  const executeItem = (item: CommandItem) => {
    setCommandPaletteOpen(false);
    item.run();
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (filteredItems.length === 0) return;
      setSelectedIndex((prev) => (prev + 1) % filteredItems.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (filteredItems.length === 0) return;
      setSelectedIndex((prev) => (prev - 1 + filteredItems.length) % filteredItems.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = filteredItems[selectedIndex];
      if (target) executeItem(target);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setCommandPaletteOpen(false);
    }
  };

  return (
    <div
      onClick={() => setCommandPaletteOpen(false)}
      className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4 bg-black/75 backdrop-blur-sm animate-fade-in select-none"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl bg-gray-950 border border-gray-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col ring-1 ring-white/10"
      >
        {/* Search Input Header */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-gray-800/90 bg-gray-900/50">
          <Command className="w-4 h-4 text-amber-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleInputKeyDown}
            placeholder="Jump to any setting, workspace, look preset, or action..."
            className="flex-1 bg-transparent text-sm text-white placeholder-gray-500 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="p-1 rounded-md text-gray-500 hover:text-gray-200 hover:bg-gray-800 transition"
              title="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          <kbd className="px-1.5 py-0.5 rounded bg-gray-900 border border-gray-800 text-[10px] font-mono text-gray-400">
            Esc
          </kbd>
        </div>

        {/* Results List */}
        <div
          ref={listRef}
          className="max-h-[58vh] overflow-y-auto p-2 space-y-1 scrollbar-thin"
        >
          {filteredItems.length === 0 ? (
            <div className="p-8 text-center space-y-1.5">
              <p className="text-xs font-medium text-gray-300">
                No matching studio settings or actions for "{query}"
              </p>
              <p className="text-[11px] text-gray-500">
                Try keywords like <span className="text-amber-300">waveform</span>,{' '}
                <span className="text-amber-300">urdu</span>,{' '}
                <span className="text-amber-300">intro</span>,{' '}
                <span className="text-amber-300">shorts</span>, or{' '}
                <span className="text-amber-300">export</span>.
              </p>
            </div>
          ) : (
            filteredItems.map((item, idx) => {
              const Icon = item.icon;
              const isSelected = idx === selectedIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-palette-idx={idx}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  onClick={() => executeItem(item)}
                  className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-left transition ${
                    isSelected
                      ? 'bg-amber-500/15 border border-amber-500/40 text-white'
                      : 'border border-transparent hover:bg-gray-900/70 text-gray-300'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${
                        isSelected
                          ? 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                          : 'bg-gray-900 border-gray-800 text-gray-400'
                      }`}
                    >
                      {item.colorDot ? (
                        <span
                          className="w-3 h-3 rounded-full ring-2 ring-white/20"
                          style={{ backgroundColor: item.colorDot }}
                        />
                      ) : (
                        <Icon className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-white truncate">
                          {item.title}
                        </span>
                        {item.isActive && (
                          <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-mono">
                            Active
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-gray-400 truncate">{item.subtitle}</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[10px] px-2 py-0.5 rounded-md bg-gray-900 border border-gray-800 text-gray-400 font-medium">
                      {item.category}
                    </span>
                    {item.badge && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-amber-300 font-mono">
                        {item.badge}
                      </span>
                    )}
                    {item.shortcut ? (
                      <kbd className="px-1.5 py-0.5 rounded bg-gray-900 border border-gray-800 text-[10px] font-mono text-amber-300">
                        {item.shortcut}
                      </kbd>
                    ) : (
                      isSelected && <ArrowRight className="w-3.5 h-3.5 text-amber-400" />
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Footer Hints */}
        <div className="px-4 py-2 bg-gray-900/40 border-t border-gray-800/80 flex items-center justify-between text-[10px] text-gray-500">
          <div className="flex items-center gap-3">
            <span>
              <kbd className="px-1 py-0.5 rounded bg-gray-900 border border-gray-800 font-mono text-gray-300">
                ↑↓
              </kbd>{' '}
              Navigate
            </span>
            <span>
              <kbd className="px-1 py-0.5 rounded bg-gray-900 border border-gray-800 font-mono text-gray-300">
                Enter
              </kbd>{' '}
              Jump / Run
            </span>
          </div>
          <span>{filteredItems.length} commands</span>
        </div>
      </div>
    </div>
  );
};
