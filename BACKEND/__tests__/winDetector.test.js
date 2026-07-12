'use strict';
const { detectResult } = require('../src/game/winDetector');

// Helper: build a size×size board filled with null
function emptyBoard(size) {
  return Array.from({ length: size }, () => Array(size).fill(null));
}

describe('detectResult()', () => {
  // ── 3×3 board, winLength 2 ────────────────────────────────────────────────

  test('horizontal win', () => {
    const board = emptyBoard(3);
    board[0][0] = 'X';
    board[0][1] = 'X'; // placed at (0,1) — last move
    expect(detectResult(board, 0, 1, 2, 'X').result).toBe('win');
  });

  test('vertical win', () => {
    const board = emptyBoard(3);
    board[0][1] = 'X';
    board[1][1] = 'X'; // placed at (1,1)
    expect(detectResult(board, 1, 1, 2, 'X').result).toBe('win');
  });

  test('diagonal win (top-left → bottom-right)', () => {
    const board = emptyBoard(3);
    board[0][0] = 'O';
    board[1][1] = 'O'; // placed at (1,1)
    expect(detectResult(board, 1, 1, 2, 'O').result).toBe('win');
  });

  test('anti-diagonal win', () => {
    const board = emptyBoard(3);
    board[0][2] = 'X';
    board[1][1] = 'X'; // placed at (1,1)
    expect(detectResult(board, 1, 1, 2, 'X').result).toBe('win');
  });

  test('mid-game, no winner and empty cells → continue', () => {
    const board = emptyBoard(3);
    board[0][0] = 'X';
    expect(detectResult(board, 0, 0, 2, 'X').result).toBe('continue');
  });

  test('board full, no winner → draw', () => {
    // 3×3 with winLength 2.
    // Deliberately choose a board state where no two identical symbols are
    // adjacent in any line.  With only X and O and winLength=2 that is
    // impossible on a 3×3 board, so we use winLength=4 (larger than board)
    // to guarantee no win can occur.
    //
    // Board (every cell filled, no run of 4 in any direction possible):
    // X O X
    // O X O
    // X O X
    const board = [
      ['X', 'O', 'X'],
      ['O', 'X', 'O'],
      ['X', 'O', null],
    ];
    board[2][2] = 'O'; // last move fills the board with 'O'
    // winLength = 4: impossible on a 3×3, so result must be 'draw'
    expect(detectResult(board, 2, 2, 4, 'O').result).toBe('draw');
  });

  test('last empty cell filled creating a win → win, not draw', () => {
    // Fill every cell except (2,2), then place winning piece there
    const board = [
      ['X', 'O', 'X'],
      ['O', 'O', 'X'],
      ['X', 'O', null],
    ];
    board[2][2] = 'X';
    // Column 2: X at (0,2), X at (1,2), X at (2,2) — winLength=2 satisfied
    expect(detectResult(board, 2, 2, 2, 'X').result).toBe('win');
  });

  // ── 4×4 board, winLength 3 ────────────────────────────────────────────────

  test('horizontal win on 4×4 board (winLength 3)', () => {
    const board = emptyBoard(4);
    board[1][0] = 'A';
    board[1][1] = 'A';
    board[1][2] = 'A'; // last move
    expect(detectResult(board, 1, 2, 3, 'A').result).toBe('win');
  });

  test('no win on partial 4×4 board → continue', () => {
    const board = emptyBoard(4);
    board[0][0] = 'A';
    board[0][1] = 'A';
    expect(detectResult(board, 0, 1, 3, 'A').result).toBe('continue');
  });
});
