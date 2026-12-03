import { useEffect, useState } from 'react';
import { REPO_URL } from '@/site';

/** GitHub's public API for the repo; the only outside host besides the analytics services (see src/csp.ts). */
const API_URL = `https://api.github.com/repos/${new URL(REPO_URL).pathname.slice(1)}`;
const CACHE_KEY = 'toolspace-github-stars';
const CACHE_MS = 60 * 60 * 1000;
const TIMEOUT_MS = 5000;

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

function readCache(now: number): number | null {
  try {
    const v = JSON.parse(localStorage.getItem(CACHE_KEY) ?? 'null') as { n?: unknown; t?: unknown } | null;
    if (v && typeof v.n === 'number' && typeof v.t === 'number' && v.t <= now && now - v.t < CACHE_MS) return parseStars({ stargazers_count: v.n });
  } catch {
    // storage blocked or unreadable: fetch instead
  }
  return null;
}

/**
 * The repo's GitHub star count, or null until known and whenever it can't be read (offline, rate limited,
 * blocked): the page then simply shows no count. Fetched after the page loads, kept for an hour in this
 * browser's storage, with no credentials sent.
 */
export function useRepoStars(): number | null {
  const [stars, setStars] = useState<number | null>(null);
  useEffect(() => {
    const cached = readCache(Date.now());
    if (cached !== null) {
      setStars(cached);
      return;
    }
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
