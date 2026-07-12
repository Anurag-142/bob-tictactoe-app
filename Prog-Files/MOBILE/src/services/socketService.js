import { io } from 'socket.io-client';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SOCKET_URL } from '../config';

let socket = null;

async function getSocket() {
  if (!socket) {
    const token = await AsyncStorage.getItem('token');
    socket = io(SOCKET_URL, {
      auth: { token },
      transports: ['websocket'],
      autoConnect: false,
    });
  }
  return socket;
}

export async function connect() {
  const s = await getSocket();
  if (!s.connected) s.connect();
}

export async function joinGame(gameId) {
  const s = await getSocket();
  s.emit('join-game', { gameId });
}

export async function sendMove(gameId, row, col) {
  const s = await getSocket();
  s.emit('move', { gameId, row, col });
}

export async function onBoardUpdate(cb) {
  const s = await getSocket();
  s.on('board-update', cb);
}

export async function onGameOver(cb) {
  const s = await getSocket();
  s.on('game-over', cb);
}

export async function onError(cb) {
  const s = await getSocket();
  s.on('error', cb);
}

export async function offBoardUpdate() {
  if (socket) socket.off('board-update');
}

export async function offGameOver() {
  if (socket) socket.off('game-over');
}

export async function offError() {
  if (socket) socket.off('error');
}

export function disconnect() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}
