import { describe, expect, it } from 'vitest';
import { pagesToSign, signatureBox } from './pdfSign';

describe('signature placement', () => {
  const page = { width: 595, height: 842 };
  it('sits in the bottom right corner clear of the margin', () => {
    expect(signatureBox(page, 150, 36, 'bottom-right', 0.4)).toEqual({ x: 595 - 150 - 36, y: 36, width: 150, height: 60 });
  });
  it('sits in the top left corner', () => {
    expect(signatureBox(page, 100, 20, 'top-left', 0.5)).toEqual({ x: 20, y: 842 - 50 - 20, width: 100, height: 50 });
  });
  it('never runs off a narrow page', () => {
    const box = signatureBox({ width: 120, height: 200 }, 150, 10, 'bottom-right', 0.4);
    expect(box.x).toBe(10);
  });
  it('falls back to a sensible height when the image has no shape', () => {
    expect(signatureBox(page, 100, 10, 'bottom-left', 0).height).toBeCloseTo(40, 6);
  });
});

describe('which pages get signed', () => {
  it('picks the first, the last, all, or one named page', () => {
    expect(pagesToSign('last', 5)).toEqual([5]);
    expect(pagesToSign('first', 5)).toEqual([1]);
    expect(pagesToSign('all', 3)).toEqual([1, 2, 3]);
    expect(pagesToSign(3, 5)).toEqual([3]);
  });
  it('refuses a page that is not there', () => {
    expect(pagesToSign(9, 5)).toEqual([]);
    expect(pagesToSign('all', 0)).toEqual([]);
  });
});
