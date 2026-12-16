import { useEffect, useState } from 'react';
import { Coffee, X } from 'lucide-react';
import { COFFEE_URL } from '@/site';

const KEY = 'toolspace-coffee';
/** "Later" hides it for this long. */
const SNOOZE_MS = 3 * 24 * 60 * 60 * 1000;
/** Shown after this long on a page, or after the visitor scrolls a little, whichever comes first. */
const DELAY_MS = 6000;

function readState(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

function writeState(value: string) {
  try {
    localStorage.setItem(KEY, value);
  } catch {
    /* storage blocked: it simply shows again next visit */
  }
}

/** Whether the prompt may show now: never after "No thanks", not while a "Later" is running. */
function allowed(): boolean {
  // Automated browsers (tests, crawlers) never get it
  if (typeof navigator !== 'undefined' && navigator.webdriver) return false;
  const s = readState();
  if (s === 'never' || s === 'gave') return false;
  if (s && /^\d+$/.test(s) && Date.now() < Number(s)) return false;
  return true;
}

/**
 * A small card in the corner asking for a coffee. It waits a few seconds or for a
 * scroll, stays out of the tool's way, and remembers the answer in this browser only.
 */
export function CoffeePrompt() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (!allowed()) return;
    let done = false;
    const open = () => {
      if (done) return;
      done = true;
      setShow(true);
      cleanup();
    };
    const onScroll = () => {
      if (window.scrollY > 600) open();
    };
    const timer = window.setTimeout(open, DELAY_MS);
    window.addEventListener('scroll', onScroll, { passive: true });
    function cleanup() {
      window.clearTimeout(timer);
      window.removeEventListener('scroll', onScroll);
    }
    return cleanup;
  }, []);

  if (!show) return null;

  const close = (value: string) => {
    writeState(value);
    setShow(false);
  };

  return (
    <div role="dialog" aria-labelledby="coffee-title" aria-describedby="coffee-body" className="coffee-prompt" data-clarity-unmask="True">
      <button type="button" onClick={() => close(String(Date.now() + SNOOZE_MS))} aria-label="Close" className="coffee-prompt-x">
        <X className="size-4" aria-hidden="true" />
      </button>
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#ffdd00] text-[#1c1c1a]">
          <Coffee className="size-5" aria-hidden="true" />
        </span>
        <div className="min-w-0 pr-5">
          <p id="coffee-title" className="text-[15px] font-semibold tracking-[-0.01em]">
            Finding toolspace useful?
          </p>
          <p id="coffee-body" className="mt-1 text-[13.5px] leading-snug text-muted-foreground">
            It's free, with no ads or accounts. A coffee helps keep it that way.
          </p>
        </div>
      </div>
      <div className="mt-4 flex items-center gap-2">
        <a href={COFFEE_URL} target="_blank" rel="noopener noreferrer" onClick={() => close('gave')} className="coffee-button flex-1 px-3">
          <Coffee className="size-4" aria-hidden="true" />
          Buy me a coffee
        </a>
        <button type="button" onClick={() => close(String(Date.now() + SNOOZE_MS))} className="coffee-prompt-btn">
          Later
        </button>
        <button type="button" onClick={() => close('never')} className="coffee-prompt-btn">
          No thanks
        </button>
      </div>
    </div>
  );
}
