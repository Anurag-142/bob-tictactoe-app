import Cell from './Cell';

/**
 * Dynamic NxN game board.
 * Props:
 *   boardState         — 2-D array of string|null
 *   boardSize          — number
 *   currentPlayerIndex — number (whose turn it is)
 *   myPlayerIndex      — number (the logged-in user's index)
 *   onCellClick        — (row, col) => void
 *   disabled           — boolean (block all interaction when game is over)
 */
export default function Board({
  boardState,
  boardSize,
  currentPlayerIndex,
  myPlayerIndex,
  onCellClick,
  disabled,
}) {
  const gridStyle = {
    display: 'grid',
    gridTemplateColumns: `repeat(${boardSize}, 1fr)`,
    gap: '6px',
    width: '100%',
    maxWidth: `${Math.min(boardSize * 80, 520)}px`,
    margin: '0 auto',
  };

  return (
    <div style={gridStyle}>
      {boardState.map((row, r) =>
        row.map((cell, c) => {
          const clickable =
            !disabled && cell === null && myPlayerIndex === currentPlayerIndex;
          return (
            <Cell
              key={`${r}-${c}`}
              symbol={cell}
              isClickable={clickable}
              onClick={() => onCellClick(r, c)}
            />
          );
        })
      )}
    </div>
  );
}
