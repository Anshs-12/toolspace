import { describe, expect, it } from 'vitest';
import { clampDpi, pageFileName, scaleForDpi } from './pdfRender';

describe('render settings', () => {
  it('turns a resolution into the canvas scale', () => {
    expect(scaleForDpi(72)).toBe(1);
    expect(scaleForDpi(144)).toBe(2);
    expect(scaleForDpi(150)).toBeCloseTo(150 / 72, 6);
  });

  it('keeps a typed resolution inside what a canvas can hold', () => {
    expect(clampDpi(10)).toBe(36);
    expect(clampDpi(2000)).toBe(600);
    expect(clampDpi(Number.NaN)).toBe(150);
    expect(clampDpi(150.4)).toBe(150);
  });

  it('names each file after the document and the page', () => {
    expect(pageFileName('report.pdf', 3, 'png')).toBe('report-page-3.png');
    expect(pageFileName('Report.PDF', 1, 'jpeg')).toBe('Report-page-1.jpg');
    expect(pageFileName('no-extension', 2, 'png')).toBe('no-extension-page-2.png');
  });
});
