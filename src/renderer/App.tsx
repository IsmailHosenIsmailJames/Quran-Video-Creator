import React, { Suspense, useEffect } from 'react';
import { Header } from './components/layout/Header';
import { StudioLayout } from './components/layout/StudioLayout';
import { useStudioStore } from './store/studio-store';

const ShortcutsHelpModal = React.lazy(() =>
  import('./components/modals/ShortcutsHelpModal').then((m) => ({
    default: m.ShortcutsHelpModal,
  }))
);
const CommandPaletteModal = React.lazy(() =>
  import('./components/modals/CommandPaletteModal').then((m) => ({
    default: m.CommandPaletteModal,
  }))
);

export const App: React.FC = () => {
  const initializeStudio = useStudioStore((s) => s.initializeStudio);
  const isHelpModalOpen = useStudioStore((s) => s.isHelpModalOpen);
  const isCommandPaletteOpen = useStudioStore((s) => s.isCommandPaletteOpen);

  useEffect(() => {
    initializeStudio();
  }, [initializeStudio]);

  useEffect(() => {
    const api = window.electronAPI;
    if (!api?.onMenuAction) return;

    const cleanup = api.onMenuAction(async (action: string, payload?: any) => {
      const store = useStudioStore.getState();
      switch (action) {
        case 'export-video':
          store.setExportModalOpen(true);
          break;
        case 'set-aspect-ratio':
          store.updateConfig({ aspectRatio: payload });
          break;
        case 'set-resolution':
          store.updateConfig({ resolution: payload });
          break;
        case 'set-fps':
          store.updateConfig({ fps: payload });
          break;
        case 'next-surah': {
          const next = Math.min(114, store.config.surahNumber + 1);
          if (next !== store.config.surahNumber) {
            store.changeSurah(next);
          }
          break;
        }
        case 'prev-surah': {
          const prev = Math.max(1, store.config.surahNumber - 1);
          if (prev !== store.config.surahNumber) {
            store.changeSurah(prev);
          }
          break;
        }
        case 'upload-bg-video': {
          const paths = await api.selectMediaFiles('video');
          if (paths && paths.length > 0) {
            const items = paths.map((p: string) => ({
              type: 'video' as const,
              source: p,
              name: p.split(/[/\\]/).pop() || 'Video clip',
              durationRatio: 1.0,
              speed: 1.0,
              loopVideo: true,
              autoFitSpeed: true,
              trimStartSeconds: 0,
              kenBurns: store.config.kenBurnsEffect,
              transition: 'zoom-fade' as const,
              transitionDurationFrames: 24,
            }));
            await store.addBackgroundClips(items);
          }
          break;
        }
        case 'upload-bg-image': {
          const paths = await api.selectMediaFiles('image');
          if (paths && paths.length > 0) {
            const items = paths.map((p: string) => ({
              type: 'image' as const,
              source: p,
              name: p.split(/[/\\]/).pop() || 'Image clip',
              durationRatio: 1.0,
              speed: 1.0,
              autoFitSpeed: true,
              trimStartSeconds: 0,
              kenBurns: store.config.kenBurnsEffect,
              transition: 'zoom-fade' as const,
              transitionDurationFrames: 24,
            }));
            await store.addBackgroundClips(items);
          }
          break;
        }
        case 'upload-custom-audio': {
          const path = await api.selectMediaFile('audio');
          if (path) {
            await store.selectFullRecitationAudio(path);
          }
          break;
        }
        case 'upload-recitation-video': {
          const path = await api.selectMediaFile('video');
          if (path) {
            await store.selectRecitationVideo(path);
          }
          break;
        }
        case 'about':
          alert('Quran Video Studio v1.0\nDesktop Motion Graphics & Recitation Studio powered by Remotion');
          break;
        case 'reset-to-default': {
          const confirmed = window.confirm(
            'Are you sure you want to reset all settings to default values? This will restore branding, typography, audio, and visual layout presets.'
          );
          if (confirmed) {
            await store.resetToDefault();
          }
          break;
        }
      }
    });

    return () => cleanup();
  }, []);

  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      const store = useStudioStore.getState();

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        store.setCommandPaletteOpen(!store.isCommandPaletteOpen);
        return;
      }

      if (e.key === 'Escape') {
        if (store.isCommandPaletteOpen) {
          store.setCommandPaletteOpen(false);
          return;
        }
        if (store.isHelpModalOpen) {
          store.setHelpModalOpen(false);
          return;
        }
      }

      const activeEl = document.activeElement as HTMLElement | null;
      if (
        activeEl?.tagName === 'INPUT' ||
        activeEl?.tagName === 'TEXTAREA' ||
        activeEl?.tagName === 'SELECT' ||
        activeEl?.isContentEditable
      ) {
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        store.undoConfig();
      } else if (
        ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && e.shiftKey) ||
        ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y')
      ) {
        e.preventDefault();
        store.redoConfig();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        store.saveProjectToFile();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'o') {
        e.preventDefault();
        store.openProjectFromFile();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        store.toggleSidebarCollapsed();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 't') {
        e.preventDefault();
        store.toggleTimelineCollapsed();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'e') {
        e.preventDefault();
        store.setExportModalOpen(true);
      } else if ((e.ctrlKey || e.metaKey) && e.key === '1') {
        e.preventDefault();
        store.setWorkspaceMode('video');
      } else if ((e.ctrlKey || e.metaKey) && e.key === '2') {
        e.preventDefault();
        store.setWorkspaceMode('thumbnail');
      } else if ((e.ctrlKey || e.metaKey) && e.key === '3') {
        e.preventDefault();
        store.setWorkspaceMode('publish');
      } else if (e.key === '?' || ((e.ctrlKey || e.metaKey) && e.key === '/')) {
        e.preventDefault();
        store.setHelpModalOpen(!store.isHelpModalOpen);
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, []);

  return (
    <div className="flex flex-col h-screen w-screen bg-[#090d16] text-gray-100 overflow-hidden font-sans">
      <Header />
      <StudioLayout />
      {isHelpModalOpen && (
        <Suspense fallback={null}>
          <ShortcutsHelpModal />
        </Suspense>
      )}
      {isCommandPaletteOpen && (
        <Suspense fallback={null}>
          <CommandPaletteModal />
        </Suspense>
      )}
    </div>
  );
};

export default App;
