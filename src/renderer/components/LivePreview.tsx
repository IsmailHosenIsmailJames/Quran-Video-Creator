import React, { useMemo, useRef, useState, useLayoutEffect, useEffect, useCallback } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { Player, PlayerRef } from '@remotion/player';
import { QuranVideo } from '../../remotion/compositions/QuranVideo';
import { useStudioStore } from '../store/studio-store';
import { QuranVideoCompositionProps, AudioWaveformEnvelope } from '../../shared/types';
import { Loader2, ShieldCheck, ShieldAlert, Maximize2, Smartphone, Monitor, Square, Radio, Sparkles, Camera } from 'lucide-react';
import { StudioTimeline } from './timeline/StudioTimeline';
import { isSalatJammatManifest } from '../../shared/types';
import { resolveActiveReciterInfo, isCustomReciterActive } from '../../shared/reciter-utils';
import { captureBackgroundFrameWithStatus } from '../utils/capture-video-frame';

export const LivePreview: React.FC = () => {
  const {
    config,
    updateConfig,
    ayahs,
    totalDurationInFrames,
    isLoading,
    statusMessage,
    currentFrame,
    setCurrentFrame,
    isPlaying,
    setIsPlaying,
    reciters,
    customTimestamp,
    isSafeZoneOverlayEnabled,
    toggleSafeZoneOverlay,
    navigateToTabSection,
    updateThumbnailConfig,
    setWorkspaceMode,
    showThumbnailActionToast,
  } = useStudioStore(
    useShallow((s) => ({
      config: s.config,
      updateConfig: s.updateConfig,
      ayahs: s.ayahs,
      totalDurationInFrames: s.totalDurationInFrames,
      isLoading: s.isLoading,
      statusMessage: s.statusMessage,
      currentFrame: s.currentFrame,
      setCurrentFrame: s.setCurrentFrame,
      isPlaying: s.isPlaying,
      setIsPlaying: s.setIsPlaying,
      reciters: s.reciters,
      customTimestamp: s.customTimestamp,
      isSafeZoneOverlayEnabled: s.isSafeZoneOverlayEnabled,
      toggleSafeZoneOverlay: s.toggleSafeZoneOverlay,
      navigateToTabSection: s.navigateToTabSection,
      updateThumbnailConfig: s.updateThumbnailConfig,
      setWorkspaceMode: s.setWorkspaceMode,
      showThumbnailActionToast: s.showThumbnailActionToast,
    }))
  );

  const containerRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<PlayerRef | null>(null);
  const currentFrameRef = useRef<number>(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isSendingToThumb, setIsSendingToThumb] = useState(false);
  const [fullAudioWaveformEnvelope, setFullAudioWaveformEnvelope] =
    useState<AudioWaveformEnvelope | undefined>(undefined);

  const effectiveAudioPath =
    config.useRecitationVideoAudio && config.recitationVideoPath
      ? config.recitationVideoPath
      : config.customAudioPath;

  const isFullAudioMode = Boolean(
    effectiveAudioPath &&
      (config.recitationAudioMode === 'full-surah-file' ||
        config.hasCustomTimestamp ||
        (config.useRecitationVideoAudio && Boolean(config.recitationVideoPath)))
  );

  useEffect(() => {
    let cancelled = false;
    if (!config.showWaveform || !isFullAudioMode || !effectiveAudioPath) {
      setFullAudioWaveformEnvelope(undefined);
      return;
    }

    const api = (window as any).electronAPI;
    if (!api?.getAudioWaveformEnvelope) return;

    api
      .getAudioWaveformEnvelope(effectiveAudioPath)
      .then((env: AudioWaveformEnvelope | null) => {
        if (!cancelled) {
          setFullAudioWaveformEnvelope(env || undefined);
        }
      })
      .catch(() => {
        if (!cancelled) setFullAudioWaveformEnvelope(undefined);
      });

    return () => {
      cancelled = true;
    };
  }, [config.showWaveform, isFullAudioMode, effectiveAudioPath]);

  const [containerSize, setContainerSize] = useState<{ width: number; height: number }>({
    width: 0,
    height: 0,
  });

  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      setContainerSize({
        width: rect.width,
        height: rect.height,
      });
    };

    updateSize();

    const ro = new ResizeObserver(updateSize);
    ro.observe(el);

    return () => {
      ro.disconnect();
    };
  }, []);

  // Callback ref to guarantee immediate event attachment when Player mounts
  const handlePlayerRef = useCallback(
    (player: PlayerRef | null) => {
      playerRef.current = player;
      if (!player) return;

      const onFrameUpdate = (e: { detail: { frame: number } }) => {
        currentFrameRef.current = e.detail.frame;
        setCurrentFrame(e.detail.frame);
      };
      const onPlay = () => setIsPlaying(true);
      const onPause = () => setIsPlaying(false);
      const onEnded = () => setIsPlaying(false);

      player.addEventListener('frameupdate', onFrameUpdate);
      player.addEventListener('seeked', onFrameUpdate);
      player.addEventListener('play', onPlay);
      player.addEventListener('pause', onPause);
      player.addEventListener('ended', onEnded);

      setCurrentFrame(player.getCurrentFrame());
      setIsPlaying(player.isPlaying());
    },
    [setCurrentFrame, setIsPlaying]
  );

  // 60fps RequestAnimationFrame loop while video is actively playing
  useEffect(() => {
    if (!isPlaying) return;
    let animId: number;
    const poll = () => {
      if (playerRef.current) {
        const frame = playerRef.current.getCurrentFrame();
        currentFrameRef.current = frame;
        setCurrentFrame(frame);
      }
      animId = requestAnimationFrame(poll);
    };
    animId = requestAnimationFrame(poll);
    return () => cancelAnimationFrame(animId);
  }, [isPlaying, setCurrentFrame]);

  const activeReciterInfo = useMemo(
    () => resolveActiveReciterInfo(config, reciters),
    [config, reciters]
  );

  const inputProps: QuranVideoCompositionProps = useMemo(() => {
    return {
      config,
      ayahs,
      totalDurationInFrames,
      reciterInfo: activeReciterInfo,
      fullAudioWaveformEnvelope,
    };
  }, [config, ayahs, totalDurationInFrames, activeReciterInfo, fullAudioWaveformEnvelope]);

  const { compWidth, compHeight } = useMemo(() => {
    if (config.aspectRatio === '9:16') {
      return { compWidth: 1080, compHeight: 1920 };
    }
    if (config.aspectRatio === '1:1') {
      return { compWidth: 1080, compHeight: 1080 };
    }
    return { compWidth: 1920, compHeight: 1080 };
  }, [config.aspectRatio]);

  const { playerWidth, playerHeight } = useMemo(() => {
    if (containerSize.width <= 0 || containerSize.height <= 0) {
      return { playerWidth: undefined, playerHeight: undefined };
    }

    const paddingX = 24;
    const paddingY = 24;
    const maxW = Math.max(100, containerSize.width - paddingX);
    const maxH = Math.max(100, containerSize.height - paddingY);

    const targetRatio = compWidth / compHeight;
    const containerRatio = maxW / maxH;

    let width: number;
    let height: number;

    if (containerRatio > targetRatio) {
      height = maxH;
      width = Math.round(maxH * targetRatio);
    } else {
      width = maxW;
      height = Math.round(maxW / targetRatio);
    }

    return { playerWidth: width, playerHeight: height };
  }, [containerSize, compWidth, compHeight]);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  // Determine which segment/verse is currently under the playhead
  const activePlayheadBadge = useMemo(() => {
    const fps = config.fps || 30;
    const isIntroActive = Boolean(
      config.enableIntroVideo &&
        (config.introMode === 'custom-video' ? config.introVideoPath : true) &&
        !(Boolean(config.skipIntroForShorts) && config.aspectRatio === '9:16')
    );
    const introFrames = isIntroActive
      ? Math.max(1, Math.round((config.introVideoDurationSeconds || 4) * fps))
      : 0;

    const isTitleCardActive = Boolean(
      config.enableSurahTitleCard &&
        !(Boolean(config.skipTitleCardForShorts) && config.aspectRatio === '9:16')
    );
    const titleCardFrames = isTitleCardActive
      ? Math.max(1, Math.round((config.titleCardDurationSeconds || 3.5) * fps))
      : 0;

    const isOutroActive = Boolean(
      config.enableOutroVideo &&
        (config.outroMode === 'custom-video' ? config.outroVideoPath : true) &&
        !(Boolean(config.skipOutroForShorts) && config.aspectRatio === '9:16')
    );
    const outroFrames = isOutroActive
      ? Math.max(1, Math.round((config.outroVideoDurationSeconds || 4.5) * fps))
      : 0;

    if (currentFrame < introFrames) {
      return { label: 'Intro Bumper', tab: 'branding' as const, sectionId: 'branding-intro' };
    }
    if (currentFrame < introFrames + titleCardFrames) {
      return { label: 'Surah Title Card', tab: 'branding' as const, sectionId: 'branding-title-card' };
    }
    if (outroFrames > 0 && currentFrame >= totalDurationInFrames - outroFrames) {
      return { label: 'Outro Bumper', tab: 'branding' as const, sectionId: 'branding-outro' };
    }

    let cursor = introFrames + titleCardFrames;
    for (const ayah of ayahs) {
      const end = cursor + (ayah.durationInFrames || 0);
      if (currentFrame < end) {
        if (ayah.isInterstitial) {
          return {
            label: ayah.interstitialTitle || 'Salat Segment',
            tab: 'scripture' as const,
            sectionId: 'scripture-salat-jamaah',
          };
        }
        return {
          label: ayah.ayah === -1 ? "Ta'awwudh" : ayah.ayah === 0 ? 'Bismillah' : `Verse ${ayah.ayah}`,
          tab: ayah.ayah <= 0 ? ('scripture' as const) : ('typography' as const),
          sectionId: ayah.ayah <= 0 ? 'scripture-bismillah-opening' : `ayah-override-${ayah.surah}-${ayah.ayah}`,
        };
      }
      cursor = end;
    }

    return null;
  }, [config, ayahs, currentFrame, totalDurationInFrames]);

  const audioSyncBadge = useMemo(() => {
    const customName = isCustomReciterActive(config) ? config.customReciterName?.trim() : '';
    if (isSalatJammatManifest(customTimestamp)) {
      return {
        label: customName ? `Salat • ${customName}` : 'Salat Sync',
        sectionId: 'audio-ai-alignment',
        isSynced: true,
      };
    }
    if (customTimestamp) {
      return {
        label: customName ? `${customName} • Sync` : 'Whisper Sync',
        sectionId: 'audio-ai-alignment',
        isSynced: true,
      };
    }
    if (config.useRecitationVideoAudio && config.recitationVideoPath) {
      return {
        label: customName ? `${customName} • Video` : 'Video Audio',
        sectionId: 'audio-reciter-identity',
        isSynced: false,
      };
    }
    if (config.recitationAudioMode === 'full-surah-file' && config.customAudioPath) {
      return {
        label: customName ? `${customName} • Audio` : 'Custom Audio',
        sectionId: 'audio-reciter-identity',
        isSynced: false,
      };
    }
    const reciterName = activeReciterInfo?.name;
    return {
      label: reciterName ? reciterName.split('(')[0].trim() : 'CDN Audio',
      sectionId: 'audio-source',
      isSynced: false,
    };
  }, [customTimestamp, config, activeReciterInfo]);

  const toggleFullscreen = useCallback(() => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().catch((err) => console.error(err));
    } else {
      document.exitFullscreen().catch((err) => console.error(err));
    }
  }, []);

  const isStaticSinglePhoto = useMemo(() => {
    if (config.useRecitationVideoAsBackground && config.recitationVideoPath) return false;
    const bgClips = config.backgroundClips || [];
    if (bgClips.length === 1) {
      const clip = bgClips[0];
      if (clip.type === 'image') return true;
      if (clip.type === 'preset' && !/\.(mp4|webm|mov|mkv|m4v)(\?.*)?$/i.test(clip.source)) {
        return true;
      }
      return false;
    }
    return bgClips.length === 0 && config.backgroundType === 'image';
  }, [config.useRecitationVideoAsBackground, config.recitationVideoPath, config.backgroundClips, config.backgroundType]);

  const showEnhancePhotoHint =
    isStaticSinglePhoto &&
    (!config.ambientEffect || config.ambientEffect === 'none') &&
    (!config.arabicSurfaceEffect || config.arabicSurfaceEffect === 'none');

  const handleSendFrameToThumbnail = useCallback(async () => {
    setIsSendingToThumb(true);
    try {
      const res = await captureBackgroundFrameWithStatus(
        config,
        currentFrameRef.current || currentFrame,
        totalDurationInFrames
      );
      if (res.patch) {
        updateThumbnailConfig(res.patch);
        showThumbnailActionToast('Captured preview frame into Thumbnail Studio');
      } else if (res.error) {
        showThumbnailActionToast(res.error);
      }
      setWorkspaceMode('thumbnail');
    } finally {
      setIsSendingToThumb(false);
    }
  }, [config, currentFrame, totalDurationInFrames, updateThumbnailConfig, showThumbnailActionToast, setWorkspaceMode]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const activeEl = document.activeElement as HTMLElement | null;
      if (
        activeEl?.tagName === 'INPUT' ||
        activeEl?.tagName === 'TEXTAREA' ||
        activeEl?.tagName === 'SELECT' ||
        activeEl?.isContentEditable ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey
      ) {
        return;
      }
      if (e.key.toLowerCase() === 'f') {
        e.preventDefault();
        toggleFullscreen();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [toggleFullscreen]);

  return (
    <div className="flex flex-col h-full bg-[#070a12] p-3 relative select-none">
      {/* Top Floating Canvas Toolbar */}
      <div className="flex items-center justify-between pb-2 px-1 z-10">
        <div className="flex items-center gap-1.5">
          {/* Quick Aspect Ratio Selector */}
          <div className="flex items-center gap-1 p-0.5 rounded-lg bg-gray-900/75 backdrop-blur-md border border-white/10 text-xs shadow-sm">
            {[
              { id: '16:9' as const, label: '16:9', icon: Monitor },
              { id: '9:16' as const, label: '9:16', icon: Smartphone },
              { id: '1:1' as const, label: '1:1', icon: Square },
            ].map((ratio) => {
              const Icon = ratio.icon;
              const isSelected = config.aspectRatio === ratio.id;
              return (
                <button
                  key={ratio.id}
                  onClick={() => updateConfig({ aspectRatio: ratio.id })}
                  className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold transition ${
                    isSelected
                      ? 'bg-amber-500 text-black shadow-sm font-bold'
                      : 'text-gray-400 hover:text-gray-200 hover:bg-gray-800/60'
                  }`}
                  title={`Switch canvas to ${ratio.id}`}
                >
                  <Icon className="w-3 h-3" />
                  <span>{ratio.label}</span>
                </button>
              );
            })}
          </div>

          {/* Broadcast / Social Media Safe Zone Button */}
          <button
            onClick={toggleSafeZoneOverlay}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold border backdrop-blur-md transition ${
              isSafeZoneOverlayEnabled
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50 shadow-sm'
                : 'bg-gray-900/75 text-gray-300 border-white/10 hover:text-white'
            }`}
            title={
              config.aspectRatio === '9:16'
                ? 'Toggle TikTok / Shorts / Reels UI Safe Zone overlay'
                : 'Toggle Broadcast Action-Safe / Title-Safe Guide'
            }
          >
            {isSafeZoneOverlayEnabled ? (
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <ShieldAlert className="w-3.5 h-3.5 text-gray-400" />
            )}
            <span>Safe Zone Guide</span>
          </button>
        </div>

        {/* Canvas Actions & Live Status */}
        <div className="flex items-center gap-2 min-w-0">
          {activePlayheadBadge && (
            <button
              type="button"
              onClick={() =>
                navigateToTabSection(activePlayheadBadge.tab, activePlayheadBadge.sectionId)
              }
              className="hidden md:flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 backdrop-blur-md border border-amber-500/35 text-[10px] font-semibold text-amber-300 transition"
              title="Click to inspect or customize active playhead item"
            >
              <Sparkles className="w-3 h-3 text-amber-400" />
              <span className="truncate max-w-[120px]">{activePlayheadBadge.label}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => navigateToTabSection('audio', audioSyncBadge.sectionId)}
            className={`hidden xl:flex items-center gap-1 px-2 py-0.5 rounded-lg border backdrop-blur-md text-[10px] font-medium transition ${
              audioSyncBadge.isSynced
                ? 'bg-emerald-500/15 hover:bg-emerald-500/25 border-emerald-500/35 text-emerald-300'
                : 'bg-gray-900/75 hover:bg-gray-800/80 border-white/10 text-gray-300'
            }`}
            title="Click to configure recitation audio & alignment"
          >
            <Radio className={`w-3 h-3 ${audioSyncBadge.isSynced ? 'text-emerald-400' : 'text-amber-400'}`} />
            <span className="truncate max-w-[130px]">{audioSyncBadge.label}</span>
          </button>

          <span className="text-[11px] font-mono text-gray-500 hidden lg:inline">
            {compWidth}×{compHeight} • {config.fps}fps
          </span>
          {showEnhancePhotoHint && (
            <button
              type="button"
              onClick={() => navigateToTabSection('visuals', 'visuals-single-photo-effects')}
              className="hidden sm:flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-200 text-[11px] font-semibold transition whitespace-nowrap"
              title="Add camera motion, light rays & gilded text effects for this single photo"
            >
              <Sparkles className="w-3 h-3 text-amber-400" />
              <span>Enhance Photo</span>
            </button>
          )}
          <button
            type="button"
            disabled={isSendingToThumb}
            onClick={handleSendFrameToThumbnail}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-gray-900/75 hover:bg-gray-800/80 backdrop-blur-md border border-white/10 text-gray-200 hover:text-amber-300 text-[11px] font-semibold transition disabled:opacity-50 whitespace-nowrap"
            title="Capture current frame & open Thumbnail Studio"
          >
            {isSendingToThumb ? (
              <Loader2 className="w-3 h-3 animate-spin" />
            ) : (
              <Camera className="w-3 h-3 text-amber-400" />
            )}
            <span>→ Thumb</span>
          </button>
          <button
            onClick={toggleFullscreen}
            className="p-1.5 rounded-lg bg-gray-900/75 hover:bg-gray-800/80 backdrop-blur-md border border-white/10 text-gray-300 hover:text-white transition"
            title="Maximize Canvas Fullscreen (F)"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Main Canvas Container */}
      <div
        ref={containerRef}
        className="flex-1 flex items-center justify-center min-h-0 min-w-0 relative w-full h-full overflow-hidden"
      >
        <div
          style={
            playerWidth && playerHeight
              ? {
                  width: `${playerWidth}px`,
                  height: `${playerHeight}px`,
                  aspectRatio: `${compWidth} / ${compHeight}`,
                }
              : {
                  aspectRatio: `${compWidth} / ${compHeight}`,
                  maxWidth: '100%',
                  maxHeight: '100%',
                  width: config.aspectRatio === '16:9' ? '100%' : 'auto',
                  height: config.aspectRatio === '16:9' ? 'auto' : '100%',
                }
          }
          className="relative shadow-2xl rounded-2xl overflow-hidden ring-1 ring-white/10 bg-black flex items-center justify-center transition-all duration-150"
        >
          {ayahs.length > 0 ? (
            <Player<any, QuranVideoCompositionProps>
              key={`${config.aspectRatio}-${compWidth}x${compHeight}`}
              ref={handlePlayerRef}
              initialFrame={Math.min(currentFrameRef.current, Math.max(0, totalDurationInFrames - 1))}
              component={QuranVideo}
              inputProps={inputProps}
              durationInFrames={Math.max(30, totalDurationInFrames)}
              fps={config.fps}
              compositionWidth={compWidth}
              compositionHeight={compHeight}
              style={{
                width: '100%',
                height: '100%',
              }}
              controls={isFullscreen}
              clickToPlay
              doubleClickToFullscreen
              spaceKeyToPlayOrPause={false}
              numberOfSharedAudioTags={0}
              autoPlay={false}
              loop
            />
          ) : (
            <div className="flex flex-col items-center justify-center p-12 text-center text-gray-500">
              <Loader2 className="w-8 h-8 animate-spin mb-3 text-amber-400" />
              <p className="text-sm font-medium">Loading scripture sequence...</p>
            </div>
          )}

          {/* Safe Zone Overlays */}
          {isSafeZoneOverlayEnabled && config.aspectRatio === '9:16' && (
            <div className="absolute inset-0 pointer-events-none z-30 flex flex-col justify-between">
              {/* Top Header Blocked Zone (Search, Sounds) */}
              <div className="h-[14%] bg-red-500/15 border-b border-dashed border-red-500/40 p-2 flex items-start justify-center">
                <span className="text-[10px] font-mono text-red-300 bg-red-950/80 px-2 py-0.5 rounded border border-red-500/30">
                  ⚠️ Blocked by Shorts / TikTok Header
                </span>
              </div>

              {/* Middle Safe Zone Guide */}
              <div className="flex-1 flex justify-between items-center px-2">
                <div className="h-full w-full border-2 border-dashed border-emerald-400/60 rounded-xl flex items-center justify-center">
                  <span className="text-[10px] font-mono text-emerald-300 bg-emerald-950/80 px-2 py-0.5 rounded border border-emerald-500/30 opacity-75">
                    ✓ Optimal Scripture & Subtitles Safe Zone
                  </span>
                </div>
                {/* Right UI Icons Zone (Like, Comment, Share) */}
                <div className="w-[18%] h-[60%] -ml-[18%] bg-red-500/15 border-l border-dashed border-red-500/40 p-1 flex items-center justify-center">
                  <span className="text-[9px] font-mono text-red-300 bg-red-950/80 px-1 py-0.5 rounded border border-red-500/30 [writing-mode:vertical-lr] rotate-180">
                    ⚠️ Like & Share Icons
                  </span>
                </div>
              </div>

              {/* Bottom Caption Blocked Zone */}
              <div className="h-[22%] bg-red-500/15 border-t border-dashed border-red-500/40 p-2 flex items-end justify-center">
                <span className="text-[10px] font-mono text-red-300 bg-red-950/80 px-2 py-0.5 rounded border border-red-500/30">
                  ⚠️ Blocked by Caption, Handle & Audio Bar
                </span>
              </div>
            </div>
          )}

          {isSafeZoneOverlayEnabled && config.aspectRatio !== '9:16' && (
            <div className="absolute inset-0 pointer-events-none z-30">
              {/* Outer 5% Action-Safe Box */}
              <div className="absolute inset-[5%] border border-dashed border-amber-400/50 rounded-lg">
                <span className="absolute top-1 left-2 text-[9px] font-mono text-amber-300 bg-black/70 px-1.5 py-0.5 rounded">
                  Action Safe (90%)
                </span>
              </div>
              {/* Inner 10% Title-Safe Box + Subtle Center Crosshair */}
              <div className="absolute inset-[10%] border border-dashed border-emerald-400/60 rounded-lg flex items-center justify-center">
                <span className="absolute top-1 left-2 text-[9px] font-mono text-emerald-300 bg-black/70 px-1.5 py-0.5 rounded">
                  Title Safe (80%)
                </span>
                <div className="w-5 h-[1px] bg-emerald-400/40" />
                <div className="h-5 w-[1px] bg-emerald-400/40 -ml-[10.5px]" />
              </div>
            </div>
          )}

          {/* Loading Indicator Overlay */}
          {isLoading && (
            <div className="absolute top-4 left-4 flex items-center gap-2 bg-black/80 backdrop-blur-md border border-amber-500/30 text-amber-300 text-xs px-3 py-1.5 rounded-full shadow-lg z-20">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>{statusMessage}</span>
            </div>
          )}
        </div>
      </div>

      {/* Interactive Video Studio Timeline */}
      <StudioTimeline
        playerRef={playerRef}
        currentFrame={currentFrame}
        totalDurationInFrames={totalDurationInFrames}
        fps={config.fps}
      />
    </div>
  );
};
