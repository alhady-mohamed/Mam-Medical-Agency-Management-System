import React from 'react';

export interface HeaderTabItem<T extends string = string> {
  id: T;
  label: string;
  icon?: React.ElementType;
  badge?: number;
}

interface HeaderTabBarProps<T extends string = string> {
  tabs: HeaderTabItem<T>[];
  activeTab: T;
  onChange: (id: T) => void;
  primaryColor?: string;
}

export function HeaderTabBar<T extends string = string>({
  tabs,
  activeTab,
  onChange,
  primaryColor = '#1e40af',
}: HeaderTabBarProps<T>) {
  if (tabs.length === 0) return null;
  const accent = primaryColor || '#1e40af';

  return (
    <div className="pt-3 border-t border-slate-100 dark:border-slate-700/80 relative z-10 w-full">
      <div className="flex flex-nowrap items-center gap-1.5 p-1.5 bg-slate-100/85 dark:bg-slate-900/75 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 shadow-inner w-full overflow-x-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChange(tab.id)}
              style={
                isActive
                  ? {
                      backgroundColor: accent,
                      boxShadow: `0 4px 14px ${accent}40`,
                    }
                  : undefined
              }
              className={`flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 sm:py-3 rounded-xl text-xs font-black uppercase tracking-wider transition-all whitespace-nowrap shrink-0 flex-1 cursor-pointer ${
                isActive
                  ? 'text-white'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-white/70 dark:hover:bg-slate-800/70'
              }`}
            >
              {Icon && <Icon size={15} className="shrink-0" />}
              <span>{tab.label}</span>
              {typeof tab.badge === 'number' && tab.badge > 0 && (
                <span
                  className={`px-2 py-0.5 text-[10px] rounded-full font-bold font-mono tabular-nums ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : 'bg-slate-200/90 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
