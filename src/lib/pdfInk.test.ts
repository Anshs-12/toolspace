import { describe, expect, it } from 'vitest';
import { boxInPoints, inkBox, inkShare, isBlank, keptPages } from './pdfInk';

/** A white page of this size, with an optional dark rectangle drawn on it. */
function page(width: number, height: number, ink?: { x: number; y: number; w: number; h: number }): Uint8ClampedArray {
  const pixels = new Uint8ClampedArray(width * height * 4).fill(255);
  if (!ink) return pixels;
  for (let y = ink.y; y < ink.y + ink.h; y++) {
    for (let x = ink.x; x < ink.x + ink.w; x++) {
      const at = (y * width + x) * 4;
      pixels[at] = 0;
      pixels[at + 1] = 0;
      pixels[at + 2] = 0;
    }
  }
  return pixels;
}

describe('how much ink a page has', () => {
  it('is zero on a white page', () => {
    expect(inkShare(page(10, 10))).toBe(0);
    expect(isBlank(0)).toBe(true);
  });
  it('counts the share of dark pixels', () => {
    expect(inkShare(page(10, 10, { x: 0, y: 0, w: 5, h: 2 }))).toBeCloseTo(0.1, 6);
    expect(isBlank(0.1)).toBe(false);
  });
  it('ignores transparent pixels', () => {
    const pixels = page(4, 4);
    for (let i = 3; i < pixels.length; i += 4) pixels[i] = 0;
    expect(inkShare(pixels)).toBe(0);
  });
});

describe('where the ink is', () => {
  it('finds the box around it', () => {
    expect(inkBox(page(20, 20, { x: 5, y: 6, w: 3, h: 4 }), 20, 20)).toEqual({ left: 5, top: 6, right: 7, bottom: 9 });
  });
  it('says there is none on a blank page', () => {
    expect(inkBox(page(8, 8), 8, 8)).toBeNull();
  });
  it('turns the box into points, measured from the bottom', () => {
    const box = boxInPoints({ left: 100, top: 200, right: 500, bottom: 700 }, 2, { width: 400, height: 500 }, 10);
    expect(box.x).toBeCloseTo(40, 6);
    expect(box.width).toBeCloseTo(220, 6);
    expect(box.y).toBeCloseTo(500 - (700 / 2 + 10), 6);
    expect(box.height).toBeCloseTo(270, 6);
  });
});

describe('which pages stay', () => {
  it('drops the blank ones', () => {
    expect(keptPages(4, [false, true, false, true])).toEqual([1, 3]);
  });
});
