import { other, outcome, type Cell, type Mark } from './protocol';

/** How often the partner overlooks a threat it could block: about one chance in four. */
export const MISS_CHANCE = 0.25;

/**
 * The practice partner's move: win if it can, block if it must, otherwise take
 * the middle, then a corner, then a side. Always a legal, empty cell.
 *
 * `roll` decides whether it overlooks the block, so a person has a real chance
 * of winning instead of drawing every round. It is a parameter rather than a
 * call to Math.random so a test can force either behaviour: a roll below
 * MISS_CHANCE misses the block, anything else blocks. It never misses a win it
 * can take, and a missed block is still a legal move.
 */
export function partnerMove(board: Cell[], mark: Mark, roll = 1): number | null {
  const empty = board.flatMap((cell, index) => (cell ? [] : [index]));
  if (empty.length === 0) return null;
  const wins = (candidate: Mark, index: number) => {
    const copy = board.slice();
    copy[index] = candidate;
    return outcome(copy).winner === candidate;
  };
  const winning = empty.find((index) => wins(mark, index));
  if (winning !== undefined) return winning;
  const blocking = empty.find((index) => wins(other(mark), index));
  if (blocking !== undefined && roll >= MISS_CHANCE) return blocking;
  for (const index of [4, 0, 2, 6, 8, 1, 3, 5, 7]) if (empty.includes(index)) return index;
  return empty[0] ?? null;
}
