export const GAME_PATH = '/tic-tac-toe/';
export const SOCKET_PATH = '/tic-tac-toe/socket';
export const PRESENCE_PATH = '/tic-tac-toe/presence';
export const SEARCH_MS = 90_000;
/** One move per player gets 30 seconds, counted from the moment the turn starts. */
export const MOVE_MS = 30_000;
export const RESULT_MS = 60_000;
export type Mark = 'X' | 'O';
export type Cell = Mark | null;
export type Finish = Mark | 'draw' | null;
export type Match = {
  type: 'match';
  round: number;
  revision: number;
  board: Cell[];
  mark: Mark;
  turn: Mark;
  winner: Finish;
  line: number[];
  opponent: string;
  /** True when the other side is the practice partner, not a person. */
  opponentIsBot?: boolean;
  wantsAgain: boolean;
  opponentWantsAgain: boolean;
  expiresAt: number;
  /** Set when the round ended because someone's 30 seconds ran out. */
  reason?: 'timeout' | null;
  /** The mark that ran out of time; the other mark won on time. */
  timeoutMark?: Mark | null;
};
export type Update = Match | { type: 'waiting'; expiresAt: number } | { type: 'left' | 'expired' };
export type Command = { type: 'next' | 'expire' } | { type: 'move'; cell: number; round: number; revision: number } | { type: 'again'; round: number };

const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
export const other = (mark: Mark): Mark => mark === 'X' ? 'O' : 'X';
export function outcome(board: Cell[]): { winner: Finish; line: number[] } {
  for (const line of LINES) {
    const [a, b, c] = line;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) return { winner: board[a], line };
  }
  return { winner: board.every(Boolean) ? 'draw' : null, line: [] };
}

/** The clock for the next turn: 30 seconds, or the longer result pause once the round is over. */
export function turnClock(now: number, finished: boolean): number {
  return now + (finished ? RESULT_MS : MOVE_MS);
}

/**
 * The round as it stands when someone's 30 seconds run out: the mark that was to
 * move ran out, the other mark wins on time, and the board stays put so the
 * result can be read. The revision moves on so a late move cannot land on it.
 */
export function timeoutChange(view: Match, now: number) {
  const loser = view.turn;
  return {
    winner: other(loser) as Finish,
    line: [] as number[],
    reason: 'timeout' as const,
    timeoutMark: loser,
    revision: view.revision + 1,
    expiresAt: turnClock(now, true),
  };
}

export function parseCommand(raw: string): Command | null {
  if (raw.length > 128) return null;
  try {
    const value = JSON.parse(raw);
    if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
    const keys = Object.keys(value).length;
    const { type } = value;
    if (keys === 1 && (type === 'next' || type === 'expire')) return { type };
    if (!Number.isSafeInteger(value.round) || value.round < 1) return null;
    if (keys === 2 && type === 'again') return { type, round: value.round };
    if (keys === 4 && type === 'move' && Number.isInteger(value.cell) && value.cell >= 0 && value.cell < 9 && Number.isInteger(value.revision) && value.revision >= 0 && value.revision <= 8) {
      return { type, cell: value.cell, revision: value.revision, round: value.round };
    }
  } catch { /* malformed data never enters the game */ }
  return null;
}
