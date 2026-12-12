import { describe, expect, it } from 'vitest';
import { fits, parseSize, pickAttempt, sizedName } from './pdfTargetSize';

describe('reading a size', () => {
  it('takes kilobytes, megabytes and plain numbers', () => {
    expect(parseSize('500')).toBe(500 * 1024);
    expect(parseSize('500 KB')).toBe(500 * 1024);
    expect(parseSize('2 MB')).toBe(2 * 1024 * 1024);
    expect(parseSize('1.5m')).toBe(Math.round(1.5 * 1024 * 1024));
  });
  it('refuses nonsense', () => {
    expect(parseSize('big')).toBeNull();
    expect(parseSize('0')).toBeNull();
    expect(parseSize('')).toBeNull();
  });
});

describe('choosing an attempt', () => {
  const attempts = [
    { dpi: 200, quality: 0.8, bytes: 900_000 },
    { dpi: 150, quality: 0.7, bytes: 400_000 },
    { dpi: 100, quality: 0.4, bytes: 150_000 },
  ];
  it('takes the best-looking one that fits', () => {
    expect(pickAttempt(attempts, 500_000)).toEqual({ dpi: 150, quality: 0.7, bytes: 400_000 });
  });
  it('falls back to the smallest when nothing fits', () => {
    expect(pickAttempt(attempts, 10)).toEqual({ dpi: 100, quality: 0.4, bytes: 150_000 });
    expect(fits(pickAttempt(attempts, 10), 10)).toBe(false);
  });
  it('names the copy', () => {
    expect(sizedName('doc.pdf')).toBe('doc-small.pdf');
  });
});
