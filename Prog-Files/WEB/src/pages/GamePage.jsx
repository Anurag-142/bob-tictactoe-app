import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import * as api from '../services/api';
import * as socketService from '../services/socketService';
import Board from '../components/Board';
import GameOverOverlay from '../components/GameOverOverlay';

export default function GamePage() {
  const { id: gameId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [gameState, setGameState] = useState(null);
  const [board, setBoard] = useState(null);
  const [turnIndex, setTurnIndex] = useState(0);
  const [players, setPlayers] = useState([]);
  const [gameOver, setGameOver] = useState(null); // { result, winnerId, winnerUsername }
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  // Derive my player index from the players list
  const myPlayerIndex = players.findIndex((p) => p.user_id === user?.userId);

  useEffect(() => {
    let mounted = true;

    async function initGame() {
      try {
        const state = await api.getGameState(gameId);
        if (!mounted) return;

        setGameState(state);
        setBoard(state.board);
        setTurnIndex(state.turnIndex);
        setPlayers(state.players || []);
        setLoading(false);

        // Connect socket and join room
        socketService.connect();
        socketService.joinGame(gameId);

        socketService.onBoardUpdate(({ board: newBoard, turnIndex: newTurn }) => {
          if (!mounted) return;
          setBoard(newBoard);
          setTurnIndex(newTurn);
        });

        socketService.onGameOver(({ result, winnerId, winnerUsername, board: finalBoard }) => {
          if (!mounted) return;
          setBoard(finalBoard);
          setGameOver({ result, winnerId, winnerUsername });
        });

        socketService.onError(({ message }) => {
          if (!mounted) return;
          setError(message);
          setTimeout(() => setError(''), 3000);
        });
      } catch {
        if (mounted) setLoading(false);
      }
    }

    initGame();

    return () => {
      mounted = false;
      socketService.offBoardUpdate();
      socketService.offGameOver();
      socketService.offError();
      socketService.disconnect();
    };
  }, [gameId]);

  function handleCellClick(row, col) {
    socketService.sendMove(gameId, row, col);
  }

  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ height: '100vh' }}>
        <div className="spinner-border text-primary" role="status" />
      </div>
    );
  }

  if (!gameState || !board) {
    return (
      <div className="container py-5 text-center">
        <p className="text-danger">Game not found.</p>
        <button className="btn btn-primary" onClick={() => navigate('/dashboard')}>
          Back to Dashboard
        </button>
      </div>
    );
  }

  const currentPlayer = players[turnIndex];
  const isMyTurn = myPlayerIndex === turnIndex;

  return (
    <div className="container py-4" style={{ maxWidth: 600 }}>
      {/* ── Header ── */}
      <div className="d-flex justify-content-between align-items-center mb-3">
        <button className="btn btn-sm btn-outline-secondary" onClick={() => navigate('/dashboard')}>
          ← Dashboard
        </button>
        <span className="text-muted small font-monospace">Game: {gameId.slice(0, 8)}…</span>
      </div>

      {/* ── Players list ── */}
      <div className="d-flex gap-2 mb-3 flex-wrap">
        {players.map((p, idx) => (
          <span
            key={p.user_id}
            className={`badge ${idx === turnIndex && !gameOver ? 'bg-primary' : 'bg-light text-dark border'}`}
          >
            {p.symbol} {p.username} {p.user_id === user?.userId ? '(you)' : ''}
          </span>
        ))}
      </div>

      {/* ── Turn indicator ── */}
      {!gameOver && (
        <div
          className={`alert ${isMyTurn ? 'alert-success' : 'alert-secondary'} py-2 text-center mb-3`}
        >
          {isMyTurn
            ? 'Your turn — click a cell to play'
            : `Waiting for ${currentPlayer?.username || 'opponent'}…`}
        </div>
      )}

      {/* ── Error flash ── */}
      {error && <div className="alert alert-warning py-2 text-center mb-3">{error}</div>}

      {/* ── Board ── */}
      <Board
        boardState={board}
        boardSize={gameState.boardSize}
        currentPlayerIndex={turnIndex}
        myPlayerIndex={myPlayerIndex}
        onCellClick={handleCellClick}
        disabled={!!gameOver}
      />

      {/* ── Game over overlay ── */}
      {gameOver && (
        <GameOverOverlay
          result={gameOver.result}
          winnerUsername={gameOver.winnerUsername}
          isCurrentUserWinner={gameOver.winnerId === user?.userId}
          onReturnToDashboard={() => navigate('/dashboard')}
        />
      )}
    </div>
  );
}
