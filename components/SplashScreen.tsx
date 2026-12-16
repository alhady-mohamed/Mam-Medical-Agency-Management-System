import React, { useEffect, useRef, useState } from 'react';
import { useData } from '../services/dataService';

interface SplashScreenProps {
  onComplete?: () => void;
  minDurationMs?: number;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ 
  onComplete,
  minDurationMs = 1200 
}) => {
  const { isDatabaseReady, dbSyncProgress } = useData();
  const [minTimeElapsed, setMinTimeElapsed] = useState(false);
  const [isFadingOut, setIsFadingOut] = useState(false);
  const [isDone, setIsDone] = useState(false);
  const [progress, setProgress] = useState(25);

  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const hasStartedExitRef = useRef(false);
  const exitTimerRef = useRef<number | null>(null);
  const doneTimerRef = useRef<number | null>(null);

  // Minimum display duration to ensure smooth visual transition
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setMinTimeElapsed(true);
    }, minDurationMs);
    return () => window.clearTimeout(timer);
  }, [minDurationMs]);

  // Cleanup exit timers only on unmount so parent re-renders cannot cancel the fade-out
  useEffect(() => {
    return () => {
      if (exitTimerRef.current !== null) window.clearTimeout(exitTimerRef.current);
      if (doneTimerRef.current !== null) window.clearTimeout(doneTimerRef.current);
    };
  }, []);

  // Synchronize with database progress strictly monotonic
  useEffect(() => {
    if (dbSyncProgress > 0) {
      setProgress(prev => Math.max(prev, dbSyncProgress));
    }
  }, [dbSyncProgress]);

  // Forward creep while waiting for Firestore
  useEffect(() => {
    if (isDatabaseReady) {
      setProgress(100);
      return;
    }

    const interval = window.setInterval(() => {
      setProgress(prev => {
        if (prev >= 94) return prev;
        const remaining = 94 - prev;
        const delta = Math.max(0.15, remaining * 0.03);
        return Math.min(94, +(prev + delta).toFixed(2));
      });
    }, 180);

    return () => window.clearInterval(interval);
  }, [isDatabaseReady]);

  // Smooth one-shot exit once database is ready and minimum time elapsed
  useEffect(() => {
    if (isDatabaseReady && minTimeElapsed && !hasStartedExitRef.current) {
      hasStartedExitRef.current = true;
      setProgress(100);

      exitTimerRef.current = window.setTimeout(() => {
        setIsFadingOut(true);
        doneTimerRef.current = window.setTimeout(() => {
          setIsDone(true);
          onCompleteRef.current?.();
        }, 450);
      }, 250);
    }
  }, [isDatabaseReady, minTimeElapsed]);

  if (isDone) return null;

  return (
    <div 
      className={`fixed inset-0 z-[999999] flex flex-col justify-between items-center select-none overflow-hidden transition-opacity duration-500 ease-out bg-[#070B14] text-white ${
        isFadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      aria-label="Medi-Bridge Enterprise Initializing"
      role="progressbar"
      aria-valuenow={Math.round(progress)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      {/* Top spacer */}
      <div className="h-12 sm:h-16" />

      {/* Center content matching the user screenshot 1:1 */}
      <div className="flex flex-col items-center justify-center text-center px-6 max-w-lg w-full relative z-10">
        
        {/* Circular Glowing Emblem with Medical Cross + ECG Pulse */}
        <div className="relative mb-6 flex items-center justify-center">
          <div 
            className="absolute w-28 h-28 rounded-full pointer-events-none animate-pulse" 
            style={{
              background: 'rgba(2, 132, 199, 0.45)',
              filter: 'blur(28px)'
            }}
          />
          <div 
            className="relative w-[88px] h-[88px] rounded-full flex items-center justify-center"
            style={{
              background: 'linear-gradient(135deg, #0284c7, #1e40af, #0f172a)',
              boxShadow: '0 0 35px rgba(2, 132, 199, 0.5), 0 10px 20px rgba(0, 0, 0, 0.4)',
              border: '1px solid rgba(56, 189, 248, 0.4)'
            }}
          >
            <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2v20M2 12h20" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" />
              <path d="M2 12h4l2.5-4.5 3 9 3-6.5 2 2h7.5" stroke="#10b981" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </div>

        {/* Sleek Slim Progress Track */}
        <div 
          className="w-60 max-w-[80vw] h-[5px] rounded-full overflow-hidden mb-5 relative"
          style={{ background: '#1e293b' }}
        >
          <div 
            className="h-full rounded-full transition-all duration-300 ease-out relative overflow-hidden"
            style={{ 
              width: `${progress}%`,
              background: 'linear-gradient(90deg, #1e40af, #2563eb, #38bdf8)'
            }}
          >
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-pulse" />
          </div>
        </div>

        {/* Brand Name & Clinical Subtitle */}
        <div className="space-y-2">
          <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight leading-none">
            Medi-Bridge Enterprise
          </h1>
          <p className="text-[11px] font-bold tracking-[0.2em] text-[#60a5fa] uppercase">
            ✦ CLINICAL TRIAGE • DIAGNOSTICS • MEDICAL FACILITATION ✦
          </p>
        </div>
      </div>

      {/* Bottom Footer */}
      <div className="w-full px-6 py-5 flex items-center justify-between text-[11px] text-[#64748b] relative z-10 box-border">
        <div>Medi-Bridge Enterprise Cloud · PHI Secured</div>
        <div>
          {isDatabaseReady ? 'Clinical gateway operational' : 'Initializing clinical systems...'}
        </div>
      </div>
    </div>
  );
};
