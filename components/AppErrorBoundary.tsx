import React from 'react';
import { RefreshCw, AlertTriangle } from 'lucide-react';

interface AppErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

const CHUNK_RELOAD_GUARD_KEY = 'medi_bridge_pwa_chunk_reloaded';

function isChunkLoadError(error: unknown): boolean {
  const msg = error instanceof Error ? `${error.name} ${error.message}` : String(error || '');
  return /ChunkLoadError|Loading chunk|Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module/i.test(msg);
}

async function clearPwaCachesAndReload() {
  try {
    [
      'audit_logs',
      'role_definitions',
      'system_users',
      'notifications',
      'deletion_requests',
      'university_transactions',
      'accounting_periods',
      'leave_requests',
      'job_vacancies',
    ].forEach(key => {
      try {
        window.localStorage.removeItem(key);
      } catch {}
    });
    if ('caches' in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map(key => caches.delete(key)));
    }
    if ('serviceWorker' in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map(reg => reg.update().catch(() => {})));
    }
  } catch {
    // Proceed directly to reload if cache storage is unavailable
  }
  window.location.reload();
}

interface AppErrorBoundaryProps {
  children: React.ReactNode;
}

export class AppErrorBoundary extends React.Component<
  AppErrorBoundaryProps,
  AppErrorBoundaryState
> {
  declare props: Readonly<AppErrorBoundaryProps>;
  state: AppErrorBoundaryState = { hasError: false, errorMessage: '' };

  constructor(props: AppErrorBoundaryProps) {
    super(props);
  }

  static getDerivedStateFromError(error: Error): AppErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Unexpected rendering error',
    };
  }

  componentDidCatch(error: Error) {
    console.error('[AppErrorBoundary] Caught rendering error:', error);

    if (isChunkLoadError(error)) {
      try {
        const lastReload = Number(sessionStorage.getItem(CHUNK_RELOAD_GUARD_KEY) || '0');
        const now = Date.now();
        // Auto-recover once per 30 seconds on stale PWA chunk mismatch
        if (!lastReload || now - lastReload > 30_000) {
          sessionStorage.setItem(CHUNK_RELOAD_GUARD_KEY, String(now));
          void clearPwaCachesAndReload();
        }
      } catch {
        // Fallback to manual reload button below
      }
    }
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="min-h-[100dvh] w-full flex items-center justify-center p-6 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
        <div className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-6 sm:p-8 text-center space-y-5">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/60 flex items-center justify-center text-amber-600 dark:text-amber-400">
            <AlertTriangle size={28} />
          </div>

          <div className="space-y-2">
            <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
              App-ka wuxuu u baahan yahay cusbooneysiin
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Cilad ku meel gaar ah ayaa dhacday marka bogga la furayay (PWA Cache). Riix badhanka hoose si aad si nadiif ah dib ugu furto.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void clearPwaCachesAndReload()}
            className="w-full h-11 inline-flex items-center justify-center gap-2 px-5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-sm transition active:scale-[0.99] cursor-pointer"
          >
            <RefreshCw size={16} />
            <span>Dib u fur App-ka / Reload App</span>
          </button>

          {this.state.errorMessage && (
            <p className="text-[11px] font-mono text-slate-400 dark:text-slate-500 break-words pt-1">
              {this.state.errorMessage}
            </p>
          )}
        </div>
      </div>
    );
  }
}
