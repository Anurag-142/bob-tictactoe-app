import { io } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:4000';

let socket = null;

function getSocket() {
  if (!socket) {
    const token = localStorage.getItem('token');
    socket = io(SOCKET_URL, {
      auth: { token },
      transports: ['websocket'],
      autoConnect: false,
    });
  }
  return socket;
}

export function connect() {
  getSocket().connect();
}

export function joinGame(gameId) {
  getSocket().emit('join-game', { gameId });
}

export function sendMove(gameId, row, col) {
  getSocket().emit('move', { gameId, row, col });
}

export function onGameState(cb) {
  getSocket().on('game-state', cb);
}

export function onBoardUpdate(cb) {
  getSocket().on('board-update', cb);
}

export function onGameOver(cb) {
  getSocket().on('game-over', cb);
}

export function onError(cb) {
  getSocket().on('error', cb);
}

export function offGameState() {
  getSocket().off('game-state');
}

export function offBoardUpdate() {
  getSocket().off('board-update');
}

export function offGameOver() {
  getSocket().off('game-over');
}

export function offError() {
  getSocket().off('error');
}

export function disconnect() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}
