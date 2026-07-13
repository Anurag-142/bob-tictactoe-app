import React, { useState, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  ActivityIndicator, Modal, ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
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
  const [gameOver, setGameOver] = useState(null); // { result, winnerId, winnerUsername, winnerCells }
  const [moveError, setMoveError] = useState('');
  const [loading, setLoading] = useState(true);
  // True while the AI is processing its turn (game mode = 'ai' + not my turn + not over)
  const [aiThinking, setAiThinking] = useState(false);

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

        // Connect and join — these are async (token read from AsyncStorage)
        await socketService.connect();
        await socketService.joinGame(gameId);

        // Register listeners
        socketService.onBoardUpdate(({ board: b, turnIndex: t }) => {
          if (!mounted) return;
          setBoard(b);
          setTurnIndex(t);
          setAiThinking(false); // AI has responded; clear the thinking flag
        });

        socketService.onGameOver(({ result, winnerId, winnerUsername, board: b, winnerCells }) => {
          if (!mounted) return;
          setBoard(b);
          setAiThinking(false);
          setGameOver({ result, winnerId, winnerUsername, winnerCells: winnerCells || null });
        });

        socketService.onError(({ message }) => {
          if (!mounted) return;
          setMoveError(message);
          setAiThinking(false);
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

    // If this is an AI game and it was my turn, flag that the AI will think next
    if (gameState?.mode === 'ai' && myPlayerIndex === turnIndex) {
      setAiThinking(true);
    }
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#0d6efd" />
        </View>
      </SafeAreaView>
    );
  }

  if (!gameState || !board) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <Text style={styles.errorText}>Game not found.</Text>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => navigation.navigate('Dashboard')}
          >
            <Text style={styles.backBtnText}>Back to Dashboard</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const isMyTurn = myPlayerIndex === turnIndex;
  const currentPlayer = players[turnIndex];
  const isAiGame = gameState?.mode === 'ai';

  /** Decide what the turn banner should say */
  function getTurnLabel() {
    if (aiThinking) return '🤖 AI is thinking…';
    if (isMyTurn) return '✅ Your turn — tap a cell';
    if (isAiGame) return '🤖 AI is thinking…';
    return `⏳ Waiting for ${currentPlayer?.username || 'opponent'}…`;
  }

  return (
    <SafeAreaView style={styles.safe}>
      {/* ── Header ── */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.navigate('Dashboard')}
          accessibilityRole="button"
          accessibilityLabel="Back to dashboard"
        >
          <Text style={styles.back}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.gameId} numberOfLines={1}>{gameId.slice(0, 8)}…</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* ── Player badges ── */}
        <View style={styles.playersRow}>
          {players.map((p, idx) => (
            <View
              key={p.user_id}
              style={[
                styles.playerBadge,
                idx === turnIndex && !gameOver ? styles.activeBadge : styles.inactiveBadge,
              ]}
            >
              <Text
                style={
                  idx === turnIndex && !gameOver
                    ? styles.activeBadgeText
                    : styles.inactiveBadgeText
                }
                numberOfLines={1}
              >
                {p.symbol} {p.username}{p.user_id === user?.userId ? ' (you)' : ''}
              </Text>
            </View>
          ))}
        </View>

        {/* ── Turn indicator ── */}
        {!gameOver && (
          <View
            style={[
              styles.turnBanner,
              aiThinking ? styles.aiThinking
                : isMyTurn ? styles.myTurn
                : styles.waiting,
            ]}
          >
            {aiThinking ? (
              <View style={styles.turnRow}>
                <ActivityIndicator size="small" color="#664d03" style={{ marginRight: 8 }} />
                <Text style={styles.turnText}>{getTurnLabel()}</Text>
              </View>
            ) : (
              <Text style={styles.turnText}>{getTurnLabel()}</Text>
            )}
          </View>
        )}

        {/* ── Error flash ── */}
        {moveError ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>{moveError}</Text>
          </View>
        ) : null}

        {/* ── Board ── */}
        <View style={styles.boardContainer}>
          <Board
            boardState={board}
            boardSize={gameState.boardSize}
            currentPlayerIndex={turnIndex}
            myPlayerIndex={myPlayerIndex}
            onCellClick={handleCellClick}
            disabled={!!gameOver || aiThinking}
            winnerCells={gameOver?.winnerCells ?? null}
          />
        </View>
      </ScrollView>

      {/* ── Game Over Modal ── */}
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
              accessibilityRole="button"
              accessibilityLabel="Return to dashboard"
            >
              <Text style={styles.doneBtnText}>Return to Dashboard</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#f8f9fa' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 16 },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 12,
    backgroundColor: '#fff', borderBottomWidth: 1, borderColor: '#dee2e6',
  },
  back: { color: '#0d6efd', fontSize: 15, fontWeight: '500' },
  gameId: { fontFamily: 'monospace', fontSize: 12, color: '#6c757d', maxWidth: 160 },
  scrollContent: { padding: 12, paddingBottom: 32 },
  playersRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10 },
  playerBadge: { borderRadius: 20, paddingHorizontal: 10, paddingVertical: 5 },
  activeBadge: { backgroundColor: '#0d6efd' },
  inactiveBadge: { backgroundColor: '#e9ecef' },
  activeBadgeText: { color: '#fff', fontSize: 12, fontWeight: '600' },
  inactiveBadgeText: { color: '#495057', fontSize: 12 },
  turnBanner: { padding: 12, marginBottom: 10, borderRadius: 8, alignItems: 'center' },
  turnRow: { flexDirection: 'row', alignItems: 'center' },
  myTurn: { backgroundColor: '#d1e7dd' },
  waiting: { backgroundColor: '#e9ecef' },
  aiThinking: { backgroundColor: '#fff3cd' },
  turnText: { fontWeight: '600', fontSize: 14, color: '#212529' },
  errorBanner: { backgroundColor: '#fff3cd', padding: 10, marginBottom: 8, borderRadius: 8 },
  errorText: { color: '#856404', textAlign: 'center', fontSize: 13 },
  boardContainer: { alignItems: 'center', marginTop: 8 },
  backBtn: { backgroundColor: '#0d6efd', borderRadius: 8, paddingHorizontal: 20, paddingVertical: 12 },
  backBtnText: { color: '#fff', fontWeight: '600', fontSize: 15 },
  overlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center', alignItems: 'center',
  },
  modalCard: {
    backgroundColor: '#fff', borderRadius: 16, padding: 32, width: '80%', alignItems: 'center',
    elevation: 10, shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
  },
  modalTitle: { fontSize: 26, fontWeight: '700', marginBottom: 8, textAlign: 'center' },
  modalSub: { color: '#6c757d', marginBottom: 20, fontSize: 15, textAlign: 'center' },
  doneBtn: { backgroundColor: '#0d6efd', borderRadius: 8, paddingHorizontal: 24, paddingVertical: 12 },
  doneBtnText: { color: '#fff', fontWeight: '600', fontSize: 15 },
});
