/**
 * Overlay shown when a game finishes.
 * Props:
 *   result              — 'win' | 'draw'
 *   winnerUsername      — string | null
 *   isCurrentUserWinner — boolean
 *   onReturnToDashboard — () => void
 */
export default function GameOverOverlay({
  result,
  winnerUsername,
  isCurrentUserWinner,
  onReturnToDashboard,
}) {
  let headline, subtext, badgeClass;
  if (result === 'draw') {
    headline = "It's a Draw!";
    subtext = 'No winner this time.';
    badgeClass = 'bg-secondary';
  } else if (isCurrentUserWinner) {
    headline = '🎉 You Win!';
    subtext = 'Congratulations!';
    badgeClass = 'bg-success';
  } else {
    headline = `${winnerUsername} Wins!`;
    subtext = 'Better luck next time.';
    badgeClass = 'bg-danger';
  }

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.55)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 9999,
      }}
    >
      <div className="card text-center shadow-lg" style={{ width: '100%', maxWidth: 360, padding: '2rem' }}>
        <span className={`badge ${badgeClass} fs-6 mb-3`}>{result === 'draw' ? 'Draw' : 'Game Over'}</span>
        <h2 className="card-title">{headline}</h2>
        <p className="text-muted">{subtext}</p>
        <button
          className="btn btn-primary mt-2"
          onClick={onReturnToDashboard}
        >
          Return to Dashboard
        </button>
      </div>
    </div>
  );
}
