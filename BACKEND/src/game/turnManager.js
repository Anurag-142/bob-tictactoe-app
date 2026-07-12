'use strict';

/**
 * Return the index of the player whose turn it currently is.
 * @param {{ turnIndex: number }} gameState
 */
function getCurrentPlayerIndex(gameState) {
  return gameState.turnIndex;
}

/**
 * Return an updated copy of gameState with turnIndex advanced to the next player.
 * @param {{ turnIndex: number, playerCount: number }} gameState
 */
function advanceTurn(gameState) {
  return {
    ...gameState,
    turnIndex: (gameState.turnIndex + 1) % gameState.playerCount,
  };
}

/**
 * Check whether the given playerIndex is the current player.
 * @param {{ turnIndex: number }} gameState
 * @param {number} playerIndex
 */
function isPlayerTurn(gameState, playerIndex) {
  return gameState.turnIndex === playerIndex;
}

module.exports = { getCurrentPlayerIndex, advanceTurn, isPlayerTurn };
