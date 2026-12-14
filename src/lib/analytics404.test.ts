import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { UMAMI_HOST, UMAMI_WEBSITE_ID } from '../csp';

/**
 * public/404.html is a plain file, so its analytics tags are written out by hand
 * rather than injected by the build. These tests keep them identical to what
 * vite.config.ts puts on every other page.
 */
const page = readFileSync('public/404.html', 'utf8');

describe('the 404 page is measured like every other page', () => {
  it('loads the allowlist and the tracker, in that order', () => {
    // The allowlist has to be in place before the tracker runs: the tracker calls it on every send
    expect(page.indexOf('src="/umami-config.js"')).toBeLessThan(page.indexOf('src="/umami.js"'));
    expect(page.indexOf('src="/umami-config.js"')).toBeGreaterThan(-1);
  });

  it('carries the site id and endpoint the build uses', () => {
    expect(page).toContain(`data-website-id="${UMAMI_WEBSITE_ID}"`);
    expect(page).toContain(`data-host-url="${UMAMI_HOST}"`);
  });

  it('has a policy that allows exactly that', () => {
    expect(page).toMatch(/script-src 'self'/);
    expect(page).toContain(`connect-src ${UMAMI_HOST}`);
    expect(page).not.toContain('wasm-unsafe-eval');
    expect(page).toMatch(/img-src data:/);
  });

  it('gives the allowlist a title to send', () => {
    expect(page).toContain('property="og:title"');
  });
});

describe('what a 404 sends', () => {
  const config = readFileSync('public/umami-config.js', 'utf8');

  it('reports one fixed path for every 404, never the requested one', () => {
    expect(config).toContain("var NOT_FOUND = '/404'");
    expect(config).not.toContain('location.pathname');
  });
});
