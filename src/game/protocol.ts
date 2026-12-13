export const GAME_PATH = '/tic-tac-toe/';
export const SOCKET_PATH = '/tic-tac-toe/socket';
export const PRESENCE_PATH = '/tic-tac-toe/presence';
export const SEARCH_MS = 90_000;
export const MOVE_MS = 75_000;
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
