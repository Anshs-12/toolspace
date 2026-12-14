import { describe, expect, it } from 'vitest';
import { partnerDelay, PARTNER_MAX_MS, PARTNER_MIN_MS } from './partner';
import { MOVE_MS, RESULT_MS, timeoutChange, turnClock, type Match } from './protocol';
import { timeoutLabel } from './labels';

const round = (over: Partial<Match> = {}): Match => ({
  type: 'match', round: 1, revision: 3, board: Array(9).fill(null), mark: 'O', turn: 'O',
  winner: null, line: [], opponent: '', wantsAgain: false, opponentWantsAgain: false,
  expiresAt: 0, reason: null, timeoutMark: null, ...over,
});

describe('the partner thinks before it moves', () => {
  it('waits between two and five seconds', () => {
    expect(partnerDelay(0)).toBe(PARTNER_MIN_MS);
    expect(partnerDelay(1)).toBe(PARTNER_MAX_MS);
    expect(PARTNER_MIN_MS).toBe(2_000);
    expect(PARTNER_MAX_MS).toBe(5_000);
  });

  it('stays inside the window on every roll', () => {
    for (let i = 0; i < 500; i++) {
      const delay = partnerDelay(i / 499);
      expect(delay).toBeGreaterThanOrEqual(2_000);
      expect(delay).toBeLessThanOrEqual(5_000);
    }
  });

  it('varies from move to move rather than picking one pace', () => {
    const seen = new Set<number>();
    for (let i = 0; i < 200; i++) seen.add(partnerDelay());
    expect(seen.size).toBeGreaterThan(10);
  });
});

describe('a 30 second clock per move', () => {
  it('gives each move 30 seconds', () => {
    expect(MOVE_MS).toBe(30_000);
    expect(turnClock(1_000, false)).toBe(31_000);
  });

  it('resets the clock on every move', () => {
    const first = turnClock(1_000, false);
    const second = turnClock(7_500, false);
    expect(second - 7_500).toBe(MOVE_MS);
    expect(second).toBeGreaterThan(first);
  });

  it('holds the result on screen longer than a move', () => {
    expect(turnClock(1_000, true)).toBe(1_000 + RESULT_MS);
    expect(RESULT_MS).toBeGreaterThan(MOVE_MS);
  });
});

describe('running out of time', () => {
  it('ends the round: the mark to move loses, the other wins on time', () => {
    const view = round({ turn: 'O', mark: 'X' });
    const change = timeoutChange(view, 5_000);
    expect(change.winner).toBe('X');
    expect(change.timeoutMark).toBe('O');
    expect(change.reason).toBe('timeout');
    expect(change.line).toEqual([]);
    expect(change.revision).toBe(view.revision + 1);
    expect(change.expiresAt).toBe(5_000 + RESULT_MS);
  });

  it('does not depend on which side ran out', () => {
    expect(timeoutChange(round({ turn: 'X' }), 0).winner).toBe('O');
    expect(timeoutChange(round({ turn: 'X' }), 0).timeoutMark).toBe('X');
  });

  it('says who ran out, from either seat', () => {
    expect(timeoutLabel('O', 'O')).toBe('You ran out of time. They win on time.');
    expect(timeoutLabel('O', 'X')).toBe('They ran out of time. You win on time.');
  });
});
