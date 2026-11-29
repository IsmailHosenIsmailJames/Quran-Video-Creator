import React, { useState, useEffect } from 'react';
import { ChevronDown, LucideIcon } from 'lucide-react';
import { matchesSearchQuery } from './settings-search';

interface AccordionSectionProps {
  id?: string;
  title: string;
  subtitle?: string;
  keywords?: string;
  icon?: LucideIcon;
  badge?: React.ReactNode;
  headerAction?: React.ReactNode;
  defaultOpen?: boolean;
  isOpen?: boolean;
  onToggle?: () => void;
  searchQuery?: string;
  hideOnSearchMismatch?: boolean;
  className?: string;
  children: React.ReactNode;
}

export const AccordionSection: React.FC<AccordionSectionProps> = ({
  id,
  title,
  subtitle,
  keywords,
  icon: Icon,
  badge,
  headerAction,
  defaultOpen = true,
  isOpen: controlledIsOpen,
  onToggle,
  searchQuery = '',
  hideOnSearchMismatch = true,
  className = '',
  children,
}) => {
  const [internalOpen, setInternalOpen] = useState(defaultOpen);

  const isControlled = controlledIsOpen !== undefined;
  const isOpen = isControlled ? controlledIsOpen : internalOpen;

  const isSearching = searchQuery.trim().length >= 2;
  const isMatch = !isSearching || matchesSearchQuery(searchQuery, title, subtitle, keywords);

  // Auto-expand if search query matches this section
  useEffect(() => {
    if (isSearching && isMatch) {
      if (!isControlled) {
        setInternalOpen(true);
      } else if (!isOpen && onToggle) {
        onToggle();
      }
    }
  }, [isSearching, isMatch, isControlled, isOpen, onToggle]);

  if (hideOnSearchMismatch && isSearching && !isMatch) {
    return null;
  }

  const handleToggle = () => {
    if (isControlled) {
      onToggle?.();
    } else {
      setInternalOpen(!internalOpen);
    }
  };

  return (
    <div
      id={id}
      className={`rounded-2xl border transition-all duration-200 overflow-hidden ${
        isOpen
          ? 'bg-gray-900/70 border-gray-800 shadow-lg ring-1 ring-white/5'
          : 'bg-gray-950/60 border-gray-850 hover:border-gray-750'
      } ${className}`}
    >
      {/* Header Bar */}
      <div className="w-full flex items-center justify-between p-3.5 select-none group transition-colors hover:bg-gray-800/40 gap-2">
        <button
          type="button"
          onClick={handleToggle}
          className="flex-1 flex items-center gap-2.5 min-w-0 text-left"
        >
          {Icon && (
            <div
              className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 transition-colors ${
                isOpen
                  ? 'bg-amber-500/15 text-amber-400 border border-amber-500/25'
                  : 'bg-gray-800/60 text-gray-400 group-hover:text-gray-200 border border-gray-750'
              }`}
            >
              <Icon className="w-4 h-4" />
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span
                className={`text-xs font-semibold tracking-wide transition-colors truncate ${
                  isOpen ? 'text-white' : 'text-gray-300 group-hover:text-white'
                }`}
              >
                {title}
              </span>
              {badge && <div className="flex-shrink-0">{badge}</div>}
            </div>
            {subtitle && (
              <p className="text-[11px] text-gray-400 truncate mt-0.5 leading-tight">{subtitle}</p>
            )}
          </div>
        </button>

        <div className="flex items-center gap-2 flex-shrink-0">
          {headerAction && (
            <div onClick={(e) => e.stopPropagation()}>{headerAction}</div>
          )}
          <button
            type="button"
            onClick={handleToggle}
            className="p-1 rounded-md text-gray-400 group-hover:text-amber-400 transition"
            aria-label={isOpen ? `Collapse ${title}` : `Expand ${title}`}
          >
            <ChevronDown
              className={`w-4 h-4 transition-transform duration-200 ${
                isOpen ? 'rotate-180 text-amber-400' : ''
              }`}
            />
          </button>
        </div>
      </div>

      {/* Accordion Content Body */}
      {isOpen && (
        <div className="p-4 pt-2 border-t border-gray-800/60 space-y-4 animate-fade-in">
          {children}
        </div>
      )}
    </div>
  );
};
