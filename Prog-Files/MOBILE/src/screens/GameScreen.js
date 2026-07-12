import React, { useState, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  ActivityIndicator, Modal, Alert,
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import * as api from '../services/api';
import * as socketService from '../services/socketService';
import Board from '../components/Board';

export default function GameScreen({ route, navigation }) {
  const { gameId } = route.params;
  const { user } = useAuth();

  const [gameState, setGameState] = useState(null);
  const [board, setBoard] = useState(null);
  const [turnIndex, setTurnIndex] = useState(0);
  const [players, setPlayers] = useState([]);
  const [gameOver, setGameOver] = useState(null);
  const [moveError, setMoveError] = useState('');
  const [loading, setLoading] = useState(true);

  const myPlayerIndex = players.findIndex((p) => p.user_id === user?.userId);

  useEffect(() => {
    let mounted = true;

    async function init() {
      try {
        const state = await api.getGameState(gameId);
        if (!mounted) return;
        setGameState(state);
        setBoard(state.board);
        setTurnIndex(state.turnIndex);
        setPlayers(state.players || []);
        setLoading(false);

        await socketService.connect();
        await socketService.joinGame(gameId);

        await socketService.onBoardUpdate(({ board: b, turnIndex: t }) => {
          if (!mounted) return;
          setBoard(b);
          setTurnIndex(t);
        });

        await socketService.onGameOver(({ result, winnerId, winnerUsername, board: b }) => {
          if (!mounted) return;
          setBoard(b);
          setGameOver({ result, winnerId, winnerUsername });
        });

        await socketService.onError(({ message }) => {
          if (!mounted) return;
          setMoveError(message);
          setTimeout(() => setMoveError(''), 3000);
        });
      } catch {
        if (mounted) setLoading(false);
      }
    }

    init();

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
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#0d6efd" />
      </View>
    );
  }

  const isMyTurn = myPlayerIndex === turnIndex;
  const currentPlayer = players[turnIndex];

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.navigate('Dashboard')}>
          <Text style={styles.back}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.gameId}>{gameId.slice(0, 8)}…</Text>
      </View>

      {/* Turn indicator */}
      {!gameOver && (
        <View style={[styles.turnBanner, isMyTurn ? styles.myTurn : styles.waiting]}>
          <Text style={styles.turnText}>
            {isMyTurn ? 'Your turn — tap a cell' : `Waiting for ${currentPlayer?.username || 'opponent'}…`}
          </Text>
        </View>
      )}

      {/* Error flash */}
      {moveError ? (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>{moveError}</Text>
        </View>
      ) : null}

      {/* Players */}
      <View style={styles.playersRow}>
        {players.map((p, idx) => (
          <View
            key={p.user_id}
            style={[styles.playerBadge, idx === turnIndex && !gameOver ? styles.activeBadge : styles.inactiveBadge]}
          >
            <Text style={idx === turnIndex && !gameOver ? { color: '#fff', fontSize: 12 } : { color: '#495057', fontSize: 12 }}>
              {p.symbol} {p.username}{p.user_id === user?.userId ? ' (you)' : ''}
            </Text>
          </View>
        ))}
      </View>

      {/* Board */}
      {board && gameState && (
        <View style={{ marginTop: 16 }}>
          <Board
            boardState={board}
            boardSize={gameState.boardSize}
            currentPlayerIndex={turnIndex}
            myPlayerIndex={myPlayerIndex}
            onCellClick={handleCellClick}
            disabled={!!gameOver}
          />
        </View>
      )}

      {/* Game Over Modal */}
      <Modal visible={!!gameOver} transparent animationType="fade">
        <View style={styles.overlay}>
          <View style={styles.modalCard}>
            {gameOver?.result === 'draw' ? (
              <>
                <Text style={styles.modalTitle}>It's a Draw!</Text>
                <Text style={styles.modalSub}>No winner this time.</Text>
              </>
            ) : gameOver?.winnerId === user?.userId ? (
              <>
                <Text style={styles.modalTitle}>🎉 You Win!</Text>
                <Text style={styles.modalSub}>Congratulations!</Text>
              </>
            ) : (
              <>
                <Text style={styles.modalTitle}>{gameOver?.winnerUsername} Wins!</Text>
                <Text style={styles.modalSub}>Better luck next time.</Text>
              </>
            )}
            <TouchableOpacity
              style={styles.doneBtn}
              onPress={() => { setGameOver(null); navigation.navigate('Dashboard'); }}
            >
              <Text style={styles.doneBtnText}>Return to Dashboard</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8f9fa' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, backgroundColor: '#fff', borderBottomWidth: 1, borderColor: '#dee2e6' },
  back: { color: '#0d6efd', fontSize: 15 },
  gameId: { fontFamily: 'monospace', fontSize: 12, color: '#6c757d' },
  turnBanner: { padding: 10, margin: 12, borderRadius: 8, alignItems: 'center' },
  myTurn: { backgroundColor: '#d1e7dd' },
  waiting: { backgroundColor: '#e9ecef' },
  turnText: { fontWeight: '600', fontSize: 14, color: '#212529' },
  errorBanner: { backgroundColor: '#fff3cd', padding: 8, marginHorizontal: 12, borderRadius: 8, marginBottom: 6 },
  errorText: { color: '#856404', textAlign: 'center', fontSize: 13 },
  playersRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingHorizontal: 12 },
  playerBadge: { borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4 },
  activeBadge: { backgroundColor: '#0d6efd' },
  inactiveBadge: { backgroundColor: '#e9ecef' },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'center', alignItems: 'center' },
  modalCard: { backgroundColor: '#fff', borderRadius: 16, padding: 32, width: '80%', alignItems: 'center', elevation: 10 },
  modalTitle: { fontSize: 26, fontWeight: '700', marginBottom: 8 },
  modalSub: { color: '#6c757d', marginBottom: 20, fontSize: 15 },
  doneBtn: { backgroundColor: '#0d6efd', borderRadius: 8, paddingHorizontal: 24, paddingVertical: 12 },
  doneBtnText: { color: '#fff', fontWeight: '600', fontSize: 15 },
});
