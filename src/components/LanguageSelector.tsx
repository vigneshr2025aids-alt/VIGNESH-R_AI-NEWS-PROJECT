// src/components/LanguageSelector.tsx
// Dropdown to select target translation language, grouped by region

import { useState, useRef, useEffect } from 'react';
import { Globe, ChevronDown, Check, Search } from 'lucide-react';
import { LANGUAGE_GROUPS, SUPPORTED_LANGUAGES } from '@/services/translationService';
import { cn } from '@/lib/utils';

interface LanguageSelectorProps {
  value: string;
  onChange: (language: string) => void;
  disabled?: boolean;
  className?: string;
  size?: 'sm' | 'md';
}

export function LanguageSelector({
  value,
  onChange,
  disabled = false,
  className,
  size = 'md',
}: LanguageSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const currentLang = SUPPORTED_LANGUAGES.find((l) => l.code === value);

  // Close on outside click
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        setSearchQuery('');
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Focus search on open
  useEffect(() => {
    if (isOpen && searchRef.current) {
      setTimeout(() => searchRef.current?.focus(), 50);
    }
  }, [isOpen]);

  const filteredGroups = Object.entries(LANGUAGE_GROUPS).reduce(
    (acc, [group, langs]) => {
      const filtered = langs.filter(
        (l) =>
          l.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          l.nativeName.toLowerCase().includes(searchQuery.toLowerCase())
      );
      if (filtered.length > 0) acc[group] = filtered;
      return acc;
    },
    {} as Record<string, typeof SUPPORTED_LANGUAGES>
  );

  function handleSelect(code: string) {
    onChange(code);
    setIsOpen(false);
    setSearchQuery('');
  }

  return (
    <div ref={containerRef} className={cn('relative', className)}>
      {/* Trigger button */}
      <button
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen((o) => !o)}
        className={cn(
          'flex items-center gap-2 rounded-lg border border-border bg-background',
          'text-sm font-medium text-foreground transition-colors',
          'hover:bg-muted/60 disabled:opacity-50 disabled:cursor-not-allowed',
          size === 'sm' ? 'px-2.5 py-1.5 text-xs' : 'px-3 py-2'
        )}
        aria-label="Select translation language"
        aria-expanded={isOpen}
        aria-haspopup="listbox"
      >
        <Globe className={cn('flex-shrink-0', size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4')} />
        <span className="max-w-[120px] truncate">
          {currentLang ? currentLang.nativeName : 'Select language'}
        </span>
        <ChevronDown
          className={cn(
            'flex-shrink-0 transition-transform',
            size === 'sm' ? 'w-3 h-3' : 'w-3.5 h-3.5',
            isOpen && 'rotate-180'
          )}
        />
      </button>

      {/* Dropdown */}
      {isOpen && (
        <div
          className={cn(
            'absolute z-50 mt-1.5 w-64 rounded-xl border border-border bg-background shadow-lg',
            'max-h-80 overflow-hidden flex flex-col'
          )}
          role="listbox"
          aria-label="Language options"
        >
          {/* Search */}
          <div className="p-2 border-b border-border">
            <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-muted/50">
              <Search className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />
              <input
                ref={searchRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search language..."
                className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
              />
            </div>
          </div>

          {/* Options list */}
          <div className="overflow-y-auto flex-1 p-1">
            {Object.entries(filteredGroups).map(([group, langs]) => (
              <div key={group}>
                <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  {group}
                </div>
                {langs.map((lang) => (
                  <button
                    key={lang.code}
                    type="button"
                    role="option"
                    aria-selected={lang.code === value}
                    onClick={() => handleSelect(lang.code)}
                    className={cn(
                      'w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-sm',
                      'transition-colors hover:bg-muted/60',
                      lang.code === value && 'bg-primary/8 text-primary font-medium'
                    )}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="truncate">{lang.nativeName}</span>
                      {lang.nativeName !== lang.name && (
                        <span className="text-xs text-muted-foreground flex-shrink-0">
                          {lang.name}
                        </span>
                      )}
                    </div>
                    {lang.code === value && (
                      <Check className="w-3.5 h-3.5 flex-shrink-0 text-primary" />
                    )}
                  </button>
                ))}
              </div>
            ))}

            {Object.keys(filteredGroups).length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-4">
                No language found
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
