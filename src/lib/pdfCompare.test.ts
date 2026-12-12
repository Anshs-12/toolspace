import { describe, expect, it } from 'vitest';
import { diffLines, withContext } from './pdfCompare';

describe('comparing lines', () => {
  it('finds nothing to report in identical text', () => {
    const lines = diffLines(['a', 'b'], ['a', 'b']);
    expect(lines.every((line) => line.kind === 'same')).toBe(true);
  });
  it('marks a changed line as removed and added', () => {
    const lines = diffLines(['a', 'old', 'c'], ['a', 'new', 'c']);
    expect(lines.filter((l) => l.kind !== 'same').map((l) => `${l.kind}:${l.text}`)).toEqual(['del:old', 'add:new']);
  });
  it('handles an inserted line', () => {
    const lines = diffLines(['a', 'c'], ['a', 'b', 'c']);
    expect(lines.filter((l) => l.kind !== 'same').map((l) => `${l.kind}:${l.text}`)).toEqual(['add:b']);
  });
  it('handles a deleted line', () => {
    const lines = diffLines(['a', 'b', 'c'], ['a', 'c']);
    expect(lines.filter((l) => l.kind !== 'same').map((l) => `${l.kind}:${l.text}`)).toEqual(['del:b']);
  });
});

describe('keeping the context', () => {
  it('keeps one unchanged line either side of a change', () => {
    const lines = diffLines(['a', 'b', 'c', 'd', 'e'], ['a', 'b', 'X', 'd', 'e']);
    const kept = withContext(lines, 1).map((l) => l.text);
    expect(kept).toContain('b');
    expect(kept).toContain('d');
    expect(kept).not.toContain('a');
    expect(kept).not.toContain('e');
  });
});
