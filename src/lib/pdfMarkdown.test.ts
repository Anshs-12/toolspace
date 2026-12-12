import { describe, expect, it } from 'vitest';
import { bodyHeight, linesFromItems, markdownForLines, markdownName } from './pdfMarkdown';

const item = (str: string, y: number, height: number, x = 0) => ({ str, transform: [1, 0, 0, 1, x, y], height });

describe('lines from the text layer', () => {
  it('joins runs that sit on the same line and reads top to bottom', () => {
    const lines = linesFromItems([item('World', 700, 12, 60), item('Hello', 700, 12, 0), item('Second line', 680, 12)]);
    expect(lines.map((line) => line.text)).toEqual(['Hello World', 'Second line']);
  });
  it('ignores blank runs', () => {
    expect(linesFromItems([item('   ', 700, 12)])).toEqual([]);
  });
});

describe('the body size', () => {
  it('is the size most of the text uses', () => {
    const lines = linesFromItems([item('Title', 760, 24), item('a', 700, 11), item('b', 690, 11), item('c', 680, 11)]);
    expect(bodyHeight(lines)).toBe(11);
  });
});

describe('markdown', () => {
  it('makes a heading of bigger type and a paragraph of the rest', () => {
    const lines = linesFromItems([item('Quarterly report', 760, 24), item('Revenue is up 4%.', 700, 12), item('Costs held flat.', 688, 12)]);
    const markdown = markdownForLines(lines, bodyHeight(lines));
    expect(markdown).toContain('## Quarterly report');
    expect(markdown).toContain('Revenue is up 4%. Costs held flat.');
  });
  it('treats everything as body text when there is one size', () => {
    const lines = linesFromItems([item('One', 700, 12), item('Two', 688, 12)]);
    expect(markdownForLines(lines, bodyHeight(lines))).toBe('One Two');
  });
  it('names the file', () => {
    expect(markdownName('report.pdf')).toBe('report.md');
  });
});
