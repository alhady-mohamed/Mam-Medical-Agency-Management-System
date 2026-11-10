import React from 'react';

interface HeaderBannerImageProps {
  badgeText?: string;
  className?: string;
}

export const HEADER_BANNER_IMAGE_URL = "/assets/aistudio/welison-franklin-1BcQAROQVXY-unsplash_532fe241.jpg";

export const HeaderBannerImage: React.FC<HeaderBannerImageProps> = ({ 
  badgeText = 'Medi-Bridge Medical Team',
  className = ''
}) => {
  return (
    <div className={`relative shrink-0 flex items-center gap-3 z-10 ${className}`}>
      {/* Featured Medical Image Card */}
      <div className="relative shrink-0 hidden sm:flex items-center group overflow-hidden rounded-2xl border border-slate-200/90 dark:border-slate-700/90 shadow-md hover:shadow-xl transition-all duration-300 hover:border-blue-400 dark:hover:border-blue-500 bg-slate-900">
        <img 
          src={HEADER_BANNER_IMAGE_URL} 
          alt="Medi-Bridge Specialist Clinician with Stethoscope" 
          className="w-36 sm:w-44 md:w-56 lg:w-64 h-20 sm:h-24 md:h-28 lg:h-32 object-cover object-top rounded-2xl transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/25 to-transparent pointer-events-none rounded-2xl" />
        <div className="absolute bottom-2 left-2.5 right-2.5 flex items-center justify-between text-white pointer-events-none z-10">
          <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full bg-blue-600/90 backdrop-blur-md text-white shadow-sm truncate max-w-[170px] border border-white/10">
            {badgeText}
          </span>
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse shrink-0 border border-white/20" title="Active Specialist Council" />
        </div>
      </div>
    </div>
  );
};

export const HeaderBannerWatermarkBg: React.FC = () => {
  return (
    <div 
      className="absolute inset-0 pointer-events-none z-0 bg-cover bg-center bg-no-repeat opacity-[0.07] dark:opacity-[0.14] mix-blend-multiply dark:mix-blend-screen transition-opacity duration-300"
      style={{ backgroundImage: `url(${HEADER_BANNER_IMAGE_URL})` }}
    />
  );
};
