import React, { useState, useEffect } from 'react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { useOfflineSync } from '../hooks/useOfflineSync';
import { WifiOff, RefreshCw, CheckCircle2, Wifi, CloudUpload, Database } from 'lucide-react';

interface OfflineStatusBannerProps {
  lang?: string;
}

export const OfflineStatusBanner: React.FC<OfflineStatusBannerProps> = ({ lang = 'so' }) => {
  const { isOnline, wasOffline } = useOnlineStatus();
  const { queue, pendingCount, isSyncing, lastSyncResult, triggerSync } = useOfflineSync();
  const [showSyncSuccess, setShowSyncSuccess] = useState(false);
  const [syncedCountDisplay, setSyncedCountDisplay] = useState(0);

  useEffect(() => {
    // When syncing finishes and we're back online with synced items, show success pill
    if (lastSyncResult && lastSyncResult.syncedCount > 0) {
      setSyncedCountDisplay(lastSyncResult.syncedCount);
      setShowSyncSuccess(true);
      const timer = setTimeout(() => {
        setShowSyncSuccess(false);
      }, 4500);
      return () => clearTimeout(timer);
    }
  }, [lastSyncResult]);

  const handleManualSync = async () => {
    if (!isOnline) return;
    const res = await triggerSync();
    if (res.syncedCount > 0) {
      setSyncedCountDisplay(res.syncedCount);
      setShowSyncSuccess(true);
      setTimeout(() => setShowSyncSuccess(false), 4000);
    }
  };

  const texts = {
    so: {
      offlineTitle: 'Offline Mode (Internet La\'aan)',
      offlineDesc: 'Xidhiidhka internet-ka wuu go\'an yahay. Nidaamku wuxuu si buuxda ugu shaqeynayaa xogta keydsan (PWA Cache).',
      syncingTitle: 'Dib baa loo xidhiidhay!',
      syncingDesc: 'Xogta waxaa dib loogu sync-garaynayaa database-ka dhexe...',
      syncSuccessTitle: 'Xogta waa la sync-gareeyay!',
      syncSuccessDesc: 'Dhammaan isbeddelladii waxay si guul leh ugu xidhmeen server-ka.',
      syncNow: 'Dib u Sync-garee',
      lastSynced: 'Markii u dambeysay:',
    },
    en: {
      offlineTitle: 'Offline Mode Active',
      offlineDesc: 'Internet connection is lost. The application is running seamlessly with cached local data (PWA Offline).',
      syncingTitle: 'Reconnected!',
      syncingDesc: 'Synchronizing latest records with the central database...',
      syncSuccessTitle: 'Synchronized!',
      syncSuccessDesc: 'All institutional data is completely synchronized.',
      syncNow: 'Sync Now',
      lastSynced: 'Last sync:',
    },
    ar: {
      offlineTitle: 'وضع عدم الاتصال (Offline)',
      offlineDesc: 'انقطع اتصال الإنترنت. النظام يعمل بكفاءة عبر البيانات المخزنة محلياً.',
      syncingTitle: 'تم استعادة الاتصال!',
      syncingDesc: 'جاري مزامنة السجلات مع الخادم المركزي...',
      syncSuccessTitle: 'تمت المزامنة بنجاح!',
      syncSuccessDesc: 'تم تحديث كافة البيانات بنجاح.',
      syncNow: 'مزامنة الآن',
      lastSynced: 'آخر مزامنة:',
    },
  };

  const t = texts[lang as keyof typeof texts] || texts.so;

  // Case 1: When offline
  if (!isOnline) {
    return (
      <div 
        role="status"
        aria-live="polite"
        className="fixed top-0 inset-x-0 z-50 bg-gradient-to-r from-amber-600 via-amber-700 to-amber-800 text-white shadow-lg animate-in slide-in-from-top duration-300"
      >
        <div className="max-w-7xl mx-auto px-4 py-2.5 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2.5">
            <span className="p-1.5 bg-amber-500/30 rounded-lg shrink-0 animate-pulse">
              <WifiOff size={16} />
            </span>
            <div>
              <span className="font-bold uppercase tracking-wider">{t.offlineTitle}: </span>
              <span className="text-amber-100">{t.offlineDesc}</span>
            </div>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            {pendingCount > 0 && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-950/60 border border-amber-400/40 text-amber-200 font-bold text-[11px] shadow-sm">
                <Database size={12} className="text-amber-300" />
                <span>{pendingCount} {lang === 'so' ? 'Bukaan Sugaya Sync' : `${pendingCount} Queued Records`}</span>
              </span>
            )}
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/20 border border-amber-300/30 font-semibold text-[11px]">
              <span className="w-2 h-2 rounded-full bg-amber-300 animate-ping" />
              Service Worker Active
            </span>
          </div>
        </div>
      </div>
    );
  }

  // Case 2: When syncing after reconnecting or manual sync
  if (isSyncing) {
    return (
      <div 
        role="status"
        aria-live="polite"
        className="fixed top-0 inset-x-0 z-50 bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 text-white shadow-lg animate-in slide-in-from-top duration-300"
      >
        <div className="max-w-7xl mx-auto px-4 py-2 sm:px-6 flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2.5">
            <RefreshCw size={15} className="animate-spin text-blue-200 shrink-0" />
            <div>
              <span className="font-bold">{t.syncingTitle} </span>
              <span className="text-blue-100">
                {pendingCount > 0 
                  ? (lang === 'so' ? `Waxaa la sync-gareynayaa ${pendingCount} diiwaan bukaan oo offline lagu qoray...` : `Synchronizing ${pendingCount} offline patient records...`)
                  : t.syncingDesc}
              </span>
            </div>
          </div>
          <span className="text-[10px] font-bold uppercase tracking-wider bg-white/20 px-2 py-0.5 rounded-full">
            Service Worker Auto-Sync
          </span>
        </div>
      </div>
    );
  }

  // Case 3: Sync Success Toast after coming back online
  if (showSyncSuccess) {
    return (
      <div 
        role="status"
        aria-live="polite"
        className="fixed top-3 end-4 z-50 flex items-center gap-2.5 px-4 py-2.5 rounded-2xl bg-emerald-600 text-white shadow-xl shadow-emerald-900/30 text-xs font-semibold animate-in slide-in-from-top-2 duration-300"
      >
        <CheckCircle2 size={16} className="text-emerald-200 shrink-0" />
        <div>
          <p className="font-bold">{t.syncSuccessTitle}</p>
          <p className="text-[11px] text-emerald-100">
            {syncedCountDisplay > 0
              ? (lang === 'so' ? `${syncedCountDisplay} diiwaan bukaan ayaa si toos ah loogu diray database-ka dhexe.` : `${syncedCountDisplay} patient records were synced to central database.`)
              : t.syncSuccessDesc}
          </p>
        </div>
      </div>
    );
  }

  return null;
};
