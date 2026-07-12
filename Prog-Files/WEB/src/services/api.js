import axios from 'axios';

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

function getAuthHeaders() {
  const token = localStorage.getItem('token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

function handleUnauthorized(error) {
  if (error.response && error.response.status === 401) {
    window.dispatchEvent(new Event('auth:logout'));
  }
  throw error;
}

export async function register(username, password) {
  const res = await axios
    .post(`${BASE_URL}/auth/register`, { username, password })
    .catch(handleUnauthorized);
  return res.data;
}

export async function login(username, password) {
  const res = await axios
    .post(`${BASE_URL}/auth/login`, { username, password })
    .catch(handleUnauthorized);
  return res.data; // { token }
}

export async function createGame(playerCount) {
  const res = await axios
    .post(`${BASE_URL}/games`, { playerCount }, { headers: getAuthHeaders() })
    .catch(handleUnauthorized);
  return res.data; // { gameId, gameState }
}

export async function getActiveGames() {
  const res = await axios
    .get(`${BASE_URL}/games`, { headers: getAuthHeaders() })
    .catch(handleUnauthorized);
  return res.data;
}

export async function getGameState(gameId) {
  const res = await axios
    .get(`${BASE_URL}/games/${gameId}`, { headers: getAuthHeaders() })
    .catch(handleUnauthorized);
  return res.data;
}

export async function getScores() {
  const res = await axios
    .get(`${BASE_URL}/scores`, { headers: getAuthHeaders() })
    .catch(handleUnauthorized);
  return res.data;
}
