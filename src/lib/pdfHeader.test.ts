import { describe, expect, it } from 'vitest';
import { fillTokens, stampLines } from './pdfHeader';

const base = { header: '', footer: '', numbers: false, size: 10, margin: 24 };

describe('tokens', () => {
  it('fills the page numbers', () => {
    expect(fillTokens('Draft {page} of {pages}', 3, 12)).toBe('Draft 3 of 12');
    expect(fillTokens('{PAGE}', 1, 2)).toBe('1');
  });
});

describe('what goes on the page', () => {
  it('adds the page numbers to the footer when asked', () => {
    expect(stampLines({ ...base, footer: 'Internal', numbers: true }, 2, 7)).toEqual({ header: '', footer: 'Internal   Page 2 of 7' });
  });
  it('leaves the footer alone when the numbers are off', () => {
    expect(stampLines({ ...base, footer: 'Internal' }, 2, 7)).toEqual({ header: '', footer: 'Internal' });
  });
  it('numbers a page with no footer text', () => {
    expect(stampLines({ ...base, numbers: true }, 1, 3)).toEqual({ header: '', footer: 'Page 1 of 3' });
  });
  it('trims spaces and empty lines', () => {
    expect(stampLines({ ...base, header: '  Confidential  ' }, 1, 1)).toEqual({ header: 'Confidential', footer: '' });
  });
});
