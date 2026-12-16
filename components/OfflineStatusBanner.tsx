import React, { useState, useEffect } from 'react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { useOfflineSync } from '../hooks/useOfflineSync';
import { 
  WifiOff, 
  RefreshCw, 
  CheckCircle2, 
  Wifi, 
  CloudUpload, 
  Database, 
  X, 
  ChevronDown, 
  ChevronUp, 
  ShieldCheck,
  Zap,
  Radio
} from 'lucide-react';

interface OfflineStatusBannerProps {
  lang?: string;
}

export const OfflineStatusBanner: React.FC<OfflineStatusBannerProps> = ({ lang = 'so' }) => {
  const { isOnline } = useOnlineStatus();
  const { pendingCount, isSyncing, lastSyncResult, triggerSync } = useOfflineSync();
  const [showSyncSuccess, setShowSyncSuccess] = useState(false);
  const [syncedCountDisplay, setSyncedCountDisplay] = useState(0);

  // User controls: allows minimizing/collapsing or dismissing the offline panel
  const [isCollapsed, setIsCollapsed] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem('medi_bridge_offline_collapsed') === 'true';
    } catch {
      return false;
    }
  });

  const [isDismissed, setIsDismissed] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem('medi_bridge_offline_dismissed') === 'true';
    } catch {
      return false;
    }
  });

  // Listen for global event to open or toggle the panel from anywhere
  useEffect(() => {
    const handleOpenOfflinePanel = () => {
      setIsDismissed(false);
      setIsCollapsed(false);
    };
    window.addEventListener('medi_bridge_open_offline_panel', handleOpenOfflinePanel);
    return () => {
      window.removeEventListener('medi_bridge_open_offline_panel', handleOpenOfflinePanel);
    };
  }, []);

  useEffect(() => {
    // When syncing finishes and we have synced items, show brief success toast
    if (lastSyncResult && lastSyncResult.syncedCount > 0) {
      setSyncedCountDisplay(lastSyncResult.syncedCount);
      setShowSyncSuccess(true);
      const timer = setTimeout(() => {
        setShowSyncSuccess(false);
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [lastSyncResult]);

  const handleManualSync = async (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (!isOnline || isSyncing) return;
    const res = await triggerSync();
    if (res.syncedCount > 0) {
      setSyncedCountDisplay(res.syncedCount);
      setShowSyncSuccess(true);
      setTimeout(() => setShowSyncSuccess(false), 4000);
    }
  };

  const handleToggleCollapse = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setIsCollapsed(prev => {
      const next = !prev;
      try {
        sessionStorage.setItem('medi_bridge_offline_collapsed', String(next));
      } catch {}
      return next;
    });
  };

  const handleDismiss = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setIsDismissed(true);
    setIsCollapsed(true);
    try {
      sessionStorage.setItem('medi_bridge_offline_dismissed', 'true');
      sessionStorage.setItem('medi_bridge_offline_collapsed', 'true');
    } catch {}
  };

  const handleReopen = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setIsDismissed(false);
    setIsCollapsed(false);
    try {
      sessionStorage.setItem('medi_bridge_offline_dismissed', 'false');
      sessionStorage.setItem('medi_bridge_offline_collapsed', 'false');
    } catch {}
  };

  const texts = {
    so: {
      offlineTitle: 'Offline Mode Active',
      offlineSubtitle: 'Service Worker & Local Vault',
      offlineDesc: 'Xidhiidhka internet-ka wuu go\'an yahay. Nidaamku wuxuu si toos ah ugu shaqeynayaa xogta keydsan (PWA Offline Vault).',
      syncingTitle: 'Dib baa loo xidhiidhay!',
      syncingSubtitle: 'Auto-Sync Engine Active',
      syncingDesc: 'Xogta offline-ka lagu duubay waxaa dib loogu sync-garaynayaa database-ka dhexe...',
      syncSuccessTitle: 'Sync-gii waa la dhammaystiray!',
      syncSuccessDesc: 'Dhammaan diiwaannadii waxay si guul leh ugu xidhmeen server-ka.',
      syncNow: 'Sync Hadda',
      syncing: 'Waa la dirayaa...',
      serviceWorkerActive: 'PWA Cache Active',
      pendingRecords: 'Bukaan Sugaya Sync',
      collapse: 'Yaree daaqadda',
      close: 'Qari panel-ka',
      reopen: 'Guji si aad u furto xogta offline-ka',
      safeNotice: 'Safely cached on device'
    },
    en: {
      offlineTitle: 'Offline Mode Active',
      offlineSubtitle: 'Service Worker & Local Vault',
      offlineDesc: 'Internet connection is lost. The application is running seamlessly with cached local data (PWA Offline Vault).',
      syncingTitle: 'Reconnected!',
      syncingSubtitle: 'Auto-Sync Engine Active',
      syncingDesc: 'Synchronizing offline dossiers with the central database...',
      syncSuccessTitle: 'Sync Completed!',
      syncSuccessDesc: 'All clinical dossiers are completely synchronized.',
      syncNow: 'Sync Now',
      syncing: 'Syncing...',
      serviceWorkerActive: 'PWA Cache Active',
      pendingRecords: 'Queued Records',
      collapse: 'Collapse panel',
      close: 'Dismiss panel',
      reopen: 'Click to expand offline & sync status',
      safeNotice: 'Safely cached on device'
    },
    ar: {
      offlineTitle: 'وضع عدم الاتصال نشط',
      offlineSubtitle: 'مخزن البيانات المحلي PWA',
      offlineDesc: 'انقطع اتصال الإنترنت. المنظومة تعمل بكفاءة عالية عبر البيانات المشفرة محلياً.',
      syncingTitle: 'تم استعادة الاتصال!',
      syncingSubtitle: 'مزامنة تلقائية نشطة',
      syncingDesc: 'جاري مزامنة السجلات المحلية مع قاعدة البيانات المركزية...',
      syncSuccessTitle: 'تمت المزامنة بنجاح!',
      syncSuccessDesc: 'تمت مزامنة كافة البيانات السريرية بنجاح.',
      syncNow: 'مزامنة الآن',
      syncing: 'جاري المزامنة...',
      serviceWorkerActive: 'PWA Cache Active',
      pendingRecords: 'سجلات بانتظار المزامنة',
      collapse: 'تصغير',
      close: 'إغلاق',
      reopen: 'انقر لعرض حالة المزامنة وعدم الاتصال',
      safeNotice: 'محفوظ بآمان على الجهاز'
    },
    am: {
      offlineTitle: 'ከመስመር ውጭ ይሰራል (Offline)',
      offlineSubtitle: 'Local Vault Active',
      offlineDesc: 'የበይነመረብ ግንኙነት ተቋርጧል። መተግበሪያው በአካባቢያዊ መረጃ በሰላም ይሰራል።',
      syncingTitle: 'ግንኙነት ተመልሷል!',
      syncingSubtitle: 'Auto-Sync Active',
      syncingDesc: 'መረጃዎች ከማዕከላዊ ዳታቤዝ ጋር እየተመሳሰሉ ነው...',
      syncSuccessTitle: 'ተመሳስሏል!',
      syncSuccessDesc: 'ሁሉም መረጃዎች በተሳካ ሁኔታ ተመሳስለዋል።',
      syncNow: 'አሁን አመሳስል',
      syncing: 'በማመሳሰል ላይ...',
      serviceWorkerActive: 'PWA Cache Active',
      pendingRecords: 'የሚጠበቁ መረጃዎች',
      collapse: 'አሳንስ',
      close: 'ዝጋ',
      reopen: 'ዝርዝሩን ለመክፈት ጠቅ ያድርጉ',
      safeNotice: 'በመሣሪያው ላይ በደህና ተቀምጧል'
    }
  };

  const t = texts[lang as keyof typeof texts] || texts.so;
  const isRTL = lang === 'ar';

  const shouldShowWidget = !isOnline || isSyncing || pendingCount > 0;

  // Case: Sync Success Toast (non-blocking notification)
  if (showSyncSuccess) {
    return (
      <div 
        role="status"
        aria-live="polite"
        className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] lg:bottom-6 end-4 sm:end-6 z-40 flex items-center gap-3 px-4 py-3 rounded-2xl bg-slate-900 dark:bg-slate-950 text-white shadow-2xl shadow-black/60 text-xs font-semibold animate-in slide-in-from-bottom-3 duration-300 border border-emerald-500/40 max-w-sm backdrop-blur-2xl"
        dir={isRTL ? 'rtl' : 'ltr'}
      >
        <div className="p-2 bg-emerald-500/20 text-emerald-400 rounded-xl shrink-0 border border-emerald-500/30">
          <CheckCircle2 size={18} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-bold text-sm text-white">{t.syncSuccessTitle}</p>
          <p className="text-[11px] text-slate-300 truncate">
            {syncedCountDisplay > 0
              ? (lang === 'so' ? `${syncedCountDisplay} diiwaan bukaan ayaa si toos ah loo sync-gareeyay.` : `${syncedCountDisplay} records synced successfully.`)
              : t.syncSuccessDesc}
          </p>
        </div>
        <button 
          type="button"
          onClick={() => setShowSyncSuccess(false)}
          className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          title={t.close}
        >
          <X size={15} />
        </button>
      </div>
    );
  }

  if (!shouldShowWidget) {
    return null;
  }

  // Minimized state: Elegant, compact floating glass pill button
  if (isCollapsed || isDismissed) {
    return (
      <aside 
        aria-label="Offline status trigger"
        className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] lg:bottom-6 end-4 sm:end-6 z-40 animate-in fade-in zoom-in-95 duration-200"
        dir={isRTL ? 'rtl' : 'ltr'}
      >
        <button
          type="button"
          onClick={handleReopen}
          className={`
            group flex items-center gap-2.5 px-4 py-2.5 rounded-full shadow-2xl border backdrop-blur-2xl transition-all hover:scale-105 active:scale-95 cursor-pointer text-xs font-bold
            ${!isOnline 
              ? 'bg-slate-900/95 hover:bg-slate-900 text-amber-300 border-amber-500/50 shadow-amber-950/40' 
              : isSyncing 
              ? 'bg-slate-900/95 hover:bg-slate-900 text-sky-300 border-sky-500/50 shadow-sky-950/40'
              : 'bg-slate-900/95 hover:bg-slate-900 text-slate-200 border-slate-700 shadow-slate-950/50'
            }
          `}
          title={t.reopen}
        >
          <span className="relative flex h-2.5 w-2.5 shrink-0">
            <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${!isOnline ? 'bg-amber-400' : 'bg-emerald-400'}`}></span>
            <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${!isOnline ? 'bg-amber-400' : 'bg-emerald-500'}`}></span>
          </span>

          {!isOnline ? (
            <WifiOff size={15} className="shrink-0 text-amber-400" />
          ) : isSyncing ? (
            <RefreshCw size={15} className="shrink-0 animate-spin text-sky-400" />
          ) : (
            <Database size={15} className="shrink-0 text-slate-300" />
          )}

          <span className="truncate max-w-[130px] sm:max-w-none text-white">
            {!isOnline ? (lang === 'so' ? 'Offline Vault Active' : 'Offline Mode') : isSyncing ? (lang === 'so' ? 'Sync socda...' : 'Syncing...') : 'Offline Vault'}
          </span>

          {pendingCount > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-500/40 text-[10px] font-mono font-black text-amber-300">
              {pendingCount}
            </span>
          )}

          <ChevronUp size={14} className="opacity-75 group-hover:-translate-y-0.5 transition-transform text-slate-400" />
        </button>
      </aside>
    );
  }

  // Expanded Floating Glass Card (Enterprise Clinical Styling)
  return (
    <aside 
      role="region"
      aria-label="Offline and Sync Management Panel"
      className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] lg:bottom-6 end-4 sm:end-6 z-40 w-[calc(100vw-2rem)] max-w-sm sm:max-w-md animate-in slide-in-from-bottom-4 duration-300"
      dir={isRTL ? 'rtl' : 'ltr'}
    >
      <div className="rounded-3xl shadow-[0_20px_60px_-15px_rgba(0,0,0,0.7)] backdrop-blur-2xl bg-slate-900/95 dark:bg-slate-950/95 border border-slate-700/80 dark:border-slate-800 p-4 sm:p-5 transition-all text-white relative overflow-hidden">
        
        {/* Subtle Ambient Aura Glow */}
        <div 
          className="absolute -top-12 -end-12 w-36 h-36 rounded-full blur-3xl pointer-events-none opacity-30"
          style={{ backgroundColor: !isOnline ? '#f59e0b' : isSyncing ? '#38bdf8' : '#10b981' }}
        />

        {/* Top Header Row of Card */}
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-800 relative z-10">
          <div className="flex items-center gap-3 min-w-0">
            <div className={`p-2.5 rounded-2xl shrink-0 border ${
              !isOnline 
                ? 'bg-amber-500/15 border-amber-500/30 text-amber-400' 
                : isSyncing 
                ? 'bg-sky-500/15 border-sky-500/30 text-sky-400' 
                : 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400'
            }`}>
              {!isOnline ? (
                <WifiOff size={18} className="animate-pulse" />
              ) : isSyncing ? (
                <RefreshCw size={18} className="animate-spin" />
              ) : (
                <Database size={18} />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h4 className="text-xs font-black tracking-tight text-white uppercase truncate">
                  {!isOnline ? t.offlineTitle : isSyncing ? t.syncingTitle : 'Offline Sync Manager'}
                </h4>
              </div>
              <p className="text-[10px] text-slate-400 font-semibold truncate mt-0.5">
                {!isOnline ? t.offlineSubtitle : isSyncing ? t.syncingSubtitle : t.serviceWorkerActive}
              </p>
            </div>
          </div>

          {/* Action Buttons: Minimize & Close */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleToggleCollapse}
              className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 transition-all cursor-pointer"
              title={t.collapse}
              aria-label={t.collapse}
            >
              <ChevronDown size={15} />
            </button>

            <button
              type="button"
              onClick={handleDismiss}
              className="p-1.5 rounded-xl bg-slate-800 hover:bg-rose-500/20 text-slate-300 hover:text-rose-300 border border-slate-700 hover:border-rose-500/40 transition-all cursor-pointer"
              title={t.close}
              aria-label={t.close}
            >
              <X size={15} />
            </button>
          </div>
        </div>

        {/* Card Body */}
        <div className="pt-3.5 space-y-3 relative z-10">
          <p className="text-xs text-slate-300 leading-relaxed font-normal">
            {!isOnline 
              ? t.offlineDesc 
              : isSyncing 
              ? (pendingCount > 0 
                  ? (lang === 'so' ? `Waxaa la sync-gareynayaa ${pendingCount} diiwaan bukaan oo offline lagu qoray...` : `Synchronizing ${pendingCount} offline dossiers...`)
                  : t.syncingDesc)
              : (lang === 'so' ? 'Qalabku hadda wuu online yahay. Waxaad xogta ku dari kartaa si toos ah.' : 'Device connected. Ready for live operations.')}
          </p>

          {/* Status Badge & Manual Sync Action */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
            {pendingCount > 0 ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 font-bold text-[11px]">
                <Database size={12} className="text-amber-400" />
                <span>{pendingCount} {t.pendingRecords}</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-bold text-[11px]">
                <CheckCircle2 size={13} className="text-emerald-400" />
                <span>{lang === 'so' ? 'Dhammaan Waa Synced' : 'All Synced'}</span>
              </span>
            )}

            {isOnline && pendingCount > 0 && (
              <button
                type="button"
                onClick={handleManualSync}
                disabled={isSyncing}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 active:scale-95 text-slate-950 font-black text-xs uppercase tracking-wider transition-all shadow-md cursor-pointer disabled:opacity-50"
              >
                {isSyncing ? (
                  <>
                    <RefreshCw size={13} className="animate-spin text-slate-950" />
                    <span>{t.syncing}</span>
                  </>
                ) : (
                  <>
                    <CloudUpload size={14} className="text-slate-950" />
                    <span>{t.syncNow}</span>
                  </>
                )}
              </button>
            )}
          </div>

          {/* Card Footer Note */}
          <div className="pt-2.5 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
            <span className="flex items-center gap-1 text-slate-400">
              <ShieldCheck size={13} className="text-emerald-400 shrink-0" />
              <span>{t.safeNotice}</span>
            </span>
            <button
              type="button"
              onClick={handleToggleCollapse}
              className="text-sky-400 hover:text-sky-300 font-semibold underline transition-colors cursor-pointer"
            >
              {lang === 'so' ? 'Yaree daaqadda' : 'Minimize to pill'}
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
};
