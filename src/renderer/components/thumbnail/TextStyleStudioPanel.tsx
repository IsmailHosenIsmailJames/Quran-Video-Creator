import React, { useState } from 'react';
import {
  TEXT_STYLE_PRESETS,
  TEXT_GRADIENT_PRESETS,
  TextStyleConfig,
  TextStyleCategory,
  TextMetallicKind,
  TextBevelProfile,
  TextSurfaceTexture,
  TextMaterialShader,
  TextInlayKind,
  cloneTextStyleConfig,
} from '../../../shared/thumbnail-types';
import { Sparkles, Sliders, Palette, Layers, Plus, Trash2 } from 'lucide-react';

interface TextStyleStudioPanelProps {
  value: TextStyleConfig;
  onChange: (next: TextStyleConfig) => void;
  compact?: boolean;
  sampleText?: string;
}

const METALLIC_KIND_OPTIONS: Array<{ id: TextMetallicKind; label: string; swatch: string }> = [
  { id: 'liquid-gold', label: '24K Gold', swatch: '#F59E0B' },
  { id: 'specular-gold', label: 'Royal Gold', swatch: '#FBBF24' },
  { id: 'mirror-chrome', label: 'Chrome', swatch: '#E2E8F0' },
  { id: 'rose-gold', label: 'Rose Gold', swatch: '#FB7185' },
  { id: 'burnished-copper', label: 'Bronze', swatch: '#EA580C' },
  { id: 'emerald-foil', label: 'Emerald', swatch: '#10B981' },
  { id: 'sapphire-foil', label: 'Sapphire', swatch: '#38BDF8' },
  { id: 'gunmetal-steel', label: 'Gunmetal', swatch: '#94A3B8' },
];

const BEVEL_PROFILES: Array<{ id: TextBevelProfile; label: string }> = [
  { id: 'chisel-hard', label: 'Chisel' },
  { id: 'smooth-round', label: 'Round' },
  { id: 'framed-bevel', label: 'Framed' },
  { id: 'pillow-soft', label: 'Pillow' },
  { id: 'engraved-recess', label: 'Engraved' },
  { id: 'none', label: 'Flat' },
];

const SURFACE_TEXTURES: Array<{ id: TextSurfaceTexture; label: string }> = [
  { id: 'smooth', label: 'Smooth' },
  { id: 'brushed-horizontal', label: 'Brushed' },
  { id: 'hammered-foil', label: 'Hammered' },
  { id: 'marble-vein', label: 'Marble' },
  { id: 'crystal-facet', label: 'Crystal' },
];

const INLAY_OPTIONS: Array<{ id: TextInlayKind; label: string; swatch: string }> = [
  { id: 'obsidian', label: 'Obsidian', swatch: '#09090B' },
  { id: 'carrara-marble', label: 'Carrara Marble', swatch: '#F1F5F9' },
  { id: 'brushed-silver', label: 'Brushed Silver', swatch: '#CBD5E1' },
];

type ShaderTabId = 'pbr-metal' | 'pbr-crystal' | 'framed-inlay' | 'gradient' | 'solid';

export const TextStyleStudioPanel: React.FC<TextStyleStudioPanelProps> = ({
  value,
  onChange,
  compact = false,
  sampleText = 'সূরা',
}) => {
  const [modeTab, setModeTab] = useState<'presets' | 'customize'>('presets');
  const [category, setCategory] = useState<'all' | TextStyleCategory>('all');

  const patchStyle = (patch: Partial<TextStyleConfig>, markCustom = true) => {
    const base = cloneTextStyleConfig(value);
    onChange({
      ...base,
      ...patch,
      presetId: markCustom ? 'custom-style' : patch.presetId ?? base.presetId,
    });
  };

  const filteredPresets =
    category === 'all'
      ? TEXT_STYLE_PRESETS
      : TEXT_STYLE_PRESETS.filter((p) => p.category === category);

  const activeGradient = value.gradient || TEXT_GRADIENT_PRESETS[0].gradient;

  const activeShaderTab: ShaderTabId =
    value.fillMode === 'solid'
      ? 'solid'
      : value.materialShader === 'pbr-crystal'
      ? 'pbr-crystal'
      : value.materialShader === 'framed-inlay'
      ? 'framed-inlay'
      : value.fillMode === 'gradient' || value.materialShader === 'classic-gradient'
      ? 'gradient'
      : 'pbr-metal';

  const selectShaderTab = (tab: ShaderTabId) => {
    if (tab === 'solid') {
      patchStyle({
        fillMode: 'solid',
        materialShader: 'classic-gradient',
        solidColor: value.solidColor || '#FFFFFF',
      });
    } else if (tab === 'gradient') {
      patchStyle({
        fillMode: 'gradient',
        materialShader: 'classic-gradient',
        gradient: activeGradient,
        bevelProfile: value.bevelProfile === 'framed-bevel' ? 'pillow-soft' : value.bevelProfile || 'pillow-soft',
      });
    } else if (tab === 'pbr-crystal') {
      patchStyle({
        fillMode: 'metallic',
        materialShader: 'pbr-crystal',
        bevelProfile: 'chisel-hard',
        surfaceTexture: 'crystal-facet',
        metallicKind:
          value.metallicKind === 'emerald-foil' ||
          value.metallicKind === 'sapphire-foil' ||
          value.metallicKind === 'rose-gold'
            ? value.metallicKind
            : 'emerald-foil',
        bevelDepth: value.bevelDepth ?? 0.9,
        reflectionIntensity: Math.max(0.8, value.reflectionIntensity ?? 0.92),
        studioContrast: Math.max(1.3, value.studioContrast ?? 1.45),
      });
    } else if (tab === 'framed-inlay') {
      patchStyle({
        fillMode: 'metallic',
        materialShader: 'framed-inlay',
        inlayKind: value.inlayKind || 'obsidian',
        bevelProfile: 'framed-bevel',
        bevelWidth: Math.max(0.1, value.bevelWidth ?? 0.105),
        bevelDepth: value.bevelDepth ?? 0.92,
        metallicKind: value.metallicKind || 'specular-gold',
        reflectionIntensity: Math.max(0.85, value.reflectionIntensity ?? 0.92),
      });
    } else {
      patchStyle({
        fillMode: 'metallic',
        materialShader: 'pbr-metal',
        bevelProfile: value.bevelProfile === 'framed-bevel' ? 'chisel-hard' : value.bevelProfile || 'chisel-hard',
        metallicKind: value.metallicKind || 'liquid-gold',
        bevelDepth: value.bevelDepth ?? 0.85,
        reflectionIntensity: Math.max(0.75, value.reflectionIntensity ?? 0.9),
      });
    }
  };

  return (
    <div className="space-y-2.5">
      {/* Top Mode Switcher: Style Gallery vs Customizer */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold text-gray-200 flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-amber-400" />
          <span>3D PBR Material, Gradient & Style</span>
        </span>
        <div className="inline-flex rounded-lg bg-gray-900 border border-gray-800 p-0.5 text-[10px]">
          <button
            type="button"
            onClick={() => setModeTab('presets')}
            className={`px-2 py-1 rounded-md font-semibold transition flex items-center gap-1 ${
              modeTab === 'presets'
                ? 'bg-amber-500 text-black'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <Palette className="w-3 h-3" />
            <span>Styles</span>
          </button>
          <button
            type="button"
            onClick={() => setModeTab('customize')}
            className={`px-2 py-1 rounded-md font-semibold transition flex items-center gap-1 ${
              modeTab === 'customize'
                ? 'bg-amber-500 text-black'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <Sliders className="w-3 h-3" />
            <span>Customize</span>
          </button>
        </div>
      </div>

      {modeTab === 'presets' && (
        <div className="space-y-2">
          {/* Category Chips */}
          <div className="flex flex-wrap gap-1">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'metallic', label: '3D Metal & Gem' },
                { id: 'decorative', label: 'Framed & 3D' },
                { id: 'gradient', label: 'Gradients' },
                { id: 'editorial', label: 'Editorial' },
              ] as const
            ).map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border transition ${
                  category === cat.id
                    ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                    : 'bg-gray-900 border-gray-800 text-gray-400 hover:text-white'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {/* Visual Style Cards Grid */}
          <div
            className={`grid ${
              compact ? 'grid-cols-2 max-h-56' : 'grid-cols-3 max-h-68'
            } gap-1.5 overflow-y-auto pr-0.5`}
          >
            {filteredPresets.map((preset) => {
              const isSelected = value.presetId === preset.id;
              const isHollow = Boolean(preset.style.hollowFill);
              const isInlay = preset.style.materialShader === 'framed-inlay';
              const has3D = (preset.style.extrudeDepth || 0) >= 4;
              const hasGlow = preset.style.glowEnabled && (preset.style.glowBlur || 0) > 8;
              return (
                <button
                  key={preset.id}
                  type="button"
                  title={preset.description}
                  onClick={() => onChange(cloneTextStyleConfig(preset.style))}
                  className={`group rounded-lg border p-1.5 text-center transition flex flex-col items-center justify-between gap-1 ${
                    isSelected
                      ? 'bg-amber-500/15 border-amber-500 ring-1 ring-amber-500/40'
                      : 'bg-gray-900/90 border-gray-800 hover:border-gray-600'
                  }`}
                >
                  <div className="w-full h-8 rounded bg-gray-950/95 flex items-center justify-center overflow-hidden relative">
                    <span
                      className="text-sm font-extrabold tracking-wide select-none px-1"
                      style={
                        isHollow
                          ? {
                              color: 'transparent',
                              WebkitTextStroke: `1.2px ${preset.style.strokeColor}`,
                              filter: hasGlow
                                ? `drop-shadow(0 0 6px ${preset.style.glowColor})`
                                : undefined,
                            }
                          : isInlay
                          ? {
                              color:
                                preset.style.inlayKind === 'obsidian'
                                  ? '#18181B'
                                  : preset.style.inlayKind === 'carrara-marble'
                                  ? '#F8FAFC'
                                  : '#CBD5E1',
                              WebkitTextStroke: '1px #F59E0B',
                              filter: `drop-shadow(1px 2px 0px ${preset.style.extrudeColor})`,
                            }
                          : {
                              backgroundImage: preset.swatchCss,
                              WebkitBackgroundClip: 'text',
                              backgroundClip: 'text',
                              WebkitTextFillColor: 'transparent',
                              filter: [
                                has3D ? `drop-shadow(1.5px 2.5px 0px ${preset.style.extrudeColor})` : '',
                                hasGlow ? `drop-shadow(0 0 5px ${preset.style.glowColor})` : '',
                              ]
                                .filter(Boolean)
                                .join(' ') || undefined,
                            }
                      }
                    >
                      {sampleText}
                    </span>
                  </div>
                  <span className="text-[9.5px] leading-tight font-medium text-gray-300 group-hover:text-white line-clamp-1">
                    {preset.name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {modeTab === 'customize' && (
        <div className="space-y-3 pt-1">
          {/* Shader Mode Selector */}
          <div className="grid grid-cols-5 gap-1 bg-gray-900 p-1 rounded-lg border border-gray-800">
            {(
              [
                { id: 'pbr-metal', label: 'Metal' },
                { id: 'pbr-crystal', label: 'Crystal' },
                { id: 'framed-inlay', label: 'Inlay' },
                { id: 'gradient', label: 'Grad' },
                { id: 'solid', label: 'Solid' },
              ] as Array<{ id: ShaderTabId; label: string }>
            ).map((fm) => (
              <button
                key={fm.id}
                type="button"
                onClick={() => selectShaderTab(fm.id)}
                className={`py-1 rounded text-[10px] font-semibold transition ${
                  activeShaderTab === fm.id
                    ? 'bg-amber-500 text-black'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                {fm.label}
              </button>
            ))}
          </div>

          {/* SOLID COLOR CONTROLS */}
          {activeShaderTab === 'solid' && (
            <div className="flex items-center justify-between bg-gray-900/70 border border-gray-800 rounded-lg px-2.5 py-2">
              <span className="text-[11px] text-gray-300">Fill Color</span>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={value.solidColor || '#FFFFFF'}
                  onChange={(e) => patchStyle({ solidColor: e.target.value })}
                  className="w-7 h-6 bg-transparent cursor-pointer rounded"
                />
                <span className="text-[10px] font-mono text-gray-400">
                  {(value.solidColor || '#FFFFFF').toUpperCase()}
                </span>
              </div>
            </div>
          )}

          {/* GRADIENT BUILDER CONTROLS */}
          {activeShaderTab === 'gradient' && (
            <div className="space-y-2.5 bg-gray-900/60 border border-gray-800 rounded-lg p-2.5">
              <div>
                <span className="text-[10px] text-gray-400 block mb-1">Gradient Presets</span>
                <div className="grid grid-cols-5 gap-1.5">
                  {TEXT_GRADIENT_PRESETS.map((gp) => (
                    <button
                      key={gp.id}
                      type="button"
                      title={gp.name}
                      onClick={() =>
                        patchStyle({
                          fillMode: 'gradient',
                          materialShader: 'classic-gradient',
                          gradient: {
                            ...gp.gradient,
                            stops: gp.gradient.stops.map((s) => ({ ...s })),
                          },
                        })
                      }
                      className="h-5 rounded border border-gray-700 hover:border-amber-400 transition"
                      style={{ backgroundImage: gp.swatch }}
                    />
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 items-center">
                <div className="flex rounded-md bg-gray-950 border border-gray-800 p-0.5 text-[10px]">
                  {(['linear', 'radial'] as const).map((gk) => (
                    <button
                      key={gk}
                      type="button"
                      onClick={() =>
                        patchStyle({
                          gradient: { ...activeGradient, kind: gk },
                        })
                      }
                      className={`flex-1 py-0.5 rounded capitalize font-semibold ${
                        activeGradient.kind === gk
                          ? 'bg-amber-500 text-black'
                          : 'text-gray-400 hover:text-white'
                      }`}
                    >
                      {gk}
                    </button>
                  ))}
                </div>
                {activeGradient.kind === 'linear' && (
                  <div className="space-y-0.5">
                    <div className="flex justify-between text-[10px] text-gray-400">
                      <span>Angle</span>
                      <span className="font-mono text-amber-400">{activeGradient.angle}°</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={360}
                      step={5}
                      value={activeGradient.angle}
                      onChange={(e) =>
                        patchStyle({
                          gradient: { ...activeGradient, angle: parseInt(e.target.value, 10) },
                        })
                      }
                      className="w-full accent-amber-500"
                    />
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[10px] text-gray-400">
                  <span>Color Stops ({activeGradient.stops.length})</span>
                  {activeGradient.stops.length < 4 && (
                    <button
                      type="button"
                      onClick={() => {
                        const stops = [...activeGradient.stops];
                        const midOffset =
                          stops.length === 2 ? 0.5 : Math.min(0.9, stops[stops.length - 2].offset + 0.25);
                        stops.splice(stops.length - 1, 0, { offset: midOffset, color: '#F59E0B' });
                        patchStyle({ gradient: { ...activeGradient, stops } });
                      }}
                      className="text-amber-400 hover:text-amber-300 flex items-center gap-0.5 font-semibold"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Add Stop</span>
                    </button>
                  )}
                </div>
                <div className="space-y-1">
                  {activeGradient.stops.map((st, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        type="color"
                        value={st.color}
                        onChange={(e) => {
                          const stops = activeGradient.stops.map((s, i) =>
                            i === idx ? { ...s, color: e.target.value } : s
                          );
                          patchStyle({ gradient: { ...activeGradient, stops } });
                        }}
                        className="w-6 h-5 bg-transparent cursor-pointer shrink-0"
                      />
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={Math.round(st.offset * 100)}
                        onChange={(e) => {
                          const stops = activeGradient.stops.map((s, i) =>
                            i === idx ? { ...s, offset: parseInt(e.target.value, 10) / 100 } : s
                          );
                          patchStyle({ gradient: { ...activeGradient, stops } });
                        }}
                        className="flex-1 accent-amber-500"
                      />
                      <span className="text-[10px] font-mono text-gray-400 w-8 text-right">
                        {Math.round(st.offset * 100)}%
                      </span>
                      {activeGradient.stops.length > 2 && (
                        <button
                          type="button"
                          onClick={() => {
                            const stops = activeGradient.stops.filter((_, i) => i !== idx);
                            patchStyle({ gradient: { ...activeGradient, stops } });
                          }}
                          className="text-gray-500 hover:text-red-400"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* METALLIC / CRYSTAL / INLAY MATERIAL PICKERS */}
          {(activeShaderTab === 'pbr-metal' ||
            activeShaderTab === 'pbr-crystal' ||
            activeShaderTab === 'framed-inlay') && (
            <div className="space-y-2 bg-gray-900/60 border border-gray-800 rounded-lg p-2.5">
              <span className="text-[10px] text-gray-400 block">
                {activeShaderTab === 'framed-inlay'
                  ? 'Frame Metal Finish'
                  : activeShaderTab === 'pbr-crystal'
                  ? 'Gemstone Hue'
                  : 'Metal Alloy'}
              </span>
              <div className="flex flex-wrap gap-1">
                {METALLIC_KIND_OPTIONS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => patchStyle({ metallicKind: m.id })}
                    className={`px-2 py-1 rounded border text-[10px] font-medium flex items-center gap-1 transition ${
                      (value.metallicKind || 'liquid-gold') === m.id
                        ? 'bg-amber-500/20 border-amber-500 text-white'
                        : 'bg-gray-950 border-gray-800 text-gray-400 hover:text-white'
                    }`}
                  >
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: m.swatch }} />
                    <span>{m.label}</span>
                  </button>
                ))}
              </div>

              {activeShaderTab === 'framed-inlay' && (
                <div className="pt-1.5 border-t border-gray-800/80 space-y-1">
                  <span className="text-[10px] text-gray-400 block">Center Inlay Material</span>
                  <div className="grid grid-cols-3 gap-1">
                    {INLAY_OPTIONS.map((inlay) => (
                      <button
                        key={inlay.id}
                        type="button"
                        onClick={() =>
                          patchStyle({
                            inlayKind: inlay.id,
                            surfaceTexture:
                              inlay.id === 'carrara-marble'
                                ? 'marble-vein'
                                : inlay.id === 'brushed-silver'
                                ? 'brushed-horizontal'
                                : 'smooth',
                          })
                        }
                        className={`px-1.5 py-1 rounded border text-[10px] font-medium flex items-center gap-1 justify-center transition ${
                          (value.inlayKind || 'obsidian') === inlay.id
                            ? 'bg-amber-500/20 border-amber-500 text-white'
                            : 'bg-gray-950 border-gray-800 text-gray-400 hover:text-white'
                        }`}
                      >
                        <span
                          className="w-2 h-2 rounded-full border border-gray-600"
                          style={{ backgroundColor: inlay.swatch }}
                        />
                        <span className="truncate">{inlay.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 3D BEVEL PROFILE, TEXTURE & STUDIO REFLECTION */}
          <div className="space-y-2.5 bg-gray-900/60 border border-gray-800 rounded-lg p-2.5">
            <span className="text-[10px] font-semibold text-amber-300 flex items-center gap-1">
              <Layers className="w-3 h-3" />
              <span>3D Bevel, Texture & Studio Lighting</span>
            </span>

            {/* Bevel Profile */}
            <div>
              <span className="text-[10px] text-gray-400 block mb-1">Bevel Profile</span>
              <div className="grid grid-cols-3 gap-1">
                {BEVEL_PROFILES.map((bp) => (
                  <button
                    key={bp.id}
                    type="button"
                    onClick={() =>
                      patchStyle({
                        bevelProfile: bp.id,
                        materialShader:
                          bp.id === 'framed-bevel'
                            ? 'framed-inlay'
                            : (value.materialShader as TextMaterialShader | undefined) === 'framed-inlay'
                            ? 'pbr-metal'
                            : value.materialShader,
                      })
                    }
                    className={`py-1 rounded border text-[10px] font-medium transition ${
                      (value.bevelProfile || 'chisel-hard') === bp.id
                        ? 'bg-amber-500/20 border-amber-500 text-white'
                        : 'bg-gray-950 border-gray-800 text-gray-400 hover:text-white'
                    }`}
                  >
                    {bp.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Surface Texture */}
            <div>
              <span className="text-[10px] text-gray-400 block mb-1">Surface Texture</span>
              <div className="flex flex-wrap gap-1">
                {SURFACE_TEXTURES.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => patchStyle({ surfaceTexture: st.id })}
                    className={`px-2 py-0.5 rounded border text-[10px] font-medium transition ${
                      (value.surfaceTexture || 'smooth') === st.id
                        ? 'bg-amber-500/20 border-amber-500 text-white'
                        : 'bg-gray-950 border-gray-800 text-gray-400 hover:text-white'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-[10px]">
              <div>
                <div className="flex justify-between text-gray-300">
                  <span>3D Bevel Depth</span>
                  <span className="font-mono text-amber-400">
                    {Math.round((value.bevelDepth ?? 0.85) * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={value.bevelDepth ?? 0.85}
                  onChange={(e) => patchStyle({ bevelDepth: parseFloat(e.target.value) })}
                  className="w-full accent-amber-500"
                />
              </div>

              <div>
                <div className="flex justify-between text-gray-300">
                  <span>Studio Reflection</span>
                  <span className="font-mono text-amber-400">
                    {Math.round((value.reflectionIntensity ?? 0.85) * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={value.reflectionIntensity ?? 0.85}
                  onChange={(e) => patchStyle({ reflectionIntensity: parseFloat(e.target.value) })}
                  className="w-full accent-amber-500"
                />
              </div>

              <div>
                <div className="flex justify-between text-gray-300">
                  <span>Studio Contrast</span>
                  <span className="font-mono text-amber-400">
                    {(value.studioContrast ?? 1.35).toFixed(2)}x
                  </span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={1.8}
                  step={0.05}
                  value={value.studioContrast ?? 1.35}
                  onChange={(e) => patchStyle({ studioContrast: parseFloat(e.target.value) })}
                  className="w-full accent-amber-500"
                />
              </div>

              <div>
                <div className="flex justify-between text-gray-300">
                  <span>Specular Glints</span>
                  <span className="font-mono text-amber-400">
                    {Math.round((value.specularGlints ?? 0) * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={value.specularGlints ?? 0}
                  onChange={(e) => patchStyle({ specularGlints: parseFloat(e.target.value) })}
                  className="w-full accent-amber-500"
                />
              </div>
            </div>

            <div className="text-[10px]">
              <div className="flex justify-between text-gray-300">
                <span>Reflection Angle</span>
                <span className="font-mono text-amber-400">{value.reflectionAngle ?? -16}°</span>
              </div>
              <input
                type="range"
                min={-60}
                max={60}
                step={2}
                value={value.reflectionAngle ?? -16}
                onChange={(e) => patchStyle({ reflectionAngle: parseInt(e.target.value, 10) })}
                className="w-full accent-amber-500"
              />
            </div>
          </div>

          {/* 3D EXTRUSION, STROKE & GLOW */}
          <div className="space-y-2 bg-gray-900/60 border border-gray-800 rounded-lg p-2.5 text-[10px]">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <div className="flex justify-between text-gray-300">
                  <span>3D Extrude Depth</span>
                  <span className="font-mono text-amber-400">{value.extrudeDepth ?? 0}px</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={16}
                  step={1}
                  value={value.extrudeDepth ?? 0}
                  onChange={(e) => patchStyle({ extrudeDepth: parseInt(e.target.value, 10) })}
                  className="w-full accent-amber-500"
                />
              </div>
              <div className="flex items-center justify-between pl-1">
                <span className="text-gray-300">3D Wall Color</span>
                <input
                  type="color"
                  value={value.extrudeColor || '#5C2D06'}
                  onChange={(e) => patchStyle({ extrudeColor: e.target.value })}
                  className="w-6 h-5 bg-transparent cursor-pointer"
                />
              </div>
            </div>

            {(value.extrudeDepth ?? 0) > 0 && (
              <div className="space-y-1.5">
                <label className="flex items-center gap-1.5 text-gray-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={value.extrudeMetallic !== false}
                    onChange={(e) => patchStyle({ extrudeMetallic: e.target.checked })}
                    className="accent-amber-500"
                  />
                  <span>Shaded Metallic 3D Side Walls</span>
                </label>
                <div>
                  <div className="flex justify-between text-gray-300">
                    <span>Extrude Angle</span>
                    <span className="font-mono text-amber-400">{value.extrudeAngle ?? 114}°</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={360}
                    step={3}
                    value={value.extrudeAngle ?? 114}
                    onChange={(e) => patchStyle({ extrudeAngle: parseInt(e.target.value, 10) })}
                    className="w-full accent-amber-500"
                  />
                </div>
              </div>
            )}

            {/* Outer Rim / Double Contour (now works across all shaders!) */}
            <div className="flex items-center justify-between gap-2 pt-1 border-t border-gray-800/80">
              <label className="flex items-center gap-1.5 text-gray-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(value.outerRimEnabled)}
                  onChange={(e) => patchStyle({ outerRimEnabled: e.target.checked })}
                  className="accent-amber-500"
                />
                <span>Outer Rim</span>
              </label>
              {value.outerRimEnabled && (
                <div className="flex items-center gap-1.5 flex-1 max-w-[140px]">
                  <input
                    type="range"
                    min={1}
                    max={8}
                    step={0.5}
                    value={value.outerRimWidth ?? 2}
                    onChange={(e) => patchStyle({ outerRimWidth: parseFloat(e.target.value) })}
                    className="flex-1 accent-amber-500"
                  />
                  <input
                    type="color"
                    value={(value.outerRimColor || '#F59E0B').startsWith('#') ? value.outerRimColor || '#F59E0B' : '#F59E0B'}
                    onChange={(e) => patchStyle({ outerRimColor: e.target.value })}
                    className="w-5 h-5 bg-transparent cursor-pointer"
                  />
                </div>
              )}
            </div>

            {/* Cast Shadow */}
            <div className="flex items-center justify-between gap-2">
              <label className="flex items-center gap-1.5 text-gray-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={value.shadowEnabled !== false}
                  onChange={(e) => patchStyle({ shadowEnabled: e.target.checked })}
                  className="accent-amber-500"
                />
                <span>Drop Shadow</span>
              </label>
              {value.shadowEnabled !== false && (
                <div className="flex items-center gap-1.5 flex-1 max-w-[140px]">
                  <input
                    type="range"
                    min={4}
                    max={40}
                    step={2}
                    value={value.shadowBlur ?? 18}
                    onChange={(e) => patchStyle({ shadowBlur: parseInt(e.target.value, 10) })}
                    className="flex-1 accent-amber-500"
                  />
                  <input
                    type="color"
                    value={(value.shadowColor || '#000000').startsWith('#') ? value.shadowColor || '#000000' : '#000000'}
                    onChange={(e) => patchStyle({ shadowColor: e.target.value })}
                    className="w-5 h-5 bg-transparent cursor-pointer"
                  />
                </div>
              )}
            </div>

            {/* Primary Stroke */}
            <div className="flex items-center justify-between gap-2 pt-1 border-t border-gray-800/80">
              <label className="flex items-center gap-1.5 text-gray-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={value.strokeEnabled}
                  onChange={(e) => patchStyle({ strokeEnabled: e.target.checked })}
                  className="accent-amber-500"
                />
                <span>Separation Edge</span>
              </label>
              {value.strokeEnabled && (
                <div className="flex items-center gap-1.5 flex-1 max-w-[140px]">
                  <input
                    type="range"
                    min={0.5}
                    max={6}
                    step={0.25}
                    value={value.strokeWidth ?? 1.2}
                    onChange={(e) => patchStyle({ strokeWidth: parseFloat(e.target.value) })}
                    className="flex-1 accent-amber-500"
                  />
                  <input
                    type="color"
                    value={value.strokeColor.startsWith('#') ? value.strokeColor : '#0A0602'}
                    onChange={(e) => patchStyle({ strokeColor: e.target.value })}
                    className="w-5 h-5 bg-transparent cursor-pointer"
                  />
                </div>
              )}
            </div>

            {/* Ambient Glow */}
            <div className="flex items-center justify-between gap-2">
              <label className="flex items-center gap-1.5 text-gray-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={value.glowEnabled}
                  onChange={(e) => patchStyle({ glowEnabled: e.target.checked })}
                  className="accent-amber-500"
                />
                <span>Atmospheric Glow</span>
              </label>
              {value.glowEnabled && (
                <div className="flex items-center gap-1.5 flex-1 max-w-[140px]">
                  <input
                    type="range"
                    min={4}
                    max={36}
                    step={2}
                    value={value.glowBlur ?? 14}
                    onChange={(e) => patchStyle({ glowBlur: parseInt(e.target.value, 10) })}
                    className="flex-1 accent-amber-500"
                  />
                  <input
                    type="color"
                    value={value.glowColor || '#F59E0B'}
                    onChange={(e) => patchStyle({ glowColor: e.target.value })}
                    className="w-5 h-5 bg-transparent cursor-pointer"
                  />
                </div>
              )}
            </div>

            {/* Hollow Interior */}
            <label className="flex items-center gap-1.5 text-gray-300 cursor-pointer pt-0.5">
              <input
                type="checkbox"
                checked={Boolean(value.hollowFill)}
                onChange={(e) => patchStyle({ hollowFill: e.target.checked })}
                className="accent-amber-500"
              />
              <span>Hollow / Outline Interior</span>
            </label>
          </div>
        </div>
      )}
    </div>
  );
};
