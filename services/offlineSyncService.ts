/**
 * Medi-Bridge Enterprise Offline Synchronization Engine
 * Service Worker & IndexedDB-backed clinical offline data sync manager.
 * Allows clinicians in the field or with intermittent Wi-Fi/cellular connectivity
 * to record and triage patients offline, queuing mutations for automatic sync.
 */

import { doc, setDoc, deleteDoc } from 'firebase/firestore';
import { db } from './firebase';
import { OfflineSyncItem, OfflineSyncAction, Patient } from '../types';

const DB_NAME = 'medi_bridge_offline_db';
const DB_VERSION = 1;
const STORE_NAME = 'patient_sync_queue';
const LOCAL_STORAGE_FALLBACK_KEY = 'medi_bridge_offline_patient_queue_v1';
const SYNC_TAG = 'sync-patient-records';

// In-memory cache for ultra-fast, zero-latency synchronous access
let memoryQueue: OfflineSyncItem[] = [];
let isSyncInProgress = false;
let dbInstance: IDBDatabase | null = null;
const queueListeners: Set<(queue: OfflineSyncItem[]) => void> = new Set();
const statusListeners: Set<(syncing: boolean) => void> = new Set();

// BroadcastChannel for cross-tab realtime sync notification
let broadcastChannel: BroadcastChannel | null = null;
if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
  try {
    broadcastChannel = new BroadcastChannel('medi_bridge_offline_sync');
    broadcastChannel.onmessage = (event) => {
      if (event.data?.type === 'QUEUE_UPDATED') {
        loadQueueFromStorage().then(notifyListeners);
      } else if (event.data?.type === 'SYNC_COMPLETED') {
        loadQueueFromStorage().then(notifyListeners);
      }
    };
  } catch (err) {
    console.warn('BroadcastChannel not available:', err);
  }
}

/**
 * Open IndexedDB database with fallback handling
 */
function openOfflineDB(): Promise<IDBDatabase> {
  if (dbInstance) return Promise.resolve(dbInstance);

  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      reject(new Error('IndexedDB not supported in this environment'));
      return;
    }

    try {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = (event) => {
        const idb = (event.target as IDBOpenDBRequest).result;
        if (!idb.objectStoreNames.contains(STORE_NAME)) {
          const store = idb.createObjectStore(STORE_NAME, { keyPath: 'id' });
          store.createIndex('status', 'status', { unique: false });
          store.createIndex('createdAt', 'createdAt', { unique: false });
          store.createIndex('patientId', 'patientId', { unique: false });
        }
      };

      request.onsuccess = () => {
        dbInstance = request.result;
        resolve(request.result);
      };

      request.onerror = () => {
        reject(request.error || new Error('Failed to open IndexedDB'));
      };
    } catch (err) {
      reject(err);
    }
  });
}

/**
 * Read all queued items from IndexedDB or localStorage fallback
 */
export async function loadQueueFromStorage(): Promise<OfflineSyncItem[]> {
  try {
    const idb = await openOfflineDB();
    return new Promise((resolve) => {
      const transaction = idb.transaction(STORE_NAME, 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.getAll();

      request.onsuccess = () => {
        const items = (request.result as OfflineSyncItem[]) || [];
        memoryQueue = items.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
        // Mirror to localStorage as durable secondary safety net
        syncToLocalStorageFallback(memoryQueue);
        resolve(memoryQueue);
      };

      request.onerror = () => {
        const fallback = getFromLocalStorageFallback();
        memoryQueue = fallback;
        resolve(fallback);
      };
    });
  } catch {
    const fallback = getFromLocalStorageFallback();
    memoryQueue = fallback;
    return fallback;
  }
}

function getFromLocalStorageFallback(): OfflineSyncItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_FALLBACK_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function syncToLocalStorageFallback(items: OfflineSyncItem[]) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(LOCAL_STORAGE_FALLBACK_KEY, JSON.stringify(items));
  } catch {}
}

/**
 * Save item into IndexedDB and memory queue
 */
async function persistQueueItem(item: OfflineSyncItem): Promise<void> {
  // Update memory first
  const existingIdx = memoryQueue.findIndex(x => x.id === item.id);
  if (existingIdx >= 0) {
    memoryQueue[existingIdx] = item;
  } else {
    memoryQueue.push(item);
  }
  syncToLocalStorageFallback(memoryQueue);

  try {
    const idb = await openOfflineDB();
    await new Promise<void>((resolve, reject) => {
      const transaction = idb.transaction(STORE_NAME, 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const req = store.put(item);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn('Failed to persist to IndexedDB, fallback active:', err);
  }
}

/**
 * Delete item from IndexedDB and memory queue
 */
async function removeQueueItem(id: string): Promise<void> {
  memoryQueue = memoryQueue.filter(x => x.id !== id);
  syncToLocalStorageFallback(memoryQueue);

  try {
    const idb = await openOfflineDB();
    await new Promise<void>((resolve, reject) => {
      const transaction = idb.transaction(STORE_NAME, 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const req = store.delete(id);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn('Failed to delete from IndexedDB:', err);
  }
}

/**
 * Notify all UI components of queue change
 */
function notifyListeners() {
  const pending = memoryQueue.filter(x => x.status === 'pending' || x.status === 'syncing' || x.status === 'failed');
  queueListeners.forEach(listener => {
    try {
      listener([...pending]);
    } catch (e) {
      console.warn('Listener error:', e);
    }
  });

  if (broadcastChannel) {
    try {
      broadcastChannel.postMessage({ type: 'QUEUE_UPDATED', count: pending.length });
    } catch {}
  }

  // Dispatch custom browser event for components not using React hooks
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('medi_bridge_offline_queue_changed', {
      detail: { pendingCount: pending.length, items: pending }
    }));
  }
}

function notifyStatus(isSyncing: boolean) {
  isSyncInProgress = isSyncing;
  statusListeners.forEach(l => {
    try {
      l(isSyncing);
    } catch {}
  });
}

/**
 * Enqueue an offline patient action (Create, Update, Delete)
 */
export async function enqueuePatientAction(
  action: OfflineSyncAction,
  patient: Patient,
  clinician?: { id?: string; name?: string; role?: string }
): Promise<OfflineSyncItem> {
  const patientName = patient.fullName || `${patient.firstName || ''} ${patient.lastName || ''}`.trim() || 'Patient Record';
  const patientCode = patient.patientCode || `MB-PAT-${Date.now().toString().slice(-4)}`;

  const item: OfflineSyncItem = {
    id: `sync_${action.toLowerCase()}_${patient.id || Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    action,
    collection: 'patients',
    patientId: patient.id || `offline_${Date.now()}`,
    patientCode,
    patientName,
    data: {
      ...patient,
      isOfflineDraft: true,
      lastModifiedOffline: new Date().toISOString()
    },
    createdAt: new Date().toISOString(),
    clinicianId: clinician?.id || 'clinician_offline',
    clinicianName: clinician?.name || 'On-Duty Clinician',
    clinicianRole: clinician?.role || 'Medical Officer',
    status: 'pending',
    attempts: 0,
    deviceInfo: typeof navigator !== 'undefined' ? `${navigator.userAgent.slice(0, 60)}` : 'Clinician Device'
  };

  await persistQueueItem(item);
  notifyListeners();

  // Try to register with ServiceWorker Background Sync API if supported
  requestServiceWorkerBackgroundSync();

  // If we happen to be online, trigger sync immediately in the background
  if (typeof navigator !== 'undefined' && navigator.onLine) {
    setTimeout(() => {
      processOfflineQueue().catch(() => {});
    }, 100);
  }

  return item;
}

/**
 * Register background sync tag with active Service Worker
 */
export async function requestServiceWorkerBackgroundSync(): Promise<boolean> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return false;
  }

  try {
    const registration = await navigator.serviceWorker.ready;
    if ('sync' in registration) {
      await (registration as any).sync.register(SYNC_TAG);
      return true;
    } else if (registration.active) {
      // Post message to ServiceWorker to trigger sync when possible
      registration.active.postMessage({
        type: 'TRIGGER_OFFLINE_SYNC',
        tag: SYNC_TAG,
        pendingCount: memoryQueue.filter(x => x.status === 'pending').length
      });
      return true;
    }
  } catch (err) {
    console.warn('Service worker sync registration deferred:', err);
  }
  return false;
}

/**
 * Process all pending offline sync queue items to central Firestore
 */
export async function processOfflineQueue(): Promise<{
  syncedCount: number;
  failedCount: number;
  errors: string[];
}> {
  if (isSyncInProgress) {
    return { syncedCount: 0, failedCount: 0, errors: ['Sync already in progress'] };
  }

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return { syncedCount: 0, failedCount: 0, errors: ['Network offline'] };
  }

  notifyStatus(true);

  // Reload fresh queue from storage
  await loadQueueFromStorage();
  const pendingItems = memoryQueue.filter(x => x.status === 'pending' || x.status === 'failed');

  let syncedCount = 0;
  let failedCount = 0;
  const errors: string[] = [];

  for (const item of pendingItems) {
    try {
      item.status = 'syncing';
      item.attempts += 1;
      await persistQueueItem(item);
      notifyListeners();

      if (item.action === 'DELETE_PATIENT') {
        await deleteDoc(doc(db, 'patients', item.patientId));
      } else {
        // Create or Update Patient
        const cleanedData = {
          ...item.data,
          isOfflineDraft: false,
          offlineSyncedAt: new Date().toISOString(),
          syncedByClinician: item.clinicianName
        };

        // Write directly to central Firestore patients collection
        await setDoc(doc(db, 'patients', item.patientId), cleanedData, { merge: true });

        // Record audit trail in history_actions
        try {
          const auditId = `audit_sync_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
          await setDoc(doc(db, 'history_actions', auditId), {
            id: auditId,
            action: item.action === 'CREATE_PATIENT' ? 'OFFLINE_PATIENT_CREATED' : 'OFFLINE_PATIENT_UPDATED',
            patientCode: item.patientCode,
            patientName: item.patientName,
            patientId: item.patientId,
            timestamp: new Date().toISOString(),
            originalOfflineTime: item.createdAt,
            clinicianId: item.clinicianId,
            clinicianName: item.clinicianName,
            status: 'SUCCESS',
            details: `Clinician offline synchronization completed for ${item.patientName} (${item.patientCode}). Original entry time: ${item.createdAt}.`
          });
        } catch {
          // Non-blocking audit record write
        }
      }

      // Mark as synced and purge from active queue
      item.status = 'synced';
      await removeQueueItem(item.id);
      syncedCount++;
    } catch (err: any) {
      console.error(`Failed to sync item ${item.id}:`, err);
      item.status = 'failed';
      item.errorMessage = err?.message || 'Network sync error';
      await persistQueueItem(item);
      failedCount++;
      errors.push(`${item.patientCode}: ${item.errorMessage}`);
    }
  }

  notifyStatus(false);
  notifyListeners();

  if (broadcastChannel && syncedCount > 0) {
    try {
      broadcastChannel.postMessage({ type: 'SYNC_COMPLETED', syncedCount });
    } catch {}
  }

  if (typeof window !== 'undefined' && syncedCount > 0) {
    window.dispatchEvent(new CustomEvent('medi_bridge_offline_sync_completed', {
      detail: { syncedCount, failedCount }
    }));
  }

  return { syncedCount, failedCount, errors };
}

/**
 * Remove or dismiss an item from the offline sync queue
 */
export async function dismissQueueItem(id: string): Promise<void> {
  await removeQueueItem(id);
  notifyListeners();
}

/**
 * Clear all items in queue (emergency reset)
 */
export async function clearAllQueue(): Promise<void> {
  memoryQueue = [];
  syncToLocalStorageFallback([]);
  try {
    const idb = await openOfflineDB();
    const transaction = idb.transaction(STORE_NAME, 'readwrite');
    transaction.objectStore(STORE_NAME).clear();
  } catch {}
  notifyListeners();
}

/**
 * Subscribe to offline queue changes (for React hooks & components)
 */
export function subscribeToOfflineQueue(callback: (queue: OfflineSyncItem[]) => void): () => void {
  queueListeners.add(callback);
  // Send current state immediately
  const pending = memoryQueue.filter(x => x.status === 'pending' || x.status === 'syncing' || x.status === 'failed');
  callback(pending);

  // Ensure storage is read at least once
  if (memoryQueue.length === 0) {
    loadQueueFromStorage().then(notifyListeners);
  }

  return () => {
    queueListeners.delete(callback);
  };
}

/**
 * Subscribe to sync in-progress status
 */
export function subscribeToSyncStatus(callback: (isSyncing: boolean) => void): () => void {
  statusListeners.add(callback);
  callback(isSyncInProgress);
  return () => {
    statusListeners.delete(callback);
  };
}

/**
 * Get current pending queue count synchronously
 */
export function getPendingQueueCount(): number {
  if (memoryQueue.length === 0) {
    memoryQueue = getFromLocalStorageFallback();
  }
  return memoryQueue.filter(x => x.status === 'pending' || x.status === 'syncing' || x.status === 'failed').length;
}

/**
 * Get current pending queue items synchronously
 */
export function getPendingQueueItems(): OfflineSyncItem[] {
  if (memoryQueue.length === 0) {
    memoryQueue = getFromLocalStorageFallback();
  }
  return memoryQueue.filter(x => x.status === 'pending' || x.status === 'syncing' || x.status === 'failed');
}

/**
 * Initialize automatic background listeners on startup
 */
export function initOfflineSyncEngine() {
  if (typeof window === 'undefined') return;

  // Initial load
  loadQueueFromStorage().then(notifyListeners);

  // Auto-sync whenever internet connectivity is restored
  window.addEventListener('online', () => {
    console.log('[OfflineSync] Network restored. Triggering automatic patient sync...');
    setTimeout(() => {
      processOfflineQueue().catch(console.warn);
    }, 1200);
  });

  // Listen to ServiceWorker messages
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.addEventListener('message', (event) => {
      if (event.data?.type === 'SYNC_REQUESTED' || event.data?.type === 'PWA_ONLINE') {
        processOfflineQueue().catch(console.warn);
      }
    });

    // Try service worker background sync registration when worker becomes ready
    navigator.serviceWorker.ready.then((reg) => {
      requestServiceWorkerBackgroundSync().catch(() => {});
    });
  }

  // Periodic heartbeat: check every 25 seconds if online and pending items exist
  setInterval(() => {
    if (navigator.onLine && getPendingQueueCount() > 0 && !isSyncInProgress) {
      processOfflineQueue().catch(() => {});
    }
  }, 25000);
}
