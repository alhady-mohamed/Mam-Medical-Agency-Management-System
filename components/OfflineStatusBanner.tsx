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
  Layers,
  Radio
} from 'lucide-react';

interface OfflineStatusBannerProps {
  lang?: string;
}

export const OfflineStatusBanner: React.FC<OfflineStatusBannerProps> = ({ lang = 'so' }) => {
  const { isOnline } = useOnlineStatus();
  const { queue, pendingCount, isSyncing, lastSyncResult, triggerSync } = useOfflineSync();
  const [showSyncSuccess, setShowSyncSuccess] = useState(false);
  const [syncedCountDisplay, setSyncedCountDisplay] = useState(0);

  // User controls: allows minimizing/collapsing or dismissing the offline section
  // Default is collapsed if user has previously minimized or closed in this session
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

  // Listen for global event to open or toggle the panel from anywhere (e.g. Header badge)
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
      offlineTitle: 'Offline Mode (Internet La\'aan)',
      offlineDesc: 'Xidhiidhka internet-ka wuu go\'an yahay. Nidaamku wuxuu si buuxda ugu shaqeynayaa xogta keydsan (PWA Cache).',
      syncingTitle: 'Dib baa loo xidhiidhay!',
      syncingDesc: 'Xogta offline-ka waxaa dib loogu sync-garaynayaa database-ka dhexe...',
      syncSuccessTitle: 'Xogta waa la sync-gareeyay!',
      syncSuccessDesc: 'Dhammaan isbeddelladii waxay si guul leh ugu xidhmeen server-ka.',
      syncNow: 'Hadda Sync-garee',
      syncing: 'Waa la dirayaa...',
      serviceWorkerActive: 'Service Worker Active',
      pendingRecords: 'Bukaan Sugaya Sync',
      collapse: 'Yaree / Laab',
      expand: 'Fur xogta offline-ka',
      close: 'Xidh (Qari)',
      reopen: 'Guji si aad u furto xogta offline-ka'
    },
    en: {
      offlineTitle: 'Offline Mode Active',
      offlineDesc: 'Internet connection is lost. The application is running seamlessly with cached local data (PWA Offline).',
      syncingTitle: 'Reconnected!',
      syncingDesc: 'Synchronizing latest records with the central database...',
      syncSuccessTitle: 'Synchronized!',
      syncSuccessDesc: 'All institutional data is completely synchronized.',
      syncNow: 'Sync Now',
      syncing: 'Syncing...',
      serviceWorkerActive: 'Service Worker Active',
      pendingRecords: 'Queued Records',
      collapse: 'Collapse',
      expand: 'Expand offline panel',
      close: 'Close (Hide)',
      reopen: 'Click to expand offline & sync status'
    },
    ar: {
      offlineTitle: 'وضع عدم الاتصال (Offline)',
      offlineDesc: 'انقطع اتصال الإنترنت. النظام يعمل بكفاءة عبر البيانات المخزنة محلياً.',
      syncingTitle: 'تم استعادة الاتصال!',
      syncingDesc: 'جاري مزامنة السجلات مع الخادم المركزي...',
      syncSuccessTitle: 'تمت المزامنة بنجاح!',
      syncSuccessDesc: 'تم تحديث كافة البيانات بنجاح.',
      syncNow: 'مزامنة الآن',
      syncing: 'جاري المزامنة...',
      serviceWorkerActive: 'Service Worker نشط',
      pendingRecords: 'سجلات بانتظار المزامنة',
      collapse: 'تصغير',
      expand: 'عرض تفاصيل عدم الاتصال',
      close: 'إغلاق',
      reopen: 'انقر لفتح تفاصيل عدم الاتصال والمزامنة'
    },
    am: {
      offlineTitle: 'ከመስመር ውጭ (Offline)',
      offlineDesc: 'የበይነመረብ ግንኙነት ተቋርጧል። መተግበሪያው በአካባቢያዊ መረጃ ይሰራል።',
      syncingTitle: 'ግንኙነት ተመልሷል!',
      syncingDesc: 'መረጃዎች ከማዕከላዊ ዳታቤዝ ጋር እየተመሳሰሉ ነው...',
      syncSuccessTitle: 'ተመሳስሏል!',
      syncSuccessDesc: 'ሁሉም መረጃዎች በተሳካ ሁኔታ ተመሳስለዋል።',
      syncNow: 'አሁን አመሳስል',
      syncing: 'በማመሳሰል ላይ...',
      serviceWorkerActive: 'Service Worker Active',
      pendingRecords: 'የሚጠበቁ መረጃዎች',
      collapse: 'አሳንስ',
      expand: 'ክፈት',
      close: 'ዝጋ',
      reopen: 'ዝርዝሩን ለመክፈት ጠቅ ያድርጉ'
    }
  };

  const t = texts[lang as keyof typeof texts] || texts.so;
  const isRTL = lang === 'ar';

  // Condition to show anything: offline, syncing, or has pending queue items to sync
  const shouldShowWidget = !isOnline || isSyncing || pendingCount > 0;

  // Case: Sync Success Toast (floating non-blocking top-end or bottom-end toast)
  if (showSyncSuccess) {
    return (
      <div 
        role="status"
        aria-live="polite"
        className="fixed bottom-5 end-5 z-50 flex items-center gap-3 px-4 py-3 rounded-2xl bg-emerald-600 dark:bg-emerald-700 text-white shadow-2xl shadow-emerald-950/40 text-xs font-semibold animate-in slide-in-from-bottom-3 duration-300 border border-emerald-400/30 max-w-sm"
        dir={isRTL ? 'rtl' : 'ltr'}
      >
        <div className="p-2 bg-emerald-500/30 rounded-xl shrink-0">
          <CheckCircle2 size={18} className="text-white" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-black text-sm">{t.syncSuccessTitle}</p>
          <p className="text-[11px] text-emerald-100 truncate">
            {syncedCountDisplay > 0
              ? (lang === 'so' ? `${syncedCountDisplay} diiwaan bukaan ayaa toos loo sync-gareeyay.` : `${syncedCountDisplay} records synced successfully.`)
              : t.syncSuccessDesc}
          </p>
        </div>
        <button 
          onClick={() => setShowSyncSuccess(false)}
          className="p-1 rounded-lg text-emerald-200 hover:text-white hover:bg-emerald-500/30 transition-colors"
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

  // If the user closed or minimized it: render a small, elegant floating pill button at the bottom corner
  // It NEVER takes over or blocks the header, and the user can click it anytime to re-open (soo furi karaa)
  if (isCollapsed || isDismissed) {
    return (
      <aside 
        aria-label="Offline status trigger"
        className="fixed bottom-5 end-5 z-50 animate-in fade-in zoom-in-95 duration-200"
        dir={isRTL ? 'rtl' : 'ltr'}
      >
        <button
          type="button"
          onClick={handleReopen}
          className={`
            group flex items-center gap-2.5 px-3.5 py-2 rounded-full shadow-xl border backdrop-blur-md transition-all hover:scale-105 active:scale-95 cursor-pointer text-xs font-black
            ${!isOnline 
              ? 'bg-amber-600/95 hover:bg-amber-600 text-white border-amber-400/40 shadow-amber-950/30' 
              : isSyncing 
              ? 'bg-indigo-600/95 hover:bg-indigo-600 text-white border-indigo-400/40 shadow-indigo-950/30'
              : 'bg-slate-900/90 hover:bg-slate-900 text-slate-100 border-slate-700 shadow-slate-950/40'
            }
          `}
          title={t.reopen}
        >
          <span className="relative flex h-2.5 w-2.5">
            <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${!isOnline ? 'bg-amber-300' : 'bg-emerald-400'}`}></span>
            <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${!isOnline ? 'bg-amber-200' : 'bg-emerald-400'}`}></span>
          </span>

          {!isOnline ? (
            <WifiOff size={15} className="shrink-0 text-amber-200" />
          ) : isSyncing ? (
            <RefreshCw size={15} className="shrink-0 animate-spin text-indigo-200" />
          ) : (
            <Database size={15} className="shrink-0 text-slate-300" />
          )}

          <span className="truncate max-w-[140px] sm:max-w-none">
            {!isOnline ? (lang === 'so' ? 'Offline Mode' : 'Offline') : isSyncing ? (lang === 'so' ? 'Sync socda...' : 'Syncing...') : 'Offline Vault'}
          </span>

          {pendingCount > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-black/30 border border-white/20 text-[10px] font-mono font-bold text-white">
              {pendingCount}
            </span>
          )}

          <ChevronUp size={14} className="opacity-75 group-hover:-translate-y-0.5 transition-transform" />
        </button>
      </aside>
    );
  }

  // Expanded Floating Card (Floats non-intrusively in the bottom corner instead of hijacking the header)
  return (
    <aside 
      role="region"
      aria-label="Offline and Sync Management Panel"
      className="fixed bottom-5 end-5 z-50 max-w-sm sm:max-w-md w-[calc(100vw-2.5rem)] animate-in slide-in-from-bottom-4 duration-300"
      dir={isRTL ? 'rtl' : 'ltr'}
    >
      <div 
        className={`
          rounded-3xl shadow-2xl backdrop-blur-xl border p-4.5 transition-all text-white
          ${!isOnline 
            ? 'bg-gradient-to-br from-amber-700 via-amber-800 to-amber-900 border-amber-500/40 shadow-amber-950/50' 
            : isSyncing 
            ? 'bg-gradient-to-br from-indigo-700 via-blue-800 to-slate-900 border-indigo-400/40 shadow-indigo-950/50'
            : 'bg-gradient-to-br from-slate-800 via-slate-900 to-slate-950 border-slate-700 shadow-black/60'
          }
        `}
      >
        {/* Top Header Row of Card */}
        <div className="flex items-center justify-between gap-3 pb-2.5 border-b border-white/15">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className={`p-2 rounded-xl shrink-0 ${!isOnline ? 'bg-amber-500/30 text-amber-200' : 'bg-indigo-500/30 text-indigo-200'}`}>
              {!isOnline ? (
                <WifiOff size={18} className="animate-pulse" />
              ) : isSyncing ? (
                <RefreshCw size={18} className="animate-spin" />
              ) : (
                <Database size={18} />
              )}
            </div>
            <div className="min-w-0">
              <h4 className="text-xs font-black tracking-wide uppercase truncate">
                {!isOnline ? t.offlineTitle : isSyncing ? t.syncingTitle : 'Offline Sync Manager'}
              </h4>
              <span className="text-[10px] font-bold opacity-80 flex items-center gap-1.5">
                <span className={`w-1.5 h-1.5 rounded-full ${!isOnline ? 'bg-amber-300 animate-ping' : 'bg-emerald-400'}`}></span>
                <span>{t.serviceWorkerActive}</span>
              </span>
            </div>
          </div>

          {/* Close & Minimize Action Buttons */}
          <div className="flex items-center gap-1 shrink-0">
            {/* Collapse/Minimize Button */}
            <button
              type="button"
              onClick={handleToggleCollapse}
              className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white/80 hover:text-white transition-all cursor-pointer"
              title={t.collapse}
              aria-label={t.collapse}
            >
              <ChevronDown size={16} />
            </button>

            {/* Close/Dismiss Button */}
            <button
              type="button"
              onClick={handleDismiss}
              className="p-1.5 rounded-xl bg-white/10 hover:bg-rose-500/80 text-white/80 hover:text-white transition-all cursor-pointer"
              title={t.close}
              aria-label={t.close}
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Card Body */}
        <div className="pt-3 space-y-3">
          <p className="text-xs text-white/90 leading-relaxed">
            {!isOnline 
              ? t.offlineDesc 
              : isSyncing 
              ? (pendingCount > 0 
                  ? (lang === 'so' ? `Waxaa la sync-gareynayaa ${pendingCount} diiwaan bukaan oo offline lagu qoray...` : `Synchronizing ${pendingCount} offline records...`)
                  : t.syncingDesc)
              : (lang === 'so' ? 'Qalabku hadda wuu online yahay. Waxaad xogta ku dari kartaa si toos ah.' : 'Device is online. Ready for live operations.')}
          </p>

          {/* Pending records row & Sync button */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            {pendingCount > 0 ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/40 border border-white/20 text-white font-bold text-[11px]">
                <Database size={12} className="text-amber-300" />
                <span>{pendingCount} {t.pendingRecords}</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-300/30 text-emerald-200 font-semibold text-[11px]">
                <CheckCircle2 size={12} />
                <span>{lang === 'so' ? 'Dhammaan waa synced' : 'All synced'}</span>
              </span>
            )}

            {isOnline && pendingCount > 0 && (
              <button
                type="button"
                onClick={handleManualSync}
                disabled={isSyncing}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white text-slate-900 hover:bg-white/90 font-black text-xs uppercase tracking-wider transition-all shadow-md active:scale-95 cursor-pointer disabled:opacity-50"
              >
                {isSyncing ? (
                  <>
                    <RefreshCw size={12} className="animate-spin text-indigo-600" />
                    <span>{t.syncing}</span>
                  </>
                ) : (
                  <>
                    <CloudUpload size={13} className="text-indigo-600" />
                    <span>{t.syncNow}</span>
                  </>
                )}
              </button>
            )}
          </div>

          {/* Quick Footer hint */}
          <div className="pt-2 border-t border-white/10 flex items-center justify-between text-[10px] text-white/70">
            <span>{lang === 'so' ? 'Wax dhibaato ah ma keeneyso hadaad xirto' : 'Safe to dismiss anytime'}</span>
            <button
              type="button"
              onClick={handleToggleCollapse}
              className="underline hover:text-white transition-colors cursor-pointer"
            >
              {lang === 'so' ? 'Yaree daaqadda' : 'Minimize to pill'}
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
};
