import React, { useMemo } from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig, interpolate, Easing } from 'remotion';
import { VideoTemplateConfig, AyahSequenceData, QuranWord, ScriptBlockType, TextAnimationIn, TextAnimationOut } from '../../shared/types';
import {
  computeAdaptiveFontSizes,
  computeAyahChunks,
  mixHexColors,
  splitWordAndWaqf,
  computeWordHighlightStrength,
  getArabicShadowCss,
} from '../../shared/typography-utils';
import {
  getLocalizedHeader,
  getLanguageFontFamily,
  getSurahNameLocalized,
  translateSalatSegmentLabelToBengali,
  toBengaliDigits,
} from '../../shared/surah-localization';
import { getSurahByNumber } from '../../shared/surahs';
import { getIslamicPracticeById } from '../../shared/islamic-practices';

interface TypographyLayerProps {
  config: VideoTemplateConfig;
  ayahData: AyahSequenceData;
  fps: number;
}

export const TypographyLayer: React.FC<TypographyLayerProps> = ({
  config,
  ayahData,
  fps,
}) => {
  const frame = useCurrentFrame();
  const { width: compWidth, height: compHeight } = useVideoConfig();
  const isPortrait = compHeight > compWidth;

  // If this item is a Prayer Segment Interstitial / Transition Card
  if (ayahData.isInterstitial) {
    if (
      config.showSalatInterstitialCards === false ||
      (ayahData.segmentId !== undefined && config.hiddenSalatSegmentCards?.includes(ayahData.segmentId))
    ) {
      return null;
    }

    const totalFrames = Math.max(1, ayahData.durationInFrames);
    const fadeFrames = Math.min(15, Math.floor(totalFrames / 3));
    let opacity = 1;
    if (frame < fadeFrames) {
      opacity = interpolate(frame, [0, fadeFrames], [0, 1], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });
    } else if (frame > totalFrames - fadeFrames) {
      opacity = interpolate(frame, [totalFrames - fadeFrames, totalFrames], [1, 0], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });
    }

    const surahLigatureCode = ayahData.surah > 0 ? `surah${String(ayahData.surah).padStart(3, '0')}` : '';
    const surahMeta = ayahData.surah > 0 ? getSurahByNumber(ayahData.surah) : null;

    const surahNameEn = surahMeta?.nameTransliterated ? `Surah ${surahMeta.nameTransliterated}` : '';
    const rawSurahNameBn = ayahData.surah > 0 ? getSurahNameLocalized(ayahData.surah, 'bn') : '';
    const surahNameBn = rawSurahNameBn
      ? (rawSurahNameBn.startsWith('সূরা') ? rawSurahNameBn : `সূরা ${rawSurahNameBn}`)
      : '';

    const titleEn = ayahData.interstitialTitle || '';
    const titleBn = translateSalatSegmentLabelToBengali(titleEn);

    // Segment verse range
    const startA = ayahData.segmentStartAyah;
    const endA = ayahData.segmentEndAyah;
    const hasVerseRange = startA !== undefined && endA !== undefined && startA > 0 && endA > 0;
    const isSingleAyah = hasVerseRange && startA === endA;
    const verseRangeEn = hasVerseRange
      ? isSingleAyah
        ? `Ayah ${startA}`
        : `Ayah ${startA}–${endA}`
      : null;
    const verseRangeBn = hasVerseRange
      ? isSingleAyah
        ? `আয়াত ${toBengaliDigits(startA)}`
        : `আয়াত ${toBengaliDigits(startA)}–${toBengaliDigits(endA)}`
      : null;

    // Revelation type
    const isMeccan = surahMeta?.revelationType?.toLowerCase() !== 'medinan';
    const revelationEn = surahMeta ? `${surahMeta.revelationType} • ${surahMeta.totalAyahs} Verses` : null;
    const revelationBn = surahMeta
      ? `${isMeccan ? 'মাক্কী' : 'মাদানী'} • ${toBengaliDigits(surahMeta.totalAyahs)} আয়াত`
      : null;

    return (
      <AbsoluteFill
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          pointerEvents: 'none',
          userSelect: 'none',
          opacity,
          padding: '24px',
          boxSizing: 'border-box',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: isPortrait ? '22px 28px' : '26px 44px',
            borderRadius: '26px',
            backgroundColor: 'rgba(8, 10, 14, 0.78)',
            backdropFilter: 'blur(24px)',
            WebkitBackdropFilter: 'blur(24px)',
            border: '1px solid rgba(245, 158, 11, 0.38)',
            boxShadow: '0 25px 60px -12px rgba(0, 0, 0, 0.85), 0 0 30px rgba(245, 158, 11, 0.12)',
            maxWidth: isPortrait ? '94%' : '760px',
            width: 'auto',
            textAlign: 'center',
            gap: '10px',
            transform: 'translateZ(0)',
            backfaceVisibility: 'hidden',
          }}
        >
          {/* Top Badge: Prayer Segment / Rakah Header (Bilingual) */}
          {titleEn && (
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '5px 16px',
                borderRadius: '9999px',
                backgroundColor: 'rgba(255, 255, 255, 0.08)',
                border: '1px solid rgba(245, 158, 11, 0.3)',
                marginBottom: '2px',
              }}
            >
              <span
                style={{
                  fontSize: isPortrait ? '12px' : '13px',
                  fontWeight: 700,
                  color: '#FCD34D',
                  letterSpacing: '0.04em',
                  fontFamily: "'Inter', sans-serif",
                }}
              >
                {titleEn}
              </span>
              {titleBn && titleBn !== titleEn && (
                <>
                  <span style={{ color: 'rgba(255, 255, 255, 0.35)', fontSize: '11px' }}>•</span>
                  <span
                    style={{
                      fontSize: isPortrait ? '12px' : '13px',
                      fontWeight: 600,
                      color: '#FEF08A',
                      fontFamily: "'Hind Siliguri', 'Noto Sans Bengali', sans-serif",
                    }}
                  >
                    {titleBn}
                  </span>
                </>
              )}
            </div>
          )}

          {/* Calligraphy Emblem */}
          {ayahData.surah > 0 && (
            <div style={{ position: 'relative', margin: '2px 0' }}>
              <div
                style={{
                  position: 'absolute',
                  inset: '-12px',
                  background: 'radial-gradient(circle, rgba(245, 158, 11, 0.35) 0%, transparent 70%)',
                  filter: 'blur(16px)',
                  zIndex: -1,
                }}
              />
              <span
                className="surah-calligraphy-title"
                style={{
                  fontFamily: "'surah-name-v1', sans-serif",
                  fontSize: isPortrait ? '52px' : '64px',
                  lineHeight: 1,
                  color: '#FCD34D',
                  filter: 'drop-shadow(0 2px 14px rgba(245, 158, 11, 0.5))',
                  display: 'inline-block',
                }}
              >
                {surahLigatureCode}
              </span>
            </div>
          )}

          {/* Vocalized Arabic Surah Name */}
          {ayahData.surah > 0 ? (
            <p
              className="quran-arabic-text"
              style={{
                fontFamily: "'Amiri', 'KFGQPC Uthmanic Script HAFS', serif",
                fontSize: isPortrait ? '24px' : '28px',
                color: '#FFFFFF',
                margin: 0,
                lineHeight: 1.2,
                direction: 'rtl',
                textShadow: '0 2px 12px rgba(0, 0, 0, 0.8)',
              }}
            >
              سُورَةُ {surahMeta?.nameArabic || ayahData.interstitialSubtitle || ''}
            </p>
          ) : (
            ayahData.interstitialSubtitle && (
              <span
                style={{
                  fontSize: '22px',
                  fontWeight: 500,
                  color: '#FFFFFF',
                  fontFamily: "'Amiri', serif",
                  direction: 'rtl',
                }}
              >
                {ayahData.interstitialSubtitle}
              </span>
            )
          )}

          {/* Surah Information in English & Bangla */}
          {ayahData.surah > 0 && (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '3px',
                margin: '2px 0',
              }}
            >
              {/* English Surah Name */}
              <div
                style={{
                  fontSize: isPortrait ? '19px' : '22px',
                  fontWeight: 700,
                  color: '#FFFFFF',
                  letterSpacing: '0.02em',
                  fontFamily: "'Inter', sans-serif",
                  textShadow: '0 2px 8px rgba(0, 0, 0, 0.6)',
                }}
              >
                {surahNameEn}
              </div>

              {/* Bangla Localized Surah Name */}
              {surahNameBn && (
                <div
                  style={{
                    fontSize: isPortrait ? '17px' : '19px',
                    fontWeight: 600,
                    color: '#FDE68A',
                    letterSpacing: '0.01em',
                    fontFamily: "'Hind Siliguri', 'Noto Sans Bengali', sans-serif",
                    textShadow: '0 2px 8px rgba(0, 0, 0, 0.6)',
                  }}
                >
                  {surahNameBn}
                </div>
              )}
            </div>
          )}

          {/* Metadata Badges: Verse Range & Revelation Type */}
          {ayahData.surah > 0 && (verseRangeEn || revelationEn) && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                flexWrap: 'wrap',
                marginTop: '4px',
              }}
            >
              {/* Verse Range Badge */}
              {verseRangeEn && (
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '5px 14px',
                    borderRadius: '9999px',
                    backgroundColor: 'rgba(255, 255, 255, 0.08)',
                    border: '1px solid rgba(255, 255, 255, 0.15)',
                    fontSize: isPortrait ? '11px' : '12px',
                    fontWeight: 600,
                    color: '#FFFFFF',
                    fontFamily: "'Inter', sans-serif",
                  }}
                >
                  <span>📖</span>
                  <span>{verseRangeEn}</span>
                  {verseRangeBn && (
                    <>
                      <span style={{ color: 'rgba(255, 255, 255, 0.35)' }}>•</span>
                      <span style={{ color: '#FEF08A', fontFamily: "'Hind Siliguri', sans-serif" }}>
                        {verseRangeBn}
                      </span>
                    </>
                  )}
                </div>
              )}

              {/* Revelation Badge */}
              {revelationEn && (
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '5px 14px',
                    borderRadius: '9999px',
                    backgroundColor: 'rgba(245, 158, 11, 0.12)',
                    border: '1px solid rgba(245, 158, 11, 0.35)',
                    fontSize: isPortrait ? '11px' : '12px',
                    fontWeight: 600,
                    color: '#FCD34D',
                    fontFamily: "'Inter', sans-serif",
                  }}
                >
                  <span>🕌</span>
                  <span>{revelationEn}</span>
                  {revelationBn && (
                    <>
                      <span style={{ color: 'rgba(245, 158, 11, 0.4)' }}>•</span>
                      <span style={{ color: '#FEF08A', fontFamily: "'Hind Siliguri', sans-serif" }}>
                        {revelationBn}
                      </span>
                    </>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Special Post-recitation Ruku & Sujood label */}
          {ayahData.surah === 0 && (
            <div
              style={{
                fontSize: isPortrait ? '16px' : '18px',
                fontWeight: 600,
                color: '#FEF08A',
                fontFamily: "'Hind Siliguri', 'Inter', sans-serif",
                marginTop: '4px',
              }}
            >
              রুকু ও সিজদা (Ruku & Sujood)
            </div>
          )}
        </div>
      </AbsoluteFill>
    );
  }

  // Per-Ayah In/Out Animation Overrides (with fallback to global config)
  const ayahKey = `${ayahData.surah}:${ayahData.ayah}`;
  const override = config.ayahFontOverrides?.[ayahKey];

  const animIn: TextAnimationIn =
    override?.animationIn && override.animationIn !== 'inherit'
      ? override.animationIn
      : (config.animationIn || 'float-up');

  const animOut: TextAnimationOut =
    override?.animationOut && override.animationOut !== 'inherit'
      ? override.animationOut
      : (config.animationOut || 'fade');

  // Timeline & Transition Duration Calculations
  const totalFrames = Math.max(1, ayahData.durationInFrames);
  const maxAnimFrames = Math.max(4, Math.floor(totalFrames / 2.5));
  const configuredAnimFrames = config.animationDurationFrames || 18;
  const inDuration = Math.min(configuredAnimFrames, maxAnimFrames);
  const outDuration = Math.min(configuredAnimFrames, maxAnimFrames);
  const exitStartFrame = Math.max(inDuration, totalFrames - outDuration);

  // Stagger calculation: subtitles glide in slightly after Arabic
  const staggerFrames =
    config.staggerSubtitles !== false && animIn !== 'none'
      ? Math.min(5, Math.floor(inDuration / 3))
      : 0;

  // Entrance animation values
  const computeInValues = (startFrame: number, animType: TextAnimationIn) => {
    if (animType === 'none') {
      return {
        opacity: 1,
        translateX: 0,
        translateY: 0,
        scale: 1,
        blur: 0,
        rtlMaskP: 1,
        curtainP: 1,
        wordCascadeActive: false,
      };
    }
    const endFrame = startFrame + inDuration;
    const p = interpolate(frame, [startFrame, endFrame], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.out(Easing.cubic),
    });

    let opacity = p;
    let translateX = 0;
    let translateY = 0;
    let scale = 1;
    let blur = 0;
    let rtlMaskP = 1;
    let curtainP = 1;
    let wordCascadeActive = false;

    if (animType === 'float-up') {
      translateY = (1 - p) * 24;
    } else if (animType === 'blur-fade') {
      blur = (1 - p) * 10;
    } else if (animType === 'scale-up') {
      scale = 0.92 + p * 0.08;
    } else if (animType === 'rtl-ink-reveal') {
      opacity = Math.min(1, p * 2.2);
      rtlMaskP = p;
    } else if (animType === 'word-cascade') {
      // Container stays visible while individual Arabic words cascade RTL inside [0, inDuration]
      opacity = 1;
      wordCascadeActive = true;
    } else if (animType === 'soft-expand') {
      scale = 0.94 + p * 0.06;
      blur = (1 - p) * 7;
      translateY = (1 - p) * 14;
    } else if (animType === 'split-curtain') {
      opacity = Math.min(1, p * 2.0);
      curtainP = p;
    } else if (animType === 'drift-rtl') {
      translateX = (1 - p) * 44;
      blur = (1 - p) * 3;
    }

    return { opacity, translateX, translateY, scale, blur, rtlMaskP, curtainP, wordCascadeActive };
  };

  // Exit animation values
  const computeOutValues = (animType: TextAnimationOut) => {
    if (animType === 'none' || frame < exitStartFrame) {
      return { opacity: 1, translateX: 0, translateY: 0, scale: 1, blur: 0, rtlOutMaskP: 0 };
    }
    const p = interpolate(frame, [exitStartFrame, totalFrames], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.in(Easing.cubic),
    });

    let opacity = 1 - p;
    let translateX = 0;
    let translateY = 0;
    let scale = 1;
    let blur = 0;
    let rtlOutMaskP = 0;

    if (animType === 'float-up') {
      translateY = -p * 24;
    } else if (animType === 'float-down') {
      translateY = p * 24;
    } else if (animType === 'blur-fade') {
      blur = p * 10;
    } else if (animType === 'scale-down') {
      scale = 1 - p * 0.08;
    } else if (animType === 'rtl-ink-fade') {
      opacity = Math.min(1, (1 - p) * 2.2);
      rtlOutMaskP = p;
    } else if (animType === 'drift-ltr') {
      translateX = -p * 44;
      blur = p * 3;
    }

    return { opacity, translateX, translateY, scale, blur, rtlOutMaskP };
  };

  const arabicIn = computeInValues(0, animIn);
  // For subtitles when Arabic uses word-cascade, give subtitles a smooth soft float-up fade
  const subAnimIn: TextAnimationIn = animIn === 'word-cascade' ? 'float-up' : animIn;
  const subIn = computeInValues(staggerFrames, subAnimIn);
  const outValues = computeOutValues(animOut);

  const arabicOpacity = Number((arabicIn.opacity * outValues.opacity).toFixed(4));
  const arabicTranslateX = arabicIn.translateX + outValues.translateX;
  const arabicTranslateY = arabicIn.translateY + outValues.translateY;
  const arabicScale = arabicIn.scale * outValues.scale;
  const arabicBlur = arabicIn.blur + outValues.blur;
  const arabicFilter = arabicBlur > 0.1 ? `blur(${arabicBlur.toFixed(1)}px)` : undefined;

  const buildRtlRevealMask = (maskP: number): string | undefined => {
    if (maskP >= 0.999) return undefined;
    const startEdge = Math.round(maskP * 118);
    const featherStart = Math.max(0, startEdge - 18);
    return `linear-gradient(to left, rgba(0,0,0,1) ${featherStart}%, rgba(0,0,0,0) ${startEdge}%)`;
  };
  const buildRtlExitMask = (outP: number): string | undefined => {
    if (outP <= 0.001) return undefined;
    const goneEdge = Math.round(outP * 118);
    const featherEnd = Math.max(0, goneEdge - 18);
    return `linear-gradient(to left, rgba(0,0,0,0) ${featherEnd}%, rgba(0,0,0,1) ${goneEdge}%)`;
  };
  const buildSplitCurtainMask = (curtainP: number): string | undefined => {
    if (curtainP >= 0.999) return undefined;
    const half = curtainP * 58;
    const feather = 10;
    const leftEdge = Math.max(0, 50 - half);
    const leftSolid = Math.max(0, leftEdge + feather);
    const rightEdge = Math.min(100, 50 + half);
    const rightSolid = Math.min(100, rightEdge - feather);
    return `linear-gradient(to right, rgba(0,0,0,0) ${leftEdge.toFixed(1)}%, rgba(0,0,0,1) ${leftSolid.toFixed(1)}%, rgba(0,0,0,1) ${rightSolid.toFixed(1)}%, rgba(0,0,0,0) ${rightEdge.toFixed(1)}%)`;
  };
  const buildLtrRevealMask = (maskP: number): string | undefined => {
    if (maskP >= 0.999) return undefined;
    const startEdge = Math.round(maskP * 118);
    const featherStart = Math.max(0, startEdge - 18);
    return `linear-gradient(to right, rgba(0,0,0,1) ${featherStart}%, rgba(0,0,0,0) ${startEdge}%)`;
  };

  const subtitleTextEffect = config.subtitleTextEffect || 'clean';
  const subRevealP = interpolate(frame, [staggerFrames, staggerFrames + inDuration], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const isPrimaryRtl = /^(arabic|urdu|persian|farsi|pashto|sindhi|hebrew|kurdish)/i.test(
    config.primaryTranslationLang || ''
  );
  const isSecondaryRtl = /^(arabic|urdu|persian|farsi|pashto|sindhi|hebrew|kurdish)/i.test(
    config.secondaryTranslationLang || ''
  );

  const arabicMask =
    buildRtlExitMask(outValues.rtlOutMaskP) ||
    buildSplitCurtainMask(arabicIn.curtainP) ||
    buildRtlRevealMask(arabicIn.rtlMaskP);
  const subMask =
    buildRtlExitMask(outValues.rtlOutMaskP) ||
    buildSplitCurtainMask(subIn.curtainP) ||
    buildRtlRevealMask(subIn.rtlMaskP);

  const subOpacity = Number((subIn.opacity * outValues.opacity).toFixed(4));
  const subTranslateX = subIn.translateX + outValues.translateX;
  const subTranslateY = subIn.translateY + outValues.translateY;
  const subScale = subIn.scale * outValues.scale;
  const subBlur = subIn.blur + outValues.blur;
  const subFilter = subBlur > 0.1 ? `blur(${subBlur.toFixed(1)}px)` : undefined;

  const headerProgress = interpolate(frame, [0, inDuration], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const headerOpacity = Number((headerProgress * outValues.opacity).toFixed(4));

  const currentMs = (frame / fps) * 1000;
  const pauseBridgeMs = config.arabicPauseBridgeMs ?? 650;
  const highlightTransitionMs = config.arabicHighlightTransitionMs ?? 110;

  // Determine active word position based on current millisecond
  let activeSegment = ayahData.segments.find(
    (seg) => currentMs >= seg.startMs && currentMs <= seg.endMs
  );

  // If in a micro-gap between segments (up to pauseBridgeMs), bridge to previous segment
  if (!activeSegment && pauseBridgeMs > 0 && ayahData.segments && ayahData.segments.length > 0) {
    const prevSeg = ayahData.segments
      .filter((s) => s.endMs <= currentMs && currentMs - s.endMs <= pauseBridgeMs)
      .pop();
    if (prevSeg) {
      activeSegment = prevSeg;
    }
  }
  const activeWordIndex = activeSegment ? activeSegment.wordIndex : -1;

  // Compute phrasing chunks for this Ayah based on Waqf & reciter pauses
  const chunks = useMemo(() => {
    return computeAyahChunks(ayahData, config);
  }, [ayahData, config]);

  const isChunked = chunks.length > 1;

  // Determine active chunk based on current playback millisecond
  // When activeWordIndex is known, prioritize the chunk that contains this word (guarantees repeats are visible!)
  const chunkWithActiveWord = isChunked && activeWordIndex !== -1
    ? chunks.find((c) => c.words.some((w) => w.word === activeWordIndex))
    : null;

  const activeChunk =
    chunkWithActiveWord ||
    chunks.find((c) => currentMs >= c.startMs && currentMs < c.endMs) ||
    chunks[chunks.length - 1] ||
    chunks[0];

  // Chunk-level smooth transition for phrase-by-phrase display
  const chunkStartFrame = Math.floor((activeChunk.startMs / 1000) * fps);
  const chunkRelFrame = frame - chunkStartFrame;
  const chunkTransitionType = config.chunkTransition || 'fade';
  let chunkP = 1;
  if (activeChunk.chunkIndex > 0 && chunkTransitionType !== 'none') {
    chunkP = interpolate(chunkRelFrame, [0, 7], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.out(Easing.cubic),
    });
  }
  const chunkTranslateY =
    activeChunk.chunkIndex > 0 && chunkTransitionType === 'float-up' ? (1 - chunkP) * 14 : 0;

  // Combine Ayah entrance/exit and chunk transition
  // When Sentence-Hold keeps the exact same translation text across consecutive chunks,
  // hold the subtitle steady instead of fading/re-bouncing on every Arabic phrase switch.
  const prevChunk = activeChunk.chunkIndex > 0 ? chunks[activeChunk.chunkIndex - 1] : null;
  const primaryChangedOnChunk =
    config.showPrimaryTranslation &&
    activeChunk.primaryTranslation !== prevChunk?.primaryTranslation;
  const secondaryChangedOnChunk =
    config.showSecondaryTranslation &&
    activeChunk.secondaryTranslation !== prevChunk?.secondaryTranslation;
  const subtitleShouldTransition =
    activeChunk.chunkIndex === 0 || primaryChangedOnChunk || secondaryChangedOnChunk;

  const finalArabicOpacity =
    activeChunk.chunkIndex === 0
      ? arabicOpacity
      : Number((chunkP * outValues.opacity).toFixed(4));

  const finalSubOpacity =
    activeChunk.chunkIndex === 0
      ? subOpacity
      : subtitleShouldTransition
      ? Number((chunkP * outValues.opacity).toFixed(4))
      : outValues.opacity;

  const finalArabicTranslateY = Math.round(
    activeChunk.chunkIndex === 0
      ? arabicTranslateY
      : chunkTranslateY + outValues.translateY
  );

  const finalSubTranslateY = Math.round(
    activeChunk.chunkIndex === 0
      ? subTranslateY
      : subtitleShouldTransition
      ? chunkTranslateY + outValues.translateY
      : outValues.translateY
  );

  const finalArabicTranslateX = Math.round(
    activeChunk.chunkIndex === 0 ? arabicTranslateX : outValues.translateX
  );
  const finalSubTranslateX = Math.round(
    activeChunk.chunkIndex === 0 ? subTranslateX : outValues.translateX
  );

  const finalArabicTransform = `translate3d(${finalArabicTranslateX}px, ${finalArabicTranslateY}px, 0) scale(${arabicScale.toFixed(4)}) perspective(100px)`;
  const finalSubTransform = `translate3d(${finalSubTranslateX}px, ${finalSubTranslateY}px, 0) scale(${subScale.toFixed(4)}) perspective(100px)`;


  // Format Surah title string for surah-name-v1 font ligature
  const surahLigatureCode = `surah${String(ayahData.surah).padStart(3, '0')}`;

  // Localized Surah & Ayah badge info (e.g., "আল-ফাতিহা • আয়াত ১" when Bangla is active)
  const localizedHeader = getLocalizedHeader(config, ayahData.surah, ayahData.ayah);

  // Adaptive Font Sizing based on active chunk length (or whole Ayah if unchunked)
  const computedSizes = computeAdaptiveFontSizes(
    config,
    isChunked
      ? {
          words: activeChunk.words,
          primaryTranslation: activeChunk.primaryTranslation,
          secondaryTranslation: activeChunk.secondaryTranslation,
        }
      : ayahData,
    override
  );
  const arabicFontSize = Math.round(computedSizes.arabicFontSize);
  const primaryFontSize = Math.round(computedSizes.primaryFontSize);
  const secondaryFontSize = Math.round(computedSizes.secondaryFontSize);

  // Alignment & Layout Positioning
  const textAlignment = config.textAlignment || 'center';
  const flexAlignItems =
    textAlignment === 'center' ? 'center' : textAlignment === 'right' ? 'flex-end' : 'flex-start';

  const verticalAlignment = override?.verticalAlignment ?? config.verticalAlignment ?? 'middle';
  const verticalOffset = override?.verticalOffset ?? config.verticalCustomOffset ?? 0;
  const isSplit = verticalAlignment === 'split';

  // Content Width (Horizontal Span % and Max Width in Pixels)
  const widthPercent = Math.min(
    100,
    Math.max(40, override?.contentWidthPercent ?? config.contentWidthPercent ?? 75)
  );
  const maxContentPx = Math.round(compWidth * (widthPercent / 100));

  // Subtitle Container Box
  const showContainer = config.showTranslationContainer !== false;

  // Script & Translation Block Order
  const layoutOrder: ScriptBlockType[] = config.scriptLayoutOrder || ['arabic', 'secondary', 'primary'];
  const englishFirst = layoutOrder.indexOf('secondary') < layoutOrder.indexOf('primary');

  // Words to render: active chunk words if chunked, or all Ayah words
  const displayWords = isChunked ? activeChunk.words : ayahData.words;
  const primaryTranslationText = isChunked ? activeChunk.primaryTranslation : ayahData.primaryTranslation;
  const secondaryTranslationText = isChunked ? activeChunk.secondaryTranslation : ayahData.secondaryTranslation;

  const baseArabicColor = config.arabicTextColor || '#FFFFFF';
  const activeArabicColor = config.arabicActiveColor || '#FBBF24';
  const highlightStyle =
    config.arabicHighlightStyle || (config.arabicActiveGlow === false ? 'tint' : 'glow');
  const useGlowEffect = highlightStyle === 'glow' && config.arabicActiveGlow !== false;
  const targetActiveScale =
    config.arabicActiveScale ?? (highlightStyle === 'glow' ? 1.05 : 1.0);
  const endMarkerStyle = config.ayahEndMarkerStyle || 'ornate';
  const textScrimOpacity = Math.max(0, Math.min(0.6, config.arabicTextScrim ?? 0));
  const surfaceEffect = config.arabicSurfaceEffect || 'none';
  const plateStyle = config.arabicPlateStyle || 'none';
  const hasWordAlignment = Boolean(ayahData.segments && ayahData.segments.length > 0);
  const lastAyahWordId = ayahData.words[ayahData.words.length - 1]?.id;
  const lastSpokenWord = [...displayWords].reverse().find((dw) => !dw.isAyahEnd && dw.id !== lastAyahWordId);
  const lastSpokenStrength = lastSpokenWord
    ? computeWordHighlightStrength(
        lastSpokenWord.word,
        ayahData.segments,
        currentMs,
        activeWordIndex,
        highlightTransitionMs
      )
    : 0;
  const rawBaseShadowCss = getArabicShadowCss(config.arabicShadowStrength, activeArabicColor, 0, false);
  const baseShadowCss =
    surfaceEffect === 'embossed-depth'
      ? `0 -1px 0 rgba(255,255,255,0.28), 0 2px 3px rgba(0,0,0,0.96), 0 5px 14px rgba(0,0,0,0.88), 0 12px 28px rgba(0,0,0,0.68)`
      : surfaceEffect === 'sacred-bloom'
      ? `0 0 26px ${activeArabicColor}55, 0 0 52px rgba(255,255,255,0.16), ${rawBaseShadowCss}`
      : surfaceEffect === 'golden-mist'
      ? `0 0 22px rgba(254, 243, 199, 0.36), ${rawBaseShadowCss}`
      : rawBaseShadowCss;

  // Breathing cycle for soft-breathe surface effect
  const sentenceBreath =
    surfaceEffect === 'soft-breathe'
      ? 0.5 + 0.5 * Math.sin((frame / Math.max(1, fps)) * ((Math.PI * 2) / 5.5))
      : 0;
  // Right-to-left gilded luster wave position (pauses peacefully between sweeps)
  const lusterWavePos =
    surfaceEffect === 'gilded-luster'
      ? (((frame / Math.max(1, fps)) * 0.38) % 2.0) - 0.45
      : -10;

  // Compute Arabic backdrop plate styles (falls back cleanly to arabicTextScrim when plateStyle === 'none')
  const plateContainerStyle: React.CSSProperties = (() => {
    const tightH = widthPercent > 88 ? '16px' : '32px';
    if (plateStyle === 'soft-aura') {
      return {
        padding: `28px ${widthPercent > 88 ? '32px' : '56px'}`,
        borderRadius: '9999px',
        background:
          'radial-gradient(ellipse 68% 66% at center, rgba(4, 7, 14, 0.56) 0%, rgba(4, 7, 14, 0.24) 48%, rgba(4, 7, 14, 0) 92%)',
      };
    }
    if (plateStyle === 'frosted-glass') {
      return {
        padding: `24px ${widthPercent > 88 ? '26px' : '44px'}`,
        borderRadius: '26px',
        background:
          'linear-gradient(180deg, rgba(16, 23, 38, 0.58) 0%, rgba(6, 9, 17, 0.72) 100%)',
        backdropFilter: 'blur(22px) saturate(1.32)',
        WebkitBackdropFilter: 'blur(22px) saturate(1.32)',
        border: `1px solid rgba(255, 255, 255, 0.14)`,
        borderTopColor: `rgba(255, 255, 255, 0.28)`,
        boxShadow: `inset 0 1px 0 rgba(255,255,255,0.14), 0 18px 46px -10px rgba(0,0,0,0.68), 0 0 36px ${activeArabicColor}14`,
      };
    }
    if (plateStyle === 'manuscript-ribbon') {
      return {
        padding: `22px ${widthPercent > 88 ? '24px' : '48px'}`,
        borderRadius: '4px',
        background:
          'linear-gradient(90deg, rgba(5,8,15,0) 0%, rgba(5,8,15,0.60) 14%, rgba(5,8,15,0.66) 50%, rgba(5,8,15,0.60) 86%, rgba(5,8,15,0) 100%)',
      };
    }
    if (plateStyle === 'royal-cartouche') {
      return {
        padding: `32px ${widthPercent > 88 ? '30px' : '54px'}`,
        borderRadius: '20px',
        background:
          'linear-gradient(180deg, rgba(14, 12, 10, 0.68) 0%, rgba(8, 10, 16, 0.78) 100%)',
        backdropFilter: 'blur(18px) saturate(1.25)',
        WebkitBackdropFilter: 'blur(18px) saturate(1.25)',
        border: `1px solid ${activeArabicColor}66`,
        boxShadow: `inset 0 0 0 5px rgba(0,0,0,0.18), inset 0 0 0 6px ${activeArabicColor}28, 0 22px 50px -12px rgba(0,0,0,0.75), 0 0 42px ${activeArabicColor}1A`,
      };
    }
    // Default 'none' — exact original arabicTextScrim behavior
    return {
      padding:
        textScrimOpacity > 0.01
          ? widthPercent > 88
            ? '10px 18px'
            : '12px 28px'
          : widthPercent > 88
          ? '0 12px'
          : `0 ${tightH === '32px' ? '24px' : '16px'}`,
      borderRadius: textScrimOpacity > 0.01 ? '24px' : undefined,
      background:
        textScrimOpacity > 0.01
          ? `radial-gradient(ellipse at center, rgba(0,0,0,${textScrimOpacity}) 0%, rgba(0,0,0,${(textScrimOpacity * 0.55).toFixed(3)}) 68%, rgba(0,0,0,0) 100%)`
          : undefined,
    };
  })();

  const hasSoftSentenceAura =
    surfaceEffect === 'soft-breathe' || surfaceEffect === 'golden-mist' || surfaceEffect === 'sacred-bloom';

  const arabicBlock = (
    <div
      key="arabic"
      style={{
        position: 'relative',
        width: '100%',
        maxWidth: `${maxContentPx}px`,
        margin: isSplit ? 'auto 0' : '0',
        textAlign: textAlignment,
        ...plateContainerStyle,
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        alignItems: flexAlignItems,
        opacity: finalArabicOpacity,
        transform: finalArabicTransform,
        transformOrigin: 'center center',
        willChange: 'transform, opacity',
        backfaceVisibility: 'hidden',
        WebkitBackfaceVisibility: 'hidden',
        filter: arabicFilter,
        WebkitFilter: arabicFilter,
        maskImage:
          activeChunk.chunkIndex === 0
            ? arabicMask
            : buildRtlExitMask(outValues.rtlOutMaskP),
        WebkitMaskImage:
          activeChunk.chunkIndex === 0
            ? arabicMask
            : buildRtlExitMask(outValues.rtlOutMaskP),
      }}
    >
      {/* Manuscript Ribbon top & bottom antique-gold hairline rules */}
      {plateStyle === 'manuscript-ribbon' && (
        <>
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              top: 0,
              left: '8%',
              right: '8%',
              height: '1px',
              background: `linear-gradient(90deg, transparent 0%, ${activeArabicColor}AA 35%, #FFFBEB 50%, ${activeArabicColor}AA 65%, transparent 100%)`,
              pointerEvents: 'none',
            }}
          />
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              bottom: 0,
              left: '8%',
              right: '8%',
              height: '1px',
              background: `linear-gradient(90deg, transparent 0%, ${activeArabicColor}AA 35%, #FFFBEB 50%, ${activeArabicColor}AA 65%, transparent 100%)`,
              pointerEvents: 'none',
            }}
          />
        </>
      )}

      {/* Royal Cartouche ornamental corner diamonds */}
      {plateStyle === 'royal-cartouche' && (
        <>
          {[
            { top: '10px', left: '10px' },
            { top: '10px', right: '10px' },
            { bottom: '10px', left: '10px' },
            { bottom: '10px', right: '10px' },
          ].map((pos, cIdx) => (
            <span
              key={cIdx}
              aria-hidden="true"
              style={{
                position: 'absolute',
                width: '7px',
                height: '7px',
                transform: 'rotate(45deg)',
                backgroundColor: activeArabicColor,
                opacity: 0.78,
                boxShadow: `0 0 8px ${activeArabicColor}88`,
                pointerEvents: 'none',
                ...pos,
              }}
            />
          ))}
        </>
      )}

      {/* Soft ambient backlit halo behind Arabic line (never obscures glyphs) */}
      {hasSoftSentenceAura && (
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: '-18px -28px',
            borderRadius: '9999px',
            pointerEvents: 'none',
            zIndex: 0,
            background:
              surfaceEffect === 'golden-mist'
                ? `radial-gradient(ellipse at center, rgba(254, 243, 199, 0.22) 0%, ${activeArabicColor}14 48%, transparent 74%)`
                : surfaceEffect === 'soft-breathe'
                ? `radial-gradient(ellipse at center, ${activeArabicColor}${Math.round((0.16 + 0.16 * sentenceBreath) * 255).toString(16).padStart(2, '0')} 0%, transparent 70%)`
                : `radial-gradient(ellipse at center, ${activeArabicColor}22 0%, rgba(255,255,255,0.06) 40%, transparent 72%)`,
          }}
        />
      )}

      <div
        className="quran-arabic-text"
        style={{
          position: 'relative',
          zIndex: 1,
          direction: 'rtl',
          unicodeBidi: 'isolate',
          textAlign: textAlignment,
          fontFamily: `'${config.selectedQuranFont}', 'KFGQPC Uthmanic Script HAFS', 'Amiri', serif`,
          fontSize: `${arabicFontSize}px`,
          lineHeight: config.arabicLineHeight,
          fontFeatureSettings: '"kern" 1, "liga" 1, "mkmk" 1, "mark" 1, "calt" 1',
          textRendering: 'geometricPrecision',
          WebkitFontSmoothing: 'antialiased',
          MozOsxFontSmoothing: 'grayscale',
          display: 'inline-block',
          width: '100%',
        }}
      >
        {displayWords.map((w: QuranWord, wordPosIdx: number) => {
          const { wordBody, waqfMark } = splitWordAndWaqf(w);
          if (!wordBody) return null;

          const isAyahEndToken = Boolean(
            w.isAyahEnd ||
              (ayahData.ayah > 0 &&
                w.id === lastAyahWordId &&
                /^[٠-٩0-9\u06DF-\u06E1\uE000-\uF8FF]+$/.test(wordBody))
          );

          if (isAyahEndToken) {
            if (endMarkerStyle === 'hidden') return null;

            const medallionColor = mixHexColors(
              baseArabicColor,
              activeArabicColor,
              lastSpokenStrength * 0.85
            );
            const medallionCascadeOpacity =
              activeChunk.chunkIndex === 0 && arabicIn.wordCascadeActive && frame < inDuration
                ? interpolate(frame, [inDuration * 0.56, inDuration], [0, 1], {
                    extrapolateLeft: 'clamp',
                    extrapolateRight: 'clamp',
                    easing: Easing.out(Easing.cubic),
                  })
                : 1;
            const medallionOpacity = Number(
              (
                (highlightStyle === 'focus-dim' && hasWordAlignment
                  ? 0.68 + 0.32 * lastSpokenStrength
                  : 0.95) * medallionCascadeOpacity
              ).toFixed(3)
            );

            if (endMarkerStyle === 'ornate') {
              const medallionShadow = getArabicShadowCss(
                config.arabicShadowStrength,
                activeArabicColor,
                lastSpokenStrength * 0.65,
                useGlowEffect
              );
              return (
                <span
                  key={w.id}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    position: 'relative',
                    width: '0.94em',
                    height: '0.94em',
                    margin: '0 10px 0 6px',
                    verticalAlign: 'middle',
                    color: medallionColor,
                    opacity: medallionOpacity,
                    filter: `drop-shadow(${medallionShadow})`,
                  }}
                >
                  <svg
                    viewBox="0 0 64 64"
                    width="100%"
                    height="100%"
                    style={{ position: 'absolute', inset: 0 }}
                    aria-hidden="true"
                  >
                    <circle cx="32" cy="32" r="23" fill="none" stroke="currentColor" strokeWidth="2.4" opacity="0.88" />
                    <circle cx="32" cy="32" r="18.5" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.48" />
                    <polygon points="32,2 36.5,9.5 27.5,9.5" fill="currentColor" opacity="0.85" />
                    <polygon points="32,62 36.5,54.5 27.5,54.5" fill="currentColor" opacity="0.85" />
                    <polygon points="2,32 9.5,27.5 9.5,36.5" fill="currentColor" opacity="0.85" />
                    <polygon points="62,32 54.5,27.5 54.5,36.5" fill="currentColor" opacity="0.85" />
                    <polygon points="10.5,10.5 18,12.5 12.5,18" fill="currentColor" opacity="0.72" />
                    <polygon points="53.5,10.5 46,12.5 51.5,18" fill="currentColor" opacity="0.72" />
                    <polygon points="10.5,53.5 18,51.5 12.5,46" fill="currentColor" opacity="0.72" />
                    <polygon points="53.5,53.5 46,51.5 51.5,46" fill="currentColor" opacity="0.72" />
                  </svg>
                  <span
                    style={{
                      position: 'relative',
                      fontFamily: "'Amiri', serif",
                      fontSize:
                        wordBody.length >= 3
                          ? '0.31em'
                          : wordBody.length === 2
                          ? '0.37em'
                          : '0.43em',
                      fontWeight: 700,
                      lineHeight: 1,
                      direction: 'ltr',
                      unicodeBidi: 'isolate',
                    }}
                  >
                    {wordBody}
                  </span>
                </span>
              );
            }

            return (
              <span
                key={w.id}
                style={{
                  display: 'inline-block',
                  margin: '0 8px',
                  color: medallionColor,
                  opacity: medallionOpacity,
                  textShadow: baseShadowCss,
                }}
              >
                {wordBody}
              </span>
            );
          }

          const strength = hasWordAlignment
            ? computeWordHighlightStrength(
                w.word,
                ayahData.segments,
                currentMs,
                activeWordIndex,
                highlightTransitionMs
              )
            : 0;

          const isGoldLeaf = highlightStyle === 'gold-leaf';
          const isSpotlightPill = highlightStyle === 'spotlight-pill';
          const isWarmHalo = highlightStyle === 'warm-halo';
          const isDoubleShimmer = highlightStyle === 'double-shimmer';

          // Optional right-to-left gilded luster sheen across resting words
          let lusterAmount = 0;
          if (surfaceEffect === 'gilded-luster' && displayWords.length > 0) {
            const normIdx = wordPosIdx / Math.max(1, displayWords.length - 1);
            const dist = Math.abs(normIdx - lusterWavePos);
            const raw = Math.max(0, 1 - dist / 0.28);
            lusterAmount = raw * raw;
          }

          // Optional RTL word-cascade entrance strictly inside [0, inDuration]
          let cascadeOpacity = 1;
          let cascadeTranslateY = 0;
          let cascadeBlur = 0;
          if (activeChunk.chunkIndex === 0 && arabicIn.wordCascadeActive && frame < inDuration) {
            const wordCount = Math.max(1, displayWords.length);
            const wDelay = (wordPosIdx / wordCount) * (inDuration * 0.56);
            const wDur = Math.max(4, inDuration * 0.44);
            const wp = interpolate(frame, [wDelay, wDelay + wDur], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
              easing: Easing.out(Easing.cubic),
            });
            cascadeOpacity = wp;
            cascadeTranslateY = (1 - wp) * 16;
            cascadeBlur = (1 - wp) * 4;
          }

          const lusterBaseColor =
            lusterAmount > 0.02
              ? mixHexColors(baseArabicColor, '#FDE68A', lusterAmount * 0.52)
              : baseArabicColor;
          const targetWordColor = isGoldLeaf
            ? '#FDE68A'
            : isDoubleShimmer
            ? '#FFFBEB'
            : activeArabicColor;
          const wordColor = mixHexColors(lusterBaseColor, targetWordColor, strength);
          const wordScale = 1 + (targetActiveScale - 1) * strength;

          let wordOpacity = 1;
          if (hasWordAlignment && activeWordIndex !== -1 && config.enableRecitedWordTrail) {
            if (w.word < activeWordIndex) {
              wordOpacity = Number((0.94 + 0.06 * strength).toFixed(3));
            } else if (w.word === activeWordIndex) {
              wordOpacity = 1;
            } else {
              wordOpacity = highlightStyle === 'focus-dim' ? 0.62 : 0.7;
            }
          } else if (highlightStyle === 'focus-dim' && hasWordAlignment) {
            wordOpacity = Number((0.62 + 0.38 * strength).toFixed(3));
          }
          wordOpacity = Number((wordOpacity * cascadeOpacity).toFixed(3));

          const breathGlowShadow =
            surfaceEffect === 'soft-breathe'
              ? `, 0 0 ${Math.round(14 + 14 * sentenceBreath)}px ${activeArabicColor}${Math.round((0.18 + 0.24 * sentenceBreath) * 255).toString(16).padStart(2, '0')}`
              : '';
          const lusterRimShadow =
            lusterAmount > 0.06
              ? `0 -1px 0 rgba(255,251,235,${(0.32 * lusterAmount).toFixed(2)}), 0 0 ${Math.round(12 * lusterAmount)}px rgba(245,190,80,${(0.35 * lusterAmount).toFixed(2)}), `
              : '';

          const wordShadow = isGoldLeaf
            ? strength > 0.05
              ? `0 1px 0 rgba(254, 243, 199, ${(0.55 * strength).toFixed(2)}), 0 0 ${Math.round(
                  18 * strength
                )}px rgba(245, 158, 11, ${(0.48 * strength).toFixed(2)}), ${lusterRimShadow}${baseShadowCss}${breathGlowShadow}`
              : `${lusterRimShadow}${baseShadowCss}${breathGlowShadow}`
            : isDoubleShimmer && strength > 0.05
            ? `0 -1px 0 rgba(255,255,255,${(0.45 * strength).toFixed(2)}), 0 0 ${Math.round(
                14 * strength
              )}px ${activeArabicColor}, ${lusterRimShadow}${baseShadowCss}${breathGlowShadow}`
            : isWarmHalo && strength > 0.05
            ? `0 0 ${Math.round(28 * strength)}px ${activeArabicColor}AA, ${lusterRimShadow}${baseShadowCss}${breathGlowShadow}`
            : `${lusterRimShadow}${getArabicShadowCss(
                config.arabicShadowStrength,
                activeArabicColor,
                strength,
                useGlowEffect
              )}${breathGlowShadow}`;

          const transformParts: string[] = [];
          if (Math.abs(cascadeTranslateY) > 0.1) {
            transformParts.push(`translateY(${cascadeTranslateY.toFixed(1)}px)`);
          }
          if (Math.abs(wordScale - 1) > 0.001) {
            transformParts.push(`scale(${wordScale.toFixed(4)})`);
          }

          return (
            <span
              key={w.id}
              style={{
                display: 'inline-block',
                position: 'relative',
                whiteSpace: 'nowrap',
                margin: waqfMark ? '0 8px 0 14px' : '0 8px',
                color: wordColor,
                opacity: wordOpacity,
                transform: transformParts.length > 0 ? transformParts.join(' ') : undefined,
                transformOrigin: 'center baseline',
                filter: cascadeBlur > 0.15 ? `blur(${cascadeBlur.toFixed(1)}px)` : undefined,
                textRendering: 'geometricPrecision',
                textShadow: wordShadow,
              }}
            >
              {/* Spotlight Pill rounded glass backdrop behind active word */}
              {isSpotlightPill && strength > 0.04 && (
                <span
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    left: '-0.22em',
                    right: '-0.22em',
                    top: '0.18em',
                    bottom: '0.16em',
                    borderRadius: '0.24em',
                    background: `linear-gradient(180deg, ${activeArabicColor}36 0%, ${activeArabicColor}1B 100%)`,
                    border: `1px solid ${activeArabicColor}72`,
                    boxShadow: `inset 0 1px 0 rgba(255,255,255,0.28), 0 4px 18px ${activeArabicColor}30`,
                    opacity: strength,
                    zIndex: -1,
                    pointerEvents: 'none',
                  }}
                />
              )}

              {/* Warm Backlit Halo radial aura behind active word */}
              {isWarmHalo && strength > 0.04 && (
                <span
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    left: '-0.56em',
                    right: '-0.56em',
                    top: '0.02em',
                    bottom: '0.02em',
                    borderRadius: '9999px',
                    background: `radial-gradient(ellipse 68% 58% at center, ${activeArabicColor}5C 0%, ${activeArabicColor}20 46%, transparent 80%)`,
                    opacity: strength,
                    zIndex: -1,
                    pointerEvents: 'none',
                  }}
                />
              )}

              <span style={{ position: 'relative', zIndex: 1 }}>{wordBody}</span>
              {waqfMark && (
                <span
                  style={{
                    display: 'inline-block',
                    position: 'relative',
                    zIndex: 1,
                    marginRight: '0.2em',
                    marginLeft: '0.06em',
                    fontSize: '0.84em',
                    opacity: 0.92,
                    color: baseArabicColor,
                    textShadow: baseShadowCss,
                  }}
                >
                  {waqfMark}
                </span>
              )}
              {highlightStyle === 'underline' && strength > 0.05 && (
                <span
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    left: waqfMark ? '18%' : '4%',
                    right: '4%',
                    bottom: '0.1em',
                    height: '3px',
                    borderRadius: '9999px',
                    backgroundColor: activeArabicColor,
                    opacity: strength,
                    boxShadow: `0 0 8px ${activeArabicColor}AA`,
                    pointerEvents: 'none',
                  }}
                />
              )}
              {isDoubleShimmer && strength > 0.05 && (
                <>
                  <span
                    aria-hidden="true"
                    style={{
                      position: 'absolute',
                      left: '-10%',
                      right: '-10%',
                      top: '-0.02em',
                      height: '1.5px',
                      background: `linear-gradient(90deg, transparent 0%, ${activeArabicColor} 50%, transparent 100%)`,
                      opacity: Number((strength * 0.85).toFixed(3)),
                      pointerEvents: 'none',
                    }}
                  />
                  <span
                    aria-hidden="true"
                    style={{
                      position: 'absolute',
                      left: '-10%',
                      right: '-10%',
                      bottom: '0.02em',
                      height: '1.5px',
                      background: `linear-gradient(90deg, transparent 0%, ${activeArabicColor} 50%, transparent 100%)`,
                      opacity: Number((strength * 0.95).toFixed(3)),
                      boxShadow: `0 0 8px ${activeArabicColor}AA`,
                      pointerEvents: 'none',
                    }}
                  />
                </>
              )}
            </span>
          );
        })}
      </div>
    </div>
  );

  const getSubtitleEffectStyle = (isRtl: boolean): React.CSSProperties => {
    const baseShadow =
      subtitleTextEffect === 'crisp-shadow'
        ? '0 1px 2px rgba(0,0,0,0.98), 0 3px 10px rgba(0,0,0,0.94), 0 0 24px rgba(0,0,0,0.82)'
        : showContainer
        ? '0 2px 8px rgba(0,0,0,0.7)'
        : '0 2px 10px rgba(0,0,0,0.95), 0 0 16px rgba(0,0,0,0.8)';

    const mask =
      subtitleTextEffect === 'word-fade-in' && activeChunk.chunkIndex === 0
        ? isRtl
          ? buildRtlRevealMask(subRevealP)
          : buildLtrRevealMask(subRevealP)
        : undefined;

    if (subtitleTextEffect === 'glass-pill') {
      return {
        textShadow: baseShadow,
        padding: '10px 22px',
        borderRadius: '12px',
        background: 'linear-gradient(180deg, rgba(16, 22, 36, 0.56) 0%, rgba(7, 10, 18, 0.68) 100%)',
        backdropFilter: 'blur(16px) saturate(1.25)',
        WebkitBackdropFilter: 'blur(16px) saturate(1.25)',
        border: '1px solid rgba(255, 255, 255, 0.12)',
        boxShadow: isRtl
          ? `inset -3px 0 0 ${activeArabicColor}CC, 0 8px 22px -6px rgba(0,0,0,0.55)`
          : `inset 3px 0 0 ${activeArabicColor}CC, 0 8px 22px -6px rgba(0,0,0,0.55)`,
        boxSizing: 'border-box',
        maskImage: mask,
        WebkitMaskImage: mask,
      };
    }

    return {
      textShadow: baseShadow,
      maskImage: mask,
      WebkitMaskImage: mask,
    };
  };

  const primarySubtitle =
    config.showPrimaryTranslation && primaryTranslationText ? (
      <p
        key="primary"
        style={{
          fontFamily: getLanguageFontFamily(config.primaryTranslationLang),
          fontSize: `${primaryFontSize}px`,
          color: config.primaryTextColor,
          fontWeight: 500,
          lineHeight: 1.6,
          direction: isPrimaryRtl ? 'rtl' : 'ltr',
          textAlign: textAlignment,
          margin: 0,
          width: subtitleTextEffect === 'glass-pill' ? 'fit-content' : '100%',
          maxWidth: '100%',
          textRendering: 'geometricPrecision',
          WebkitFontSmoothing: 'antialiased',
          MozOsxFontSmoothing: 'grayscale',
          ...getSubtitleEffectStyle(isPrimaryRtl),
        }}
      >
        {primaryTranslationText}
      </p>
    ) : null;

  const secondarySubtitle =
    config.showSecondaryTranslation && secondaryTranslationText ? (
      <p
        key="secondary"
        style={{
          fontFamily: "'Inter', sans-serif",
          fontSize: `${secondaryFontSize}px`,
          color: config.secondaryTextColor,
          lineHeight: 1.5,
          direction: isSecondaryRtl ? 'rtl' : 'ltr',
          textAlign: textAlignment,
          margin: 0,
          width: subtitleTextEffect === 'glass-pill' ? 'fit-content' : '100%',
          maxWidth: '100%',
          textRendering: 'geometricPrecision',
          WebkitFontSmoothing: 'antialiased',
          MozOsxFontSmoothing: 'grayscale',
          ...getSubtitleEffectStyle(isSecondaryRtl),
        }}
      >
        {secondaryTranslationText}
      </p>
    ) : null;

  const hasTranslations = Boolean(primarySubtitle || secondarySubtitle);

  const translationsBlock = hasTranslations ? (
    <div
      key="translations"
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: flexAlignItems,
        gap: '10px',
        maxWidth: `${maxContentPx}px`,
        width: '100%',
        textAlign: textAlignment,
        padding: showContainer ? '18px 36px' : '4px 16px',
        borderRadius: showContainer ? '20px' : '0px',
        background: showContainer
          ? 'linear-gradient(180deg, rgba(18, 24, 38, 0.62) 0%, rgba(6, 9, 17, 0.74) 100%)'
          : 'transparent',
        backdropFilter: showContainer ? 'blur(20px) saturate(1.32)' : 'none',
        WebkitBackdropFilter: showContainer ? 'blur(20px) saturate(1.32)' : 'none',
        border: showContainer ? '1px solid rgba(255, 255, 255, 0.14)' : 'none',
        borderTopColor: showContainer ? 'rgba(255, 255, 255, 0.26)' : 'none',
        boxShadow: showContainer
          ? 'inset 0 1px 0 rgba(255, 255, 255, 0.12), 0 12px 30px -6px rgba(0, 0, 0, 0.56)'
          : 'none',
        flexShrink: 0,
        boxSizing: 'border-box',
        opacity: finalSubOpacity,
        transform: finalSubTransform,
        transformOrigin: 'center center',
        willChange: 'transform, opacity',
        backfaceVisibility: 'hidden',
        WebkitBackfaceVisibility: 'hidden',
        filter: subFilter,
        WebkitFilter: subFilter,
        maskImage:
          activeChunk.chunkIndex === 0
            ? subMask
            : buildRtlExitMask(outValues.rtlOutMaskP),
        WebkitMaskImage:
          activeChunk.chunkIndex === 0
            ? subMask
            : buildRtlExitMask(outValues.rtlOutMaskP),
      }}
    >
      {englishFirst ? (
        <>
          {secondarySubtitle}
          {primarySubtitle}
        </>
      ) : (
        <>
          {primarySubtitle}
          {secondarySubtitle}
        </>
      )}
    </div>
  ) : null;

  // Determine whether Arabic is before or after translations
  const arabicIndex = layoutOrder.indexOf('arabic');
  const transIndex = Math.min(
    layoutOrder.indexOf('primary') !== -1 ? layoutOrder.indexOf('primary') : 999,
    layoutOrder.indexOf('secondary') !== -1 ? layoutOrder.indexOf('secondary') : 999
  );
  const arabicFirst = arabicIndex <= transIndex;

  // Vertical Alignment Justification & Padding
  const useShortsSafe = isPortrait && config.shortsSafePadding !== false;
  let contentJustify: 'center' | 'flex-start' | 'flex-end' | 'space-between' = 'center';
  let contentPaddingTop = '110px';
  let contentPaddingBottom = '44px';

  if (verticalAlignment === 'top') {
    contentJustify = 'flex-start';
    contentPaddingTop = useShortsSafe
      ? (config.showSurahHeader !== false ? '210px' : '150px')
      : (config.showSurahHeader !== false ? '130px' : '48px');
    contentPaddingBottom = useShortsSafe ? '260px' : '44px';
  } else if (verticalAlignment === 'bottom') {
    contentJustify = 'flex-end';
    contentPaddingTop = useShortsSafe
      ? (config.showSurahHeader !== false ? '190px' : '130px')
      : '110px';
    contentPaddingBottom = useShortsSafe ? '430px' : '56px';
  } else if (verticalAlignment === 'split') {
    contentJustify = 'space-between';
    contentPaddingTop = useShortsSafe
      ? (config.showSurahHeader !== false ? '200px' : '140px')
      : '110px';
    contentPaddingBottom = useShortsSafe ? '420px' : '44px';
  } else {
    // 'middle'
    contentJustify = 'center';
    contentPaddingTop = useShortsSafe
      ? (config.showSurahHeader !== false ? '190px' : '130px')
      : (config.showSurahHeader !== false ? '110px' : '44px');
    contentPaddingBottom = useShortsSafe ? '300px' : '44px';
  }

  const mushafDivider =
    hasTranslations &&
    (config.mushafFrameStyle === 'hairline-divider' ||
      config.mushafFrameStyle === 'illuminated-arch') ? (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: `${Math.min(540, Math.round(maxContentPx * 0.52))}px`,
          gap: '10px',
          opacity: Number((finalSubOpacity * 0.75).toFixed(4)),
          margin: isSplit ? '4px 0' : plateStyle !== 'none' ? '0' : '-10px 0',
        }}
      >
        <div
          style={{
            flex: 1,
            height: '1px',
            background: 'linear-gradient(to right, rgba(245,196,100,0), rgba(245,196,100,0.65))',
          }}
        />
        <span style={{ color: 'rgba(253, 230, 138, 0.85)', fontSize: '9px', lineHeight: 1 }}>◆</span>
        <div
          style={{
            flex: 1,
            height: '1px',
            background: 'linear-gradient(to left, rgba(245,196,100,0), rgba(245,196,100,0.65))',
          }}
        />
      </div>
    ) : null;

  return (
    <AbsoluteFill
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        padding: '0',
        userSelect: 'none',
        width: '100%',
        height: '100%',
        boxSizing: 'border-box',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* TOP HEADER: Surah Calligraphy Badge & Metadata Pill */}
      {config.showSurahHeader !== false && (
        <div
          style={{
            position: 'absolute',
            top: '44px',
            left: '50%',
            transform: 'translateX(-50%)',
            transformOrigin: 'center center',
            willChange: 'opacity',
            zIndex: 30,
            display: 'flex',
            alignItems: 'center',
            gap: '16px',
            opacity: headerOpacity,
            background: 'linear-gradient(180deg, rgba(22, 29, 44, 0.68) 0%, rgba(8, 12, 22, 0.78) 100%)',
            backdropFilter: 'blur(18px) saturate(1.35)',
            WebkitBackdropFilter: 'blur(18px) saturate(1.35)',
            border: '1px solid rgba(255, 255, 255, 0.18)',
            borderTopColor: 'rgba(255, 255, 255, 0.30)',
            borderRadius: '9999px',
            padding: '10px 32px',
            boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.15), 0 20px 28px -6px rgba(0, 0, 0, 0.55)',
            flexShrink: 0,
          }}
        >
          <span
            className="surah-calligraphy-title"
            style={{
              fontFamily: "'surah-name-v1', sans-serif",
              fontSize: '38px',
              lineHeight: 1,
              color: '#FCD34D',
              letterSpacing: '0px',
              display: 'inline-block',
              textRendering: 'geometricPrecision',
              WebkitFontSmoothing: 'antialiased',
              MozOsxFontSmoothing: 'grayscale',
            }}
          >
            {surahLigatureCode}
          </span>
          <div
            style={{
              height: '20px',
              width: '1px',
              backgroundColor: 'rgba(255, 255, 255, 0.3)',
            }}
          />
          <span
            style={{
              fontFamily: localizedHeader.fontFamily,
              color: 'rgba(255, 255, 255, 0.95)',
              fontSize: '16px',
              fontWeight: 500,
              letterSpacing: '0.02em',
              lineHeight: 1.2,
              textRendering: 'geometricPrecision',
              WebkitFontSmoothing: 'antialiased',
              MozOsxFontSmoothing: 'grayscale',
            }}
          >
            {localizedHeader.fullTitle}
          </span>
          {(() => {
            if (isPortrait) return null;
            const p = getIslamicPracticeById(config.islamicPracticeId);
            if (!p || p.surah !== config.surahNumber) return null;
            const pLang =
              config.headerLanguage === 'bn'
                ? 'bn'
                : config.headerLanguage === 'ar'
                ? 'ar'
                : 'en';
            return (
              <>
                <div
                  style={{
                    height: '20px',
                    width: '1px',
                    backgroundColor: 'rgba(251, 191, 36, 0.35)',
                  }}
                />
                <span
                  style={{
                    fontFamily:
                      pLang === 'bn'
                        ? "'Hind Siliguri', 'Noto Sans Bengali', sans-serif"
                        : pLang === 'ar'
                        ? "'Amiri', sans-serif"
                        : 'Inter, sans-serif',
                    color: '#FDE68A',
                    fontSize: '13px',
                    fontWeight: 700,
                    letterSpacing: pLang === 'en' ? '0.05em' : '0em',
                    textTransform: pLang === 'en' ? 'uppercase' : 'none',
                    whiteSpace: 'nowrap',
                  }}
                >
                  ✦ {p.occasionLabel[pLang]}
                </span>
              </>
            );
          })()}
        </div>
      )}

      {/* Main Scripture & Subtitle Layers in chosen layout order & vertical alignment */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: contentJustify,
          width: '100%',
          height: '100%',
          gap: isSplit ? '0px' : '28px',
          paddingTop: contentPaddingTop,
          paddingBottom: contentPaddingBottom,
          paddingLeft: widthPercent > 88 ? '16px' : '48px',
          paddingRight: widthPercent > 88 ? '16px' : '48px',
          boxSizing: 'border-box',
          transform: `translateY(${Math.round(verticalOffset)}px)`,
        }}
      >
        {arabicFirst ? (
          <>
            {arabicBlock}
            {mushafDivider}
            {translationsBlock}
          </>
        ) : (
          <>
            {translationsBlock}
            {mushafDivider}
            {arabicBlock}
          </>
        )}
      </div>
    </AbsoluteFill>
  );
};
