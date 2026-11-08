import React, { useState, useRef, useEffect } from 'react';
import { Globe, Check, ChevronDown } from 'lucide-react';
import { useData } from '../services/dataService';
import { AppTheme } from '../types';

interface LanguagePickerProps {
  variant?: 'compact' | 'segmented' | 'dropdown';
  className?: string;
}

export const LanguagePicker: React.FC<LanguagePickerProps> = ({ variant = 'dropdown', className = '' }) => {
  const { theme, setSystemLanguage } = useData();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const languages: { code: AppTheme['language']; label: string; native: string; flag: string }[] = [
    { code: 'ar', label: 'العربية', native: 'Arabic', flag: '🇸🇦' },
    { code: 'en', label: 'English', native: 'English', flag: '🇬🇧' },
    { code: 'so', label: 'Soomaali', native: 'Somali', flag: '🇸🇴' }
  ];

  const currentLang = languages.find(l => l.code === theme.language) || languages[1]; // default English if not found

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (variant === 'segmented') {
    return (
      <div className={`flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200/60 dark:border-slate-700/60 ${className}`}>
        {languages.map((lang) => {
          const isActive = theme.language === lang.code;
          return (
            <button
              key={lang.code}
              type="button"
              onClick={() => setSystemLanguage(lang.code)}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                isActive
                  ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-xs'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
              title={lang.native}
            >
              {lang.label}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div className={`relative inline-block text-left ${className}`} ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200/70 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200/60 dark:border-slate-700/60 text-slate-700 dark:text-slate-200 text-xs font-bold transition-all shadow-2xs hover:border-indigo-400 dark:hover:border-indigo-500"
        title="Change Language / تغيير اللغة"
        aria-label="Change Language"
      >
        <Globe size={14} className="text-indigo-600 dark:text-indigo-400 shrink-0" />
        <span className="font-semibold">{currentLang.label}</span>
        <ChevronDown size={12} className={`text-slate-400 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute right-0 rtl:right-auto rtl:left-0 mt-1.5 w-36 rounded-xl bg-white dark:bg-slate-850 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200/80 dark:border-slate-700/80 shadow-xl py-1 z-50 animate-in fade-in zoom-in-95 duration-150">
          {languages.map((lang) => {
            const isActive = theme.language === lang.code;
            return (
              <button
                key={lang.code}
                type="button"
                onClick={() => {
                  setSystemLanguage(lang.code);
                  setIsOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3 py-2 text-xs font-semibold transition-colors ${
                  isActive
                    ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400'
                    : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="text-sm">{lang.flag}</span>
                  <span>{lang.label}</span>
                </div>
                {isActive && <Check size={14} className="text-indigo-600 dark:text-indigo-400 stroke-[2.5]" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
