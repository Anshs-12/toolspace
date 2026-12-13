import { describe, expect, it } from 'vitest';
import { partnerMove } from './partner';
import { outcome, type Cell, type Mark } from './protocol';

const board = (cells: string): Cell[] => cells.split('').map((c) => (c === 'X' || c === 'O' ? (c as Mark) : null));

describe('practice partner', () => {
  it('takes the win when it has one', () => {
    // O holds 0 and 1; the win is 2.
    expect(partnerMove(board('OO XX    '), 'O')).toBe(2);
  });

  it('blocks a person about to win', () => {
    // X holds 3 and 4; O must take 5.
    expect(partnerMove(board('O  XX    '), 'O')).toBe(5);
  });

  it('takes the middle when nothing forces its hand', () => {
    expect(partnerMove(board('X        '), 'O')).toBe(4);
  });

  it('always returns an empty square', () => {
    const samples = ['         ', 'X        ', 'XO       ', 'XO  X  O ', 'XOXXOOX  '];
    for (const sample of samples) {
      const cells = board(sample);
      const move = partnerMove(cells, 'O');
      if (cells.every(Boolean)) expect(move).toBeNull();
      else {
        expect(move).not.toBeNull();
        expect(cells[move!]).toBeNull();
      }
    }
  });

  it('returns null on a full board', () => {
    expect(partnerMove(board('XOXXOOOXX'), 'O')).toBeNull();
  });

  it('plays a whole game legally and finishes it', () => {
    // The partner as O against a person playing the worst legal move each turn.
    let cells = board('         ');
    let turn: Mark = 'X';
    for (let move = 0; move < 9; move++) {
      const empty = cells.flatMap((cell, index) => (cell ? [] : [index]));
      if (empty.length === 0) break;
      const cell = turn === 'O' ? partnerMove(cells, 'O')! : empty[0]!;
      expect(cells[cell]).toBeNull();
      cells = cells.slice();
      cells[cell] = turn;
      if (outcome(cells).winner) break;
      turn = turn === 'X' ? 'O' : 'X';
    }
    expect(outcome(cells).winner).not.toBeNull();
  });
});
