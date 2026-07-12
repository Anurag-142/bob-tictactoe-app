'use strict';

/**
 * After a move is placed at (lastRow, lastCol), determine the game result.
 *
 * @param {Array<Array<string|null>>} board   Current board state
 * @param {number}  lastRow   Row of the most recent move
 * @param {number}  lastCol   Column of the most recent move
 * @param {number}  winLength How many consecutive marks are needed to win
 * @param {string}  symbol    The symbol just placed (e.g. 'X', 'O', 'P1')
 *
 * @returns {{ result: 'win' | 'draw' | 'continue' }}
 */
function detectResult(board, lastRow, lastCol, winLength, symbol) {
  const size = board.length;

  /**
   * Count consecutive matching cells from (lastRow, lastCol)
   * in direction (dr, dc), NOT counting the origin cell itself.
   */
  function countDir(dr, dc) {
    let count = 0;
    let r = lastRow + dr;
    let c = lastCol + dc;
    while (r >= 0 && r < size && c >= 0 && c < size && board[r][c] === symbol) {
      count++;
      r += dr;
      c += dc;
    }
    return count;
  }

  // Four axis pairs — each pair sums both directions + 1 for the placed cell
  const axes = [
    [[0, 1], [0, -1]],   // horizontal
    [[1, 0], [-1, 0]],   // vertical
    [[1, 1], [-1, -1]],  // diagonal ↘ / ↖
    [[1, -1], [-1, 1]],  // anti-diagonal ↙ / ↗
  ];

  for (const [[dr1, dc1], [dr2, dc2]] of axes) {
    const line = 1 + countDir(dr1, dc1) + countDir(dr2, dc2);
    if (line >= winLength) {
      return { result: 'win' };
    }
  }

  // Check for draw — any null cell remaining means the game continues
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (board[r][c] === null) return { result: 'continue' };
    }
  }

  return { result: 'draw' };
}

module.exports = { detectResult };
