import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { initServiceWorker } from './services/swService';
import { initOfflineSyncEngine } from './services/offlineSyncService';

// Initialize Service Worker and Clinician Offline Synchronization Engine
initServiceWorker();
initOfflineSyncEngine();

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