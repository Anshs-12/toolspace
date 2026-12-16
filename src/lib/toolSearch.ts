import { useEffect, useState } from 'react';

/** Fired on window to open the header's tool search from anywhere on the page. */
export const TOOL_SEARCH_EVENT = 'toolspace:search';

export function openToolSearch() {
  window.dispatchEvent(new Event(TOOL_SEARCH_EVENT));
}

/** "⌘" on Apple devices, "Ctrl" elsewhere. Prerendered pages start with ⌘ until the browser says otherwise. */
export function useModKey(): string {
  const [mod, setMod] = useState('⌘');
  useEffect(() => {
    if (!/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)) setMod('Ctrl');
  }, []);
  return mod;
}
