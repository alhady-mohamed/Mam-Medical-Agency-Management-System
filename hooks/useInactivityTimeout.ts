import { useEffect, useRef, useCallback } from 'react';

export interface UseInactivityTimeoutOptions {
  /**
   * Timeout duration in milliseconds before auto-logout occurs.
   * Defaults to 15 minutes (15 * 60 * 1000 = 900,000 ms).
   */
  timeoutMs?: number;

  /**
   * Callback function invoked when the inactivity duration has elapsed.
   */
  onTimeout: () => void;

  /**
   * Whether the inactivity tracking is enabled. Typically true when authenticated.
   * Defaults to true.
   */
  enabled?: boolean;

  /**
   * Window events to observe for user activity.
   */
  events?: (keyof WindowEventMap)[];

  /**
   * Optional callback triggered on detected user activity.
   */
  onActivity?: () => void;

  /**
   * Minimum duration in milliseconds between activity event handling to avoid performance overhead.
   * Defaults to 1000ms.
   */
  throttleMs?: number;
}

export const FIFTEEN_MINUTES_MS = 15 * 60 * 1000;

/**
 * Custom React hook that monitors user interactions and triggers a callback (e.g. logout)
 * after a specified period of inactivity (default 15 minutes) to enhance security.
 */
export function useInactivityTimeout({
  timeoutMs = FIFTEEN_MINUTES_MS,
  onTimeout,
  enabled = true,
  events = [
    'mousemove',
    'mousedown',
    'keydown',
    'touchstart',
    'scroll',
    'wheel',
    'click'
  ],
  onActivity,
  throttleMs = 1000
}: UseInactivityTimeoutOptions) {
  const timeoutIdRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastActivityTimeRef = useRef<number>(Date.now());
  const lastThrottleTimeRef = useRef<number>(0);
  const onTimeoutRef = useRef(onTimeout);
  const onActivityRef = useRef(onActivity);

  // Keep callback references synchronized without triggering effect re-runs
  useEffect(() => {
    onTimeoutRef.current = onTimeout;
  }, [onTimeout]);

  useEffect(() => {
    onActivityRef.current = onActivity;
  }, [onActivity]);

  const clearTimer = useCallback(() => {
    if (timeoutIdRef.current !== null) {
      clearTimeout(timeoutIdRef.current);
      timeoutIdRef.current = null;
    }
  }, []);

  const triggerTimeout = useCallback(() => {
    clearTimer();
    onTimeoutRef.current?.();
  }, [clearTimer]);

  const resetTimer = useCallback(() => {
    if (!enabled) return;

    clearTimer();
    lastActivityTimeRef.current = Date.now();

    timeoutIdRef.current = setTimeout(() => {
      triggerTimeout();
    }, timeoutMs);
  }, [enabled, timeoutMs, clearTimer, triggerTimeout]);

  // Throttled handler for user interaction events
  const handleActivity = useCallback(() => {
    if (!enabled) return;

    const now = Date.now();
    // Throttle high-frequency events such as mousemove or scroll
    if (now - lastThrottleTimeRef.current < throttleMs) {
      return;
    }
    lastThrottleTimeRef.current = now;

    // Check if timeout has already elapsed (e.g. device was in sleep mode)
    if (now - lastActivityTimeRef.current >= timeoutMs) {
      triggerTimeout();
      return;
    }

    onActivityRef.current?.();
    resetTimer();
  }, [enabled, throttleMs, timeoutMs, resetTimer, triggerTimeout]);

  useEffect(() => {
    if (!enabled) {
      clearTimer();
      return;
    }

    // Initialize timer upon enablement or mount
    resetTimer();

    // Attach passive listeners for smooth performance
    const listenerOptions: AddEventListenerOptions = { passive: true };
    events.forEach((eventName) => {
      window.addEventListener(eventName, handleActivity, listenerOptions);
    });

    // Handle tab visibility transitions (e.g. user resumes tab after being away)
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        const now = Date.now();
        if (now - lastActivityTimeRef.current >= timeoutMs) {
          triggerTimeout();
        } else {
          resetTimer();
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      clearTimer();
      events.forEach((eventName) => {
        window.removeEventListener(eventName, handleActivity);
      });
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [enabled, events, handleActivity, resetTimer, clearTimer, timeoutMs, triggerTimeout]);

  return {
    resetTimer,
    clearTimer,
    getLastActivityTime: () => lastActivityTimeRef.current
  };
}
