import React, {
  useRef,
  useImperativeHandle,
  forwardRef,
  useEffect,
  useState,
  useMemo,
  useCallback,
} from 'react';
import {
  ThumbnailConfig,
  CanvasLayerBounds,
  ThumbnailExportResolution,
} from '../../../shared/thumbnail-types';
import { VideoTemplateConfig, ReciterInfo, AyahSequenceData } from '../../../shared/types';
import { formatTimeCode } from '../../../shared/custom-timestamp-utils';
import {
  renderThumbnailToCanvas,
  renderSmartUnder2MbJpeg,
  getThumbnailExportDimensions,
} from './thumbnail-canvas-engine';
import {
  AlignCenterHorizontal,
  Copy,
  EyeOff,
  Lock,
  Unlock,
  RotateCcw,
  Trash2,
  ArrowUp,
  ArrowDown,
  Paintbrush,
  ClipboardPaste,
  Type,
  BookOpen,
  Grid,
  Eye,
} from 'lucide-react';

export interface SmartExportResult {
  dataUrl: string;
  sizeBytes: number;
  quality: number;
  warnings?: string[];
}

export interface ThumbnailCanvasRef {
  exportDataUrl: (
    format?: 'png' | 'jpeg',
    quality?: number,
    resolution?: ThumbnailExportResolution
  ) => Promise<string>;
  exportSmartUnder2MB: (resolution?: ThumbnailExportResolution) => Promise<SmartExportResult>;
  getCanvasElement: () => HTMLCanvasElement | null;
  getLayerBounds: () => CanvasLayerBounds[];
}

interface ThumbnailCanvasProps {
  config: ThumbnailConfig;
  videoConfig: VideoTemplateConfig;
  reciterInfo?: ReciterInfo;
  customTimestamp?: any;
  ayahs?: AyahSequenceData[];
  durationSeconds?: number;
  interactive?: boolean;
  selectedLayerId?: string | null;
  onSelectLayer?: (id: string | null) => void;
  onDragStart?: () => void;
  onMoveLayer?: (id: string, dx: number, dy: number, snapReset?: boolean) => void;
  onResizeLayer?: (id: string, scaleMultiplier: number) => void;
  onDeleteOrHideLayer?: (id: string) => void;
  onDuplicateLayer?: (id: string) => string | null;
  onToggleLockLayer?: (id: string) => void;
  onToggleHideLayer?: (id: string) => void;
  onResetLayer?: (id: string) => void;
  onCenterLayer?: (id: string) => void;
  onCopyStyle?: (id: string) => void;
  onPasteStyle?: (id: string) => void;
  onZOrderLayer?: (id: string, action: 'front' | 'back' | 'forward' | 'backward') => void;
  onDoubleClickLayer?: (id: string) => void;
  onAddQuickElement?: (kind: 'text' | 'ayah-quote') => void;
  onToggleGrid?: () => void;
  onToggleSafeZone?: () => void;
  onUndo?: () => void;
  onRedo?: () => void;
  onRendered?: (canvas: HTMLCanvasElement, bounds: CanvasLayerBounds[]) => void;
  className?: string;
}

type ResizeCorner = 'nw' | 'ne' | 'sw' | 'se';

export const ThumbnailCanvas = forwardRef<ThumbnailCanvasRef, ThumbnailCanvasProps>(
  (
    {
      config,
      videoConfig,
      reciterInfo,
      customTimestamp,
      ayahs,
      durationSeconds,
      interactive = false,
      selectedLayerId = null,
      onSelectLayer,
      onDragStart,
      onMoveLayer,
      onResizeLayer,
      onDeleteOrHideLayer,
      onDuplicateLayer,
      onToggleLockLayer,
      onToggleHideLayer,
      onResetLayer,
      onCenterLayer,
      onCopyStyle,
      onPasteStyle,
      onZOrderLayer,
      onDoubleClickLayer,
      onAddQuickElement,
      onToggleGrid,
      onToggleSafeZone,
      onUndo,
      onRedo,
      onRendered,
      className = '',
    },
    ref
  ) => {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const layerBoundsRef = useRef<CanvasLayerBounds[]>([]);
    const activeTokenRef = useRef<{ cancelled: boolean } | null>(null);
    const [layerBounds, setLayerBounds] = useState<CanvasLayerBounds[]>([]);
    const [isRendering, setIsRendering] = useState<boolean>(false);
    const [renderError, setRenderError] = useState<string | null>(null);
    const [renderWarnings, setRenderWarnings] = useState<string[]>([]);
    const [hoveredLayerId, setHoveredLayerId] = useState<string | null>(null);
    const [contextMenu, setContextMenu] = useState<{
      x: number;
      y: number;
      layerId: string | null;
    } | null>(null);
    const [snapGuides, setSnapGuides] = useState<{
      x: boolean;
      y: boolean;
      safeLeft: boolean;
      safeRight: boolean;
    }>({
      x: false,
      y: false,
      safeLeft: false,
      safeRight: false,
    });

    const dragStateRef = useRef<{
      mode: 'move' | 'resize';
      corner?: ResizeCorner;
      layerId: string;
      startLogicalX: number;
      startLogicalY: number;
      lastLogicalX: number;
      lastLogicalY: number;
      startBoxCenterX: number;
      startBoxCenterY: number;
      startDist: number;
      axisLock?: 'x' | 'y';
    } | null>(null);

    const { logicalW: canvasWidth, logicalH: canvasHeight } = useMemo(
      () => getThumbnailExportDimensions(config.aspectRatio, '720p'),
      [config.aspectRatio]
    );

    useImperativeHandle(ref, () => ({
      getCanvasElement: () => canvasRef.current,
      getLayerBounds: () => layerBoundsRef.current,
      exportDataUrl: async (
        format = 'png',
        quality = 0.95,
        resolution: ThumbnailExportResolution = '720p'
      ): Promise<string> => {
        const offCanvas = document.createElement('canvas');
        await renderThumbnailToCanvas(offCanvas, {
          config,
          videoConfig,
          reciterInfo,
          customTimestamp,
          ayahs,
          exportResolution: resolution,
          isExport: true,
        });
        const mimeType = format === 'jpeg' ? 'image/jpeg' : 'image/png';
        const dataUrl = offCanvas.toDataURL(mimeType, quality);
        if (!dataUrl || dataUrl === 'data:,' || dataUrl.length < 100) {
          throw new Error(`Canvas export produced empty ${format.toUpperCase()} image.`);
        }
        return dataUrl;
      },
      exportSmartUnder2MB: async (
        resolution: ThumbnailExportResolution = '1080p'
      ): Promise<SmartExportResult> =>
        renderSmartUnder2MbJpeg({
          config,
          videoConfig,
          reciterInfo,
          customTimestamp,
          ayahs,
          exportResolution: resolution,
          isExport: true,
        }),
    }));

    // Close context menu on any outside click / escape
    useEffect(() => {
      if (!contextMenu) return;
      const close = () => setContextMenu(null);
      window.addEventListener('pointerdown', close);
      window.addEventListener('resize', close);
      return () => {
        window.removeEventListener('pointerdown', close);
        window.removeEventListener('resize', close);
      };
    }, [contextMenu]);

    // Debounced + cancellable draw pipeline so rapid slider/text changes never race on the shared canvas
    useEffect(() => {
      if (activeTokenRef.current) {
        activeTokenRef.current.cancelled = true;
      }
      const token = { cancelled: false };
      activeTokenRef.current = token;
      const delayMs = dragStateRef.current ? 0 : 40;

      const timer = setTimeout(async () => {
        const canvas = canvasRef.current;
        if (!canvas || token.cancelled) return;

        try {
          setIsRendering(true);
          setRenderError(null);
          const warnings: string[] = [];
          const bounds = await renderThumbnailToCanvas(canvas, {
            config,
            videoConfig,
            reciterInfo,
            customTimestamp,
            ayahs,
            cancelToken: token,
            warningsOut: warnings,
          });
          if (!token.cancelled) {
            layerBoundsRef.current = bounds;
            setLayerBounds(bounds);
            setRenderWarnings(warnings);
            onRendered?.(canvas, bounds);
          }
        } catch (err: any) {
          if (!token.cancelled) {
            console.error('Failed to render thumbnail to canvas:', err);
            setRenderError(err?.message || 'Render error');
          }
        } finally {
          if (!token.cancelled) {
            setIsRendering(false);
          }
        }
      }, delayMs);

      return () => {
        token.cancelled = true;
        clearTimeout(timer);
      };
    }, [config, videoConfig, reciterInfo, customTimestamp, ayahs, canvasWidth, canvasHeight, onRendered]);

    const toLogicalCoords = useCallback(
      (clientX: number, clientY: number) => {
        const canvas = canvasRef.current;
        if (!canvas) return { lx: 0, ly: 0, screenScale: 1 };
        const rect = canvas.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return { lx: 0, ly: 0, screenScale: 1 };
        return {
          lx: ((clientX - rect.left) / rect.width) * canvasWidth,
          ly: ((clientY - rect.top) / rect.height) * canvasHeight,
          screenScale: canvasWidth / rect.width,
        };
      },
      [canvasWidth, canvasHeight]
    );

    const hitTestLayer = useCallback((lx: number, ly: number): CanvasLayerBounds | null => {
      const list = layerBoundsRef.current;
      for (let i = list.length - 1; i >= 0; i--) {
        const b = list[i];
        if (lx >= b.x && lx <= b.x + b.width && ly >= b.y && ly <= b.y + b.height) {
          return b;
        }
      }
      return null;
    }, []);

    const hitTestCorner = useCallback(
      (box: CanvasLayerBounds, lx: number, ly: number, hitPad: number): ResizeCorner | null => {
        const corners: Array<{ id: ResizeCorner; x: number; y: number }> = [
          { id: 'nw', x: box.x, y: box.y },
          { id: 'ne', x: box.x + box.width, y: box.y },
          { id: 'sw', x: box.x, y: box.y + box.height },
          { id: 'se', x: box.x + box.width, y: box.y + box.height },
        ];
        for (const c of corners) {
          if (Math.abs(lx - c.x) <= hitPad && Math.abs(ly - c.y) <= hitPad) {
            return c.id;
          }
        }
        return null;
      },
      []
    );

    const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
      if (!interactive || e.button !== 0) return;
      // Ignore clicks on floating toolbar or context menu buttons
      if ((e.target as HTMLElement)?.closest('[data-canvas-ui="true"]')) return;
      setContextMenu(null);

      const { lx, ly, screenScale } = toLogicalCoords(e.clientX, e.clientY);

      // 1. Check any of the 4 resize corners of currently selected layer
      const selectedBox = layerBoundsRef.current.find((b) => b.id === selectedLayerId);
      if (selectedBox && !selectedBox.locked) {
        const hitPad = Math.max(18, 16 * screenScale);
        const corner = hitTestCorner(selectedBox, lx, ly, hitPad);
        if (corner) {
          e.preventDefault();
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
          onDragStart?.();
          const cx = selectedBox.x + selectedBox.width / 2;
          const cy = selectedBox.y + selectedBox.height / 2;
          dragStateRef.current = {
            mode: 'resize',
            corner,
            layerId: selectedBox.id,
            startLogicalX: lx,
            startLogicalY: ly,
            lastLogicalX: lx,
            lastLogicalY: ly,
            startBoxCenterX: cx,
            startBoxCenterY: cy,
            startDist: Math.max(20, Math.hypot(lx - cx, ly - cy)),
          };
          return;
        }
      }

      // 2. Hit test top-most layer
      const hit = hitTestLayer(lx, ly);
      if (!hit) {
        onSelectLayer?.(null);
        return;
      }

      let targetId = hit.id;
      // Alt+Drag duplicates custom layer before moving!
      if (e.altKey && hit.id.startsWith('layer_') && onDuplicateLayer) {
        const clonedId = onDuplicateLayer(hit.id);
        if (clonedId) targetId = clonedId;
      } else {
        onSelectLayer?.(hit.id);
      }

      if (!hit.locked && onMoveLayer) {
        e.preventDefault();
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        onDragStart?.();
        dragStateRef.current = {
          mode: 'move',
          layerId: targetId,
          startLogicalX: lx,
          startLogicalY: ly,
          lastLogicalX: lx,
          lastLogicalY: ly,
          startBoxCenterX: hit.x + hit.width / 2,
          startBoxCenterY: hit.y + hit.height / 2,
          startDist: 1,
        };
      }
    };

    const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
      if (!interactive) return;
      const { lx, ly } = toLogicalCoords(e.clientX, e.clientY);
      const drag = dragStateRef.current;

      if (!drag) {
        const hit = hitTestLayer(lx, ly);
        setHoveredLayerId(hit ? hit.id : null);
        return;
      }

      if (drag.mode === 'move') {
        let dx = lx - drag.lastLogicalX;
        let dy = ly - drag.lastLogicalY;
        drag.lastLogicalX = lx;
        drag.lastLogicalY = ly;

        // Shift axis-locked drag
        if (e.shiftKey) {
          if (!drag.axisLock) {
            const totalDx = Math.abs(lx - drag.startLogicalX);
            const totalDy = Math.abs(ly - drag.startLogicalY);
            if (totalDx > 4 || totalDy > 4) {
              drag.axisLock = totalDx >= totalDy ? 'x' : 'y';
            }
          }
          if (drag.axisLock === 'x') dy = 0;
          else if (drag.axisLock === 'y') dx = 0;
        } else {
          drag.axisLock = undefined;
        }

        // Real magnetic snapping + smart snap guide indicators
        let snapX = false;
        let snapY = false;
        let snapSafeLeft = false;
        let snapSafeRight = false;
        const box = layerBoundsRef.current.find((b) => b.id === drag.layerId);
        if (box) {
          const nextX = box.x + dx;
          const nextY = box.y + dy;
          const nextCx = nextX + box.width / 2;
          const nextCy = nextY + box.height / 2;
          const SNAP_DIST = 9;

          if (drag.axisLock !== 'y') {
            if (Math.abs(nextCx - canvasWidth / 2) <= SNAP_DIST) {
              dx += canvasWidth / 2 - nextCx;
              snapX = true;
            } else if (Math.abs(nextX - 90) <= SNAP_DIST) {
              dx += 90 - nextX;
              snapSafeLeft = true;
            } else if (Math.abs(nextX + box.width - (canvasWidth - 90)) <= SNAP_DIST) {
              dx += canvasWidth - 90 - (nextX + box.width);
              snapSafeRight = true;
            }
          }

          if (drag.axisLock !== 'x' && Math.abs(nextCy - canvasHeight / 2) <= SNAP_DIST) {
            dy += canvasHeight / 2 - nextCy;
            snapY = true;
          }
        }

        if (Math.abs(dx) > 0.05 || Math.abs(dy) > 0.05) {
          onMoveLayer?.(drag.layerId, dx, dy);
        }

        setSnapGuides({
          x: snapX,
          y: snapY,
          safeLeft: snapSafeLeft,
          safeRight: snapSafeRight,
        });
      } else if (drag.mode === 'resize') {
        const curDist = Math.max(20, Math.hypot(lx - drag.startBoxCenterX, ly - drag.startBoxCenterY));
        const ratio = curDist / drag.startDist;
        drag.startDist = curDist;
        if (Math.abs(ratio - 1) > 0.002) {
          onResizeLayer?.(drag.layerId, ratio);
        }
      }
    };

    const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
      if (dragStateRef.current) {
        dragStateRef.current = null;
        setSnapGuides({ x: false, y: false, safeLeft: false, safeRight: false });
        try {
          (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
        } catch {
          // Ignore if not captured
        }
      }
    };

    const handleDoubleClick = (e: React.MouseEvent<HTMLDivElement>) => {
      if (!interactive) return;
      if ((e.target as HTMLElement)?.closest('[data-canvas-ui="true"]')) return;
      const { lx, ly } = toLogicalCoords(e.clientX, e.clientY);
      const hit = hitTestLayer(lx, ly);
      if (hit) {
        onSelectLayer?.(hit.id);
        onDoubleClickLayer?.(hit.id);
      }
    };

    const handleContextMenu = (e: React.MouseEvent<HTMLDivElement>) => {
      if (!interactive) return;
      e.preventDefault();
      const { lx, ly } = toLogicalCoords(e.clientX, e.clientY);
      const hit = hitTestLayer(lx, ly);
      if (hit) onSelectLayer?.(hit.id);
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect) return;
      setContextMenu({
        x: Math.min(rect.width - 196, Math.max(8, e.clientX - rect.left)),
        y: Math.min(rect.height - 260, Math.max(8, e.clientY - rect.top)),
        layerId: hit ? hit.id : null,
      });
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
      // Undo/redo & layer shortcuts are handled globally in ThumbnailPreviewView;
      // keep local Escape/Delete fallback for standalone interactive embeds.
      if (!interactive) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !onUndo) return;
      if (e.key === 'Escape') {
        setContextMenu(null);
      }
    };

    const activeBox = interactive ? layerBounds.find((b) => b.id === selectedLayerId) : null;
    const hoveredBox =
      interactive && hoveredLayerId && hoveredLayerId !== selectedLayerId
        ? layerBounds.find((b) => b.id === hoveredLayerId)
        : null;
    const realDurationLabel = formatTimeCode(
      typeof durationSeconds === 'number' && durationSeconds > 0 ? durationSeconds : 268
    );
    const isShortsRatio = config.aspectRatio === '9:16';
    const isSquareRatio = config.aspectRatio === '1:1';
    const activeTopPct = activeBox ? (activeBox.y / canvasHeight) * 100 : 0;
    const showToolbarBelow = activeTopPct < 10;
    const ctxIsCustom = Boolean(contextMenu?.layerId?.startsWith('layer_'));

    return (
      <div
        ref={containerRef}
        tabIndex={interactive ? 0 : -1}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onDoubleClick={handleDoubleClick}
        onContextMenu={handleContextMenu}
        onKeyDown={handleKeyDown}
        className={`relative w-full flex items-center justify-center select-none overflow-hidden focus:outline-none ${
          interactive ? (hoveredBox ? 'cursor-pointer' : 'cursor-default') : ''
        } ${className}`}
        style={{
          aspectRatio: `${canvasWidth} / ${canvasHeight}`,
          maxHeight: '100%',
        }}
      >
        <canvas
          ref={canvasRef}
          width={canvasWidth}
          height={canvasHeight}
          className="w-full h-full object-contain block drop-shadow-2xl rounded-xl"
        />

        {isRendering && (
          <div className="absolute top-3 right-3 px-2 py-1 rounded-md bg-black/60 backdrop-blur-md text-amber-300 text-[10px] font-mono border border-amber-500/30 flex items-center gap-1.5 pointer-events-none z-20">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-ping" />
            <span>Rendering</span>
          </div>
        )}

        {interactive && !renderError && renderWarnings.length > 0 && (
          <div
            className="absolute top-3 left-3 max-w-[65%] px-2.5 py-1 rounded-lg bg-amber-950/85 border border-amber-500/50 text-amber-200 text-[10px] backdrop-blur-md z-20 truncate"
            title={renderWarnings.join('\n')}
          >
            ⚠ {renderWarnings[0]}
          </div>
        )}

        {renderError && (
          <div className="absolute inset-x-4 bottom-4 p-2.5 rounded-xl bg-red-950/90 border border-red-500/50 text-red-200 text-xs text-center backdrop-blur-md z-20">
            Render error: {renderError}
          </div>
        )}

        {/* INTERACTIVE LAYER SELECTION, 4-CORNER HANDLES, FLOATING ACTION BAR & SNAP GUIDES */}
        {interactive && (
          <div className="absolute inset-0 pointer-events-none z-[15]">
            {snapGuides.x && (
              <div className="absolute top-0 bottom-0 left-1/2 w-[1px] bg-amber-400/90 shadow-[0_0_8px_#F59E0B]" />
            )}
            {snapGuides.y && (
              <div className="absolute left-0 right-0 top-1/2 h-[1px] bg-amber-400/90 shadow-[0_0_8px_#F59E0B]" />
            )}
            {snapGuides.safeLeft && (
              <div
                className="absolute top-0 bottom-0 w-[1px] border-l border-dashed border-sky-400/80"
                style={{ left: `${(90 / canvasWidth) * 100}%` }}
              />
            )}
            {snapGuides.safeRight && (
              <div
                className="absolute top-0 bottom-0 w-[1px] border-l border-dashed border-sky-400/80"
                style={{ left: `${((canvasWidth - 90) / canvasWidth) * 100}%` }}
              />
            )}

            {/* Hover Preview Outline + Name Pill */}
            {hoveredBox && (
              <div
                className="absolute border border-sky-300/60 rounded-md transition-opacity"
                style={{
                  left: `${(hoveredBox.x / canvasWidth) * 100}%`,
                  top: `${(hoveredBox.y / canvasHeight) * 100}%`,
                  width: `${(hoveredBox.width / canvasWidth) * 100}%`,
                  height: `${(hoveredBox.height / canvasHeight) * 100}%`,
                }}
              >
                <span className="absolute -top-5 left-0 px-1.5 py-0.5 rounded bg-gray-950/90 border border-white/15 text-sky-200 text-[9px] font-semibold whitespace-nowrap shadow">
                  {hoveredBox.label}
                </span>
              </div>
            )}

            {/* Active Selection Box + 4-Corner Resize Handles + Floating Micro-Toolbar */}
            {activeBox && (
              <div
                className={`absolute border-2 border-dashed ${
                  activeBox.locked ? 'border-gray-400' : 'border-amber-400'
                } rounded-md shadow-[0_0_0_1px_rgba(0,0,0,0.65)]`}
                style={{
                  left: `${(activeBox.x / canvasWidth) * 100}%`,
                  top: `${(activeBox.y / canvasHeight) * 100}%`,
                  width: `${(activeBox.width / canvasWidth) * 100}%`,
                  height: `${(activeBox.height / canvasHeight) * 100}%`,
                }}
              >
                {/* Floating Action Micro-Toolbar */}
                <div
                  data-canvas-ui="true"
                  className={`absolute left-0 flex items-center gap-0.5 px-1.5 py-1 rounded-lg bg-gray-950/92 backdrop-blur-md border border-white/15 shadow-2xl pointer-events-auto whitespace-nowrap ${
                    showToolbarBelow ? 'top-full mt-2' : 'bottom-full mb-2'
                  }`}
                  onPointerDown={(e) => e.stopPropagation()}
                >
                  <span className="px-1.5 text-[10px] font-bold text-amber-300 border-r border-white/10 mr-0.5">
                    {activeBox.label}
                  </span>
                  {onCenterLayer && (
                    <button
                      type="button"
                      onClick={() => onCenterLayer(activeBox.id)}
                      className="p-1 rounded hover:bg-white/10 text-gray-300 hover:text-white"
                      title="Center / reset offset"
                    >
                      <AlignCenterHorizontal className="w-3 h-3" />
                    </button>
                  )}
                  {onDuplicateLayer &&
                    (activeBox.id.startsWith('layer_') ||
                      ['title-block', 'badge', 'hook-card'].includes(activeBox.id)) && (
                      <button
                        type="button"
                        onClick={() => onDuplicateLayer(activeBox.id)}
                        className="p-1 rounded hover:bg-white/10 text-gray-300 hover:text-white"
                        title="Duplicate (Ctrl+D)"
                      >
                        <Copy className="w-3 h-3" />
                      </button>
                    )}
                  {onToggleLockLayer && (
                    <button
                      type="button"
                      onClick={() => onToggleLockLayer(activeBox.id)}
                      className={`p-1 rounded hover:bg-white/10 ${
                        activeBox.locked ? 'text-amber-300' : 'text-gray-300 hover:text-white'
                      }`}
                      title={activeBox.locked ? 'Unlock (Ctrl+L)' : 'Lock (Ctrl+L)'}
                    >
                      {activeBox.locked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                    </button>
                  )}
                  {onToggleHideLayer && (
                    <button
                      type="button"
                      onClick={() => onToggleHideLayer(activeBox.id)}
                      className="p-1 rounded hover:bg-white/10 text-gray-300 hover:text-white"
                      title="Hide (Ctrl+H)"
                    >
                      <EyeOff className="w-3 h-3" />
                    </button>
                  )}
                  {onResetLayer && (
                    <button
                      type="button"
                      onClick={() => onResetLayer(activeBox.id)}
                      className="p-1 rounded hover:bg-white/10 text-gray-300 hover:text-white"
                      title="Reset transform (Ctrl+0)"
                    >
                      <RotateCcw className="w-3 h-3" />
                    </button>
                  )}
                  {onDeleteOrHideLayer && (
                    <button
                      type="button"
                      onClick={() => onDeleteOrHideLayer(activeBox.id)}
                      className="p-1 rounded hover:bg-red-500/25 text-red-300 hover:text-red-100"
                      title={activeBox.id.startsWith('layer_') ? 'Delete (Del)' : 'Hide (Del)'}
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>

                {/* 4-Corner Resize Handles */}
                {!activeBox.locked && (
                  <>
                    <div
                      className="absolute -top-1.5 -left-1.5 w-3 h-3 rounded-sm bg-amber-400 border border-black shadow pointer-events-auto cursor-nwse-resize"
                      title="Drag corner to scale"
                    />
                    <div
                      className="absolute -top-1.5 -right-1.5 w-3 h-3 rounded-sm bg-amber-400 border border-black shadow pointer-events-auto cursor-nesw-resize"
                      title="Drag corner to scale"
                    />
                    <div
                      className="absolute -bottom-1.5 -left-1.5 w-3 h-3 rounded-sm bg-amber-400 border border-black shadow pointer-events-auto cursor-nesw-resize"
                      title="Drag corner to scale"
                    />
                    <div
                      className="absolute -bottom-1.5 -right-1.5 w-3 h-3 rounded-sm bg-amber-400 border border-black shadow pointer-events-auto cursor-nwse-resize"
                      title="Drag corner to scale"
                    />
                  </>
                )}
              </div>
            )}
          </div>
        )}

        {/* RIGHT-CLICK CONTEXT MENU */}
        {interactive && contextMenu && (
          <div
            data-canvas-ui="true"
            style={{ left: contextMenu.x, top: contextMenu.y }}
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute z-40 w-48 py-1.5 rounded-xl bg-gray-950/95 backdrop-blur-xl border border-white/15 shadow-2xl text-[11px] text-gray-200"
          >
            {contextMenu.layerId ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onDuplicateLayer?.(contextMenu.layerId!);
                    setContextMenu(null);
                  }}
                  className="w-full px-3 py-1.5 text-left hover:bg-amber-500/20 flex items-center justify-between"
                >
                  <span className="flex items-center gap-2"><Copy className="w-3 h-3 text-amber-400" /> Duplicate</span>
                  <span className="text-[9px] text-gray-500 font-mono">Ctrl+D</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onCopyStyle?.(contextMenu.layerId!);
                    setContextMenu(null);
                  }}
                  className="w-full px-3 py-1.5 text-left hover:bg-amber-500/20 flex items-center gap-2"
                >
                  <Paintbrush className="w-3 h-3 text-amber-400" /> Copy Text Style
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onPasteStyle?.(contextMenu.layerId!);
                    setContextMenu(null);
                  }}
                  className="w-full px-3 py-1.5 text-left hover:bg-amber-500/20 flex items-center gap-2"
                >
                  <ClipboardPaste className="w-3 h-3 text-amber-400" /> Paste Text Style
                </button>
                <div className="my-1 border-t border-white/10" />
                {ctxIsCustom && onZOrderLayer && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        onZOrderLayer(contextMenu.layerId!, 'forward');
                        setContextMenu(null);
                      }}
                      className="w-full px-3 py-1.5 text-left hover:bg-amber-500/20 flex items-center justify-between"
                    >
                      <span className="flex items-center gap-2"><ArrowUp className="w-3 h-3" /> Bring Forward</span>
                      <span className="text-[9px] text-gray-500 font-mono">Ctrl+]</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onZOrderLayer(contextMenu.layerId!, 'backward');
                        setContextMenu(null);
                      }}
                      className="w-full px-3 py-1.5 text-left hover:bg-amber-500/20 flex items-center justify-between"
                    >
                      <span className="flex items-center gap-2"><ArrowDown className="w-3 h-3" /> Send Backward</span>
                      <span className="text-[9px] text-gray-500 font-mono">Ctrl+[</span>
                    </button>
                    <div className="my-1 border-t border-white/10" />
                  </>
                )}
                <button
                  type="button"
                  onClick={() => {
                    onCenterLayer?.(contextMenu.layerId!);
                    setContextMenu(null);
                  }}
                  className="w-full px-3 py-1.5 text-left hover:bg-amber-500/20 flex items-center gap-2"
                >
                  <AlignCenterHorizontal className="w-3 h-3" /> Center
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onToggleLockLayer?.(contextMenu.layerId!);
                    setContextMenu(null);
                  }}
                  className="w-full px-3 py-1.5 text-left hover:bg-amber-500/20 flex items-center justify-between"
                >
                  <span className="flex items-center gap-2"><Lock className="w-3 h-3" /> Lock / Unlock</span>
                  <span className="text-[9px] text-gray-500 font-mono">Ctrl+L</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onResetLayer?.(contextMenu.layerId!);
                    setContextMenu(null);
                  }}
                  className="w-full px-3 py-1.5 text-left hover:bg-amber-500/20 flex items-center justify-between"
                >
                  <span className="flex items-center gap-2"><RotateCcw className="w-3 h-3" /> Reset Transform</span>
                  <span className="text-[9px] text-gray-500 font-mono">Ctrl+0</span>
                </button>
                <div className="my-1 border-t border-white/10" />
                <button
                  type="button"
                  onClick={() => {
                    onDeleteOrHideLayer?.(contextMenu.layerId!);
                    setContextMenu(null);
                  }}
                  className="w-full px-3 py-1.5 text-left text-red-300 hover:bg-red-500/20 flex items-center justify-between"
                >
                  <span className="flex items-center gap-2">
                    <Trash2 className="w-3 h-3" /> {ctxIsCustom ? 'Delete Layer' : 'Hide Element'}
                  </span>
                  <span className="text-[9px] text-red-400/70 font-mono">Del</span>
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onAddQuickElement?.('text');
                    setContextMenu(null);
                  }}
                  className="w-full px-3 py-1.5 text-left hover:bg-amber-500/20 flex items-center gap-2"
                >
                  <Type className="w-3 h-3 text-amber-400" /> Add Custom Text
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onAddQuickElement?.('ayah-quote');
                    setContextMenu(null);
                  }}
                  className="w-full px-3 py-1.5 text-left hover:bg-amber-500/20 flex items-center gap-2"
                >
                  <BookOpen className="w-3 h-3 text-amber-400" /> Show Ayah Quote
                </button>
                <div className="my-1 border-t border-white/10" />
                <button
                  type="button"
                  onClick={() => {
                    onToggleGrid?.();
                    setContextMenu(null);
                  }}
                  className="w-full px-3 py-1.5 text-left hover:bg-amber-500/20 flex items-center justify-between"
                >
                  <span className="flex items-center gap-2"><Grid className="w-3 h-3" /> Toggle Grid</span>
                  <span className="text-[9px] text-gray-500 font-mono">G</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onToggleSafeZone?.();
                    setContextMenu(null);
                  }}
                  className="w-full px-3 py-1.5 text-left hover:bg-amber-500/20 flex items-center justify-between"
                >
                  <span className="flex items-center gap-2"><Eye className="w-3 h-3" /> Toggle Safe Zone</span>
                  <span className="text-[9px] text-gray-500 font-mono">S</span>
                </button>
              </>
            )}
          </div>
        )}

        {/* SAFE ZONE OVERLAYS (UI ONLY, NEVER BAKED INTO EXPORT) */}
        {config.showYouTubeSafeZone && !isShortsRatio && (
          <div className="absolute inset-0 pointer-events-none z-10">
            <div
              className="absolute border border-dashed border-emerald-400/35 rounded-md"
              style={{
                left: `${(90 / canvasWidth) * 100}%`,
                right: `${(90 / canvasWidth) * 100}%`,
                top: `${(50 / canvasHeight) * 100}%`,
                bottom: `${(50 / canvasHeight) * 100}%`,
              }}
            />
            {!isSquareRatio && (
              <div
                className="absolute bottom-0 right-0 bg-red-600/25 border-t border-l border-dashed border-red-400 flex flex-col items-end justify-end p-2.5"
                style={{
                  width: `${(240 / canvasWidth) * 100}%`,
                  height: `${(120 / canvasHeight) * 100}%`,
                }}
              >
                <div className="px-2 py-0.5 rounded bg-black/85 border border-white/15 text-[11px] font-black font-mono text-white shadow">
                  {realDurationLabel}
                </div>
                <span className="text-[8px] font-bold text-red-200 uppercase tracking-wider mt-0.5">
                  YT Timestamp Zone
                </span>
              </div>
            )}
          </div>
        )}

        {config.showYouTubeSafeZone && isShortsRatio && (
          <div className="absolute inset-0 pointer-events-none z-10">
            <div
              className="absolute right-2 bg-red-600/20 border border-dashed border-red-400/70 rounded-xl flex items-center justify-center"
              style={{ bottom: '18%', width: '13%', height: '34%' }}
            >
              <span className="text-[8px] font-bold text-red-200 -rotate-90 whitespace-nowrap">
                Shorts Actions
              </span>
            </div>
            <div
              className="absolute bottom-0 inset-x-0 bg-red-600/20 border-t border-dashed border-red-400/70 flex items-center justify-center"
              style={{ height: '16%' }}
            >
              <span className="text-[9px] font-bold text-red-200 uppercase tracking-wider">
                Shorts Caption & Audio Bar Zone
              </span>
            </div>
          </div>
        )}

        {/* Rule of Thirds 3x3 Composition Grid */}
        {config.showRuleOfThirds && (
          <div className="absolute inset-0 pointer-events-none z-10 grid grid-cols-3 grid-rows-3 border border-white/20">
            <div className="border-r border-b border-dashed border-white/25" />
            <div className="border-r border-b border-dashed border-white/25" />
            <div className="border-b border-dashed border-white/25" />
            <div className="border-r border-b border-dashed border-white/25" />
            <div className="border-r border-b border-dashed border-white/25" />
            <div className="border-b border-dashed border-white/25" />
            <div className="border-r border-dashed border-white/25" />
            <div className="border-r border-dashed border-white/25" />
            <div />
          </div>
        )}
      </div>
    );
  }
);

ThumbnailCanvas.displayName = 'ThumbnailCanvas';
