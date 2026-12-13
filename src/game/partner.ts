import { other, outcome, type Cell, type Mark } from './protocol';

/**
 * The practice partner's move: win if it can, block if it must, otherwise take
 * the middle, then a corner, then a side. Always a legal, empty cell.
 */
export function partnerMove(board: Cell[], mark: Mark): number | null {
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
  if (blocking !== undefined) return blocking;
  for (const index of [4, 0, 2, 6, 8, 1, 3, 5, 7]) if (empty.includes(index)) return index;
  return empty[0] ?? null;
}
