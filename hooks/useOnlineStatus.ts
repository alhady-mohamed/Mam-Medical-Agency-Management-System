import { useEffect, useState } from 'react';

export interface OnlineStatusState {
  isOnline: boolean;
  wasOffline: boolean;
  isSyncing: boolean;
  lastSyncTime: Date | null;
}

export function useOnlineStatus(): OnlineStatusState {
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [wasOffline, setWasOffline] = useState<boolean>(false);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [lastSyncTime, setLastSyncTime] = useState<Date | null>(new Date());

  useEffect(() => {
    let syncTimer: ReturnType<typeof setTimeout>;

    const handleOnline = () => {
      setIsOnline(true);
      if (wasOffline || !navigator.onLine) {
        setIsSyncing(true);
        // Simulate data synchronization with the server/offline cache
        syncTimer = setTimeout(() => {
          setIsSyncing(false);
          setWasOffline(false);
          setLastSyncTime(new Date());
        }, 2200);
      }
    };

    const handleOffline = () => {
      setIsOnline(false);
      setWasOffline(true);
      setIsSyncing(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      if (syncTimer) clearTimeout(syncTimer);
    };
  }, [wasOffline]);

  return {
    isOnline,
    wasOffline,
    isSyncing,
    lastSyncTime,
  };
}
