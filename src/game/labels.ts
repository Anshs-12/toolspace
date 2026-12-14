import type { Finish } from './protocol';

/**
 * Whether the badge shows at all. A zero is a report of emptiness on a page
 * whose whole point is that somebody is there to play, so the badge is simply
 * absent until there is a real participant to count.
 */
export function showsBadge(count: number | null): boolean {
  return count !== null && count >= 1;
}

/** What the badge says, once it is showing. */
export function activeLabel(count: number): string {
  return `${count} active ${count === 1 ? 'player' : 'players'}`;
}

/**
 * What a round that ran out of time says. The person who ran out lost; the
 * other one won on the clock, so neither is left wondering what happened.
 */
export function timeoutLabel(timeoutMark: 'X' | 'O', yourMark: 'X' | 'O'): string {
  return timeoutMark === yourMark
    ? 'You ran out of time. They win on time.'
    : 'They ran out of time. You win on time.';
}

/** A round counts as played only when it reached a win or a draw, not when someone left. */
export function roundFinished(before: Finish, after: Finish): boolean {
  return before === null && after !== null;
}
