import React, { useRef, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import {
  User,
  UserCheck,
  Sparkles,
  Image as ImageIcon,
  X,
  BookmarkPlus,
  Trash2,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  Copy,
} from 'lucide-react';
import { useStudioStore } from '../store/studio-store';
import {
  CUSTOM_RECITER_STYLE_SUGGESTIONS,
  isCustomReciterActive,
} from '../../shared/reciter-utils';
import { getBengaliReciterName } from '../../shared/surah-localization';
import { getArabicReciterName } from '../../shared/quran-seo-knowledge';
import { getMediaUrl } from '../../shared/media-url';

interface ReciterIdentityCardProps {
  /** Auto-expand when user is in a custom audio/video mode or explicitly inspecting identity */
  defaultExpanded?: boolean;
}

export const ReciterIdentityCard: React.FC<ReciterIdentityCardProps> = ({
  defaultExpanded = false,
}) => {
  const {
    config,
    reciters,
    updateConfig,
    savedCustomReciters,
    saveCurrentCustomReciterProfile,
    applySavedCustomReciterProfile,
    deleteSavedCustomReciterProfile,
  } = useStudioStore(
    useShallow((s) => ({
      config: s.config,
      reciters: s.reciters,
      updateConfig: s.updateConfig,
      savedCustomReciters: s.savedCustomReciters,
      saveCurrentCustomReciterProfile: s.saveCurrentCustomReciterProfile,
      applySavedCustomReciterProfile: s.applySavedCustomReciterProfile,
      deleteSavedCustomReciterProfile: s.deleteSavedCustomReciterProfile,
    }))
  );

  const isCustomActive = isCustomReciterActive(config);
  const listedReciter = reciters[config.reciterIndex];
  const [expanded, setExpanded] = useState<boolean>(
    defaultExpanded || isCustomActive || savedCustomReciters.length > 0
  );
  const [showLocalizedFields, setShowLocalizedFields] = useState<boolean>(
    Boolean(config.customReciterNameBn?.trim() || config.customReciterNameAr?.trim())
  );
  const imageInputRef = useRef<HTMLInputElement>(null);

  const handleSelectPortrait = async () => {
    const api = (window as any).electronAPI;
    if (api?.selectMediaFile) {
      const selected = await api.selectMediaFile('image');
      if (selected) {
        updateConfig({
          customReciterEnabled: true,
          customReciterImagePath: selected,
        });
      }
      return;
    }
    imageInputRef.current?.click();
  };

  const handleFallbackFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateConfig({
          customReciterEnabled: true,
          customReciterImagePath: reader.result,
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCopyFromListed = () => {
    if (!listedReciter) return;
    updateConfig({
      customReciterEnabled: true,
      customReciterName: listedReciter.name,
      customReciterStyle: listedReciter.style || '',
      customReciterNameBn: getBengaliReciterName(listedReciter.name),
      customReciterNameAr: getArabicReciterName(listedReciter.name),
    });
    setShowLocalizedFields(true);
    setExpanded(true);
  };

  const handleResetToListed = () => {
    updateConfig({
      customReciterEnabled: false,
      customReciterName: '',
      customReciterStyle: '',
      customReciterNameBn: '',
      customReciterNameAr: '',
      customReciterImagePath: undefined,
    });
  };

  const portraitSrc = config.customReciterImagePath
    ? getMediaUrl(config.customReciterImagePath)
    : undefined;

  return (
    <div
      id="audio-reciter-identity"
      className={`rounded-xl border transition-all ${
        isCustomActive
          ? 'bg-gradient-to-br from-amber-950/25 via-gray-950 to-gray-950 border-amber-500/40'
          : 'bg-gray-950/60 border-gray-800/90'
      }`}
    >
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        onChange={handleFallbackFileChange}
        className="hidden"
      />

      {/* Header Row */}
      <div className="px-3 py-2.5 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="flex items-center gap-2 min-w-0 flex-1 text-left"
        >
          <div
            className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border ${
              isCustomActive
                ? 'bg-amber-500/20 border-amber-500/40 text-amber-400'
                : 'bg-gray-900 border-gray-800 text-gray-400'
            }`}
          >
            {isCustomActive ? <UserCheck className="w-3.5 h-3.5" /> : <User className="w-3.5 h-3.5" />}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-semibold text-white truncate">
                Custom Reciter Name &amp; Credit
              </span>
              {isCustomActive && (
                <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 font-semibold shrink-0">
                  Active
                </span>
              )}
            </div>
            <div className="text-[10px] text-gray-400 truncate">
              {isCustomActive && config.customReciterName?.trim()
                ? `${config.customReciterName.trim()}${
                    config.customReciterStyle?.trim() ? ` • ${config.customReciterStyle.trim()}` : ''
                  }`
                : 'Add local reciter, guest Qari, or custom credit across video, SEO & thumbnail'}
            </div>
          </div>
          {expanded ? (
            <ChevronUp className="w-3.5 h-3.5 text-gray-500 shrink-0" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5 text-gray-500 shrink-0" />
          )}
        </button>

        <label
          className="flex items-center gap-1.5 cursor-pointer shrink-0 pl-1"
          title="Enable or disable custom reciter identity override"
        >
          <input
            type="checkbox"
            checked={isCustomActive}
            onChange={(e) => {
              const checked = e.target.checked;
              updateConfig({ customReciterEnabled: checked });
              if (checked) setExpanded(true);
            }}
            className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
          />
        </label>
      </div>

      {/* Body */}
      {expanded && (
        <div className="px-3 pb-3 pt-2 border-t border-gray-800/70 space-y-3">
          {/* Saved Custom Reciters Quick Picker */}
          {savedCustomReciters.length > 0 && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[10px] text-gray-400">
                <span className="font-medium text-gray-300">Saved Local / Custom Reciters</span>
                <span>{savedCustomReciters.length} saved</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {savedCustomReciters.map((profile) => {
                  const isCurrent =
                    isCustomActive &&
                    config.customReciterName?.trim().toLowerCase() === profile.name.toLowerCase();
                  return (
                    <div
                      key={profile.id}
                      className={`group flex items-center gap-1.5 pl-2 pr-1 py-1 rounded-lg border text-[11px] transition ${
                        isCurrent
                          ? 'bg-amber-500/20 border-amber-500/60 text-amber-200'
                          : 'bg-gray-900/90 border-gray-800 text-gray-300 hover:border-gray-700'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => applySavedCustomReciterProfile(profile.id)}
                        className="flex items-center gap-1.5 text-left"
                        title={`Use ${profile.name}${profile.style ? ` (${profile.style})` : ''}`}
                      >
                        {profile.imagePath ? (
                          <img
                            src={getMediaUrl(profile.imagePath)}
                            alt={profile.name}
                            className="w-4 h-4 rounded-full object-cover border border-white/20"
                          />
                        ) : (
                          <User className="w-3 h-3 text-amber-400/80" />
                        )}
                        <span className="font-medium max-w-[130px] truncate">{profile.name}</span>
                        {profile.style && (
                          <span className="text-[9px] text-gray-400">• {profile.style}</span>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteSavedCustomReciterProfile(profile.id)}
                        className="p-0.5 rounded text-gray-500 hover:text-red-400 hover:bg-red-500/10 transition"
                        title="Remove saved reciter profile"
                      >
                        <Trash2 className="w-2.5 h-2.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Custom Reciter Name Input */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <label className="text-gray-300 font-medium">
                Reciter Display Name
              </label>
              <div className="flex items-center gap-2">
                {listedReciter && (
                  <button
                    type="button"
                    onClick={handleCopyFromListed}
                    className="flex items-center gap-1 text-[10px] text-gray-400 hover:text-amber-300 transition"
                    title={`Pre-fill from ${listedReciter.name}`}
                  >
                    <Copy className="w-2.5 h-2.5" />
                    <span>Copy listed</span>
                  </button>
                )}
                {isCustomActive && (
                  <button
                    type="button"
                    onClick={handleResetToListed}
                    className="flex items-center gap-1 text-[10px] text-gray-400 hover:text-red-300 transition"
                    title="Clear custom reciter and revert to listed Qari"
                  >
                    <RotateCcw className="w-2.5 h-2.5" />
                    <span>Reset</span>
                  </button>
                )}
              </div>
            </div>
            <input
              type="text"
              value={config.customReciterName || ''}
              onChange={(e) =>
                updateConfig({
                  customReciterEnabled: true,
                  customReciterName: e.target.value,
                })
              }
              placeholder="e.g. Qari Muhammad Yusuf / Imam Abdullah..."
              className="w-full bg-gray-900 border border-gray-800 rounded-lg px-3 py-2 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-amber-500"
            />
          </div>

          {/* Recitation Style / Designation + Quick Chips */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <label className="text-gray-300 font-medium">
                Style / Designation <span className="text-gray-500">(Optional)</span>
              </label>
            </div>
            <input
              type="text"
              value={config.customReciterStyle ?? ''}
              onChange={(e) =>
                updateConfig({
                  customReciterEnabled: true,
                  customReciterStyle: e.target.value,
                })
              }
              placeholder="e.g. Murattal, Mujawwad, Taraweeh, Imam"
              className="w-full bg-gray-900 border border-gray-800 rounded-lg px-3 py-1.5 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-amber-500"
            />
            <div className="flex flex-wrap gap-1">
              {CUSTOM_RECITER_STYLE_SUGGESTIONS.map((style) => {
                const selected =
                  (config.customReciterStyle || '').trim().toLowerCase() === style.toLowerCase();
                return (
                  <button
                    key={style}
                    type="button"
                    onClick={() =>
                      updateConfig({
                        customReciterEnabled: true,
                        customReciterStyle: selected ? '' : style,
                      })
                    }
                    className={`px-2 py-0.5 rounded-md text-[10px] border transition ${
                      selected
                        ? 'bg-amber-500/20 border-amber-500/60 text-amber-300 font-semibold'
                        : 'bg-gray-900 border-gray-800 text-gray-400 hover:text-gray-200 hover:border-gray-700'
                    }`}
                  >
                    {style}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Localized Names (Bengali & Arabic) */}
          <div className="rounded-lg bg-gray-900/60 border border-gray-800/80 overflow-hidden">
            <button
              type="button"
              onClick={() => setShowLocalizedFields((v) => !v)}
              className="w-full px-2.5 py-1.5 flex items-center justify-between text-[11px] text-gray-300 hover:text-white transition"
            >
              <span className="flex items-center gap-1.5 font-medium">
                <Sparkles className="w-3 h-3 text-amber-400" />
                Bengali &amp; Arabic Name (For SEO &amp; Thumbnails)
              </span>
              {showLocalizedFields ? (
                <ChevronUp className="w-3 h-3 text-gray-500" />
              ) : (
                <ChevronDown className="w-3 h-3 text-gray-500" />
              )}
            </button>
            {showLocalizedFields && (
              <div className="p-2.5 pt-1.5 border-t border-gray-800/70 grid grid-cols-1 gap-2">
                <div className="space-y-1">
                  <label className="text-[10px] text-gray-400 block">
                    বাংলা নাম (Bengali Display Name)
                  </label>
                  <input
                    type="text"
                    value={config.customReciterNameBn || ''}
                    onChange={(e) =>
                      updateConfig({
                        customReciterEnabled: true,
                        customReciterNameBn: e.target.value,
                      })
                    }
                    placeholder="যেমন: ক্বারী মুহাম্মদ ইউসুফ"
                    className="w-full bg-gray-950 border border-gray-800 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] text-gray-400 block">
                    الاسم بالعربية (Arabic Display Name)
                  </label>
                  <input
                    type="text"
                    dir="rtl"
                    value={config.customReciterNameAr || ''}
                    onChange={(e) =>
                      updateConfig({
                        customReciterEnabled: true,
                        customReciterNameAr: e.target.value,
                      })
                    }
                    placeholder="مثال: القارئ محمد يوسف"
                    className="w-full bg-gray-950 border border-gray-800 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-gray-500 font-amiri focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Portrait Upload + Save Reciter Profile Row */}
          <div className="flex items-center justify-between gap-2 pt-1">
            <div className="flex items-center gap-2 min-w-0">
              {portraitSrc ? (
                <div className="relative shrink-0">
                  <img
                    src={portraitSrc}
                    alt="Custom reciter portrait"
                    className="w-8 h-8 rounded-full object-cover border border-amber-500/50 bg-gray-900"
                  />
                  <button
                    type="button"
                    onClick={() => updateConfig({ customReciterImagePath: undefined })}
                    className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-gray-900 border border-gray-700 text-gray-300 hover:text-red-400 flex items-center justify-center"
                    title="Remove custom portrait"
                  >
                    <X className="w-2.5 h-2.5" />
                  </button>
                </div>
              ) : null}

              <button
                type="button"
                onClick={handleSelectPortrait}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-gray-900 hover:bg-gray-800 border border-gray-800 text-[11px] text-gray-300 hover:text-white transition"
              >
                <ImageIcon className="w-3.5 h-3.5 text-amber-400" />
                <span>{portraitSrc ? 'Change Photo' : 'Reciter Photo'}</span>
              </button>
            </div>

            <button
              type="button"
              disabled={!config.customReciterName?.trim()}
              onClick={saveCurrentCustomReciterProfile}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 disabled:opacity-40 disabled:pointer-events-none border border-amber-500/40 text-[11px] font-semibold text-amber-300 transition shrink-0"
              title="Save this reciter's name, style, localized names, and photo for quick reuse"
            >
              <BookmarkPlus className="w-3.5 h-3.5" />
              <span>Save Profile</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
