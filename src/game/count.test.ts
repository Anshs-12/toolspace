import { describe, expect, it } from 'vitest';
import { activeParticipants, type Countable } from './room';

const now = 1_000_000;
const live = now + 60_000;

describe('active player count', () => {
  it('reads 0 when nobody is connected', () => {
    expect(activeParticipants([], now)).toBe(0);
  });

  it('reads 2 for one visitor playing the practice partner', () => {
    const visitor: Countable = { match: { peerId: 'practice-partner', view: { expiresAt: live } } };
    expect(activeParticipants([visitor], now)).toBe(2);
  });

  it('reads 2 for two people playing each other', () => {
    const first: Countable = { match: { peerId: 'second', view: { expiresAt: live } } };
    const second: Countable = { match: { peerId: 'first', view: { expiresAt: live } } };
    expect(activeParticipants([first, second], now)).toBe(2);
  });

  it('counts a visitor waiting for an opponent as one', () => {
    expect(activeParticipants([{ waitingUntil: live }], now)).toBe(1);
  });

  it('ignores matches and waits that have expired', () => {
    const stale: Countable = { match: { peerId: 'practice-partner', view: { expiresAt: now - 1 } } };
    expect(activeParticipants([stale], now)).toBe(0);
  });

  it('counts two visitors each playing their own partner as 4', () => {
    const first: Countable = { match: { peerId: 'practice-partner', view: { expiresAt: live } } };
    const second: Countable = { match: { peerId: 'practice-partner', view: { expiresAt: live } } };
    expect(activeParticipants([first, second], now)).toBe(4);
  });
});
