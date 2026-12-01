/**
 * Service Worker Lifecycle & Registration Service for Medi-Bridge Enterprise
 * Handles PWA registration, auto-update checks, background sync registration,
 * and service worker message communication for offline clinical workflows.
 */

import { registerSW } from 'virtual:pwa-register';
import { requestServiceWorkerBackgroundSync, processOfflineQueue } from './offlineSyncService';

let updateSWFn: ((reloadPage?: boolean) => Promise<void>) | null = null;

export function initServiceWorker() {
  if (typeof window === 'undefined') return;

  if ('serviceWorker' in navigator) {
    if (import.meta.env.DEV) {
      navigator.serviceWorker.getRegistrations()
        .then((regs) => {
          regs.forEach((reg) => {
            reg.unregister().catch(() => {});
          });
        })
        .catch(() => {});
      return;
    }

    try {
      updateSWFn = registerSW({
        immediate: true,
        onNeedRefresh() {
          console.log('[Medi-Bridge SW] New enterprise service worker version available.');
        },
        onOfflineReady() {
          console.log('[Medi-Bridge SW] Application cache and clinical offline vault ready for offline operation.');
        },
        onRegisteredSW(swUrl, registration) {
          console.log('[Medi-Bridge SW] Service Worker successfully registered:', swUrl);
          
          if (registration) {
            // Periodic check for SW updates every hour
            setInterval(() => {
              registration.update().catch(() => {});
            }, 60 * 60 * 1000);

            // Register background sync capability
            requestServiceWorkerBackgroundSync().catch(() => {});
          }
        },
        onRegisterError(error) {
          console.warn('[Medi-Bridge SW] Service Worker registration failed (normal in restricted iframes):', error);
        }
      });

      // Listen for message broadcasts from Service Worker
      navigator.serviceWorker.addEventListener('message', (event) => {
        if (event.data?.type === 'SYNC_PATIENT_QUEUE' || event.data?.type === 'NETWORK_RESTORED') {
          console.log('[Medi-Bridge SW] Received sync event from Service Worker. Processing queue...');
          processOfflineQueue().catch(console.warn);
        }
      });
    } catch (err) {
      console.warn('[Medi-Bridge SW] Virtual PWA register error:', err);
    }
  }
}

export function checkForServiceWorkerUpdate(): Promise<void> {
  if (updateSWFn) {
    return updateSWFn(true);
  }
  return Promise.resolve();
}
