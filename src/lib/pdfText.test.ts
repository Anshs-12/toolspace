import { describe, expect, it } from 'vitest';
import { joinPages, joinPieces, textFileName, type TextPiece } from './pdfText';

const pieces: TextPiece[] = [
  { str: 'Quarterly ' },
  { str: 'report' },
  { str: '', hasEOL: true },
  { str: 'Revenue ' },
  { str: 'up 4%' },
  { str: '', hasEOL: true },
  { str: 'Thanks' },
];

describe('turning a page into text', () => {
  it('keeps the line breaks pdf.js found', () => {
    expect(joinPieces(pieces, true)).toBe('Quarterly report\nRevenue up 4%\nThanks');
  });

  it('runs the page together when line breaks are not wanted', () => {
    expect(joinPieces(pieces, false)).toBe('Quarterly report Revenue up 4% Thanks');
  });

  it('drops trailing spaces and never leaves three blank lines', () => {
    const messy: TextPiece[] = [{ str: 'One   ' }, { str: '', hasEOL: true }, { str: '', hasEOL: true }, { str: '', hasEOL: true }, { str: 'Two' }];
    expect(joinPieces(messy, true)).toBe('One\n\nTwo');
  });

  it('copes with a page that has no text at all', () => {
    expect(joinPieces([], true)).toBe('');
    expect(joinPieces([{ str: '', hasEOL: true }], true)).toBe('');
  });
});

describe('joining the pages', () => {
  const pages = [
    { page: 1, text: 'First' },
    { page: 2, text: 'Second' },
  ];

  it('separates pages the way that was asked for', () => {
    expect(joinPages(pages, 'none')).toBe('First\n\nSecond');
    expect(joinPages(pages, 'label')).toBe('--- Page 1 ---\nFirst\n\n--- Page 2 ---\nSecond');
    expect(joinPages(pages, 'formfeed')).toBe('First\fSecond');
  });

  it('names the file after the original', () => {
    expect(textFileName('report.pdf')).toBe('report.txt');
    expect(textFileName('REPORT.PDF')).toBe('REPORT.txt');
    expect(textFileName('notes')).toBe('notes.txt');
  });
});
