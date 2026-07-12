/**
 * A single cell on the game board.
 * Props:
 *   symbol      — string | null
 *   isClickable — boolean
 *   onClick     — () => void
 */
export default function Cell({ symbol, isClickable, onClick }) {
  const baseStyle = {
    aspectRatio: '1',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: 'clamp(1rem, 4vw, 2.2rem)',
    fontWeight: 700,
    border: '2px solid #dee2e6',
    borderRadius: '6px',
    cursor: isClickable ? 'pointer' : 'not-allowed',
    userSelect: 'none',
    transition: 'background 0.1s',
    background: isClickable && !symbol ? '#f8f9fa' : '#ffffff',
    color: symbol === 'X' ? '#dc3545' : symbol === 'O' ? '#0d6efd' : '#198754',
  };

  return (
    <div
      style={baseStyle}
      onClick={isClickable ? onClick : undefined}
      className={isClickable && !symbol ? 'hover-cell' : ''}
      role={isClickable ? 'button' : undefined}
      tabIndex={isClickable ? 0 : undefined}
      onKeyDown={isClickable ? (e) => e.key === 'Enter' && onClick() : undefined}
      aria-label={symbol || 'empty cell'}
    >
      {symbol || ''}
    </div>
  );
}
