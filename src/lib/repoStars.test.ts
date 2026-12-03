import { describe, expect, it } from 'vitest';
import { formatStars, parseStars } from './repoStars';

describe('formatStars', () => {
  it('shows small counts as they are', () => {
    expect(formatStars(8)).toBe('8');
    expect(formatStars(999)).toBe('999');
  });
  it('shortens thousands', () => {
    expect(formatStars(1000)).toBe('1k');
    expect(formatStars(1234)).toBe('1.2k');
  });
  it('hides zero, negative, fractional and non-number values', () => {
    for (const v of [0, -3, 2.5, null, undefined, '8', NaN]) expect(formatStars(v)).toBeNull();
  });
});

describe('parseStars', () => {
  it('reads stargazers_count', () => {
    expect(parseStars({ stargazers_count: 8, name: 'x' })).toBe(8);
    expect(parseStars({ stargazers_count: 0 })).toBe(0);
  });
  it('rejects anything else', () => {
    for (const v of [null, undefined, {}, { message: 'rate limited' }, { stargazers_count: '8' }, { stargazers_count: -1 }, { stargazers_count: 1.5 }]) {
      expect(parseStars(v)).toBeNull();
    }
  });
});
