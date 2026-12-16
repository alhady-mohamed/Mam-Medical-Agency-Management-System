import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Sun, Moon, Monitor, ChevronDown, Check } from 'lucide-react';
import { useData } from '../services/dataService';

interface ThemeDropdownProps {
  compact?: boolean;
  variant?: 'default' | 'dock' | 'toolbar' | 'hero';
}

export const ThemeDropdown: React.FC<ThemeDropdownProps> = ({ variant = 'default' }) => {
  const { theme, setThemeMode, t } = useData();
  const [isOpen, setIsOpen] = useState(false);
  const [menuPos, setMenuPos] = useState<{ top?: number; bottom?: number; left: number }>({ top: 0, left: 12 });
  const dropdownRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const primaryColor = theme.primaryColor || '#1e40af';

  const themeOptions = [
    { 
      mode: 'light' as const, 
      label: t('dayModeLabel') || 'Day Mode', 
      shortLabel: 'Light',
      icon: Sun,
      color: 'text-amber-500'
    },
    { 
      mode: 'dark' as const, 
      label: t('midnightModeLabel') || 'Midnight', 
      shortLabel: 'Dark',
      icon: Moon,
      color: 'text-indigo-400'
    },
    { 
      mode: 'system' as const, 
      label: t('systemModeLabel') || 'System Auto', 
      shortLabel: 'Auto',
      icon: Monitor,
      color: 'text-sky-500'
    },
  ];

  const currentOption = themeOptions.find(opt => opt.mode === (theme.mode || 'system')) || themeOptions[2];
  const CurrentIcon = currentOption.icon;

  const updateMenuPosition = useCallback(() => {
    if (!buttonRef.current || typeof window === 'undefined') return;
    const rect = buttonRef.current.getBoundingClientRect();
    const menuWidth = 208;
    const isRTL = document.documentElement.dir === 'rtl';
    const rawLeft = isRTL ? rect.left : rect.right - menuWidth;
    const clampedLeft = Math.max(12, Math.min(rawLeft, window.innerWidth - menuWidth - 12));
    const spaceBelow = window.innerHeight - rect.bottom;

    if (spaceBelow >= 200 || spaceBelow >= rect.top) {
      setMenuPos({ top: Math.round(rect.bottom + 8), left: Math.round(clampedLeft) });
    } else {
      setMenuPos({ bottom: Math.round(window.innerHeight - rect.top + 8), left: Math.round(clampedLeft) });
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    updateMenuPosition();

    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        dropdownRef.current && !dropdownRef.current.contains(target) &&
        (!menuRef.current || !menuRef.current.contains(target))
      ) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', updateMenuPosition);
    window.addEventListener('scroll', updateMenuPosition, true);

    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', updateMenuPosition);
      window.removeEventListener('scroll', updateMenuPosition, true);
    };
  }, [isOpen, updateMenuPosition]);

  const handleSelect = (mode: 'light' | 'dark' | 'system') => {
    setThemeMode(mode);
    setIsOpen(false);
  };

  const buttonClasses =
    variant === 'hero'
      ? `h-8 min-w-[40px] inline-flex items-center justify-center gap-1.5 px-2.5 text-xs font-semibold rounded-full transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70 cursor-pointer whitespace-nowrap shrink-0 ${
          isOpen ? 'bg-white/25 text-white shadow-xs' : 'text-white hover:bg-white/15 active:scale-[0.97]'
        }`
      : variant === 'dock'
      ? 'h-10 inline-flex items-center gap-1.5 px-3 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer whitespace-nowrap shrink-0'
      : variant === 'toolbar'
      ? 'h-8 inline-flex items-center gap-1.5 px-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800 hover:shadow-2xs rounded-lg transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer whitespace-nowrap shrink-0'
      : 'h-10 inline-flex items-center gap-1.5 px-3 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-50 hover:bg-slate-100 dark:bg-slate-900 dark:hover:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer whitespace-nowrap shrink-0';

  const headerTitle = t('themeModeLabel') || 'Theme Mode';

  const menuNode =
    isOpen && typeof document !== 'undefined'
      ? createPortal(
          <div
            ref={menuRef}
            role="menu"
            aria-label={headerTitle}
            dir={document.documentElement.dir || 'ltr'}
            style={{
              position: 'fixed',
              top: menuPos.top,
              bottom: menuPos.bottom,
              left: menuPos.left,
              width: 208,
              zIndex: 9999
            }}
            className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-700/90 shadow-[0_20px_48px_-12px_rgba(15,23,42,0.28)] dark:shadow-[0_20px_48px_-12px_rgba(0,0,0,0.7)] p-1.5 animate-in fade-in zoom-in-95 duration-150"
          >
            <div className="px-3 py-2 text-[11px] font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-800 mb-1 flex items-center justify-between">
              <span>{headerTitle}</span>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                {currentOption.shortLabel}
              </span>
            </div>
            <div className="space-y-0.5">
              {themeOptions.map((opt) => {
                const isSelected = (theme.mode || 'system') === opt.mode;
                const Icon = opt.icon;
                return (
                  <button
                    key={opt.mode}
                    type="button"
                    role="menuitemradio"
                    aria-checked={isSelected}
                    onClick={() => handleSelect(opt.mode)}
                    className={`w-full min-h-[42px] flex items-center justify-between px-2.5 py-2 text-[13px] rounded-xl transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white font-semibold'
                        : 'text-slate-700 dark:text-slate-200 font-medium hover:bg-slate-50 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <span className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800/90 flex items-center justify-center shrink-0">
                        <Icon size={15} className={opt.color} />
                      </span>
                      <span className="truncate">{opt.label}</span>
                    </span>
                    {isSelected && (
                      <span
                        className="w-5 h-5 rounded-full flex items-center justify-center text-white shrink-0 shadow-2xs"
                        style={{ backgroundColor: primaryColor }}
                      >
                        <Check size={12} strokeWidth={3} />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <div className="relative inline-flex items-center text-left" ref={dropdownRef}>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={buttonClasses}
        title={`${headerTitle}: ${currentOption.label}`}
        aria-label="Theme Mode Dropdown"
        aria-expanded={isOpen}
        aria-haspopup="menu"
      >
        <CurrentIcon size={variant === 'toolbar' ? 15 : 16} className={variant === 'hero' ? 'text-white shrink-0' : `${currentOption.color} shrink-0`} />
        {variant === 'hero' && (
          <span className="hidden sm:inline text-[11px] font-bold uppercase tracking-wider text-white">
            {currentOption.shortLabel}
          </span>
        )}
        <ChevronDown size={12} strokeWidth={2.25} className={`${variant === 'hero' ? 'text-white/85' : 'text-slate-400'} transition-transform duration-200 shrink-0 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {menuNode}
    </div>
  );
};
