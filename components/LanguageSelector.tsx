import React, { useState, useRef, useEffect } from 'react';
import { Globe, ChevronDown, Check } from 'lucide-react';
import { useData } from '../services/dataService';
import { AppTheme } from '../types';

interface LanguageSelectorProps {
  compact?: boolean;
}

export const LanguageSelector: React.FC<LanguageSelectorProps> = ({ compact = false }) => {
  const { theme, setSystemLanguage } = useData();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const languages: Array<{ code: AppTheme['language']; name: string; nativeName: string; flag: string }> = [
    { code: 'ar', name: 'Arabic', nativeName: 'العربية', flag: '🇸🇦' },
    { code: 'so', name: 'Somali', nativeName: 'Soomaali', flag: '🇸🇴' },
    { code: 'en', name: 'English', nativeName: 'English', flag: '🇬🇧' },
    { code: 'am', name: 'Amharic', nativeName: 'አማርኛ', flag: '🇪🇹' },
  ];

  const currentLang = languages.find(l => l.code === (theme.language || 'en')) || languages[2];

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (code: AppTheme['language']) => {
    setSystemLanguage(code);
    setIsOpen(false);
  };

  const selectLabel =
    theme.language === 'so'
      ? 'Dooro Luuqadda'
      : theme.language === 'ar'
      ? 'اختر اللغة'
      : theme.language === 'am'
      ? 'ቋንቋ ይምረጡ'
      : 'Select Language';

  return (
    <div className="relative inline-block text-left" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-1.5 px-3 py-2.5 text-xs font-bold text-gray-600 dark:text-gray-200 bg-gray-50 hover:bg-gray-100 dark:bg-slate-700/70 dark:hover:bg-slate-700 rounded-2xl border border-gray-200/70 dark:border-slate-600/70 transition-all shadow-2xs hover:border-blue-400 dark:hover:border-blue-500 focus:outline-none cursor-pointer"
        title={`${selectLabel}: ${currentLang.nativeName} (${currentLang.name})`}
        aria-label="Language Selector"
      >
        <Globe size={18} className="text-blue-600 dark:text-blue-400 shrink-0" />
        <span className="hidden xl:inline text-[11px] font-black uppercase tracking-wider text-gray-700 dark:text-gray-200">
          {currentLang.code.toUpperCase()}
        </span>
        <ChevronDown size={13} className={`text-gray-400 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute right-0 rtl:left-0 rtl:right-auto mt-2 w-48 rounded-2xl bg-white dark:bg-slate-800 border border-gray-100 dark:border-slate-700 shadow-2xl z-50 p-1.5 animate-in fade-in zoom-in-95 duration-150">
          <div className="px-3 py-1.5 text-[10px] font-black text-gray-400 uppercase tracking-widest border-b border-gray-100 dark:border-slate-700 mb-1">
            {selectLabel}
          </div>
          {languages.map((lang) => {
            const isSelected = (theme.language || 'en') === lang.code;
            return (
              <button
                key={lang.code}
                type="button"
                onClick={() => handleSelect(lang.code)}
                className={`w-full flex items-center justify-between px-3 py-2.5 text-xs rounded-xl font-bold transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400'
                    : 'text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-slate-700/60'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <span className="text-base leading-none">{lang.flag}</span>
                  <span>{lang.nativeName}</span>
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

export const MobileLanguagePicker: React.FC = () => {
  const { theme, setSystemLanguage } = useData();

  const languages: Array<{ code: AppTheme['language']; name: string; nativeName: string; flag: string }> = [
    { code: 'ar', name: 'Arabic', nativeName: 'العربية', flag: '🇸🇦' },
    { code: 'so', name: 'Somali', nativeName: 'Soomaali', flag: '🇸🇴' },
    { code: 'en', name: 'English', nativeName: 'English', flag: '🇬🇧' },
    { code: 'am', name: 'Amharic', nativeName: 'አማርኛ', flag: '🇪🇹' },
  ];

  return (
    <div className="grid grid-cols-2 gap-1.5 w-full">
      {languages.map((lang) => {
        const isSelected = (theme.language || 'en') === lang.code;
        return (
          <button
            key={lang.code}
            onClick={() => setSystemLanguage(lang.code)}
            className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold transition-all border ${
              isSelected
                ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200/60 dark:border-slate-700/60 hover:bg-slate-200/70 dark:hover:bg-slate-700'
            }`}
          >
            <span>{lang.flag}</span>
            <span className="truncate">{lang.nativeName}</span>
          </button>
        );
      })}
    </div>
  );
};
