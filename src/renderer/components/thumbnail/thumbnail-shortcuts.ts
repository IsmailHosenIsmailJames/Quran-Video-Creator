import {
  CanvasLayerBounds,
  ThumbnailConfig,
  ThumbnailCustomLayer,
} from '../../../shared/thumbnail-types';

export type ThumbnailPrimaryTab = 'design' | 'elements' | 'background' | 'brand';

export type BuiltinThumbnailLayerId =
  | 'title-block'
  | 'calligraphy'
  | 'reciter-portrait'
  | 'badge'
  | 'hook-card'
  | 'ayah-quote'
  | 'channel-logo';

export const BUILTIN_LAYER_IDS: BuiltinThumbnailLayerId[] = [
  'title-block',
  'calligraphy',
  'reciter-portrait',
  'badge',
  'hook-card',
  'ayah-quote',
  'channel-logo',
];

export const BUILTIN_LAYER_LABELS: Record<BuiltinThumbnailLayerId, string> = {
  'title-block': 'Surah Title',
  calligraphy: 'Arabic Calligraphy',
  'reciter-portrait': 'Reciter Portrait',
  badge: 'Status Badge',
  'hook-card': 'Reflection Banner',
  'ayah-quote': 'Ayah Quote',
  'channel-logo': 'Channel Logo',
};

export function isBuiltinLayerId(id: string | null | undefined): id is BuiltinThumbnailLayerId {
  return Boolean(id && BUILTIN_LAYER_IDS.includes(id as BuiltinThumbnailLayerId));
}

export function getLayerDisplayLabel(
  id: string | null | undefined,
  customLayers?: ThumbnailCustomLayer[]
): string {
  if (!id) return 'Canvas';
  if (isBuiltinLayerId(id)) return BUILTIN_LAYER_LABELS[id];
  const custom = (customLayers || []).find((l) => l.id === id);
  if (custom) return custom.name || (custom.kind === 'text' ? 'Text Layer' : custom.kind === 'image' ? 'Image Layer' : 'Calligraphy SVG');
  return id;
}

export function isThumbnailLayerHidden(config: ThumbnailConfig, id: string): boolean {
  if (id.startsWith('layer_')) {
    const custom = (config.customLayers || []).find((l) => l.id === id);
    return custom ? custom.visible === false : true;
  }
  const transformHidden = Boolean(config.layerTransforms?.[id]?.hidden);
  if (transformHidden) return true;
  switch (id) {
    case 'calligraphy':
      return config.showSurahCalligraphy === false;
    case 'reciter-portrait':
      return config.showReciterPortrait === false;
    case 'hook-card':
      return config.showHookTitle === false;
    case 'ayah-quote':
      return !config.showAyahQuote;
    case 'channel-logo':
      return !config.showChannelLogo;
    case 'badge':
      return config.activeBadge === 'none' && !config.badgeCustomText?.trim();
    default:
      return false;
  }
}

export function isThumbnailLayerLocked(config: ThumbnailConfig, id: string): boolean {
  if (id.startsWith('layer_')) {
    const custom = (config.customLayers || []).find((l) => l.id === id);
    return Boolean(custom?.locked);
  }
  return Boolean(config.layerTransforms?.[id]?.locked);
}

export function getNextLayerCycleId(
  bounds: CanvasLayerBounds[],
  currentId: string | null,
  direction: 1 | -1
): string | null {
  if (!bounds || bounds.length === 0) return null;
  if (!currentId) {
    return direction === 1 ? bounds[0].id : bounds[bounds.length - 1].id;
  }
  const idx = bounds.findIndex((b) => b.id === currentId);
  if (idx === -1) return bounds[0].id;
  const nextIdx = (idx + direction + bounds.length) % bounds.length;
  return bounds[nextIdx].id;
}

export interface ShortcutGroup {
  title: string;
  items: Array<{ keys: string[]; label: string }>;
}

export const THUMBNAIL_SHORTCUT_GROUPS: ShortcutGroup[] = [
  {
    title: 'Selection & Navigation',
    items: [
      { keys: ['Click'], label: 'Select layer & open its inspector' },
      { keys: ['Tab'], label: 'Select next layer' },
      { keys: ['Shift', 'Tab'], label: 'Select previous layer' },
      { keys: ['Double-Click'], label: 'Quick-edit text content' },
      { keys: ['Esc'], label: 'Deselect & exit text edit' },
    ],
  },
  {
    title: 'Delete, Hide & Lock',
    items: [
      { keys: ['Del / ⌫'], label: 'Delete custom layer / Hide built-in' },
      { keys: ['Ctrl', 'H'], label: 'Hide / Show selected layer' },
      { keys: ['Ctrl', 'L'], label: 'Lock / Unlock selected layer' },
    ],
  },
  {
    title: 'Move, Scale & Reset',
    items: [
      { keys: ['← ↑ → ↓'], label: 'Nudge 2px' },
      { keys: ['Shift', 'Arrows'], label: 'Fast nudge 12px' },
      { keys: ['Ctrl', 'Arrows'], label: 'Precision nudge 1px' },
      { keys: ['Alt', '↑ / ↓'], label: 'Scale ±5%' },
      { keys: ['+ / −'], label: 'Scale ±5%' },
      { keys: ['Ctrl', '0'], label: 'Reset position & scale' },
      { keys: ['Shift', 'Drag'], label: 'Axis-locked drag' },
      { keys: ['Alt', 'Drag'], label: 'Duplicate while dragging' },
    ],
  },
  {
    title: 'Duplicate, Clipboard & Order',
    items: [
      { keys: ['Ctrl', 'D'], label: 'Duplicate layer' },
      { keys: ['Ctrl', 'C'], label: 'Copy layer (or text style)' },
      { keys: ['Ctrl', 'V'], label: 'Paste layer (or apply style)' },
      { keys: ['Ctrl', 'Alt', 'C / V'], label: 'Copy / Paste text PBR style' },
      { keys: ['Ctrl', '] / ['], label: 'Bring forward / Send backward' },
      { keys: ['Ctrl', 'Shift', '] / ['], label: 'Bring to front / Send to back' },
    ],
  },
  {
    title: 'History & Guides',
    items: [
      { keys: ['Ctrl', 'Z'], label: 'Undo' },
      { keys: ['Ctrl', 'Shift', 'Z'], label: 'Redo' },
      { keys: ['G'], label: 'Toggle Rule of Thirds Grid' },
      { keys: ['S'], label: 'Toggle YouTube Safe Zone' },
      { keys: ['M'], label: 'Toggle 160px Mobile Preview' },
      { keys: ['?'], label: 'Show / Hide Shortcuts' },
    ],
  },
];
