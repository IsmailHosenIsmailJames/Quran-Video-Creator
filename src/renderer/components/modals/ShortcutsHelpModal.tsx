import React from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useStudioStore } from '../../store/studio-store';
import { X, Keyboard } from 'lucide-react';

export const ShortcutsHelpModal: React.FC = () => {
  const { isHelpModalOpen, setHelpModalOpen } = useStudioStore(
    useShallow((s) => ({
      isHelpModalOpen: s.isHelpModalOpen,
      setHelpModalOpen: s.setHelpModalOpen,
    }))
  );

  if (!isHelpModalOpen) return null;

  const SHORTCUT_GROUPS = [
    {
      title: 'Playback & Canvas Navigation',
      items: [
        { keys: ['Space'], desc: 'Play / Pause Video Preview' },
        { keys: ['←', '→'], desc: 'Seek Backward / Forward 1 Second' },
        { keys: ['Shift', '← / →'], desc: 'Seek Backward / Forward 5 Seconds' },
        { keys: ['Home', 'End'], desc: 'Jump to First / Last Frame' },
        { keys: ['F'], desc: 'Toggle Fullscreen Canvas Preview' },
      ],
    },
    {
      title: 'Workspace & Studio Layout',
      items: [
        { keys: ['Ctrl', 'K'], desc: 'Open Quick Jump & Command Palette' },
        { keys: ['Ctrl', 'B'], desc: 'Toggle Left Settings Inspector' },
        { keys: ['Ctrl', 'T'], desc: 'Toggle Timeline / Focus Full Canvas' },
        { keys: ['Ctrl', '1'], desc: 'Switch to Video Editor Studio' },
        { keys: ['Ctrl', '2'], desc: 'Switch to Thumbnail Studio' },
        { keys: ['Ctrl', '3'], desc: 'Switch to Publish & SEO Center' },
      ],
    },
    {
      title: 'Export & Actions',
      items: [
        { keys: ['Ctrl', 'E'], desc: 'Open Video Export Dialog' },
        { keys: ['?'], desc: 'Toggle Keyboard Shortcuts Sheet' },
        { keys: ['Esc'], desc: 'Close Open Dialogs / Overlays' },
      ],
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in select-none">
      <div className="w-full max-w-xl bg-gray-950 border border-gray-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col">
        {/* Modal Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-800/80 bg-gray-900/50">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <Keyboard className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">Keyboard Shortcuts & Quick Help</h2>
              <p className="text-[11px] text-gray-400">Speed up your Quran video creation workflow</p>
            </div>
          </div>

          <button
            onClick={() => setHelpModalOpen(false)}
            className="p-1.5 rounded-lg hover:bg-gray-850 text-gray-400 hover:text-white transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 space-y-5 max-h-[75vh] overflow-y-auto">
          {SHORTCUT_GROUPS.map((group, idx) => (
            <div key={idx} className="space-y-2.5">
              <span className="text-[11px] font-bold text-amber-400/90 uppercase tracking-wider block">
                {group.title}
              </span>

              <div className="space-y-1.5">
                {group.items.map((item, itemIdx) => (
                  <div
                    key={itemIdx}
                    className="flex items-center justify-between p-2 rounded-xl bg-gray-900/50 border border-gray-800/70 hover:border-gray-750 transition"
                  >
                    <span className="text-xs text-gray-300">{item.desc}</span>
                    <div className="flex items-center gap-1">
                      {item.keys.map((k, kIdx) => (
                        <kbd
                          key={kIdx}
                          className="px-2 py-0.5 rounded-md bg-gray-950 border border-gray-750 text-amber-300 font-mono text-[11px] font-bold shadow-sm"
                        >
                          {k}
                        </kbd>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Modal Footer */}
        <div className="p-3 bg-gray-900/30 border-t border-gray-800 text-center text-[11px] text-gray-500">
          Tip: Press <kbd className="px-1.5 py-0.5 rounded bg-gray-900 border border-gray-800 font-mono text-gray-300">Ctrl+K</kbd> to jump anywhere or <kbd className="px-1.5 py-0.5 rounded bg-gray-900 border border-gray-800 font-mono text-gray-300">?</kbd> to view this cheat sheet.
        </div>
      </div>
    </div>
  );
};
