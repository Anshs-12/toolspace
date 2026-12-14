import type { Finish } from './protocol';

/**
 * What the badge says. A zero is a report of emptiness on a page whose whole
 * point is that someone is there to play, so it invites instead of counting.
 */
export function activeLabel(count: number | null): string {
  if (count === null) return 'Live count unavailable';
  if (count === 0) return "Nobody's playing right now, you're first in";
  return `${count} active ${count === 1 ? 'player' : 'players'}`;
}

/** A round counts as played only when it reached a win or a draw, not when someone left. */
export function roundFinished(before: Finish, after: Finish): boolean {
  return before === null && after !== null;
}
