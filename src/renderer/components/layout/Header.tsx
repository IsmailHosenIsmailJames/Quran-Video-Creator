import React, { useMemo } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useStudioStore, WorkspaceMode } from '../../store/studio-store';
import { getSurahByNumber } from '../../../shared/surahs';
import { getSurahNameLocalized } from '../../../shared/surah-localization';
import {
  Film,
  Sparkles,
  Youtube,
  Video,
  HelpCircle,
  Search,
  Undo2,
  Redo2,
  Save,
  FolderOpen,
} from 'lucide-react';

export const Header: React.FC = () => {
  const {
    config,
    totalDurationInFrames,
    setExportModalOpen,
    workspaceMode,
    setWorkspaceMode,
    setHelpModalOpen,
    setCommandPaletteOpen,
    canUndo,
    canRedo,
    undoConfig,
    redoConfig,
    saveProjectToFile,
    openProjectFromFile,
  } = useStudioStore(
    useShallow((s) => ({
      config: s.config,
      totalDurationInFrames: s.totalDurationInFrames,
      setExportModalOpen: s.setExportModalOpen,
      workspaceMode: s.workspaceMode,
      setWorkspaceMode: s.setWorkspaceMode,
      setHelpModalOpen: s.setHelpModalOpen,
      setCommandPaletteOpen: s.setCommandPaletteOpen,
      canUndo: s.canUndo,
      canRedo: s.canRedo,
      undoConfig: s.undoConfig,
      redoConfig: s.redoConfig,
      saveProjectToFile: s.saveProjectToFile,
      openProjectFromFile: s.openProjectFromFile,
    }))
  );

  const currentSurah = getSurahByNumber(config.surahNumber);
  const surahCode = `surah${String(config.surahNumber).padStart(3, '0')}`;
  const localizedSurahName = getSurahNameLocalized(
    config.surahNumber,
    config.headerLanguage && config.headerLanguage !== 'auto' ? config.headerLanguage : config.primaryTranslationLang
  );

  const { compWidth, compHeight } = useMemo(() => {
    if (config.aspectRatio === '9:16') return { compWidth: 1080, compHeight: 1920 };
    if (config.aspectRatio === '1:1') return { compWidth: 1080, compHeight: 1080 };
    return { compWidth: 1920, compHeight: 1080 };
  }, [config.aspectRatio]);

  const durationSec = (totalDurationInFrames / config.fps).toFixed(1);

  const WORKSPACES: Array<{ id: WorkspaceMode; step: string; label: string; icon: React.ElementType }> = [
    { id: 'video', step: '1', label: 'Video', icon: Video },
    { id: 'thumbnail', step: '2', label: 'Thumbnail', icon: Sparkles },
    { id: 'publish', step: '3', label: 'Publish & SEO', icon: Youtube },
  ];

  return (
    <header className="h-12 border-b border-gray-800/80 bg-gray-950/95 backdrop-blur-md px-3.5 flex items-center justify-between z-30 select-none flex-shrink-0">
      {/* Brand & Video Specs (Merged Toolbar) */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2.5">
          <img
            src="./icon-256.png"
            alt="Quran Video Studio"
            className="w-6 h-6 rounded-md shadow-md shadow-amber-500/20 object-cover border border-amber-500/30"
            onError={(e) => {
              const target = e.target as HTMLImageElement;
              if (!target.src.endsWith('icon.png')) {
                target.src = './icon.png';
              }
            }}
          />
          <span className="text-xs font-bold text-white tracking-wide hidden sm:inline">
            Quran Video Studio
          </span>
        </div>

        <div className="h-3.5 w-[1px] bg-gray-800 hidden md:block" />

        {/* Real-time Video Canvas Specs */}
        <div className="hidden lg:flex items-center gap-2 px-2.5 py-0.5 rounded-lg bg-gray-900 border border-gray-800 text-[11px] text-gray-400 font-mono">
          <span className="text-amber-400 font-semibold">{config.aspectRatio}</span>
          <span className="text-gray-600">•</span>
          <span>{compWidth}×{compHeight}</span>
          <span className="text-gray-600">•</span>
          <span>{config.fps} FPS</span>
          <span className="text-gray-600">•</span>
          <span className="text-gray-300">{durationSec}s</span>
          <span className="text-gray-500">({totalDurationInFrames}f)</span>
        </div>
      </div>

      {/* Center 1: Numbered 1 -> 2 -> 3 Workspace Switcher */}
      <div className="flex items-center gap-1 p-1 bg-gray-900/90 border border-gray-800/90 rounded-xl shadow-inner shrink-0">
        {WORKSPACES.map((ws) => {
          const Icon = ws.icon;
          const isActive = workspaceMode === ws.id;
          return (
            <button
              key={ws.id}
              onClick={() => setWorkspaceMode(ws.id)}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition-all transform active:scale-95 whitespace-nowrap ${
                isActive
                  ? 'bg-amber-500 text-black shadow-md shadow-amber-500/20 font-bold'
                  : 'text-gray-400 hover:text-gray-200 hover:bg-gray-800/60'
              }`}
            >
              <span
                className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-mono font-bold shrink-0 ${
                  isActive ? 'bg-black/20 text-black' : 'bg-gray-800 text-gray-400'
                }`}
              >
                {ws.step}
              </span>
              <Icon className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'stroke-[2.5]' : 'text-gray-400'}`} />
              <span>{ws.label}</span>
            </button>
          );
        })}
      </div>

      {/* Surah Capsule & Actions */}
      <div className="flex items-center gap-2 shrink-0">
        {/* Surah Capsule Center Indicator */}
        <div className="hidden xl:flex items-center gap-2 px-2.5 py-1 rounded-full bg-gray-900/80 border border-gray-800">
          <span className="surah-calligraphy-title text-lg text-amber-300 leading-none">
            {surahCode}
          </span>
          <div className="h-3 w-[1px] bg-gray-700" />
          <span className="text-[11px] text-gray-300 font-medium truncate max-w-[190px]">
            {localizedSurahName !== currentSurah.nameTransliterated ? localizedSurahName : currentSurah.nameTransliterated} ({config.fromAyah}–{config.toAyah})
          </span>
        </div>

        {/* Undo / Redo & Save / Open Project */}
        <div className="hidden md:flex items-center gap-0.5 p-0.5 rounded-lg bg-gray-900/80 border border-gray-800 shrink-0">
          <button
            type="button"
            disabled={!canUndo}
            onClick={undoConfig}
            className="p-1 rounded-md text-gray-400 hover:text-white hover:bg-gray-800 transition disabled:opacity-35 disabled:pointer-events-none"
            title="Undo (Cmd/Ctrl+Z)"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={!canRedo}
            onClick={redoConfig}
            className="p-1 rounded-md text-gray-400 hover:text-white hover:bg-gray-800 transition disabled:opacity-35 disabled:pointer-events-none"
            title="Redo (Cmd/Ctrl+Shift+Z)"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
          <div className="h-3.5 w-[1px] bg-gray-800 mx-0.5" />
          <button
            type="button"
            onClick={() => openProjectFromFile()}
            className="p-1 rounded-md text-gray-400 hover:text-amber-300 hover:bg-gray-800 transition"
            title="Open Studio Project (.qvc) (Cmd/Ctrl+O)"
          >
            <FolderOpen className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => saveProjectToFile()}
            className="p-1 rounded-md text-gray-400 hover:text-amber-300 hover:bg-gray-800 transition"
            title="Save Studio Project (.qvc) (Cmd/Ctrl+S)"
          >
            <Save className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Quick Jump Command Palette Trigger */}
        <button
          type="button"
          onClick={() => setCommandPaletteOpen(true)}
          className="hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-gray-900/80 hover:bg-gray-850 border border-gray-800 text-gray-400 hover:text-amber-300 transition text-[11px]"
          title="Quick Jump to any setting, look, or workspace (Ctrl+K)"
        >
          <Search className="w-3.5 h-3.5" />
          <span className="hidden lg:inline">Quick Jump</span>
          <kbd className="px-1 py-0.5 rounded bg-gray-950 border border-gray-800 text-[9px] font-mono text-gray-400">
            Ctrl+K
          </kbd>
        </button>

        {/* Help & Shortcuts Button */}
        <button
          onClick={() => setHelpModalOpen(true)}
          className="p-1.5 rounded-lg bg-gray-900/80 hover:bg-gray-850 border border-gray-800 text-gray-400 hover:text-amber-300 transition"
          title="Keyboard Shortcuts & Quick Guide (?)"
        >
          <HelpCircle className="w-4 h-4" />
        </button>

        {/* Quick Export Button */}
        <button
          onClick={() => setExportModalOpen(true)}
          className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-black font-bold text-xs shadow-md shadow-amber-500/20 hover:shadow-amber-500/30 transition-all transform active:scale-95"
          title="Export Video (Ctrl+E)"
        >
          <Film className="w-3.5 h-3.5 stroke-[2.5]" />
          <span>Export Video</span>
        </button>
      </div>
    </header>
  );
};
