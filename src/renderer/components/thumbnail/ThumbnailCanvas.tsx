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
import { renderThumbnailToCanvas, renderSmartUnder2MbJpeg } from './thumbnail-canvas-engine';

export interface SmartExportResult {
  dataUrl: string;
  sizeBytes: number;
  quality: number;
}

export interface ThumbnailCanvasRef {
  exportDataUrl: (
    format?: 'png' | 'jpeg',
    quality?: number,
    resolution?: ThumbnailExportResolution
  ) => Promise<string>;
  exportSmartUnder2MB: (resolution?: ThumbnailExportResolution) => Promise<SmartExportResult>;
  getCanvasElement: () => HTMLCanvasElement | null;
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
  onDeleteCustomLayer?: (id: string) => void;
  onUndo?: () => void;
  onRedo?: () => void;
  className?: string;
}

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
      onDeleteCustomLayer,
      onUndo,
      onRedo,
      className = '',
    },
    ref
  ) => {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const layerBoundsRef = useRef<CanvasLayerBounds[]>([]);
    const [layerBounds, setLayerBounds] = useState<CanvasLayerBounds[]>([]);
    const [isRendering, setIsRendering] = useState<boolean>(false);
    const [renderError, setRenderError] = useState<string | null>(null);
    const [hoveredLayerId, setHoveredLayerId] = useState<string | null>(null);
    const [snapGuides, setSnapGuides] = useState<{ x: boolean; y: boolean; safeLeft: boolean; safeRight: boolean }>({
      x: false,
      y: false,
      safeLeft: false,
      safeRight: false,
    });

    const dragStateRef = useRef<{
      mode: 'move' | 'resize';
      layerId: string;
      lastLogicalX: number;
      lastLogicalY: number;
      startBoxCenterX: number;
      startBoxCenterY: number;
      startDist: number;
    } | null>(null);

    const { canvasWidth, canvasHeight } = useMemo(() => {
      if (config.aspectRatio === '9:16') return { canvasWidth: 1080, canvasHeight: 1920 };
      if (config.aspectRatio === '1:1') return { canvasWidth: 1080, canvasHeight: 1080 };
      return { canvasWidth: 1280, canvasHeight: 720 };
    }, [config.aspectRatio]);

    useImperativeHandle(ref, () => ({
      getCanvasElement: () => canvasRef.current,
      exportDataUrl: async (
        format = 'png',
        quality = 0.95,
        resolution: ThumbnailExportResolution = '720p'
      ): Promise<string> => {
        // Render to an offscreen canvas so UI canvas never flickers at 4K size
        const offCanvas = document.createElement('canvas');
        await renderThumbnailToCanvas(offCanvas, {
          config,
          videoConfig,
          reciterInfo,
          customTimestamp,
          ayahs,
          exportResolution: resolution,
        });
        const mimeType = format === 'jpeg' ? 'image/jpeg' : 'image/png';
        return offCanvas.toDataURL(mimeType, quality);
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
        }),
    }));

    // Re-draw onto HTML5 Canvas whenever configuration changes
    useEffect(() => {
      let isCancelled = false;

      const draw = async () => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        try {
          setIsRendering(true);
          setRenderError(null);
          const bounds = await renderThumbnailToCanvas(canvas, {
            config,
            videoConfig,
            reciterInfo,
            customTimestamp,
            ayahs,
          });
          if (!isCancelled) {
            layerBoundsRef.current = bounds;
            setLayerBounds(bounds);
          }
        } catch (err: any) {
          if (!isCancelled) {
            console.error('Failed to render thumbnail to canvas:', err);
            setRenderError(err.message || 'Render error');
          }
        } finally {
          if (!isCancelled) {
            setIsRendering(false);
          }
        }
      };

      draw();

      return () => {
        isCancelled = true;
      };
    }, [config, videoConfig, reciterInfo, customTimestamp, ayahs, canvasWidth, canvasHeight]);

    const toLogicalCoords = useCallback(
      (clientX: number, clientY: number) => {
        const canvas = canvasRef.current;
        if (!canvas) return { lx: 0, ly: 0 };
        const rect = canvas.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return { lx: 0, ly: 0 };
        return {
          lx: ((clientX - rect.left) / rect.width) * canvasWidth,
          ly: ((clientY - rect.top) / rect.height) * canvasHeight,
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

    const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
      if (!interactive) return;
      const { lx, ly } = toLogicalCoords(e.clientX, e.clientY);

      // 1. Check resize handle of currently selected layer
      const selectedBox = layerBoundsRef.current.find((b) => b.id === selectedLayerId);
      if (selectedBox && !selectedBox.locked) {
        const handleX = selectedBox.x + selectedBox.width;
        const handleY = selectedBox.y + selectedBox.height;
        const hitPad = 24;
        if (Math.abs(lx - handleX) <= hitPad && Math.abs(ly - handleY) <= hitPad) {
          e.preventDefault();
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
          onDragStart?.();
          const cx = selectedBox.x + selectedBox.width / 2;
          const cy = selectedBox.y + selectedBox.height / 2;
          dragStateRef.current = {
            mode: 'resize',
            layerId: selectedBox.id,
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

      onSelectLayer?.(hit.id);
      if (!hit.locked && onMoveLayer) {
        e.preventDefault();
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        onDragStart?.();
        dragStateRef.current = {
          mode: 'move',
          layerId: hit.id,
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
        const dx = lx - drag.lastLogicalX;
        const dy = ly - drag.lastLogicalY;
        drag.lastLogicalX = lx;
        drag.lastLogicalY = ly;

        if (Math.abs(dx) > 0.05 || Math.abs(dy) > 0.05) {
          onMoveLayer?.(drag.layerId, dx, dy);
        }

        // Update smart snap guide indicators cleanly
        const box = layerBoundsRef.current.find((b) => b.id === drag.layerId);
        if (box) {
          const boxCx = box.x + box.width / 2;
          const boxCy = box.y + box.height / 2;
          setSnapGuides({
            x: Math.abs(boxCx - canvasWidth / 2) <= 10,
            y: Math.abs(boxCy - canvasHeight / 2) <= 10,
            safeLeft: Math.abs(box.x - 90) <= 10,
            safeRight: Math.abs(box.x + box.width - (canvasWidth - 90)) <= 10,
          });
        }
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

    const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (!interactive) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) onRedo?.();
        else onUndo?.();
        return;
      }
      if (!selectedLayerId) return;

      if (e.key === 'Escape') {
        onSelectLayer?.(null);
        return;
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedLayerId.startsWith('layer_')) {
        e.preventDefault();
        onDeleteCustomLayer?.(selectedLayerId);
        return;
      }

      const step = e.shiftKey ? 12 : 2;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        onDragStart?.();
        onMoveLayer?.(selectedLayerId, -step, 0);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        onDragStart?.();
        onMoveLayer?.(selectedLayerId, step, 0);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        onDragStart?.();
        onMoveLayer?.(selectedLayerId, 0, -step);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        onDragStart?.();
        onMoveLayer?.(selectedLayerId, 0, step);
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

    return (
      <div
        tabIndex={interactive ? 0 : -1}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onKeyDown={handleKeyDown}
        className={`relative w-full flex items-center justify-center select-none overflow-hidden focus:outline-none ${
          interactive ? 'cursor-default' : ''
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

        {renderError && (
          <div className="absolute inset-x-4 bottom-4 p-2.5 rounded-xl bg-red-950/90 border border-red-500/50 text-red-200 text-xs text-center backdrop-blur-md z-20">
            Render error: {renderError}
          </div>
        )}

        {/* ================================================================= */}
        {/* INTERACTIVE LAYER SELECTION, RESIZE HANDLE & SNAP GUIDES (UI ONLY)*/}
        {/* ================================================================= */}
        {interactive && (
          <div className="absolute inset-0 pointer-events-none z-15">
            {snapGuides.x && (
              <div className="absolute top-0 bottom-0 left-1/2 w-[1px] bg-amber-400/80 shadow-[0_0_8px_#F59E0B]" />
            )}
            {snapGuides.y && (
              <div className="absolute left-0 right-0 top-1/2 h-[1px] bg-amber-400/80 shadow-[0_0_8px_#F59E0B]" />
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

            {hoveredBox && (
              <div
                className="absolute border border-white/40 rounded-md"
                style={{
                  left: `${(hoveredBox.x / canvasWidth) * 100}%`,
                  top: `${(hoveredBox.y / canvasHeight) * 100}%`,
                  width: `${(hoveredBox.width / canvasWidth) * 100}%`,
                  height: `${(hoveredBox.height / canvasHeight) * 100}%`,
                }}
              />
            )}

            {activeBox && (
              <div
                className="absolute border-2 border-dashed border-amber-400 rounded-md shadow-[0_0_0_1px_rgba(0,0,0,0.65)]"
                style={{
                  left: `${(activeBox.x / canvasWidth) * 100}%`,
                  top: `${(activeBox.y / canvasHeight) * 100}%`,
                  width: `${(activeBox.width / canvasWidth) * 100}%`,
                  height: `${(activeBox.height / canvasHeight) * 100}%`,
                }}
              >
                <span className="absolute -top-5 left-0 px-1.5 py-0.5 rounded bg-amber-500 text-black text-[9px] font-bold whitespace-nowrap shadow">
                  {activeBox.label} {activeBox.locked ? '🔒' : ''}
                </span>
                {!activeBox.locked && (
                  <div
                    className="absolute -bottom-1.5 -right-1.5 w-3 h-3 rounded-sm bg-amber-400 border border-black shadow"
                    title="Drag corner to scale layer"
                  />
                )}
              </div>
            )}
          </div>
        )}

        {/* ================================================================= */}
        {/* SAFE ZONE OVERLAYS (UI ONLY, NEVER BAKED INTO EXPORT)             */}
        {/* ================================================================= */}
        {config.showYouTubeSafeZone && !isShortsRatio && (
          <div className="absolute inset-0 pointer-events-none z-10">
            {/* 90px edge safety margin guide */}
            <div
              className="absolute border border-dashed border-emerald-400/35 rounded-md"
              style={{
                left: `${(90 / canvasWidth) * 100}%`,
                right: `${(90 / canvasWidth) * 100}%`,
                top: `${(50 / canvasHeight) * 100}%`,
                bottom: `${(50 / canvasHeight) * 100}%`,
              }}
            />
            {/* Exact 240x120px Bottom-Right Timestamp Danger Zone */}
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
          </div>
        )}

        {config.showYouTubeSafeZone && isShortsRatio && (
          <div className="absolute inset-0 pointer-events-none z-10">
            {/* Right engagement buttons bar + bottom title/caption safe mask */}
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
