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

/** A round counts as played only when it reached a win or a draw, not when someone left. */
export function roundFinished(before: Finish, after: Finish): boolean {
  return before === null && after !== null;
}
