import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_URL } from '../config';

async function getAuthHeaders() {
  const token = await AsyncStorage.getItem('token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function register(username, password) {
  const res = await axios.post(`${API_URL}/auth/register`, { username, password });
  return res.data;
}

export async function login(username, password) {
  const res = await axios.post(`${API_URL}/auth/login`, { username, password });
  return res.data;
}

/**
 * Create a new game.
 * @param {number} playerCount - Number of players (2–8)
 * @param {'pvp'|'ai'} [mode='pvp'] - Game mode: player-vs-player or player-vs-AI
 */
export async function createGame(playerCount, mode = 'pvp') {
  const headers = await getAuthHeaders();
  const res = await axios.post(
    `${API_URL}/games`,
    { playerCount, mode },
    { headers },
  );
  return res.data;
}

export async function getActiveGames() {
  const headers = await getAuthHeaders();
  const res = await axios.get(`${API_URL}/games`, { headers });
  return res.data;
}

export async function getGameState(gameId) {
  const headers = await getAuthHeaders();
  const res = await axios.get(`${API_URL}/games/${gameId}`, { headers });
  return res.data;
}

export async function getScores() {
  const headers = await getAuthHeaders();
  const res = await axios.get(`${API_URL}/scores`, { headers });
  return res.data;
}
