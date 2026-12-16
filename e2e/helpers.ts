import { expect, type Page } from '@playwright/test';
import { PAGES } from '../src/site';

/**
 * The pages the sidebar (and the phone menu's sections) list: every tool and guide. Not in it:
 * home, about, contact, the MCP page, tic tac toe, and the section landings (/pdf-tools/ and so on).
 */
export const SIDEBAR_PAGES = PAGES.filter((p) => !['home', 'about', 'contact', 'mcp', 'privacy', 'terms', 'tic-tac-toe'].includes(p.id) && !/^\/[a-z]+-tools\/$/.test(p.path));

export const ORIGINAL = `function total(items) {
  let sum = 0;
  for (const item of items) sum += item.price;
  return sum;
}
`;

export const CHANGED = `function total(items, tax) {
  let sum = 0;
  for (const item of items) sum += item.price;
  return sum * (1 + tax);
}
`;

/** Type both texts into the editors and wait for the diff to be computed. */
export async function fillEditors(page: Page, a: string, b: string) {
  await page.getByLabel('Original text').fill(a);
  await page.getByLabel('Changed text').fill(b);
  await expect(page.getByLabel('Change summary')).toBeVisible();
}

/** The text currently in an editor (all lines are rendered for small documents). */
export async function editorText(page: Page, label: 'Original text' | 'Changed text'): Promise<string> {
  return page.getByLabel(label).evaluate((el) =>
    [...el.querySelectorAll('.cm-line')].map((l) => (l.querySelector('.cm-placeholder') ? '' : l.textContent)).join('\n'),
  );
}

/** GitHub's public API for the repo, which the header asks for the star count (src/lib/repoStars.ts). */
export const STARS_API = 'https://api.github.com/repos/Anshs-12/toolspace';

/** Whether a request is the header's star-count lookup: a plain GET of STARS_API, nothing else. */
export function isStarCount(url: string, method: string): boolean {
  return method === 'GET' && url === STARS_API;
}

/**
 * Record requests that could carry data out: anything to another origin, or any
 * non-GET, or a GET with a query string. The site's own static files (code,
 * pages, icons) are plain GETs to the same origin and are not counted.
 */
export function trackOutgoing(page: Page): string[] {
  const out: string[] = [];
  page.on('request', (r) => {
    // The header's star count: a credential-less GET of the repo's public info, sent on every page, carrying nothing of the visitor's
    if (isStarCount(r.url(), r.method())) return;
    const url = new URL(r.url());
    // A tracker started before the first page load sees about:blank, so the page's own navigation counts as same-origin
    const sameOrigin = url.origin === new URL(page.url()).origin || (r.isNavigationRequest() && page.url() === 'about:blank');
    const ownFile = sameOrigin && r.method() === 'GET' && !url.search;
    if (!ownFile) out.push(`${r.method()} ${r.url()}`);
  });
  return out;
}

/** Collect console errors and uncaught exceptions for the whole test. */
export function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (m) => {
    if (m.type() !== 'error') return;
    const text = m.text();
    // A resource on someone else's server failing (GitHub's API rate-limits anonymous
    // requests, for one) is not an error of ours; keep only our own resources' failures.
    const from = m.location()?.url;
    if (/Failed to load resource/.test(text) && from) {
      try {
        if (new URL(from).host !== new URL(page.url()).host) return;
      } catch {
        // A location that will not parse is kept as an error
      }
    }
    errors.push(text);
  });
  page.on('pageerror', (e) => errors.push(e.message));
  return errors;
}
