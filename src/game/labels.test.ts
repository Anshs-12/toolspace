import { describe, expect, it } from 'vitest';
import { activeLabel, roundFinished, showsBadge } from './labels';

describe('active badge', () => {
  it('is absent at zero, so the page shows no empty-room message', () => {
    expect(showsBadge(0)).toBe(false);
  });

  it('is absent while the count is still unknown', () => {
    expect(showsBadge(null)).toBe(false);
  });

  it('returns as soon as there is a participant', () => {
    expect(showsBadge(1)).toBe(true);
    expect(showsBadge(2)).toBe(true);
  });

  it('shows the number from one upwards', () => {
    expect(activeLabel(1)).toBe('1 active player');
    expect(activeLabel(2)).toBe('2 active players');
    expect(activeLabel(7)).toBe('7 active players');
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
