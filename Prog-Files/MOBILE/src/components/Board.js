import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, useWindowDimensions } from 'react-native';

/**
 * Dynamic NxN board for React Native.
 * Uses useWindowDimensions so the board redraws correctly on rotation.
 *
 * Props:
 *   boardState         — 2-D array of string|null
 *   boardSize          — number
 *   currentPlayerIndex — number (whose turn it is)
 *   myPlayerIndex      — number (logged-in user's player index)
 *   onCellClick        — (row, col) => void
 *   disabled           — boolean (block all input when game is over)
 *   winnerCells        — Array<[row, col]> | null  (cells that form the winning line)
 */
export default function Board({
  boardState,
  boardSize,
  currentPlayerIndex,
  myPlayerIndex,
  onCellClick,
  disabled,
  winnerCells = null,
}) {
  // useWindowDimensions re-renders on rotation; module-level Dimensions.get does not
  const { width: screenWidth } = useWindowDimensions();
  const boardWidth = screenWidth * 0.9;
  const cellSize = Math.floor((boardWidth - boardSize * 6) / boardSize); // account for margin

  // Build a Set of "r,c" strings for O(1) winner lookup
  const winSet = winnerCells
    ? new Set(winnerCells.map(([r, c]) => `${r},${c}`))
    : null;

  return (
    <View style={[styles.board, { width: boardWidth }]}>
      {boardState.map((row, r) => (
        <View key={r} style={styles.row}>
          {row.map((cell, c) => {
            const isWinner = winSet ? winSet.has(`${r},${c}`) : false;
            const clickable =
              !disabled && cell === null && myPlayerIndex === currentPlayerIndex;
            const symbolColor =
              cell === 'X' ? '#dc3545' : cell === 'O' ? '#0d6efd' : '#198754';

            return (
              <TouchableOpacity
                key={c}
                activeOpacity={clickable ? 0.6 : 1}
                onPress={clickable ? () => onCellClick(r, c) : undefined}
                // Minimum 44pt touch target (Apple HIG / Android Material)
                style={[
                  styles.cell,
                  {
                    width: Math.max(cellSize, 44),
                    height: Math.max(cellSize, 44),
                  },
                  isWinner
                    ? styles.winnerCell
                    : clickable && !cell
                    ? styles.clickable
                    : styles.notClickable,
                ]}
                accessibilityRole="button"
                accessibilityLabel={
                  cell
                    ? `${cell} played`
                    : clickable
                    ? `Row ${r + 1}, column ${c + 1}, empty`
                    : 'Cell'
                }
                accessibilityState={{ disabled: !clickable }}
              >
                {cell ? (
                  <Text
                    style={[
                      styles.symbol,
                      {
                        color: isWinner ? '#fff' : symbolColor,
                        fontSize: Math.max(cellSize * 0.45, 18),
                      },
                    ]}
                  >
                    {cell}
                  </Text>
                ) : null}
              </TouchableOpacity>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  board: { alignSelf: 'center' },
  row: { flexDirection: 'row' },
  cell: {
    borderWidth: 2,
    borderColor: '#dee2e6',
    alignItems: 'center',
    justifyContent: 'center',
    margin: 3,
    borderRadius: 6,
    backgroundColor: '#ffffff',
  },
  clickable: { backgroundColor: '#f0f4ff', borderColor: '#0d6efd' },
  notClickable: { backgroundColor: '#ffffff' },
  winnerCell: { backgroundColor: '#198754', borderColor: '#146c43' },
  symbol: { fontWeight: '700' },
});
