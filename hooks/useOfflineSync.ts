import { useState, useEffect, useCallback } from 'react';
import { 
  OfflineSyncItem, 
  OfflineSyncAction, 
  Patient 
} from '../types';
import {
  subscribeToOfflineQueue,
  subscribeToSyncStatus,
  enqueuePatientAction,
  processOfflineQueue,
  dismissQueueItem,
  clearAllQueue,
  getPendingQueueCount,
  getPendingQueueItems
} from '../services/offlineSyncService';

export function useOfflineSync() {
  const [queue, setQueue] = useState<OfflineSyncItem[]>(getPendingQueueItems);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [lastSyncResult, setLastSyncResult] = useState<{
    syncedCount: number;
    failedCount: number;
    timestamp: Date;
  } | null>(null);

  useEffect(() => {
    const unsubQueue = subscribeToOfflineQueue((updatedQueue) => {
      setQueue(updatedQueue);
    });

    const unsubStatus = subscribeToSyncStatus((status) => {
      setIsSyncing(status);
    });

    const handleSyncComplete = (event: any) => {
      if (event.detail) {
        setLastSyncResult({
          syncedCount: event.detail.syncedCount || 0,
          failedCount: event.detail.failedCount || 0,
          timestamp: new Date()
        });
      }
    };

    window.addEventListener('medi_bridge_offline_sync_completed', handleSyncComplete);

    return () => {
      unsubQueue();
      unsubStatus();
      window.removeEventListener('medi_bridge_offline_sync_completed', handleSyncComplete);
    };
  }, []);

  const enqueue = useCallback(async (
    action: OfflineSyncAction,
    patient: Patient,
    clinician?: { id?: string; name?: string; role?: string }
  ) => {
    return await enqueuePatientAction(action, patient, clinician);
  }, []);

  const triggerSync = useCallback(async () => {
    const res = await processOfflineQueue();
    setLastSyncResult({
      syncedCount: res.syncedCount,
      failedCount: res.failedCount,
      timestamp: new Date()
    });
    return res;
  }, []);

  const dismiss = useCallback(async (id: string) => {
    await dismissQueueItem(id);
  }, []);

  const clear = useCallback(async () => {
    await clearAllQueue();
  }, []);

  return {
    queue,
    pendingCount: queue.length,
    isSyncing,
    lastSyncResult,
    enqueue,
    triggerSync,
    dismiss,
    clear
  };
}
