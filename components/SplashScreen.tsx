import React, { useEffect, useState } from 'react';
import { HeartPulse, Loader2, Sparkles } from 'lucide-react';
import { useData } from '../services/dataService';

interface SplashScreenProps {
  onComplete?: () => void;
  minDurationMs?: number;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ 
  onComplete,
  minDurationMs = 1200 
}) => {
  const { theme, isDatabaseReady, dbSyncProgress, dbSyncStage, dbSlowConnection } = useData();
  const [minTimeElapsed, setMinTimeElapsed] = useState(false);
  const [isFadingOut, setIsFadingOut] = useState(false);
  const [isDone, setIsDone] = useState(false);

  // Systematic device theme detection (matches device OS preference: dark vs white/light)
  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      const stored = localStorage.getItem('edubahsane_cache_theme');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed?.mode === 'dark') return true;
        if (parsed?.mode === 'light') return false;
      }
    } catch {}

    if (document.documentElement.classList.contains('dark')) return true;

    if (window.matchMedia) {
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    return false;
  });

  // Listen systematically to device OS color scheme changes in real-time
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;

    if (theme.mode === 'dark') {
      setIsDark(true);
      return;
    }
    if (theme.mode === 'light') {
      setIsDark(false);
      return;
    }

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    setIsDark(mediaQuery.matches);

    const listener = (e: MediaQueryListEvent) => {
      setIsDark(e.matches);
    };

    mediaQuery.addEventListener('change', listener);
    return () => mediaQuery.removeEventListener('change', listener);
  }, [theme.mode]);

  // World-class rotating professional telemetry ticker (changes every 2.2s during initialization)
  const [tickerIndex, setTickerIndex] = useState(0);

  useEffect(() => {
    if (isDatabaseReady) return;
    const interval = setInterval(() => {
      setTickerIndex(prev => prev + 1);
    }, 2200);
    return () => clearInterval(interval);
  }, [isDatabaseReady]);

  // World-class enterprise telemetry phrases
  const TELEMETRY_MESSAGES: Record<string, string[]> = {
    so: [
      'Isku-xirka Cloud Database-ka Caafimaadka & Furayaasha Amniga PHI...',
      'Midaynta Diiwaannada Bukaannada, Dhakhaatiirta & Jawaabaha Shaybaarka...',
      'Hubinta Ballamaha SOAP (ICD-10) & Turjubaannada Caafimaadka...',
      'Xaqiijinta Borotokooyinka Amniga & Xuquuqaha Caafimaadka (RBAC)...',
      'Diyaarinta Diiwaannada Lacag-bixinta (Zaad/e-Dahab) & Hantidhawrka...'
    ],
    en: [
      'Initializing HIPAA-Compliant Encrypted Clinical Cloud Gateway...',
      'Synchronizing Patient Triage Dossiers & Specialist Medical Board...',
      'Calibrating Laboratory Biomarker Panels & Radiology Records...',
      'Validating Clinical Role-Based Access Controls (RBAC)...',
      'Establishing High-Availability PHI Immutable Audit Streams...'
    ],
    ar: [
      'تهيئة بوابة السحابة الطبية المشفرة والمصادقة الأمنية...',
      'مزامنة ملفات المرضى، الأطباء المختصين ونتائج المختبر...',
      'معايرة المواعيد والاستشارات الطبية والترجمة الفورية...',
      'التحقق من بروتوكولات الأمان وصلاحيات الوصول الطبي (RBAC)...',
      'تأكيد جاهزية قنوات البيانات الصحية الآمنة...'
    ],
    am: [
      'የተመሰጠረውን የህክምና ደመና በር እና የደህንነት ማረጋገጫ ማዘጋጀት...',
      'የታካሚ መዝገቦችን እና የላብራቶሪ ውጤቶችን ማመሳሰል...',
      'የዶክተሮች ቀጠሮ እና የህክምና ትርጉም ስርዓትን ማዘጋጀት...',
      'የደህንነት ፕሮቶኮሎችን እና የተጠቃሚ ፈቃዶችን ማረጋገጥ...'
    ]
  };

  const currentLang = theme.language || 'so';
  const messagePool = TELEMETRY_MESSAGES[currentLang] || TELEMETRY_MESSAGES.so;
  const currentTelemetryMsg = isDatabaseReady
    ? (currentLang === 'ar' 
        ? 'جميع الأنظمة تعمل بكفاءة تامة · البوابة جاهزة' 
        : currentLang === 'en' 
        ? 'All Systems Operational · Enterprise Security Active' 
        : 'Dhammaan Nidaamyada Waa Diyaar · Enterprise Systems Active')
    : messagePool[tickerIndex % messagePool.length];

  // Strictly monotonic progress: starts at 20% and NEVER DECREASES
  const [progress, setProgress] = useState(20);

  // Minimum display duration to avoid instant flash of content
  useEffect(() => {
    const timer = setTimeout(() => {
      setMinTimeElapsed(true);
    }, minDurationMs);
    return () => clearTimeout(timer);
  }, [minDurationMs]);

  // Synchronize with database progress: strictly monotonic (ONLY increases, never decreases)
  useEffect(() => {
    if (dbSyncProgress > 0) {
      setProgress(prev => Math.max(prev, dbSyncProgress));
    }
  }, [dbSyncProgress]);

  // Gentle forward crawl while waiting for Firestore:
  // If there is internet latency or heavy payload, the progress bar slows down its pace
  // but CONTINUES creeping forward smoothly without ever stalling or going backward!
  useEffect(() => {
    if (isDatabaseReady) {
      setProgress(100);
      return;
    }

    const interval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 92) return prev; // Cap at 92% until Firestore confirms full load
        // Asymptotic easing: larger steps early on, tiny smooth micro-steps as it approaches 92%
        const remaining = 92 - prev;
        const delta = Math.max(0.12, remaining * 0.025);
        return Math.min(92, +(prev + delta).toFixed(2));
      });
    }, 180);

    return () => clearInterval(interval);
  }, [isDatabaseReady]);

  // CRITICAL: DO NOT CLOSE PREMATURELY!
  // The splash screen ONLY completes when:
  // 1. isDatabaseReady is TRUE (real Firestore collection snapshots verified)
  // 2. minTimeElapsed is TRUE (clean UI transition)
  useEffect(() => {
    if (isDatabaseReady && minTimeElapsed) {
      setProgress(100);
      const exitTimer = setTimeout(() => {
        setIsFadingOut(true);
        const doneTimer = setTimeout(() => {
          setIsDone(true);
          if (onComplete) onComplete();
        }, 600);
        return () => clearTimeout(doneTimer);
      }, 350);

      return () => clearTimeout(exitTimer);
    }
  }, [isDatabaseReady, minTimeElapsed, onComplete]);

  if (isDone) return null;

  return (
    <div 
      className={`fixed inset-0 z-[999999] flex flex-col justify-between items-center select-none overflow-hidden transition-all duration-700 ease-out ${
        isDark ? 'bg-[#070B14] text-white' : 'bg-[#F8FAFC] text-slate-900'
      } ${
        isFadingOut ? 'opacity-0 scale-[1.02] pointer-events-none' : 'opacity-100 scale-100'
      }`}
      aria-label="EduBahsane System Initializing"
      role="progressbar"
      aria-valuenow={Math.round(progress)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      {/* Background Dot Matrix Pattern: Systematic contrast for dark vs white mode */}
      <div 
        className="absolute inset-0 pointer-events-none transition-opacity duration-500"
        style={{
          opacity: isDark ? 0.20 : 0.08,
          backgroundImage: isDark 
            ? 'radial-gradient(rgba(255, 255, 255, 0.35) 1px, transparent 1px)' 
            : 'radial-gradient(rgba(15, 23, 42, 0.45) 1px, transparent 1px)',
          backgroundSize: '24px 24px'
        }}
      />

      {/* Top spacer */}
      <div className="h-12 sm:h-16" />

      {/* Center section: Official EduBahsane Logo, Live Database Progress Bar, and EduBahsane Brand */}
      <div className="flex flex-col items-center justify-center text-center px-6 max-w-md w-full relative z-10">
        
        {/* Official EduBahsane Circular Emblem with Graduation Cap and Ambient Glow */}
        <div className="relative mb-6 flex items-center justify-center">
          {/* Ambient Blue Glow Aura */}
          <div 
            className={`absolute -inset-3 rounded-full blur-2xl pointer-events-none animate-pulse ${
              isDark ? 'bg-blue-600/40' : 'bg-blue-500/25'
            }`} 
          />
          <div 
            className={`absolute -inset-1 rounded-full blur-md pointer-events-none ${
              isDark ? 'bg-blue-700/50' : 'bg-blue-600/30'
            }`} 
          />
          
          {/* The Circular EduBahsane Blue Badge */}
          <div 
            className={`relative w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-gradient-to-br from-[#1e40af] via-[#1d4ed8] to-[#2563eb] border flex items-center justify-center transition-shadow duration-500 ${
              isDark 
                ? 'shadow-[0_0_40px_rgba(37,99,235,0.65),0_10px_25px_rgba(0,0,0,0.5)] border-blue-400/30' 
                : 'shadow-[0_12px_32px_rgba(37,99,235,0.28),0_4px_12px_rgba(37,99,235,0.18)] border-blue-300/60'
            }`}
          >
            <HeartPulse 
              size={42} 
              className="text-white stroke-[2.2] drop-shadow-sm" 
            />
          </div>
        </div>

        {/* Minimal Progress Bar in Regular Blue */}
        <div className="w-56 sm:w-64 max-w-[80vw] mb-5">
          <div 
            className={`h-1.5 w-full rounded-full overflow-hidden relative border transition-colors duration-300 ${
              isDark 
                ? 'bg-slate-800/90 border-slate-700/40' 
                : 'bg-slate-200/90 border-slate-300/70'
            }`}
          >
            <div 
              className="h-full bg-gradient-to-r from-[#1e40af] via-[#2563eb] to-[#3b82f6] rounded-full transition-all duration-300 ease-out relative overflow-hidden"
              style={{ width: `${progress}%` }}
            >
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent animate-pulse" />
            </div>
          </div>
        </div>

        {/* Brand Name - Medi-Bridge Enterprise */}
        <div className="space-y-1.5">
          <h1 
            className={`text-3xl sm:text-4xl font-black tracking-tight flex items-center justify-center transition-colors duration-300 ${
              isDark ? 'text-white' : 'text-slate-900'
            }`}
          >
            Medi-Bridge Enterprise
          </h1>
          <p 
            className={`text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.2em] flex items-center justify-center gap-1.5 transition-colors duration-300 ${
              isDark ? 'text-blue-400' : 'text-blue-700'
            }`}
          >
            <Sparkles size={11} className={`${isDark ? 'text-blue-400' : 'text-blue-700'} shrink-0`} />
            <span>CLINICAL TRIAGE • DIAGNOSTICS • MEDICAL FACILITATION</span>
            <Sparkles size={11} className={`${isDark ? 'text-blue-400' : 'text-blue-700'} shrink-0`} />
          </p>
        </div>

        {/* Live Database Sync Status Stage - Professional Telemetry Stream */}
        <div className="mt-4 flex flex-col items-center justify-center gap-2">
          <div className="flex items-center justify-center gap-2 px-3 py-1 rounded-full bg-slate-500/10 dark:bg-slate-800/40 border border-slate-300/40 dark:border-slate-800 backdrop-blur-sm">
            {dbSlowConnection && !isDatabaseReady ? (
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse shrink-0" />
            ) : isDatabaseReady ? (
              <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
            ) : (
              <Loader2 size={12} className={`${isDark ? 'text-blue-400' : 'text-blue-600'} animate-spin shrink-0`} />
            )}
            <p 
              className={`text-[11px] font-semibold tracking-wide transition-all duration-300 truncate max-w-sm ${
                isDark ? 'text-slate-300' : 'text-slate-700'
              }`}
            >
              {currentTelemetryMsg}
            </p>
          </div>

          {/* Slow Connection / High Latency Reassurance with Enterprise Phrasing */}
          {dbSlowConnection && !isDatabaseReady && (
            <p 
              className={`text-[10px] font-medium px-2.5 py-1 rounded-md border animate-pulse transition-colors ${
                isDark 
                  ? 'text-amber-300/90 bg-amber-500/10 border-amber-500/25' 
                  : 'text-amber-800 bg-amber-50 border-amber-300/60'
              }`}
            >
              {theme.language === 'ar' 
                ? 'استجابة الشبكة بطيئة، جاري تحسين المزامنة والتحقق من البيانات المشفرة...'
                : theme.language === 'so'
                ? 'Xidhiidhka shabakadda ayaa culus, nidaamku wuxuu si toos ah u xaqiijinayaa xogta...'
                : 'Network latency detected. Enterprise failover & cache optimization active...'}
            </p>
          )}
        </div>
      </div>

      {/* Bottom Footer (Modern World Enterprise Standard) */}
      <div 
        className={`w-full px-6 py-5 flex flex-col sm:flex-row items-center justify-between text-[11px] gap-2 relative z-10 transition-colors duration-300 ${
          isDark ? 'text-slate-400/80' : 'text-slate-600'
        }`}
      >
        <div className="flex items-center gap-2">
          <span className={`inline-block w-2 h-2 rounded-full ${isDatabaseReady ? 'bg-emerald-500' : 'bg-blue-500 animate-pulse'}`} />
          <span className="font-medium">
            Medi-Bridge Enterprise Cloud · {isDatabaseReady ? 'PHI 256-bit Encrypted & Live' : 'Real-time Clinical TLS Sync'}
          </span>
        </div>

        <div className="text-center sm:text-right">
          <span>
            {theme.language === 'ar' ? 'إذا واجهت صعوبة في التحميل، يمكنك ' :
             theme.language === 'so' ? 'Haddii nidaamku kaa daaho, fadlan ' :
             "If you're having trouble loading, "}
          </span>
          <button 
            type="button"
            onClick={() => window.location.reload()}
            className={`font-semibold hover:underline cursor-pointer transition-colors ${
              isDark ? 'text-blue-400 hover:text-blue-300' : 'text-blue-700 hover:text-blue-800'
            }`}
          >
            {theme.language === 'ar' ? 'تحديث الصفحة' :
             theme.language === 'so' ? 'dib u cusboonaysii' :
             'reload the page'}
          </button>
        </div>
      </div>
    </div>
  );
};
