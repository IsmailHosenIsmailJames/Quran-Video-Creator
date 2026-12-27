import { StudioTabId } from '../../store/studio-store';

export interface SearchIndexEntry {
  tab: StudioTabId;
  tabLabel: string;
  sectionId: string;
  title: string;
  keywords: string;
  requiresPro?: boolean;
}

export const SETTINGS_SEARCH_INDEX: SearchIndexEntry[] = [
  // Scripture
  {
    tab: 'scripture',
    tabLabel: 'Scripture',
    sectionId: 'scripture-practices',
    title: 'Islamic Practice & Occasion Mode',
    keywords: 'friday kahf jumuah sleep mulk morning yasin evening waqiah rahman ayat al kursi ruqyah baqarah fatihah ramadan laylatul qadr sunnah hadith occasion practice',
  },
  {
    tab: 'scripture',
    tabLabel: 'Scripture',
    sectionId: 'scripture-selection',
    title: 'Surah, Ayah Range & Quran Script',
    keywords: 'surah chapter ayah verse range bismillah hafs indopak imlaei script sqlite salat',
  },
  {
    tab: 'scripture',
    tabLabel: 'Scripture',
    sectionId: 'scripture-bismillah-opening',
    title: "Ta'awwudh & Bismillah Opening Animation",
    keywords: 'bismillah taawwudh auzu billah istiadha basmala custom audio qari opening animation calligraphy thuluth tughra diwani mihrab arch',
  },
  {
    tab: 'scripture',
    tabLabel: 'Scripture',
    sectionId: 'scripture-audio-summary',
    title: 'Active Recitation & Sync Summary',
    keywords: 'reciter qari audio voice active sync timing',
  },
  // Typography
  {
    tab: 'typography',
    tabLabel: 'Typography',
    sectionId: 'arabic-font-family',
    title: 'Arabic Font, Scale & Karaoke Colors',
    keywords: 'arabic font family quran size line spacing karaoke active color glow neon tint dim underline gold leaf spotlight pill warm halo double shimmer gilded luster embossed relief sacred bloom warm mist soft aura frosted glass gold ribbon royal cartouche scale shadow scrim medallion ayah marker waqf preset mobile auto fit',
  },
  {
    tab: 'typography',
    tabLabel: 'Typography',
    sectionId: 'arabic-styling-animations',
    title: 'Screen Position, Width & Surah Badge',
    keywords: 'alignment horizontal vertical top middle bottom split nudge offset width compact wide surah badge header language',
  },
  {
    tab: 'typography',
    tabLabel: 'Typography',
    sectionId: 'arabic-motion',
    title: 'Verse Motion & Transitions',
    keywords: 'entrance exit animation float blur fade scale word cascade soft expand split curtain drift rtl ink dissolve duration stagger subtitles',
  },
  {
    tab: 'typography',
    tabLabel: 'Typography',
    sectionId: 'arabic-chunking',
    title: 'Smart Ayah Chunking (Waqf Phrases)',
    keywords: 'waqf chunking paginate split phrases max words chunk transition',
    requiresPro: true,
  },
  {
    tab: 'typography',
    tabLabel: 'Typography',
    sectionId: 'translations-config',
    title: 'Primary & Secondary Translations',
    keywords: 'translation subtitle bengali english urdu language translator font size color stacking order',
  },
  {
    tab: 'typography',
    tabLabel: 'Typography',
    sectionId: 'subtitle-box-styling',
    title: 'Subtitle Background Container Box',
    keywords: 'subtitle box container backdrop blur card legibility shadow silk reveal glass pill translation effect',
  },
  {
    tab: 'typography',
    tabLabel: 'Typography',
    sectionId: 'ayah-typography-overrides',
    title: 'Individual Ayah Fine-Tuning',
    keywords: 'per verse ayah override custom font size offset width animation',
    requiresPro: true,
  },
  // Visuals
  {
    tab: 'visuals',
    tabLabel: 'Visuals',
    sectionId: 'visuals-background-clips',
    title: 'Canvas Ratio & Background Media',
    keywords: 'aspect ratio 16:9 9:16 1:1 shorts reels youtube background video image preset clips reset timeline',
  },
  {
    tab: 'visuals',
    tabLabel: 'Visuals',
    sectionId: 'visuals-recitation-video',
    title: 'Recitation Video Footage',
    keywords: 'recitation video mp4 footage background audio track salat interstitial cards',
  },
  {
    tab: 'visuals',
    tabLabel: 'Visuals',
    sectionId: 'visuals-transitions',
    title: 'Transitions & Cinematic Grading',
    keywords: 'transition zoom crossfade blur dip black slide cut dark overlay vignette ken burns grading',
  },
  {
    tab: 'visuals',
    tabLabel: 'Visuals',
    sectionId: 'visuals-single-photo-effects',
    title: 'Single-Photo Effects & Atmosphere',
    keywords: 'single photo image motion breathing orbital pan drift zoom ken burns intensity ambient golden dust light rays aurora petals twilight stars rain bokeh lantern glow breathing light pulse progress bar ayah dots',
  },
  // Audio
  {
    tab: 'audio',
    tabLabel: 'Audio',
    sectionId: 'audio-source',
    title: 'Recitation Voice & Audio Source',
    keywords: 'reciter qari cdn custom audio mp3 wav speed 0.75 1.25 recitation video audio audition custom reciter name local qari',
  },
  {
    tab: 'audio',
    tabLabel: 'Audio',
    sectionId: 'audio-reciter-identity',
    title: 'Custom Reciter Name & Profile',
    keywords: 'custom reciter name local qari imam style portrait photo bengali arabic credit saved reciter profile',
  },
  {
    tab: 'audio',
    tabLabel: 'Audio',
    sectionId: 'audio-preamble',
    title: "Ta'awwudh & Bismillah Opening Audio",
    keywords: 'bismillah taawwudh auzu billah custom audio qari opening length',
  },
  {
    tab: 'audio',
    tabLabel: 'Audio',
    sectionId: 'audio-ai-alignment',
    title: 'AI Word Timestamps & Salat Mode',
    keywords: 'whisper tarteel json timestamp forced alignment salat jamaah prayer segments interstitial cards',
  },
  {
    tab: 'audio',
    tabLabel: 'Audio',
    sectionId: 'audio-waveform',
    title: 'Audio-Reactive Waveform',
    keywords: 'waveform visualizer smooth wave mirrored bars circular halo matrix glow color opacity height width amplitude density',
  },
  // Branding
  {
    tab: 'branding',
    tabLabel: 'Branding',
    sectionId: 'branding-intro',
    title: 'Starting Intro Clip',
    keywords: 'intro bumper opening video mp4 mute preset title subtitle logo accent duration shorts skip',
  },
  {
    tab: 'branding',
    tabLabel: 'Branding',
    sectionId: 'branding-title-card',
    title: 'Surah Title & Reciter Info Card',
    keywords: 'title card screen surah calligraphy reciter style verse range translation width scale duration shorts',
  },
  {
    tab: 'branding',
    tabLabel: 'Branding',
    sectionId: 'branding-watermark',
    title: 'Channel Attribution & Watermark',
    keywords: 'watermark logo channel handle youtube badge position scale branding',
  },
  {
    tab: 'branding',
    tabLabel: 'Branding',
    sectionId: 'branding-outro',
    title: 'Ending Outro Clip',
    keywords: 'outro ending bumper sadaqallah dua subscribe mute custom mp4 duration shorts skip',
  },
];

export function matchesSearchQuery(
  query: string,
  ...fields: Array<string | undefined>
): boolean {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return true;
  const terms = q.split(/\s+/).filter(Boolean);
  const haystack = fields.filter(Boolean).join(' ').toLowerCase();
  return terms.every((term) => haystack.includes(term));
}
