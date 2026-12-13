import { describe, expect, it } from 'vitest';
import { outcome, parseCommand } from './protocol';

describe('tic tac toe commands and outcomes', () => {
  it('finds a win, draw and unfinished board', () => {
    expect(outcome(['X', null, 'O', null, 'X', null, 'O', null, 'X'])).toEqual({ winner: 'X', line: [0, 4, 8] });
    expect(outcome(['X', 'O', 'X', 'X', 'O', 'O', 'O', 'X', 'X']).winner).toBe('draw');
    expect(outcome(Array(9).fill(null)).winner).toBeNull();
  });
  it('accepts only small, typed game actions', () => {
    expect(parseCommand('{"type":"move","round":1,"revision":0,"cell":4}')).toEqual({ type: 'move', round: 1, revision: 0, cell: 4 });
    for (const bad of ['{}', 'null', '[]', '{"type":"next","name":"x"}', '{"type":"move","round":1,"revision":0,"cell":9}', '{"type":"again","round":0}', 'x'.repeat(129)]) {
      expect(parseCommand(bad)).toBeNull();
    }
  });
});
