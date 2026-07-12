import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Dimensions } from 'react-native';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

/**
 * Dynamic NxN board for React Native.
 * Props: boardState, boardSize, currentPlayerIndex, myPlayerIndex,
 *        onCellClick, disabled
 */
export default function Board({
  boardState,
  boardSize,
  currentPlayerIndex,
  myPlayerIndex,
  onCellClick,
  disabled,
}) {
  const boardWidth = SCREEN_WIDTH * 0.9;
  const cellSize = Math.floor(boardWidth / boardSize);

  return (
    <View style={[styles.board, { width: boardWidth }]}>
      {boardState.map((row, r) => (
        <View key={r} style={styles.row}>
          {row.map((cell, c) => {
            const clickable = !disabled && cell === null && myPlayerIndex === currentPlayerIndex;
            const cellColor = cell === 'X' ? '#dc3545' : cell === 'O' ? '#0d6efd' : '#198754';
            return (
              <TouchableOpacity
                key={c}
                activeOpacity={clickable ? 0.6 : 1}
                onPress={clickable ? () => onCellClick(r, c) : undefined}
                style={[
                  styles.cell,
                  { width: cellSize, height: cellSize },
                  clickable && !cell ? styles.clickable : styles.notClickable,
                ]}
              >
                {cell ? (
                  <Text style={[styles.symbol, { color: cellColor, fontSize: cellSize * 0.45 }]}>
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
  clickable: { backgroundColor: '#f0f4ff' },
  notClickable: { backgroundColor: '#ffffff' },
  symbol: { fontWeight: '700' },
});
