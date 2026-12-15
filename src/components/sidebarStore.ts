import { useCallback, useEffect, useSyncExternalStore } from 'react';

/**
 * Whether the tools panel is open. One store rather than one state per component,
 * because two places read it: the panel itself, and the header control that brings it
 * back once it is gone. Open for a first-time visitor, and it stays however they left
 * it. The first render is always open, so the prerendered HTML and the browser agree,
 * and the saved choice is applied once the page is live.
 */
const SIDEBAR_KEY = 'toolspace-sidebar-open';

let open = true;
let restored = false;
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useSidebarOpen() {
  const sidebarOpen = useSyncExternalStore(
    subscribe,
    () => open,
    () => true,
  );

  useEffect(() => {
    if (restored) return;
    restored = true;
    try {
      if (localStorage.getItem(SIDEBAR_KEY) === 'closed') {
        open = false;
        emit();
      }
    } catch {
      // Storage unavailable: open stands
    }
  }, []);

  const toggleSidebar = useCallback(() => {
    open = !open;
    try {
      localStorage.setItem(SIDEBAR_KEY, open ? 'open' : 'closed');
    } catch {
      // Storage unavailable: the choice lasts for this page only
    }
    emit();
  }, []);

  return [sidebarOpen, toggleSidebar] as const;
}
