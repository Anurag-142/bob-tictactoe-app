'use strict';
const { getCurrentPlayerIndex, advanceTurn, isPlayerTurn } = require('../src/game/turnManager');

describe('turnManager', () => {
  const base = { turnIndex: 0, playerCount: 3 };

  test('getCurrentPlayerIndex returns turnIndex', () => {
    expect(getCurrentPlayerIndex(base)).toBe(0);
    expect(getCurrentPlayerIndex({ ...base, turnIndex: 2 })).toBe(2);
  });

  test('advanceTurn increments turnIndex', () => {
    const next = advanceTurn(base);
    expect(next.turnIndex).toBe(1);
  });

  test('advanceTurn wraps from last player back to 0', () => {
    const last = { turnIndex: 2, playerCount: 3 };
    expect(advanceTurn(last).turnIndex).toBe(0);
  });

  test('advancing N times returns to start', () => {
    let state = base;
    for (let i = 0; i < 3; i++) state = advanceTurn(state);
    expect(state.turnIndex).toBe(0);
  });

  test('isPlayerTurn returns true for current player', () => {
    expect(isPlayerTurn(base, 0)).toBe(true);
  });

  test('isPlayerTurn returns false for non-current player', () => {
    expect(isPlayerTurn(base, 1)).toBe(false);
    expect(isPlayerTurn(base, 2)).toBe(false);
  });
});
