import React from 'react';
import { useData } from '../services/dataService';
import { ShieldCheck } from 'lucide-react';

interface HeaderBannerImageProps {
  badgeText?: string;
  className?: string;
}

export const HEADER_BANNER_IMAGE_URL = "/assets/heeder%20banner%20image.webp";

export const HeaderBannerImage: React.FC<HeaderBannerImageProps> = ({ 
  badgeText,
  className = ''
}) => {
  const { theme } = useData();
  const lang = theme?.language || 'en';

  const defaultBadge = 
    lang === 'so'
      ? 'Dhakhaatiirta Takhasuska'
      : lang === 'ar'
      ? 'الهيئة الطبية والاستشارية'
      : lang === 'am'
      ? 'የስፔሻሊስት ሐኪሞች ቦርድ'
      : 'Specialist Medical Board';

  const displayText = badgeText || defaultBadge;

  return (
    <div className={`relative shrink-0 hidden xl:flex items-center z-10 self-center xl:self-auto ${className}`}>
      {/* Featured Medical Image Card - Hidden on Mobile & Tablet viewports, visible on Desktop (xl: 1280px+) */}
      <div className="relative shrink-0 flex items-center group overflow-hidden rounded-2xl xl:rounded-3xl border border-slate-200/90 dark:border-slate-700/90 shadow-md hover:shadow-xl transition-all duration-300 hover:border-blue-400 dark:hover:border-blue-500 bg-slate-900 ring-1 ring-black/5 dark:ring-white/10">
        <img 
          src={HEADER_BANNER_IMAGE_URL} 
          alt="Medi-Bridge Specialist Clinician Banner" 
          className="w-52 xl:w-60 2xl:w-64 h-26 xl:h-28 2xl:h-32 object-cover object-center brightness-115 contrast-105 transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-slate-950/10 to-transparent pointer-events-none" />
        
        {/* Top subtle badge */}
        <div className="absolute top-2 left-2 right-2 flex items-center justify-between text-white/90 pointer-events-none z-10">
          <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full bg-slate-950/70 backdrop-blur-md border border-white/10 text-emerald-300">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span>24/7 Verified</span>
          </span>
          <span className="p-1 rounded-full bg-slate-950/70 backdrop-blur-md border border-white/10 text-blue-400">
            <ShieldCheck size={11} />
          </span>
        </div>

        {/* Bottom Title Badge */}
        <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between text-white pointer-events-none z-10">
          <span className="text-[10px] xl:text-[11px] font-black uppercase tracking-wider px-2.5 py-1 rounded-xl bg-blue-600/90 backdrop-blur-md text-white shadow-sm truncate max-w-[170px] border border-white/20">
            {displayText}
          </span>
        </div>
      </div>
    </div>
  );
};

export const HeaderBannerWatermarkBg: React.FC = () => {
  return (
    <div 
      aria-hidden="true"
      className="absolute inset-0 pointer-events-none z-0 bg-cover bg-center bg-no-repeat opacity-[0.32] dark:opacity-[0.42] brightness-120 contrast-105 mix-blend-overlay dark:mix-blend-screen transition-opacity duration-300"
      style={{ backgroundImage: `url("${HEADER_BANNER_IMAGE_URL}")` }}
    />
  );
};
