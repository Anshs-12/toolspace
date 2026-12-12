import { describe, expect, it } from 'vitest';
import { rebuiltName, showSize, sizeChange } from './pdfRaster';

describe('rebuilt file names', () => {
  it('keeps the name and adds the suffix', () => {
    expect(rebuiltName('report.pdf', 'compressed')).toBe('report-compressed.pdf');
    expect(rebuiltName('Report.PDF', 'grey')).toBe('Report-grey.pdf');
    expect(rebuiltName('.pdf', 'compressed')).toBe('document-compressed.pdf');
  });
});

describe('size change', () => {
  it('reports a shrink in whole percent', () => {
    expect(sizeChange(1_000_000, 250_000)).toEqual({ percent: 75, smaller: true, same: false });
  });
  it('reports a growth', () => {
    expect(sizeChange(200_000, 300_000)).toEqual({ percent: 50, smaller: false, same: false });
  });
  it('handles an empty original', () => {
    expect(sizeChange(0, 10)).toEqual({ percent: 0, smaller: false, same: true });
  });
});

describe('file sizes', () => {
  it('shows megabytes and kilobytes', () => {
    expect(showSize(2.5 * 1024 * 1024)).toBe('2.5 MB');
    expect(showSize(900)).toBe('1 KB');
    expect(showSize(2048)).toBe('2 KB');
  });
});
