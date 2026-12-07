import React from 'react';
import { useShallow } from 'zustand/react/shallow';
import { Sliders, Sparkles } from 'lucide-react';
import { useStudioStore } from '../../store/studio-store';

interface ProFeatureNoticeProps {
  label?: string;
}

export const ProFeatureNotice: React.FC<ProFeatureNoticeProps> = ({
  label = 'Advanced Pro controls are hidden in Simple Mode',
}) => {
  const { isProMode, setProMode } = useStudioStore(
    useShallow((s) => ({ isProMode: s.isProMode, setProMode: s.setProMode }))
  );
  if (isProMode) return null;

  return (
    <div className="p-3 rounded-xl bg-gray-900/70 border border-gray-800 flex items-center justify-between gap-2.5 text-xs">
      <div className="flex items-center gap-2 min-w-0">
        <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
        <span className="text-[11px] text-gray-400 truncate">{label}</span>
      </div>
      <button
        type="button"
        onClick={() => setProMode(true)}
        className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 text-[11px] font-semibold transition shrink-0"
      >
        <Sliders className="w-3 h-3" />
        <span>Pro Mode</span>
      </button>
    </div>
  );
};
