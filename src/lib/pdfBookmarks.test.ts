import { describe, expect, it } from 'vitest';
import { sectionName, sectionRanges, type Bookmark } from './pdfBookmarks';

const marks: Bookmark[] = [
  { title: 'Introduction', page: 1 },
  { title: 'Chapter 1', page: 4 },
  { title: 'Chapter 2', page: 9 },
];

describe('sections from bookmarks', () => {
  it('runs each section to the page before the next bookmark', () => {
    expect(sectionRanges(marks, 12)).toEqual([
      { title: 'Introduction', from: 1, to: 3 },
      { title: 'Chapter 1', from: 4, to: 8 },
      { title: 'Chapter 2', from: 9, to: 12 },
    ]);
  });
  it('ignores bookmarks pointing outside the document', () => {
    expect(sectionRanges([...marks, { title: 'Gone', page: 40 }], 12)).toHaveLength(3);
  });
  it('sorts bookmarks that arrive out of order', () => {
    const ranges = sectionRanges([{ title: 'B', page: 5 }, { title: 'A', page: 1 }], 8);
    expect(ranges.map((range) => range.title)).toEqual(['A', 'B']);
    expect(ranges[1]).toEqual({ title: 'B', from: 5, to: 8 });
  });
  it('names each file after the section', () => {
    expect(sectionName('book.pdf', { title: 'Chapter 1', from: 4, to: 8 })).toBe('book-Chapter-1-4-8.pdf');
    expect(sectionName('book.pdf', { title: '***', from: 1, to: 2 })).toBe('book-section-1-2.pdf');
  });
});
