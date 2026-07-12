import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import * as api from '../services/api';
import * as socketService from '../services/socketService';

export default function DashboardPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [activeGames, setActiveGames] = useState([]);
  const [scores, setScores] = useState({ wins: 0, losses: 0, draws: 0 });
  const [playerCount, setPlayerCount] = useState(2);
  const [newGameError, setNewGameError] = useState('');
  const [loadError, setLoadError] = useState('');
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    async function fetchData() {
      try {
        const [games, sc] = await Promise.all([api.getActiveGames(), api.getScores()]);
        setActiveGames(games);
        setScores(sc);
      } catch {
        setLoadError('Failed to load dashboard data.');
      }
    }
    fetchData();

    // Listen for game-over to refresh scores live
    socketService.connect();
    socketService.onGameOver(async () => {
      try {
        const sc = await api.getScores();
        setScores(sc);
        const games = await api.getActiveGames();
        setActiveGames(games);
      } catch { /* ignore */ }
    });

    return () => {
      socketService.offGameOver();
    };
  }, []);

  async function handleCreateGame(e) {
    e.preventDefault();
    setNewGameError('');
    const n = parseInt(playerCount, 10);
    if (!Number.isInteger(n) || n < 2 || n > 8) {
      setNewGameError('Player count must be between 2 and 8.');
      return;
    }
    setCreating(true);
    try {
      const { gameId } = await api.createGame(n);
      navigate(`/game/${gameId}`);
    } catch (err) {
      setNewGameError(err?.response?.data?.error || 'Failed to create game.');
    } finally {
      setCreating(false);
    }
  }

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <div className="container py-4" style={{ maxWidth: 760 }}>
      {/* ── Header ── */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2 className="mb-0">Dashboard</h2>
        <div>
          <span className="me-3 text-muted">👤 {user?.username}</span>
          <button className="btn btn-outline-secondary btn-sm" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </div>

      {loadError && <div className="alert alert-danger">{loadError}</div>}

      <div className="row g-4">
        {/* ── Scoreboard ── */}
        <div className="col-md-4">
          <div className="card h-100">
            <div className="card-header fw-semibold">Your Scores</div>
            <div className="card-body">
              <div className="d-flex justify-content-around text-center">
                <div>
                  <div className="fs-3 fw-bold text-success">{scores.wins}</div>
                  <small className="text-muted">Wins</small>
                </div>
                <div>
                  <div className="fs-3 fw-bold text-danger">{scores.losses}</div>
                  <small className="text-muted">Losses</small>
                </div>
                <div>
                  <div className="fs-3 fw-bold text-secondary">{scores.draws}</div>
                  <small className="text-muted">Draws</small>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ── New Game ── */}
        <div className="col-md-8">
          <div className="card">
            <div className="card-header fw-semibold">Start New Game</div>
            <div className="card-body">
              {newGameError && <div className="alert alert-danger py-2">{newGameError}</div>}
              <form onSubmit={handleCreateGame} className="d-flex gap-2 align-items-end">
                <div style={{ flex: 1 }}>
                  <label className="form-label mb-1 small">Number of Players (2–8)</label>
                  <input
                    type="number"
                    className="form-control"
                    min={2}
                    max={8}
                    value={playerCount}
                    onChange={(e) => setPlayerCount(e.target.value)}
                  />
                </div>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={creating}
                  style={{ whiteSpace: 'nowrap' }}
                >
                  {creating ? 'Creating…' : 'Create Game'}
                </button>
              </form>
            </div>
          </div>
        </div>

        {/* ── Active Games ── */}
        <div className="col-12">
          <div className="card">
            <div className="card-header fw-semibold">Active Games</div>
            <div className="card-body p-0">
              {activeGames.length === 0 ? (
                <p className="text-muted p-3 mb-0">No active games. Start one above!</p>
              ) : (
                <table className="table table-hover mb-0">
                  <thead className="table-light">
                    <tr>
                      <th>Game ID</th>
                      <th>Players</th>
                      <th>Created</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeGames.map((g) => (
                      <tr key={g.id}>
                        <td className="text-muted small font-monospace">{g.id.slice(0, 8)}…</td>
                        <td>{g.player_count}</td>
                        <td className="small text-muted">{new Date(g.created_at).toLocaleString()}</td>
                        <td>
                          <button
                            className="btn btn-sm btn-outline-primary"
                            onClick={() => navigate(`/game/${g.id}`)}
                          >
                            Resume
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
