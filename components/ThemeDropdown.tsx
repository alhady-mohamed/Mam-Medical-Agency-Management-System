import React, { useState, useRef, useEffect } from 'react';
import { Sun, Moon, Monitor, ChevronDown, Check } from 'lucide-react';
import { useData } from '../services/dataService';

interface ThemeDropdownProps {
  compact?: boolean;
  variant?: 'default' | 'dock' | 'toolbar';
}

export const ThemeDropdown: React.FC<ThemeDropdownProps> = ({ compact = false, variant = 'default' }) => {
  const { theme, setThemeMode, t } = useData();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const themeOptions = [
    { 
      mode: 'light' as const, 
      label: t('dayModeLabel') || 'Day Mode', 
      icon: Sun,
      color: 'text-amber-500'
    },
    { 
      mode: 'dark' as const, 
      label: t('midnightModeLabel') || 'Midnight', 
      icon: Moon,
      color: 'text-indigo-400'
    },
    { 
      mode: 'system' as const, 
      label: t('systemModeLabel') || 'System Auto', 
      icon: Monitor,
      color: 'text-sky-500'
    },
  ];

  const currentOption = themeOptions.find(opt => opt.mode === (theme.mode || 'system')) || themeOptions[2];
  const CurrentIcon = currentOption.icon;

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (mode: 'light' | 'dark' | 'system') => {
    setThemeMode(mode);
    setIsOpen(false);
  };

  const buttonClasses =
    variant === 'dock'
      ? 'h-10 inline-flex items-center gap-1.5 px-3 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer whitespace-nowrap shrink-0'
      : variant === 'toolbar'
      ? 'h-8 inline-flex items-center gap-1.5 px-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800 hover:shadow-2xs rounded-lg transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer whitespace-nowrap shrink-0'
      : 'h-10 inline-flex items-center gap-1.5 px-3 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-50 hover:bg-slate-100 dark:bg-slate-900 dark:hover:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer whitespace-nowrap shrink-0';

  return (
    <div className="relative inline-flex items-center text-left" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={buttonClasses}
        title={`${t('themeModeLabel') || 'Theme'}: ${currentOption.label}`}
        aria-label="Theme Mode Dropdown"
        aria-expanded={isOpen}
      >
        <CurrentIcon size={variant === 'toolbar' ? 15 : 16} className={`${currentOption.color} shrink-0`} />
        <ChevronDown size={12} className={`text-slate-400 transition-transform duration-200 shrink-0 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute right-0 rtl:left-0 rtl:right-auto mt-2 w-48 rounded-2xl bg-white dark:bg-slate-800 border border-gray-100 dark:border-slate-700 shadow-2xl z-50 p-1.5 animate-in fade-in zoom-in-95 duration-150">
          <div className="px-3 py-1.5 text-[10px] font-black text-gray-400 uppercase tracking-widest border-b border-gray-100 dark:border-slate-700 mb-1">
            {t('themeModeLabel') || 'Theme Mode'}
          </div>
          {themeOptions.map((opt) => {
            const isSelected = (theme.mode || 'system') === opt.mode;
            const Icon = opt.icon;
            return (
              <button
                key={opt.mode}
                type="button"
                onClick={() => handleSelect(opt.mode)}
                className={`w-full flex items-center justify-between px-3 py-2.5 text-xs rounded-xl font-bold transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400'
                    : 'text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-slate-700/60'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon size={15} className={opt.color} />
                  <span>{opt.label}</span>
                </span>
                {isSelected && <Check size={14} className="text-blue-600 dark:text-blue-400" strokeWidth={3} />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
