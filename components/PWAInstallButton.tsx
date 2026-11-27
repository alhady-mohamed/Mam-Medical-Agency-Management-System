import React, { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { Download, Smartphone, X, CheckCircle2, Share, PlusSquare } from 'lucide-react';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'full' | 'subtle' | 'toolbar';
  className?: string;
  lang?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'compact',
  className = '',
  lang = 'so',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [isInstalling, setIsInstalling] = useState(false);

  // Suppress completely if already installed and running standalone
  if (isInstalled) {
    return null;
  }

  const handleInstallClick = async () => {
    setIsInstalling(true);
    try {
      await install();
    } finally {
      setIsInstalling(false);
    }
  };

  const labels = {
    so: {
      install: 'Soo Degso App-ka',
      installShort: 'Install App',
      installIOS: 'Ku shubo iPhone/iPad',
      iosTitle: 'Ku shubitaanka iPhone ama iPad',
      iosStep1: 'Taabo badhanka Share ee hoose ee Safari toolbar-ka.',
      iosStep2: 'Hoos u deg oo taabo "Add to Home Screen" (Ku dar Shaashadda Hore).',
      iosStep3: 'Kadib taabo "Add" si aad ugu furato sidii App madax-bannaan oo offline ah.',
      close: 'Xidh',
      desktopPwa: 'Ku shubo Kombiyuutarka / Taleefanka',
    },
    en: {
      install: 'Install Application',
      installShort: 'Install App',
      installIOS: 'Install on iOS',
      iosTitle: 'Install on iPhone / iPad',
      iosStep1: 'Tap the Share button in the Safari toolbar.',
      iosStep2: 'Scroll down and select "Add to Home Screen".',
      iosStep3: 'Tap "Add" in the top right to run as a standalone app.',
      close: 'Close',
      desktopPwa: 'Install on Desktop / Mobile',
    },
    ar: {
      install: 'تثبيت التطبيق',
      installShort: 'تثبيت',
      installIOS: 'تثبيت على iOS',
      iosTitle: 'تثبيت على أجهزة iPhone / iPad',
      iosStep1: 'اضغط على زر المشاركة (Share) في شريط سفاري.',
      iosStep2: 'قم بالتمرير واضغط على "إضافة إلى الصفحة الرئيسية".',
      iosStep3: 'اضغط على "إضافة" لفتح النظام كتطبيق مستقل بدون إنترنت.',
      close: 'إغلاق',
      desktopPwa: 'تثبيت على جهازك',
    },
  };

  const curr = labels[lang as keyof typeof labels] || labels.so;

  // Chromium / Android / Edge / Desktop flow
  if (isInstallable) {
    if (variant === 'toolbar') {
      return (
        <button
          type="button"
          onClick={handleInstallClick}
          disabled={isInstalling}
          title={curr.desktopPwa}
          className={`h-8 inline-flex items-center gap-1.5 px-2.5 rounded-lg text-xs font-semibold bg-primary text-white shadow-2xs hover:opacity-90 active:scale-[0.98] transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 ${className}`}
        >
          <Download size={14} className={isInstalling ? 'animate-bounce shrink-0' : 'shrink-0'} />
          <span>{curr.installShort}</span>
        </button>
      );
    }

    if (variant === 'compact') {
      return (
        <button
          onClick={handleInstallClick}
          disabled={isInstalling}
          title={curr.desktopPwa}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-primary text-white shadow-sm hover:opacity-90 active:scale-95 transition-all cursor-pointer ${className}`}
        >
          <Download size={14} className={isInstalling ? 'animate-bounce' : ''} />
          <span>{curr.installShort}</span>
        </button>
      );
    }

    return (
      <button
        onClick={handleInstallClick}
        disabled={isInstalling}
        className={`flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider bg-primary text-white shadow-md hover:opacity-95 active:scale-[0.98] transition-all cursor-pointer ${className}`}
      >
        <Download size={16} />
        <span>{curr.install}</span>
      </button>
    );
  }

  // iOS Safari flow
  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={
            variant === 'toolbar'
              ? `h-8 inline-flex items-center gap-1.5 px-2.5 rounded-lg text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-white dark:hover:bg-slate-800 hover:shadow-2xs transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 ${className}`
              : `inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-700 transition cursor-pointer ${className}`
          }
        >
          <Smartphone size={14} className="shrink-0" />
          <span>{curr.installIOS}</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl text-start space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-primary font-bold">
                  <Smartphone size={20} />
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">{curr.iosTitle}</h3>
                </div>
                <button
                  onClick={() => setShowIOSGuide(false)}
                  className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 transition cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="space-y-3 text-xs text-slate-600 dark:text-slate-300">
                <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                  <div className="p-1.5 bg-blue-100 dark:bg-blue-900/40 text-blue-600 rounded-lg shrink-0">
                    <Share size={16} />
                  </div>
                  <div>
                    <strong className="block text-slate-900 dark:text-slate-100 font-semibold mb-0.5">Tallaabada 1aad:</strong>
                    <span>{curr.iosStep1}</span>
                  </div>
                </div>

                <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                  <div className="p-1.5 bg-purple-100 dark:bg-purple-900/40 text-purple-600 rounded-lg shrink-0">
                    <PlusSquare size={16} />
                  </div>
                  <div>
                    <strong className="block text-slate-900 dark:text-slate-100 font-semibold mb-0.5">Tallaabada 2aad:</strong>
                    <span>{curr.iosStep2}</span>
                  </div>
                </div>

                <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900/40 text-emerald-800 dark:text-emerald-300">
                  <CheckCircle2 size={16} className="text-emerald-600 shrink-0 mt-0.5" />
                  <div>{curr.iosStep3}</div>
                </div>
              </div>

              <button
                onClick={() => setShowIOSGuide(false)}
                className="w-full py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold text-xs transition cursor-pointer"
              >
                {curr.close}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  // Fallback for browsers that support install or when prompt is ready
  return null;
};
