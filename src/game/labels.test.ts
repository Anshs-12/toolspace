import { describe, expect, it } from 'vitest';
import { activeLabel, roundFinished } from './labels';

describe('active badge label', () => {
  it('invites instead of reporting a zero', () => {
    const label = activeLabel(0);
    expect(label).toBe("Nobody's playing right now, you're first in");
    expect(label).not.toMatch(/\b0\b/);
  });

  it('shows the number from one upwards', () => {
    expect(activeLabel(1)).toBe('1 active player');
    expect(activeLabel(2)).toBe('2 active players');
    expect(activeLabel(7)).toBe('7 active players');
  });

  it('says nothing numeric when the count is unknown', () => {
    expect(activeLabel(null)).toBe('Live count unavailable');
  });
});

describe('games played counter', () => {
  it('does not count a round where someone left', () => {
    // A round that never reached a result: winner stays null.
    expect(roundFinished(null, null)).toBe(false);
  });

  it('counts a win once', () => {
    expect(roundFinished(null, 'X')).toBe(true);
    expect(roundFinished(null, 'O')).toBe(true);
  });

  it('counts a draw once', () => {
    expect(roundFinished(null, 'draw')).toBe(true);
  });

  it('does not count the same finished round twice', () => {
    expect(roundFinished('X', 'X')).toBe(false);
  });
});
