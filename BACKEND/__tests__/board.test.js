'use strict';
const { createBoard } = require('../src/game/board');

describe('createBoard()', () => {
  test('2 players → 3×3 board, 2 symbols, winLength 2, all cells null', () => {
    const { board, boardSize, winLength, symbolMap } = createBoard(2);
    expect(boardSize).toBe(3);
    expect(winLength).toBe(2);
    expect(symbolMap).toHaveLength(2);
    expect(board).toHaveLength(3);
    board.forEach((row) => {
      expect(row).toHaveLength(3);
      row.forEach((cell) => expect(cell).toBeNull());
    });
  });

  test('3 players → 4×4 board, 3 symbols, winLength 3', () => {
    const { boardSize, winLength, symbolMap } = createBoard(3);
    expect(boardSize).toBe(4);
    expect(winLength).toBe(3);
    expect(symbolMap).toHaveLength(3);
  });

  test('5 players → 6×6 board, 5 symbols, winLength 5', () => {
    const { boardSize, winLength, symbolMap } = createBoard(5);
    expect(boardSize).toBe(6);
    expect(winLength).toBe(5);
    expect(symbolMap).toHaveLength(5);
  });

  test('2 players uses X and O symbols', () => {
    const { symbolMap } = createBoard(2);
    expect(symbolMap[0]).toBe('X');
    expect(symbolMap[1]).toBe('O');
  });

  test('throws when playerCount < 2', () => {
    expect(() => createBoard(1)).toThrow();
    expect(() => createBoard(0)).toThrow();
  });
});
