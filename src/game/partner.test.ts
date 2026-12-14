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

  it('sometimes misses the block, so a person can win', () => {
    // Same position, but the roll says miss: it must not take the blocking square,
    // and whatever it plays still has to be legal.
    const cells = board('O  XX    ');
    const move = partnerMove(cells, 'O', 0.01);
    expect(move).not.toBe(5);
    expect(move).not.toBeNull();
    expect(cells[move!]).toBeNull();
  });

  it('still takes a win it can see, even on a miss', () => {
    // O holds 0 and 1, so 2 wins it outright whatever the roll says.
    const cells = board('OO XX    ');
    expect(partnerMove(cells, 'O', 0.01)).toBe(2);
    expect(partnerMove(cells, 'O', 0.99)).toBe(2);
  });

  it('blocks on every roll above the miss chance', () => {
    const cells = board('O  XX    ');
    for (const roll of [0.25, 0.5, 0.99, 1]) expect(partnerMove(cells, 'O', roll)).toBe(5);
  });

  it('misses about a quarter of the time across many rolls', () => {
    const cells = board('O  XX    ');
    let misses = 0;
    const trials = 4000;
    for (let i = 0; i < trials; i++) if (partnerMove(cells, 'O', Math.random()) !== 5) misses++;
    // One chance in four, with room for sampling noise.
    expect(misses / trials).toBeGreaterThan(0.2);
    expect(misses / trials).toBeLessThan(0.3);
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
