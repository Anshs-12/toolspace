import { useEffect, useState } from 'react';
import { REPO_URL } from '@/site';

/** GitHub's public API for the repo; the only outside host besides the analytics services (see src/csp.ts). */
const API_URL = `https://api.github.com/repos/${new URL(REPO_URL).pathname.slice(1)}`;
const CACHE_KEY = 'toolspace-github-stars';
const CACHE_MS = 60 * 60 * 1000;
const TIMEOUT_MS = 5000;
/** The count baked in when the site was built; null outside a Vite build (unit tests). */
const BUILD_STARS: number | null = typeof __REPO_STARS__ === 'number' ? __REPO_STARS__ : null;

/** Label for a count: hidden unless it is a positive whole number. 1200 becomes "1.2k". */
export function formatStars(n: unknown): string | null {
  if (typeof n !== 'number' || !Number.isInteger(n) || n < 1) return null;
  if (n < 1000) return String(n);
  const k = Math.floor(n / 100) / 10;
  return `${k % 1 === 0 ? k.toFixed(0) : k.toFixed(1)}k`;
}

/** The star count from an API response body, or null if it is not a whole number of at least 0. */
export function parseStars(body: unknown): number | null {
  const n = (body as { stargazers_count?: unknown } | null)?.stargazers_count;
  return typeof n === 'number' && Number.isInteger(n) && n >= 0 ? n : null;
}

/** The last count this browser saw, and whether it is still fresh (under an hour old). */
function readCache(now: number): { n: number; fresh: boolean } | null {
  try {
    const v = JSON.parse(localStorage.getItem(CACHE_KEY) ?? 'null') as { n?: unknown; t?: unknown } | null;
    const n = parseStars({ stargazers_count: v?.n });
    if (n !== null && typeof v?.t === 'number') return { n, fresh: v.t <= now && now - v.t < CACHE_MS };
  } catch {
    // storage blocked or unreadable: fetch instead
  }
  return null;
}

/**
 * The repo's GitHub star count, or null until known. Fetched after the page loads with no credentials
 * sent, and refreshed at most once an hour. When GitHub can't be reached (offline, rate limited,
 * blocked) the last count this browser saw stays on screen instead of disappearing.
 */
export function useRepoStars(): number | null {
  const [stars, setStars] = useState<number | null>(BUILD_STARS);
  useEffect(() => {
    const cached = readCache(Date.now());
    if (cached) {
      setStars(cached.n);
      if (cached.fresh) return;
    }
    // Automated browsers (tests, screenshots, crawlers) keep the built-in count: GitHub allows
    // each address only 60 calls an hour, and they would spend them for the people visiting
    if (navigator.webdriver) return;
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), TIMEOUT_MS);
    fetch(API_URL, { headers: { Accept: 'application/vnd.github+json' }, credentials: 'omit', signal: ctl.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((body: unknown) => {
        const n = parseStars(body);
        if (n === null) return;
        setStars(n);
        try {
          localStorage.setItem(CACHE_KEY, JSON.stringify({ n, t: Date.now() }));
        } catch {
          // storage blocked: just no cache
        }
      })
      .catch(() => {})
      .finally(() => clearTimeout(timer));
    return () => {
      clearTimeout(timer);
      ctl.abort();
    };
  }, []);
  return stars;
}
