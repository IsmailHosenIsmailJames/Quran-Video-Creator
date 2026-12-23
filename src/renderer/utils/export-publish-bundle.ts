import {
  ThumbnailConfig,
  ThumbnailExportResolution,
  ThumbnailVariantSlot,
} from '../../shared/thumbnail-types';
import { VideoTemplateConfig, ReciterInfo, AyahSequenceData } from '../../shared/types';
import { renderSmartUnder2MbJpeg } from '../components/thumbnail/thumbnail-canvas-engine';
export { renderSmartUnder2MbJpeg };
import {
  YouTubeDescriptionOptions,
  ChannelSeoProfile,
  calculateYouTubeTimestamps,
  generateYouTubeDescription,
  generateYouTubeTags,
  generateYouTubeHashtags,
  generatePinnedComment,
  generateLocalizedSeoPack,
  formatFullYouTubeKitText,
  resolveVideoFormat,
} from '../../shared/youtube-seo-generator';
import { generateSubtitlesFromTimeline } from '../../shared/subtitle-exporter';
import { getSurahByNumber } from '../../shared/surahs';

export function resolveEffectiveVariants(
  activeSlot: ThumbnailVariantSlot,
  activeConfig: ThumbnailConfig,
  variants: Partial<Record<ThumbnailVariantSlot, ThumbnailConfig>>
): Array<{ slot: ThumbnailVariantSlot; config: ThumbnailConfig }> {
  const merged: Partial<Record<ThumbnailVariantSlot, ThumbnailConfig>> = {
    ...variants,
    [activeSlot]: activeConfig,
  };
  if (!merged.A) merged.A = activeConfig;
  const slots: ThumbnailVariantSlot[] = ['A', 'B', 'C'];
  return slots.filter((s) => Boolean(merged[s])).map((s) => ({ slot: s, config: merged[s]! }));
}

export interface ExportVariantsBatchParams {
  activeSlot: ThumbnailVariantSlot;
  activeConfig: ThumbnailConfig;
  variants: Partial<Record<ThumbnailVariantSlot, ThumbnailConfig>>;
  videoConfig: VideoTemplateConfig;
  reciterInfo?: ReciterInfo;
  customTimestamp?: any;
  ayahs?: AyahSequenceData[];
  resolution?: ThumbnailExportResolution;
}

export async function exportThumbnailVariantsBatch(
  params: ExportVariantsBatchParams
): Promise<{ folderPath?: string; filesWritten: string[]; variantSizes: Record<string, number>; failedVariants?: string[] } | null> {
  const {
    activeSlot,
    activeConfig,
    variants,
    videoConfig,
    reciterInfo,
    customTimestamp,
    ayahs,
    resolution = '1080p',
  } = params;

  const list = resolveEffectiveVariants(activeSlot, activeConfig, variants);
  const files: Array<{ fileName: string; content: string; encoding: 'dataUrl' }> = [];
  const variantSizes: Record<string, number> = {};
  const failedVariants: string[] = [];

  for (const item of list) {
    try {
      const rendered = await renderSmartUnder2MbJpeg({
        config: item.config,
        videoConfig,
        reciterInfo,
        customTimestamp,
        ayahs,
        exportResolution: resolution,
        isExport: true,
      });
      const fileName = `Thumbnail_Variant_${item.slot}.jpg`;
      files.push({ fileName, content: rendered.dataUrl, encoding: 'dataUrl' });
      variantSizes[item.slot] = rendered.sizeBytes;
    } catch (err: any) {
      console.error(`Failed to render Variant ${item.slot}:`, err);
      failedVariants.push(`${item.slot}: ${err?.message || 'render error'}`);
    }
  }

  if (files.length === 0) {
    throw new Error(`All variants failed to render (${failedVariants.join('; ')})`);
  }

  const surah = getSurahByNumber(videoConfig.surahNumber);
  const safeSurah = (surah?.nameTransliterated || `Surah_${videoConfig.surahNumber}`).replace(/[^a-zA-Z0-9_-]/g, '_');
  const ayahSuffix = `${videoConfig.fromAyah || 1}-${videoConfig.toAyah || 1}`;
  const folderName = `Thumbnails_AB_Surah_${videoConfig.surahNumber}_${safeSurah}_${ayahSuffix}`;

  const api = window.electronAPI;
  if (api?.exportSeoBundle) {
    const res = await api.exportSeoBundle(folderName, files);
    if (!res) return null;
    return {
      folderPath: res.folderPath,
      filesWritten: res.filesWritten,
      variantSizes,
      failedVariants: failedVariants.length ? failedVariants : undefined,
    };
  }

  // Browser fallback
  for (const f of files) {
    const a = document.createElement('a');
    a.href = f.content;
    a.download = f.fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }
  return {
    filesWritten: files.map((f) => f.fileName),
    variantSizes,
    failedVariants: failedVariants.length ? failedVariants : undefined,
  };
}

export interface ExportPublishBundleParams extends ExportVariantsBatchParams {
  seoTitle: string;
  seoAltTitles: string[];
  seoCustomDescription: string | null;
  seoCustomTags: string[] | null;
  seoChapterLabelOverrides: Record<number, string>;
  seoOptions: YouTubeDescriptionOptions;
  channelSeoProfile: ChannelSeoProfile;
}

export async function exportUnifiedPublishBundle(
  params: ExportPublishBundleParams
): Promise<{ folderPath?: string; filesWritten: string[]; variantCount: number } | null> {
  const {
    activeSlot,
    activeConfig,
    variants,
    videoConfig,
    reciterInfo,
    customTimestamp,
    ayahs = [],
    resolution = '1080p',
    seoTitle,
    seoAltTitles,
    seoCustomDescription,
    seoCustomTags,
    seoChapterLabelOverrides,
    seoOptions,
    channelSeoProfile,
  } = params;

  const effectiveOptions: YouTubeDescriptionOptions = {
    ...seoOptions,
    channelProfile: channelSeoProfile,
    chapterLabelOverrides: seoChapterLabelOverrides,
  };

  const files: Array<{ fileName: string; content: string; encoding?: 'utf8' | 'dataUrl' }> = [];

  // 1. Thumbnails A / B / C (< 2 MB JPEGs) with per-variant error isolation
  const variantList = resolveEffectiveVariants(activeSlot, activeConfig, variants);
  let exportedThumbCount = 0;
  for (const v of variantList) {
    try {
      const rendered = await renderSmartUnder2MbJpeg({
        config: v.config,
        videoConfig,
        reciterInfo,
        customTimestamp,
        ayahs,
        exportResolution: resolution,
        isExport: true,
      });
      files.push({
        fileName: `Thumbnail_Variant_${v.slot}.jpg`,
        content: rendered.dataUrl,
        encoding: 'dataUrl',
      });
      exportedThumbCount++;
    } catch (err: any) {
      console.error(`Publish bundle failed to render Thumbnail Variant ${v.slot}:`, err);
    }
  }

  // 2. SEO Kit (.txt + .json)
  const description =
    seoCustomDescription !== null
      ? seoCustomDescription
      : generateYouTubeDescription(videoConfig, ayahs, reciterInfo, effectiveOptions, customTimestamp);
  const tags =
    seoCustomTags !== null
      ? seoCustomTags
      : generateYouTubeTags(videoConfig, reciterInfo, effectiveOptions, customTimestamp);
  const hashtags = generateYouTubeHashtags(videoConfig, reciterInfo, effectiveOptions, customTimestamp);
  const pinnedComment = generatePinnedComment(videoConfig, ayahs, reciterInfo, effectiveOptions, customTimestamp);
  const chapters = calculateYouTubeTimestamps(videoConfig, ayahs, effectiveOptions, customTimestamp);
  const localized = generateLocalizedSeoPack(videoConfig, ayahs, reciterInfo, effectiveOptions, customTimestamp);

  const kitText = formatFullYouTubeKitText(
    videoConfig,
    ayahs,
    reciterInfo,
    seoTitle,
    effectiveOptions,
    customTimestamp,
    {
      customDescription: seoCustomDescription,
      customTags: seoCustomTags,
      altTitles: seoAltTitles,
      pinnedComment,
      includeLocalizedPack: true,
    }
  );

  files.push({ fileName: 'YouTube_SEO_Kit.txt', content: kitText, encoding: 'utf8' });
  files.push({
    fileName: 'YouTube_Metadata.json',
    content: JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        surahNumber: videoConfig.surahNumber,
        fromAyah: videoConfig.fromAyah,
        toAyah: videoConfig.toAyah,
        format: resolveVideoFormat(videoConfig, ayahs, seoOptions.videoFormatMode),
        language: seoOptions.language,
        selectedTitle: seoTitle,
        abTitles: seoAltTitles,
        description,
        tags,
        hashtags,
        pinnedComment,
        chapters,
        localized,
      },
      null,
      2
    ),
    encoding: 'utf8',
  });

  // 3. Closed Captions (.srt)
  const arSrt = generateSubtitlesFromTimeline(videoConfig, ayahs, {
    format: 'srt',
    track: 'arabic',
    includeAyahNumber: true,
    includePreamble: true,
  });
  const primarySrt = generateSubtitlesFromTimeline(videoConfig, ayahs, {
    format: 'srt',
    track: 'primary',
    includeAyahNumber: true,
    includePreamble: true,
  });
  const bilingualSrt = generateSubtitlesFromTimeline(videoConfig, ayahs, {
    format: 'srt',
    track: 'bilingual-arabic-primary',
    includeAyahNumber: true,
    includePreamble: true,
  });
  if (arSrt.cueCount > 0) files.push({ fileName: 'Subtitles_Arabic.srt', content: arSrt.content, encoding: 'utf8' });
  if (primarySrt.cueCount > 0) files.push({ fileName: 'Subtitles_Primary_Translation.srt', content: primarySrt.content, encoding: 'utf8' });
  if (bilingualSrt.cueCount > 0) files.push({ fileName: 'Subtitles_Bilingual.srt', content: bilingualSrt.content, encoding: 'utf8' });

  const surah = getSurahByNumber(videoConfig.surahNumber);
  const safeSurah = (surah?.nameTransliterated || `Surah_${videoConfig.surahNumber}`).replace(/[^a-zA-Z0-9_-]/g, '_');
  const ayahSuffix = `${videoConfig.fromAyah || 1}-${videoConfig.toAyah || 1}`;
  const folderName = `YouTube_Publish_Bundle_Surah_${videoConfig.surahNumber}_${safeSurah}_${ayahSuffix}`;

  const api = window.electronAPI;
  if (api?.exportSeoBundle) {
    const res = await api.exportSeoBundle(folderName, files);
    if (!res) return null;
    return {
      folderPath: res.folderPath,
      filesWritten: res.filesWritten,
      variantCount: exportedThumbCount,
    };
  }

  // Browser fallback: trigger download of Kit + first Thumbnail and revoke Object URL cleanly
  const textBlob = new Blob([kitText], { type: 'text/plain;charset=utf-8' });
  const textUrl = URL.createObjectURL(textBlob);
  const a1 = document.createElement('a');
  a1.href = textUrl;
  a1.download = 'YouTube_SEO_Kit.txt';
  document.body.appendChild(a1);
  a1.click();
  document.body.removeChild(a1);
  setTimeout(() => URL.revokeObjectURL(textUrl), 1500);

  if (files[0]?.encoding === 'dataUrl') {
    const a2 = document.createElement('a');
    a2.href = files[0].content;
    a2.download = files[0].fileName;
    document.body.appendChild(a2);
    a2.click();
    document.body.removeChild(a2);
  }

  return {
    filesWritten: ['YouTube_SEO_Kit.txt', ...(files[0]?.encoding === 'dataUrl' ? [files[0].fileName] : [])],
    variantCount: exportedThumbCount,
  };
}
