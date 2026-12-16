import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { initServiceWorker } from './services/swService';
import { initOfflineSyncEngine } from './services/offlineSyncService';

// Recover gracefully from stale PWA chunk hashes after deployment updates
if (typeof window !== 'undefined') {
  window.addEventListener('vite:preloadError', (event) => {
    event.preventDefault();
    try {
      const key = 'medi_bridge_vite_preload_reloaded';
      const last = Number(sessionStorage.getItem(key) || '0');
      const now = Date.now();
      if (!last || now - last > 30_000) {
        sessionStorage.setItem(key, String(now));
        window.location.reload();
      }
    } catch {
      window.location.reload();
    }
  });
}

// Initialize Service Worker and Clinician Offline Synchronization Engine safely
try {
  initServiceWorker();
} catch (err) {
  console.warn('[PWA] Service Worker initialization skipped:', err);
}

try {
  initOfflineSyncEngine();
} catch (err) {
  console.warn('[PWA] Offline Sync initialization skipped:', err);
}

// Suppress React 18.3+ warnings about defaultProps in third-party libraries like recharts
const originalConsoleError = console.error;
console.error = (...args: any[]) => {
  if (typeof args[0] === 'string' && args[0].includes('Support for defaultProps will be removed')) {
    return;
  }
  originalConsoleError(...args);
};

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);