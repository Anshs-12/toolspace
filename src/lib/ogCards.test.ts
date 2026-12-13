import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PAGES } from '@/site';

/**
 * Every page points its preview at /og/<id>.png, so every page needs that file.
 * A new page without a card would ship a broken preview, which no meta tag test
 * would catch: the URL would 404 and X would fall back to no image at all.
 */
describe('link-preview cards', () => {
  it('has a PNG for every page, and it is a 1200x630 image', () => {
    for (const page of PAGES) {
      const file = `public/og/${page.id}.png`;
      expect(existsSync(file), `${file} is missing: run npx vite-node scripts/og.ts`).toBe(true);
      const header = readFileSync(file).subarray(0, 24);
      // PNG signature, then the IHDR width and height, big-endian
      expect([...header.subarray(0, 8)]).toEqual([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
      expect(header.readUInt32BE(16)).toBe(1200);
      expect(header.readUInt32BE(20)).toBe(630);
    }
  });
});
