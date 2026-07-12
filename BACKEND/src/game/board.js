'use strict';

const SYMBOLS_DEFAULT = ['X', 'O', 'A', 'B', 'C', 'D', 'E', 'F'];

/**
 * Create a fresh board for N players.
 *
 * @param {number} playerCount  Number of players (>= 2)
 * @returns {{ board, boardSize, winLength, symbolMap }}
 *   board     — 2-D array (boardSize × boardSize) filled with null
 *   boardSize — (playerCount + 1)
 *   winLength — playerCount
 *   symbolMap — array indexed by playerIndex → symbol string
 */
function createBoard(playerCount) {
  if (!Number.isInteger(playerCount) || playerCount < 2) {
    throw new Error('playerCount must be an integer >= 2');
  }

  const boardSize = playerCount + 1;
  const winLength = playerCount;

  // Build empty board
  const board = Array.from({ length: boardSize }, () =>
    Array(boardSize).fill(null)
  );

  // Assign symbols — use X/O for 2 players; P1–PN for more
  const symbolMap =
    playerCount === 2
      ? ['X', 'O']
      : Array.from({ length: playerCount }, (_, i) => SYMBOLS_DEFAULT[i] || `P${i + 1}`);

  return { board, boardSize, winLength, symbolMap };
}

module.exports = { createBoard };
