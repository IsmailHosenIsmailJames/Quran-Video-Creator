import React, { useRef, useState, useCallback, useEffect } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useStudioStore } from '../../store/studio-store';
import { ThumbnailCanvas, ThumbnailCanvasRef } from './ThumbnailCanvas';
import { YouTubeFeedSimulatorModal } from './YouTubeFeedSimulatorModal';
import { ThumbnailExportResolution, ThumbnailVariantSlot } from '../../../shared/thumbnail-types';
import { getSurahByNumber } from '../../../shared/surahs';
import { resolveActiveReciterInfo } from '../../../shared/reciter-utils';
import {
  exportThumbnailVariantsBatch,
  resolveEffectiveVariants,
} from '../../utils/export-publish-bundle';
import {
  estimateDataUrlBytes,
  getThumbnailExportDimensions,
} from './thumbnail-canvas-engine';
import {
  Download,
  Copy,
  Camera,
  Check,
  Eye,
  Grid,
  LayoutGrid,
  Sparkles,
  Loader2,
  Undo2,
  Redo2,
  Smartphone,
  AlertCircle,
  Keyboard,
  X,
} from 'lucide-react';
import { captureBackgroundFrameWithStatus } from '../../utils/capture-video-frame';
import {
  THUMBNAIL_SHORTCUT_GROUPS,
  getNextLayerCycleId,
} from './thumbnail-shortcuts';

function formatBytesShort(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const ThumbnailPreviewView: React.FC = () => {
  const {
    thumbnailConfig,
    updateThumbnailConfig,
    commitThumbnailHistorySnapshot,
    undoThumbnailConfig,
    redoThumbnailConfig,
    canUndoThumbnail,
    canRedoThumbnail,
    selectedThumbnailLayerId,
    setSelectedThumbnailLayerId,
    setThumbnailFocusField,
    removeOrHideThumbnailLayer,
    toggleThumbnailLayerVisibility,
    toggleThumbnailLayerLock,
    duplicateThumbnailLayer,
    resetThumbnailLayerTransform,
    centerThumbnailLayer,
    setThumbnailLayerZOrder,
    copyThumbnailLayer,
    pasteThumbnailLayer,
    copyThumbnailTextStyle,
    pasteThumbnailTextStyle,
    addThumbnailCustomLayer,
    thumbnailActionToast,
    clearThumbnailActionToast,
    activeThumbnailVariantSlot,
    thumbnailVariants,
    thumbnailExportResolution,
    setThumbnailExportResolution,
    switchThumbnailVariant,
    duplicateThumbnailToVariant,
    deleteThumbnailVariant,
    config,
    ayahs,
    totalDurationInFrames,
    reciters,
    customTimestamp,
    seoTitle,
  } = useStudioStore(
    useShallow((s) => ({
      thumbnailConfig: s.thumbnailConfig,
      updateThumbnailConfig: s.updateThumbnailConfig,
      commitThumbnailHistorySnapshot: s.commitThumbnailHistorySnapshot,
      undoThumbnailConfig: s.undoThumbnailConfig,
      redoThumbnailConfig: s.redoThumbnailConfig,
      canUndoThumbnail: s.canUndoThumbnail,
      canRedoThumbnail: s.canRedoThumbnail,
      selectedThumbnailLayerId: s.selectedThumbnailLayerId,
      setSelectedThumbnailLayerId: s.setSelectedThumbnailLayerId,
      setThumbnailFocusField: s.setThumbnailFocusField,
      removeOrHideThumbnailLayer: s.removeOrHideThumbnailLayer,
      toggleThumbnailLayerVisibility: s.toggleThumbnailLayerVisibility,
      toggleThumbnailLayerLock: s.toggleThumbnailLayerLock,
      duplicateThumbnailLayer: s.duplicateThumbnailLayer,
      resetThumbnailLayerTransform: s.resetThumbnailLayerTransform,
      centerThumbnailLayer: s.centerThumbnailLayer,
      setThumbnailLayerZOrder: s.setThumbnailLayerZOrder,
      copyThumbnailLayer: s.copyThumbnailLayer,
      pasteThumbnailLayer: s.pasteThumbnailLayer,
      copyThumbnailTextStyle: s.copyThumbnailTextStyle,
      pasteThumbnailTextStyle: s.pasteThumbnailTextStyle,
      addThumbnailCustomLayer: s.addThumbnailCustomLayer,
      thumbnailActionToast: s.thumbnailActionToast,
      clearThumbnailActionToast: s.clearThumbnailActionToast,
      activeThumbnailVariantSlot: s.activeThumbnailVariantSlot,
      thumbnailVariants: s.thumbnailVariants,
      thumbnailExportResolution: s.thumbnailExportResolution,
      setThumbnailExportResolution: s.setThumbnailExportResolution,
      switchThumbnailVariant: s.switchThumbnailVariant,
      duplicateThumbnailToVariant: s.duplicateThumbnailToVariant,
      deleteThumbnailVariant: s.deleteThumbnailVariant,
      config: s.config,
      ayahs: s.ayahs,
      totalDurationInFrames: s.totalDurationInFrames,
      reciters: s.reciters,
      customTimestamp: s.customTimestamp,
      seoTitle: s.seoTitle,
    }))
  );

  const canvasRef = useRef<ThumbnailCanvasRef | null>(null);
  const mobileMirrorCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const previewContainerRef = useRef<HTMLDivElement | null>(null);
  const [isCopying, setIsCopying] = useState<boolean>(false);
  const [isDownloading, setIsDownloading] = useState<boolean>(false);
  const [isCapturing, setIsCapturing] = useState<boolean>(false);
  const [copiedMessage, setCopiedMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [savedInfo, setSavedInfo] = useState<{ path?: string; sizeLabel: string } | null>(null);
  const [showTinyMobileCheck, setShowTinyMobileCheck] = useState<boolean>(false);
  const [isFeedSimulatorOpen, setIsFeedSimulatorOpen] = useState<boolean>(false);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState<boolean>(false);
  const [isExportingBatch, setIsExportingBatch] = useState<boolean>(false);
  const exportResolution = thumbnailExportResolution;

  const showError = useCallback((msg: string) => {
    setActionError(msg);
    setTimeout(() => setActionError((cur) => (cur === msg ? null : cur)), 6500);
  }, []);

  const syncMobileMirror = useCallback((srcCanvas?: HTMLCanvasElement | null) => {
    const mirror = mobileMirrorCanvasRef.current;
    const src = srcCanvas || canvasRef.current?.getCanvasElement();
    if (!mirror || !src || src.width <= 0 || src.height <= 0) return;
    const targetW = 160;
    const targetH = Math.max(1, Math.round((src.height / src.width) * targetW));
    if (mirror.width !== targetW || mirror.height !== targetH) {
      mirror.width = targetW;
      mirror.height = targetH;
    }
    const mctx = mirror.getContext('2d');
    if (mctx) {
      mctx.clearRect(0, 0, targetW, targetH);
      mctx.drawImage(src, 0, 0, targetW, targetH);
    }
  }, []);

  useEffect(() => {
    if (showTinyMobileCheck) {
      syncMobileMirror();
    }
  }, [showTinyMobileCheck, syncMobileMirror]);

  const canvasW = thumbnailConfig.aspectRatio === '9:16' ? 1080 : thumbnailConfig.aspectRatio === '1:1' ? 1080 : 1280;
  const canvasH = thumbnailConfig.aspectRatio === '9:16' ? 1920 : thumbnailConfig.aspectRatio === '1:1' ? 1080 : 720;

  const handleMoveLayer = useCallback(
    (id: string, dx: number, dy: number) => {
      const latest = useStudioStore.getState().thumbnailConfig;
      if (id.startsWith('layer_')) {
        const layers = latest.customLayers || [];
        const updated = layers.map((l) =>
          l.id === id
            ? {
                ...l,
                x: Math.max(0.04, Math.min(0.96, l.x + dx / canvasW)),
                y: Math.max(0.04, Math.min(0.96, l.y + dy / canvasH)),
              }
            : l
        );
        updateThumbnailConfig({ customLayers: updated }, { skipHistory: true });
        return;
      }

      const prevT = latest.layerTransforms?.[id] || { offsetX: 0, offsetY: 0, scale: 1 };
      updateThumbnailConfig(
        {
          layerTransforms: {
            ...(latest.layerTransforms || {}),
            [id]: {
              ...prevT,
              offsetX: Math.round((prevT.offsetX || 0) + dx),
              offsetY: Math.round((prevT.offsetY || 0) + dy),
            },
          },
        },
        { skipHistory: true }
      );
    },
    [canvasW, canvasH, updateThumbnailConfig]
  );

  const handleResizeLayer = useCallback(
    (id: string, scaleMultiplier: number) => {
      const latest = useStudioStore.getState().thumbnailConfig;
      if (id.startsWith('layer_')) {
        const layers = latest.customLayers || [];
        const updated = layers.map((l) =>
          l.id === id
            ? {
                ...l,
                scale: Math.max(0.35, Math.min(3.0, Number(((l.scale || 1) * scaleMultiplier).toFixed(3)))),
              }
            : l
        );
        updateThumbnailConfig({ customLayers: updated }, { skipHistory: true });
        return;
      }

      const prevT = latest.layerTransforms?.[id] || { offsetX: 0, offsetY: 0, scale: 1 };
      updateThumbnailConfig(
        {
          layerTransforms: {
            ...(latest.layerTransforms || {}),
            [id]: {
              ...prevT,
              scale: Math.max(0.45, Math.min(2.4, Number(((prevT.scale || 1) * scaleMultiplier).toFixed(3)))),
            },
          },
        },
        { skipHistory: true }
      );
    },
    [updateThumbnailConfig]
  );

  // Complete Global Keyboard Shortcuts for Thumbnail Studio (ignored inside inputs)
  useEffect(() => {
    const onGlobalKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping = Boolean(
        target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable)
      );
      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();

      if (e.key === 'Escape') {
        if (isShortcutsOpen) {
          setIsShortcutsOpen(false);
          return;
        }
        if (isTyping && target) {
          target.blur();
          return;
        }
        if (selectedThumbnailLayerId) {
          setSelectedThumbnailLayerId(null);
        }
        return;
      }

      if (isTyping) return;

      // Undo / Redo
      if (mod && key === 'z') {
        e.preventDefault();
        if (e.shiftKey) redoThumbnailConfig();
        else undoThumbnailConfig();
        return;
      }
      if (mod && key === 'y') {
        e.preventDefault();
        redoThumbnailConfig();
        return;
      }

      // Cheat sheet (?) or Ctrl+/
      if (e.key === '?' || (mod && e.key === '/')) {
        e.preventDefault();
        setIsShortcutsOpen((v) => !v);
        return;
      }

      // Guides
      if (!mod && !e.altKey && key === 'g') {
        e.preventDefault();
        updateThumbnailConfig({ showRuleOfThirds: !useStudioStore.getState().thumbnailConfig.showRuleOfThirds });
        return;
      }
      if (!mod && !e.altKey && key === 's') {
        e.preventDefault();
        updateThumbnailConfig({ showYouTubeSafeZone: !useStudioStore.getState().thumbnailConfig.showYouTubeSafeZone });
        return;
      }
      if (!mod && !e.altKey && key === 'm') {
        e.preventDefault();
        setShowTinyMobileCheck((v) => !v);
        return;
      }

      // Cycle layers (Tab / Shift+Tab)
      if (e.key === 'Tab' && canvasRef.current) {
        const bounds = canvasRef.current.getLayerBounds();
        if (bounds.length > 0) {
          e.preventDefault();
          const nextId = getNextLayerCycleId(bounds, selectedThumbnailLayerId, e.shiftKey ? -1 : 1);
          if (nextId) setSelectedThumbnailLayerId(nextId);
        }
        return;
      }

      // Paste layer/style even when nothing selected
      if (mod && !e.altKey && key === 'v') {
        e.preventDefault();
        pasteThumbnailLayer();
        return;
      }

      if (!selectedThumbnailLayerId) return;

      // Delete custom layer / Hide built-in component
      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        removeOrHideThumbnailLayer(selectedThumbnailLayerId);
        return;
      }
      if (mod && key === 'h') {
        e.preventDefault();
        toggleThumbnailLayerVisibility(selectedThumbnailLayerId);
        return;
      }
      if (mod && key === 'l') {
        e.preventDefault();
        toggleThumbnailLayerLock(selectedThumbnailLayerId);
        return;
      }
      if (mod && key === 'd') {
        e.preventDefault();
        duplicateThumbnailLayer(selectedThumbnailLayerId);
        return;
      }
      if (mod && e.altKey && key === 'c') {
        e.preventDefault();
        copyThumbnailTextStyle(selectedThumbnailLayerId);
        return;
      }
      if (mod && e.altKey && key === 'v') {
        e.preventDefault();
        pasteThumbnailTextStyle(selectedThumbnailLayerId);
        return;
      }
      if (mod && !e.altKey && key === 'c') {
        e.preventDefault();
        copyThumbnailLayer(selectedThumbnailLayerId);
        return;
      }
      if (mod && key === '0') {
        e.preventDefault();
        resetThumbnailLayerTransform(selectedThumbnailLayerId);
        return;
      }
      if (mod && e.key === ']') {
        e.preventDefault();
        setThumbnailLayerZOrder(selectedThumbnailLayerId, e.shiftKey ? 'front' : 'forward');
        return;
      }
      if (mod && e.key === '[') {
        e.preventDefault();
        setThumbnailLayerZOrder(selectedThumbnailLayerId, e.shiftKey ? 'back' : 'backward');
        return;
      }

      // Scale with Alt+Arrow Up/Down or + / -
      if ((e.altKey && e.key === 'ArrowUp') || (!mod && (e.key === '+' || e.key === '='))) {
        e.preventDefault();
        commitThumbnailHistorySnapshot();
        handleResizeLayer(selectedThumbnailLayerId, 1.05);
        return;
      }
      if ((e.altKey && e.key === 'ArrowDown') || (!mod && (e.key === '-' || e.key === '_'))) {
        e.preventDefault();
        commitThumbnailHistorySnapshot();
        handleResizeLayer(selectedThumbnailLayerId, 0.95);
        return;
      }

      // Precision nudge with Arrows
      const step = mod ? 1 : e.shiftKey ? 12 : 2;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        commitThumbnailHistorySnapshot();
        handleMoveLayer(selectedThumbnailLayerId, -step, 0);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        commitThumbnailHistorySnapshot();
        handleMoveLayer(selectedThumbnailLayerId, step, 0);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        commitThumbnailHistorySnapshot();
        handleMoveLayer(selectedThumbnailLayerId, 0, -step);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        commitThumbnailHistorySnapshot();
        handleMoveLayer(selectedThumbnailLayerId, 0, step);
      }
    };
    window.addEventListener('keydown', onGlobalKey);
    return () => window.removeEventListener('keydown', onGlobalKey);
  }, [
    isShortcutsOpen,
    selectedThumbnailLayerId,
    setSelectedThumbnailLayerId,
    undoThumbnailConfig,
    redoThumbnailConfig,
    updateThumbnailConfig,
    commitThumbnailHistorySnapshot,
    handleMoveLayer,
    handleResizeLayer,
    removeOrHideThumbnailLayer,
    toggleThumbnailLayerVisibility,
    toggleThumbnailLayerLock,
    duplicateThumbnailLayer,
    resetThumbnailLayerTransform,
    setThumbnailLayerZOrder,
    copyThumbnailLayer,
    pasteThumbnailLayer,
    copyThumbnailTextStyle,
    pasteThumbnailTextStyle,
  ]);

  const effectiveVariants = resolveEffectiveVariants(
    activeThumbnailVariantSlot,
    thumbnailConfig,
    thumbnailVariants
  );

  const surahMeta = getSurahByNumber(config.surahNumber);
  const defaultBaseName = `Thumbnail_Surah_${config.surahNumber}_${surahMeta?.nameTransliterated || 'Quran'}`;
  const durationSeconds = totalDurationInFrames > 0 ? totalDurationInFrames / (config.fps || 30) : undefined;

  const handleCopyToClipboard = async () => {
    if (!canvasRef.current) return;
    try {
      setIsCopying(true);
      setActionError(null);
      const dataUrl = await canvasRef.current.exportDataUrl('png', 0.95, exportResolution);
      const api = window.electronAPI;
      if (api?.copyImageToClipboard) {
        const res = await api.copyImageToClipboard(dataUrl);
        if (!res?.success) {
          throw new Error(res?.error || 'Clipboard write failed.');
        }
      } else {
        const res = await fetch(dataUrl);
        const blob = await res.blob();
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      }
      setCopiedMessage('Copied to Clipboard!');
      setTimeout(() => setCopiedMessage(null), 3000);
    } catch (err: any) {
      console.error('Failed to copy to clipboard:', err);
      showError('Copy failed: ' + (err?.message || 'Unknown error'));
    } finally {
      setIsCopying(false);
    }
  };

  const handleDownload = async (format: 'png' | 'jpeg') => {
    if (!canvasRef.current) return;
    try {
      setIsDownloading(true);
      setActionError(null);
      let dataUrl = '';
      let sizeBytes = 0;

      if (format === 'jpeg') {
        const smart = await canvasRef.current.exportSmartUnder2MB(exportResolution);
        dataUrl = smart.dataUrl;
        sizeBytes = smart.sizeBytes;
      } else {
        dataUrl = await canvasRef.current.exportDataUrl('png', 0.95, exportResolution);
        sizeBytes = estimateDataUrlBytes(dataUrl);
      }

      const ext = format === 'jpeg' ? 'jpg' : 'png';
      const fileName = `${defaultBaseName}_${exportResolution}.${ext}`;

      const api = window.electronAPI;
      if (api?.saveThumbnailImage) {
        const saved = await api.saveThumbnailImage(dataUrl, fileName);
        if (saved) {
          setSavedInfo({ path: saved, sizeLabel: formatBytesShort(sizeBytes) });
          setTimeout(() => setSavedInfo(null), 6000);
        }
      } else {
        const a = document.createElement('a');
        a.href = dataUrl;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setSavedInfo({ sizeLabel: formatBytesShort(sizeBytes) });
        setTimeout(() => setSavedInfo(null), 4000);
      }
    } catch (err: any) {
      console.error('Failed to download thumbnail:', err);
      showError('Save failed: ' + (err?.message || 'Unknown error'));
    } finally {
      setIsDownloading(false);
    }
  };

  const handleCaptureVideoFrame = async () => {
    setIsCapturing(true);
    setActionError(null);
    try {
      const currentFrame = useStudioStore.getState().currentFrame;
      const result = await captureBackgroundFrameWithStatus(config, currentFrame, totalDurationInFrames);
      if (result.patch) {
        updateThumbnailConfig(result.patch);
      } else {
        showError(result.error || 'Could not capture a frame from the current video.');
      }
    } catch (err: any) {
      showError('Frame capture failed: ' + (err?.message || 'Unknown error'));
    } finally {
      setIsCapturing(false);
    }
  };

  const handleExportVariantsBatch = async () => {
    try {
      setIsExportingBatch(true);
      setActionError(null);
      const res = await exportThumbnailVariantsBatch({
        activeSlot: activeThumbnailVariantSlot,
        activeConfig: thumbnailConfig,
        variants: thumbnailVariants,
        videoConfig: config,
        reciterInfo: resolveActiveReciterInfo(config, reciters),
        customTimestamp,
        ayahs,
        resolution: exportResolution,
      });
      if (res) {
        const totalBytes = Object.values(res.variantSizes).reduce((acc, b) => acc + b, 0);
        setSavedInfo({
          path: res.folderPath,
          sizeLabel: `${res.filesWritten.length} JPG • ${formatBytesShort(totalBytes)}`,
        });
        setTimeout(() => setSavedInfo(null), 6000);
      }
    } catch (err: any) {
      console.error('Failed to batch-export variants:', err);
      showError('Batch export failed: ' + (err?.message || 'Unknown error'));
    } finally {
      setIsExportingBatch(false);
    }
  };

  const exactDims = getThumbnailExportDimensions(thumbnailConfig.aspectRatio, exportResolution);
  const resTierTag = exportResolution === '4k' ? ' (4K)' : exportResolution === '1080p' ? ' (FHD)' : ' (HD)';
  const resDimensionsLabel = `${exactDims.width}×${exactDims.height}${resTierTag}`;

  return (
    <div className="flex-1 flex flex-col h-full bg-[#06080e] overflow-hidden select-none">
      {/* Top Toolbar */}
      <div className="h-12 border-b border-gray-800/80 bg-gray-950/90 px-3 flex items-center justify-between gap-2 z-20 flex-shrink-0 overflow-x-auto">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
            <span className="text-xs font-bold text-white uppercase tracking-wider whitespace-nowrap">
              Thumbnail Studio
            </span>
          </div>

          <div className="h-3.5 w-[1px] bg-gray-800" />

          {/* Undo / Redo Buttons */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={undoThumbnailConfig}
              disabled={!canUndoThumbnail}
              className="p-1.5 rounded-lg bg-gray-900 border border-gray-800 text-gray-300 hover:text-white disabled:opacity-35 transition"
              title="Undo Thumbnail Edit (Ctrl+Z)"
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={redoThumbnailConfig}
              disabled={!canRedoThumbnail}
              className="p-1.5 rounded-lg bg-gray-900 border border-gray-800 text-gray-300 hover:text-white disabled:opacity-35 transition"
              title="Redo Thumbnail Edit (Ctrl+Shift+Z)"
            >
              <Redo2 className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="h-3.5 w-[1px] bg-gray-800" />

          {/* A / B / C Variant Switcher */}
          <div className="flex items-center gap-0.5 bg-gray-900/90 border border-gray-800 rounded-lg p-0.5">
            {(['A', 'B', 'C'] as ThumbnailVariantSlot[]).map((slot) => {
              const isActive = activeThumbnailVariantSlot === slot;
              const exists =
                slot === 'A' || isActive || Boolean(thumbnailVariants[slot]);
              return (
                <div key={slot} className="relative flex items-center">
                  <button
                    type="button"
                    onClick={() =>
                      exists
                        ? switchThumbnailVariant(slot)
                        : duplicateThumbnailToVariant(slot)
                    }
                    className={`px-2 py-0.5 rounded-md text-[11px] font-bold transition ${
                      isActive
                        ? 'bg-amber-500 text-black shadow-sm'
                        : exists
                        ? 'text-gray-200 hover:bg-gray-800'
                        : 'text-gray-500 hover:text-amber-300 hover:bg-gray-800/70'
                    }`}
                    title={
                      exists
                        ? `Switch to Variant ${slot}`
                        : `Create Variant ${slot} by duplicating Variant ${activeThumbnailVariantSlot}`
                    }
                  >
                    {exists ? slot : `+${slot}`}
                  </button>
                  {exists && (slot === 'B' || slot === 'C') && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteThumbnailVariant(slot);
                      }}
                      className="ml-0.5 pr-1 text-[10px] text-gray-400 hover:text-red-400 leading-none"
                      title={`Remove Variant ${slot}`}
                    >
                      ×
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {/* Guide & Simulator Toggles */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() =>
                updateThumbnailConfig({
                  showYouTubeSafeZone: !thumbnailConfig.showYouTubeSafeZone,
                })
              }
              className={`flex items-center gap-1 text-[11px] px-2 py-1 rounded-lg border transition ${
                thumbnailConfig.showYouTubeSafeZone
                  ? 'bg-red-500/20 border-red-500/60 text-red-300'
                  : 'bg-gray-900 border-gray-800 text-gray-400 hover:text-white'
              }`}
              title="Toggle YouTube safe zone & bottom-right timestamp overlay"
            >
              <Eye className="w-3 h-3" />
              <span className="hidden xl:inline">Safe Zone</span>
            </button>

            <button
              type="button"
              onClick={() =>
                updateThumbnailConfig({
                  showRuleOfThirds: !thumbnailConfig.showRuleOfThirds,
                })
              }
              className={`flex items-center gap-1 text-[11px] px-2 py-1 rounded-lg border transition ${
                thumbnailConfig.showRuleOfThirds
                  ? 'bg-amber-500/20 border-amber-500/60 text-amber-300'
                  : 'bg-gray-900 border-gray-800 text-gray-400 hover:text-white'
              }`}
              title="Toggle 3x3 Rule of Thirds grid"
            >
              <Grid className="w-3 h-3" />
              <span className="hidden xl:inline">Grid</span>
            </button>

            <button
              type="button"
              onClick={() => setShowTinyMobileCheck((v) => !v)}
              className={`flex items-center gap-1 text-[11px] px-2 py-1 rounded-lg border transition ${
                showTinyMobileCheck
                  ? 'bg-sky-500/20 border-sky-500/60 text-sky-300'
                  : 'bg-gray-900 border-gray-800 text-gray-400 hover:text-white'
              }`}
              title="Preview at tiny 160px mobile YouTube feed size"
            >
              <Smartphone className="w-3 h-3" />
              <span className="hidden xl:inline">160px</span>
            </button>

            <button
              type="button"
              onClick={() => setIsFeedSimulatorOpen(true)}
              className="flex items-center gap-1 text-[11px] px-2 py-1 rounded-lg border bg-gray-900 border-gray-800 text-gray-300 hover:text-amber-300 hover:border-amber-500/50 transition"
              title="Open YouTube Home Feed, Search & A/B/C Test & Compare Simulator"
            >
              <LayoutGrid className="w-3 h-3 text-amber-400" />
              <span className="hidden xl:inline">Simulator</span>
            </button>

            <button
              type="button"
              onClick={handleCaptureVideoFrame}
              disabled={isCapturing}
              className="flex items-center gap-1 text-[11px] px-2 py-1 rounded-lg border bg-gray-900 border-gray-800 text-gray-300 hover:text-amber-300 hover:border-amber-500/50 transition disabled:opacity-60"
              title="Capture current video frame or background at timeline playhead"
            >
              {isCapturing ? <Loader2 className="w-3 h-3 animate-spin" /> : <Camera className="w-3 h-3 text-amber-400" />}
              <span className="hidden xl:inline">Grab Frame</span>
            </button>

            <button
              type="button"
              onClick={() => setIsShortcutsOpen(true)}
              className="flex items-center gap-1 text-[11px] px-2 py-1 rounded-lg border bg-gray-900 border-gray-800 text-gray-400 hover:text-amber-300 hover:border-amber-500/50 transition"
              title="Keyboard Shortcuts (?)"
            >
              <Keyboard className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Export Resolution + Action Buttons */}
        <div className="flex items-center gap-1.5 flex-shrink-0">
          {savedInfo && (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[11px]">
              <Check className="w-3 h-3" />
              <span>Saved ({savedInfo.sizeLabel})</span>
              {savedInfo.path && (
                <button
                  type="button"
                  onClick={() => window.electronAPI?.showInFolder(savedInfo.path!)}
                  className="underline hover:text-emerald-200"
                >
                  Open
                </button>
              )}
            </div>
          )}

          {copiedMessage && (
            <div className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[11px]">
              <Check className="w-3 h-3" />
              <span>{copiedMessage}</span>
            </div>
          )}

          <select
            value={exportResolution}
            onChange={(e) => setThumbnailExportResolution(e.target.value as ThumbnailExportResolution)}
            className="bg-gray-900 border border-gray-800 rounded-lg px-2 py-1.5 text-[11px] font-mono text-amber-300 focus:outline-none"
            title={`Export Resolution: ${resDimensionsLabel}`}
          >
            <option value="720p">720p HD</option>
            <option value="1080p">1080p FHD</option>
            <option value="4k">4K UHD</option>
          </select>

          <button
            type="button"
            onClick={handleCopyToClipboard}
            disabled={isCopying}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-gray-900 hover:bg-gray-800 border border-gray-750 text-gray-200 text-xs font-semibold transition disabled:opacity-50"
            title="Copy thumbnail directly to clipboard"
          >
            <Copy className="w-3.5 h-3.5 text-amber-400" />
            <span>{isCopying ? '...' : 'Copy'}</span>
          </button>

          <button
            type="button"
            onClick={() => handleDownload('jpeg')}
            disabled={isDownloading}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-gray-900 hover:bg-gray-800 border border-gray-750 text-gray-200 text-xs font-semibold transition disabled:opacity-50"
            title="Download Smart JPEG auto-optimized under YouTube 2MB limit"
          >
            <Download className="w-3.5 h-3.5 text-amber-400" />
            <span>JPG &lt;2MB</span>
          </button>

          {effectiveVariants.length >= 2 && (
            <button
              type="button"
              onClick={handleExportVariantsBatch}
              disabled={isExportingBatch}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 text-xs font-semibold transition disabled:opacity-50"
              title="Batch-export all active A/B/C variants as <2MB JPEGs for YouTube Test & Compare"
            >
              {isExportingBatch ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              <span>A/B/C JPG</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => handleDownload('png')}
            disabled={isDownloading}
            className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-black font-bold text-xs shadow-md shadow-amber-500/20 transition disabled:opacity-50"
            title="Download lossless PNG"
          >
            <Sparkles className="w-3.5 h-3.5 fill-black stroke-none" />
            <span>PNG</span>
          </button>
        </div>
      </div>

      {actionError && (
        <div className="mx-3 mt-2 px-3 py-1.5 rounded-lg bg-red-950/90 border border-red-500/45 text-red-200 text-[11px] flex items-center justify-between gap-2 z-20 flex-shrink-0">
          <div className="flex items-center gap-1.5 truncate">
            <AlertCircle className="w-3.5 h-3.5 text-red-400 shrink-0" />
            <span className="truncate">{actionError}</span>
          </div>
          <button
            type="button"
            onClick={() => setActionError(null)}
            className="text-red-300 hover:text-white shrink-0"
          >
            ✕
          </button>
        </div>
      )}

      {/* Main Interactive Canvas Area */}
      <div ref={previewContainerRef} className="relative flex-1 flex items-center justify-center p-6 min-h-0 bg-[#07090e]">
        <div className="w-full h-full max-w-[1100px] flex items-center justify-center">
          <ThumbnailCanvas
            ref={canvasRef}
            config={thumbnailConfig}
            videoConfig={config}
            reciterInfo={resolveActiveReciterInfo(config, reciters)}
            customTimestamp={customTimestamp}
            ayahs={ayahs}
            durationSeconds={durationSeconds}
            interactive={true}
            selectedLayerId={selectedThumbnailLayerId}
            onSelectLayer={setSelectedThumbnailLayerId}
            onDragStart={commitThumbnailHistorySnapshot}
            onMoveLayer={handleMoveLayer}
            onResizeLayer={handleResizeLayer}
            onDeleteOrHideLayer={removeOrHideThumbnailLayer}
            onDuplicateLayer={duplicateThumbnailLayer}
            onToggleLockLayer={toggleThumbnailLayerLock}
            onToggleHideLayer={toggleThumbnailLayerVisibility}
            onResetLayer={resetThumbnailLayerTransform}
            onCenterLayer={(id) => centerThumbnailLayer(id, 'both')}
            onCopyStyle={copyThumbnailTextStyle}
            onPasteStyle={pasteThumbnailTextStyle}
            onZOrderLayer={setThumbnailLayerZOrder}
            onDoubleClickLayer={() => setThumbnailFocusField('text')}
            onAddQuickElement={(kind) => {
              if (kind === 'ayah-quote') {
                updateThumbnailConfig({ showAyahQuote: true });
                setSelectedThumbnailLayerId('ayah-quote');
              } else {
                addThumbnailCustomLayer({
                  id: `layer_txt_${Date.now()}`,
                  name: 'Custom Text',
                  kind: 'text',
                  visible: true,
                  x: 0.5,
                  y: 0.5,
                  scale: 1,
                  opacity: 1,
                  text: 'নতুন টেক্সট',
                  fontFamily: thumbnailConfig.titleFontFamily || 'Hind Siliguri',
                  fontSize: 42,
                  fontWeight: 700,
                  color: '#FFFFFF',
                  bgPill: true,
                });
              }
            }}
            onToggleGrid={() => updateThumbnailConfig({ showRuleOfThirds: !thumbnailConfig.showRuleOfThirds })}
            onToggleSafeZone={() => updateThumbnailConfig({ showYouTubeSafeZone: !thumbnailConfig.showYouTubeSafeZone })}
            onUndo={undoThumbnailConfig}
            onRedo={redoThumbnailConfig}
            onRendered={syncMobileMirror}
            className="max-h-full max-w-full rounded-2xl shadow-2xl border border-gray-800/80 ring-1 ring-white/10"
          />
        </div>

        {/* Non-blocking Action Toast with Undo */}
        {thumbnailActionToast && (
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-gray-950/92 backdrop-blur-md border border-amber-500/40 text-xs text-white shadow-2xl">
            <span>{thumbnailActionToast.message}</span>
            {thumbnailActionToast.undoable && canUndoThumbnail && (
              <button
                type="button"
                onClick={() => {
                  undoThumbnailConfig();
                  clearThumbnailActionToast();
                }}
                className="px-2 py-0.5 rounded bg-amber-500 text-black font-bold text-[10px] hover:bg-amber-400 transition"
              >
                Undo
              </button>
            )}
          </div>
        )}

        {/* Tiny 160px Mobile Readability Check Floating Card (mirrored bitmap — zero duplicate render!) */}
        {showTinyMobileCheck && (
          <div className="absolute bottom-4 right-4 z-30 p-2.5 rounded-xl bg-gray-950/90 border border-sky-500/40 shadow-2xl w-[196px] space-y-1.5 backdrop-blur-md">
            <div className="flex items-center justify-between text-[10px]">
              <span className="font-bold text-sky-300 flex items-center gap-1">
                <Smartphone className="w-3 h-3" />
                <span>160px Mobile Feed</span>
              </span>
              <button
                type="button"
                onClick={() => setShowTinyMobileCheck(false)}
                className="text-gray-400 hover:text-white"
              >
                ✕
              </button>
            </div>
            <div className="w-[160px] mx-auto rounded-lg overflow-hidden border border-gray-800 bg-black">
              <canvas ref={mobileMirrorCanvasRef} className="w-full h-auto block" />
            </div>
            <p className="text-[10px] font-semibold text-gray-200 line-clamp-2 leading-tight px-1">
              {seoTitle?.trim() || `Surah ${surahMeta?.nameTransliterated || config.surahNumber} Recitation`}
            </p>
          </div>
        )}
      </div>

      {/* Bottom Status / Tip Bar */}
      <div className="h-8 border-t border-gray-800/60 bg-gray-950/80 px-4 flex items-center justify-between text-[11px] text-gray-400 flex-shrink-0">
        <div className="flex items-center gap-2 truncate">
          <span className="text-amber-400 font-semibold">Editor:</span>
          <span className="truncate">
            Click any element on canvas to drag, corner-scale, or nudge with arrow keys (Shift for 12px).
          </span>
        </div>
        <div className="flex items-center gap-3 flex-shrink-0 font-mono text-[10px]">
          <span className="text-gray-300">{resDimensionsLabel}</span>
          <span>•</span>
          <span>
            Preset: <strong className="text-gray-200">{thumbnailConfig.preset}</strong>
          </span>
        </div>
      </div>

      <YouTubeFeedSimulatorModal
        isOpen={isFeedSimulatorOpen}
        onClose={() => setIsFeedSimulatorOpen(false)}
      />

      {/* Keyboard Shortcuts Cheat-Sheet Modal */}
      {isShortcutsOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsShortcutsOpen(false);
          }}
        >
          <div className="w-full max-w-2xl rounded-2xl bg-gray-950/95 backdrop-blur-xl border border-white/15 shadow-2xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Keyboard className="w-4 h-4 text-amber-400" />
                <h3 className="text-sm font-bold text-white">Thumbnail Studio Keyboard Shortcuts</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsShortcutsOpen(false)}
                className="p-1 rounded-lg hover:bg-white/10 text-gray-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[70vh] overflow-y-auto">
              {THUMBNAIL_SHORTCUT_GROUPS.map((group) => (
                <div key={group.title} className="space-y-2">
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
                    {group.title}
                  </h4>
                  <div className="space-y-1.5">
                    {group.items.map((item) => (
                      <div
                        key={item.label}
                        className="flex items-center justify-between gap-2 text-xs text-gray-300"
                      >
                        <span className="truncate">{item.label}</span>
                        <div className="flex items-center gap-1 shrink-0">
                          {item.keys.map((k) => (
                            <kbd
                              key={k}
                              className="px-1.5 py-0.5 rounded bg-gray-900 border border-gray-700 font-mono text-[10px] text-amber-200"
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
          </div>
        </div>
      )}
    </div>
  );
};
