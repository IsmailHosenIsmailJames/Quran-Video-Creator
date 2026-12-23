import React from 'react';
import {
  ArrowLeft,
  AlignCenterHorizontal,
  Copy,
  Eye,
  EyeOff,
  Lock,
  Unlock,
  Pin,
  PinOff,
  RotateCcw,
  Trash2,
  ArrowUp,
  ArrowDown,
  Move,
} from 'lucide-react';

export interface InspectorShellProps {
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  isCustom?: boolean;
  isLocked?: boolean;
  isHidden?: boolean;
  autoFollow: boolean;
  onToggleAutoFollow: () => void;
  onBack: () => void;
  onCenter?: () => void;
  onDuplicate?: () => void;
  onToggleLock?: () => void;
  onToggleHide?: () => void;
  onReset?: () => void;
  onDelete?: () => void;
  canDuplicate?: boolean;
  children: React.ReactNode;
}

export const InspectorShell: React.FC<InspectorShellProps> = ({
  title,
  subtitle,
  icon,
  isCustom = false,
  isLocked = false,
  isHidden = false,
  autoFollow,
  onToggleAutoFollow,
  onBack,
  onCenter,
  onDuplicate,
  onToggleLock,
  onToggleHide,
  onReset,
  onDelete,
  canDuplicate = true,
  children,
}) => {
  return (
    <div className="space-y-3">
      {/* Sticky Breadcrumb + Quick Actions Header */}
      <div className="sticky top-0 z-20 -mx-1 px-2.5 py-2 rounded-xl bg-gray-950/92 backdrop-blur-md border border-amber-500/35 shadow-lg shadow-black/40 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={onBack}
              className="p-1 rounded-lg bg-gray-900 hover:bg-gray-800 border border-gray-800 text-gray-300 hover:text-white transition shrink-0"
              title="Back to main tabs (Esc)"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
            </button>
            <div className="min-w-0 flex items-center gap-1.5">
              {icon && <span className="text-amber-400 shrink-0">{icon}</span>}
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold text-white truncate">{title}</span>
                  {isLocked && (
                    <span className="px-1 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[9px] font-bold">
                      LOCKED
                    </span>
                  )}
                </div>
                {subtitle && (
                  <span className="text-[10px] text-gray-400 block truncate">{subtitle}</span>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleAutoFollow}
            className={`p-1 rounded-lg border transition shrink-0 ${
              autoFollow
                ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                : 'bg-gray-900 border-gray-800 text-gray-400 hover:text-white'
            }`}
            title={
              autoFollow
                ? 'Auto-follow canvas selection is ON (click to pin tab)'
                : 'Tab is pinned (click to auto-follow canvas selection)'
            }
          >
            {autoFollow ? <PinOff className="w-3.5 h-3.5" /> : <Pin className="w-3.5 h-3.5" />}
          </button>
        </div>

        {/* Pro Quick Action Bar */}
        <div className="flex items-center gap-1 pt-1.5 border-t border-gray-800/80">
          {onCenter && (
            <button
              type="button"
              onClick={onCenter}
              className="flex-1 flex items-center justify-center gap-1 py-1 rounded-md bg-gray-900 hover:bg-gray-800 border border-gray-800 text-[10px] text-gray-300 hover:text-white transition"
              title="Center / Reset offset"
            >
              <AlignCenterHorizontal className="w-3 h-3" />
              <span className="hidden sm:inline">Center</span>
            </button>
          )}
          {onDuplicate && canDuplicate && (
            <button
              type="button"
              onClick={onDuplicate}
              className="flex-1 flex items-center justify-center gap-1 py-1 rounded-md bg-gray-900 hover:bg-gray-800 border border-gray-800 text-[10px] text-gray-300 hover:text-white transition"
              title="Duplicate (Ctrl+D)"
            >
              <Copy className="w-3 h-3" />
              <span className="hidden sm:inline">Dup</span>
            </button>
          )}
          {onToggleLock && (
            <button
              type="button"
              onClick={onToggleLock}
              className={`p-1.5 rounded-md border transition ${
                isLocked
                  ? 'bg-amber-500/20 border-amber-500/50 text-amber-300'
                  : 'bg-gray-900 hover:bg-gray-800 border-gray-800 text-gray-300 hover:text-white'
              }`}
              title={isLocked ? 'Unlock (Ctrl+L)' : 'Lock (Ctrl+L)'}
            >
              {isLocked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
            </button>
          )}
          {onToggleHide && (
            <button
              type="button"
              onClick={onToggleHide}
              className={`p-1.5 rounded-md border transition ${
                isHidden
                  ? 'bg-sky-500/20 border-sky-500/50 text-sky-300'
                  : 'bg-gray-900 hover:bg-gray-800 border-gray-800 text-gray-300 hover:text-white'
              }`}
              title={isHidden ? 'Show (Ctrl+H)' : 'Hide (Ctrl+H)'}
            >
              {isHidden ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
            </button>
          )}
          {onReset && (
            <button
              type="button"
              onClick={onReset}
              className="p-1.5 rounded-md bg-gray-900 hover:bg-gray-800 border border-gray-800 text-gray-300 hover:text-white transition"
              title="Reset Position & Scale (Ctrl+0)"
            >
              <RotateCcw className="w-3 h-3" />
            </button>
          )}
          {onDelete && (
            <button
              type="button"
              onClick={onDelete}
              className="p-1.5 rounded-md bg-red-950/60 hover:bg-red-900/70 border border-red-500/35 text-red-300 hover:text-red-100 transition"
              title={isCustom ? 'Delete layer (Del)' : 'Hide element (Del)'}
            >
              <Trash2 className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>

      {/* Inspector Body */}
      <div className="space-y-3">{children}</div>
    </div>
  );
};

export interface PositionTransformBarProps {
  offsetX: number;
  offsetY: number;
  scale: number;
  onChange: (patch: { offsetX?: number; offsetY?: number; scale?: number }) => void;
  onReset: () => void;
  onMoveForward?: () => void;
  onMoveBackward?: () => void;
}

export const PositionTransformBar: React.FC<PositionTransformBarProps> = ({
  offsetX,
  offsetY,
  scale,
  onChange,
  onReset,
  onMoveForward,
  onMoveBackward,
}) => (
  <div className="p-2.5 rounded-xl bg-gray-950/85 border border-gray-800 space-y-2 text-[10px]">
    <div className="flex items-center justify-between">
      <span className="font-semibold text-gray-300 flex items-center gap-1">
        <Move className="w-3 h-3 text-amber-400" />
        <span>Position & Scale</span>
      </span>
      <div className="flex items-center gap-1">
        {onMoveBackward && (
          <button
            type="button"
            onClick={onMoveBackward}
            className="p-1 rounded bg-gray-900 border border-gray-800 text-gray-400 hover:text-white"
            title="Send Backward (Ctrl+[)"
          >
            <ArrowDown className="w-2.5 h-2.5" />
          </button>
        )}
        {onMoveForward && (
          <button
            type="button"
            onClick={onMoveForward}
            className="p-1 rounded bg-gray-900 border border-gray-800 text-gray-400 hover:text-white"
            title="Bring Forward (Ctrl+])"
          >
            <ArrowUp className="w-2.5 h-2.5" />
          </button>
        )}
        <button
          type="button"
          onClick={onReset}
          className="text-[10px] text-amber-300 hover:underline px-1"
        >
          Reset
        </button>
      </div>
    </div>
    <div className="grid grid-cols-3 gap-2">
      <div>
        <span className="text-gray-400 block">X ({Math.round(offsetX)}px)</span>
        <input
          type="range"
          min={-300}
          max={300}
          step={2}
          value={Math.max(-300, Math.min(300, offsetX))}
          onChange={(e) => onChange({ offsetX: parseInt(e.target.value, 10) })}
          className="w-full accent-amber-500"
        />
      </div>
      <div>
        <span className="text-gray-400 block">Y ({Math.round(offsetY)}px)</span>
        <input
          type="range"
          min={-250}
          max={250}
          step={2}
          value={Math.max(-250, Math.min(250, offsetY))}
          onChange={(e) => onChange({ offsetY: parseInt(e.target.value, 10) })}
          className="w-full accent-amber-500"
        />
      </div>
      <div>
        <span className="text-gray-400 block">Scale ({Math.round(scale * 100)}%)</span>
        <input
          type="range"
          min={0.45}
          max={2.2}
          step={0.05}
          value={Math.max(0.45, Math.min(2.2, scale))}
          onChange={(e) => onChange({ scale: parseFloat(e.target.value) })}
          className="w-full accent-amber-500"
        />
      </div>
    </div>
  </div>
);
