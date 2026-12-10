import { ReciterInfo, VideoTemplateConfig } from './types';
import { getReciterNameLocalized } from './surah-localization';
import { getArabicReciterName } from './quran-seo-knowledge';

export const CUSTOM_RECITER_STYLE_SUGGESTIONS = [
  'Murattal',
  'Mujawwad',
  'Taraweeh',
  'Tahajjud',
  "Hafs 'an Asim",
  'Warsh',
  'Imam',
] as const;

/**
 * Returns true when the project uses a custom/local reciter identity instead of
 * only the built-in listed reciter's metadata.
 */
export function isCustomReciterActive(config: Partial<VideoTemplateConfig>): boolean {
  if (config.customReciterEnabled === false) return false;
  if (config.customReciterEnabled === true) return true;
  return Boolean(config.customReciterName?.trim());
}

/**
 * Resolves the effective ReciterInfo for title cards, SEO generation, thumbnails,
 * live preview badges, and export file naming, preferring custom reciter metadata
 * when active while safely falling back to the listed reciter.
 */
export function resolveActiveReciterInfo(
  config: Partial<VideoTemplateConfig>,
  reciters: ReciterInfo[] = []
): ReciterInfo | undefined {
  const idx = config.reciterIndex ?? 0;
  const listed = reciters[idx];

  if (!isCustomReciterActive(config)) {
    return listed;
  }

  const customName = config.customReciterName?.trim() || '';
  const customStyle =
    config.customReciterStyle !== undefined ? config.customReciterStyle.trim() : '';
  const customNameBn = config.customReciterNameBn?.trim() || undefined;
  const customNameAr = config.customReciterNameAr?.trim() || undefined;
  const customImage = config.customReciterImagePath?.trim() || undefined;

  // If custom mode is toggled on without typing a custom name yet, avoid showing a stale listed portrait
  // if a custom portrait was uploaded, and preserve listed name only until user types one.
  const effectiveName = customName || listed?.name || 'Holy Quran Recitation';
  const effectiveStyle = customName
    ? customStyle
    : customStyle || listed?.style || '';

  return {
    id: 'custom-reciter',
    name: effectiveName,
    style: effectiveStyle,
    nameBn: customNameBn,
    nameAr: customNameAr,
    link: listed?.link || '',
    local_img: customImage ? undefined : customName ? undefined : listed?.local_img,
    img: customImage || (customName ? undefined : listed?.img),
    isCustom: true,
  };
}

/**
 * Resolves a localized display name for any listed or custom reciter.
 */
export function getResolvedReciterDisplayName(
  reciterInfo: ReciterInfo | undefined,
  langCode: string = 'en',
  fallback?: string
): string {
  if (!reciterInfo) {
    return getReciterNameLocalized(fallback, langCode);
  }
  if (langCode === 'bn' && reciterInfo.nameBn?.trim()) {
    return reciterInfo.nameBn.trim();
  }
  if (langCode === 'ar' && reciterInfo.nameAr?.trim()) {
    return reciterInfo.nameAr.trim();
  }
  if (langCode === 'ar') {
    return getArabicReciterName(reciterInfo.name);
  }
  if (langCode === 'bn') {
    return getReciterNameLocalized(reciterInfo.name, 'bn');
  }
  return reciterInfo.name?.trim() || fallback || 'Holy Quran Recitation';
}
