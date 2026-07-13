import React, { useState, useEffect } from 'react';
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, TextInput, ActivityIndicator, Alert, ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';
import * as api from '../services/api';
import * as socketService from '../services/socketService';

export default function DashboardScreen({ navigation }) {
  const { user, logout } = useAuth();
  const [activeGames, setActiveGames] = useState([]);
  const [scores, setScores] = useState({ wins: 0, losses: 0, draws: 0 });
  const [playerCount, setPlayerCount] = useState('2');
  // 'pvp' = Player vs Player  |  'ai' = Player vs AI
  const [gameMode, setGameMode] = useState('pvp');
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    fetchData();

    // Connect socket and listen for live score updates when a game ends
    async function setupSocket() {
      await socketService.connect();
      await socketService.onGameOver(async () => {
        const sc = await api.getScores().catch(() => null);
        if (sc) setScores(sc);
        const games = await api.getActiveGames().catch(() => null);
        if (games) setActiveGames(games);
      });
    }
    setupSocket();

    return () => {
      socketService.offGameOver();
    };
  }, []);

  async function fetchData() {
    setLoading(true);
    try {
      const [games, sc] = await Promise.all([api.getActiveGames(), api.getScores()]);
      setActiveGames(games);
      setScores(sc);
    } catch {
      Alert.alert('Error', 'Failed to load dashboard data. Is the backend running?');
    } finally {
      setLoading(false);
    }
  }

  async function handleCreateGame() {
    const n = parseInt(playerCount, 10);
    if (!Number.isInteger(n) || n < 2 || n > 8) {
      Alert.alert('Invalid', 'Player count must be between 2 and 8.'); return;
    }
    setCreating(true);
    try {
      const { gameId } = await api.createGame(n, gameMode);
      navigation.navigate('Game', { gameId });
    } catch (err) {
      Alert.alert('Error', err?.response?.data?.error || 'Failed to create game.');
    } finally {
      setCreating(false);
    }
  }

  async function handleLogout() {
    socketService.disconnect();
    await logout();
    // Navigation driven automatically by AuthContext change in App.js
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

  return (
    <SafeAreaView style={styles.safe}>
      {/* ── Header ── */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Dashboard</Text>
        <View style={styles.headerRight}>
          <Text style={styles.username} numberOfLines={1}>👤 {user?.username}</Text>
          <TouchableOpacity
            onPress={handleLogout}
            accessibilityRole="button"
            accessibilityLabel="Logout"
          >
            <Text style={styles.logoutBtn}>Logout</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* ── Scoreboard ── */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Your Scores</Text>
          <View style={styles.scoreRow}>
            <View style={styles.scoreBox}>
              <Text style={[styles.scoreNum, { color: '#198754' }]}>{scores.wins}</Text>
              <Text style={styles.scoreLabel}>Wins</Text>
            </View>
            <View style={styles.scoreDivider} />
            <View style={styles.scoreBox}>
              <Text style={[styles.scoreNum, { color: '#dc3545' }]}>{scores.losses}</Text>
              <Text style={styles.scoreLabel}>Losses</Text>
            </View>
            <View style={styles.scoreDivider} />
            <View style={styles.scoreBox}>
              <Text style={[styles.scoreNum, { color: '#6c757d' }]}>{scores.draws}</Text>
              <Text style={styles.scoreLabel}>Draws</Text>
            </View>
          </View>
        </View>

        {/* ── New Game ── */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Start New Game</Text>
          <Text style={styles.hint}>Board size = (players + 1) × (players + 1)</Text>

          {/* ── Mode selector ── */}
          <View style={styles.modeRow}>
            <TouchableOpacity
              style={[styles.modeBtn, gameMode === 'pvp' && styles.modeBtnActive]}
              onPress={() => setGameMode('pvp')}
              accessibilityRole="button"
              accessibilityLabel="Player vs Player mode"
              accessibilityState={{ selected: gameMode === 'pvp' }}
            >
              <Text style={[styles.modeBtnText, gameMode === 'pvp' && styles.modeBtnTextActive]}>
                👥 vs Player
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.modeBtn, gameMode === 'ai' && styles.modeBtnActive]}
              onPress={() => setGameMode('ai')}
              accessibilityRole="button"
              accessibilityLabel="Player vs AI mode"
              accessibilityState={{ selected: gameMode === 'ai' }}
            >
              <Text style={[styles.modeBtnText, gameMode === 'ai' && styles.modeBtnTextActive]}>
                🤖 vs AI
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.row}>
            <TextInput
              style={[styles.input, { flex: 1, marginBottom: 0 }]}
              placeholder="Players (2–8)"
              keyboardType="number-pad"
              value={playerCount}
              onChangeText={setPlayerCount}
              returnKeyType="done"
              onSubmitEditing={handleCreateGame}
              accessibilityLabel="Number of players"
              // AI mode only supports 2 players (human + AI); lock the field
              editable={gameMode !== 'ai'}
            />
            <TouchableOpacity
              style={[styles.createBtn, creating && styles.btnDisabled]}
              onPress={handleCreateGame}
              disabled={creating}
              accessibilityRole="button"
              accessibilityLabel="Create game"
            >
              {creating
                ? <ActivityIndicator color="#fff" size="small" />
                : <Text style={styles.btnText}>Create</Text>}
            </TouchableOpacity>
          </View>
          {gameMode === 'ai' && (
            <Text style={styles.aiNote}>AI mode uses a 2-player board (3 × 3).</Text>
          )}
        </View>

        {/* ── Active Games ── */}
        <Text style={styles.listTitle}>Active Games</Text>
        {activeGames.length === 0 ? (
          <Text style={styles.empty}>No active games. Create one above!</Text>
        ) : (
          activeGames.map((item) => (
            <TouchableOpacity
              key={item.id}
              style={styles.gameCard}
              onPress={() => navigation.navigate('Game', { gameId: item.id })}
              accessibilityRole="button"
              accessibilityLabel={`Resume game with ${item.player_count} players`}
            >
              <Text style={styles.gameId}>{item.id.slice(0, 8)}…</Text>
              <Text style={styles.gameMeta}>{item.player_count} players</Text>
              <Text style={[styles.gameMeta, { color: '#0d6efd' }]}>Resume →</Text>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#f8f9fa' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 12,
    backgroundColor: '#fff', borderBottomWidth: 1, borderColor: '#dee2e6',
  },
  headerTitle: { fontSize: 20, fontWeight: '700' },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  username: { color: '#6c757d', fontSize: 13, maxWidth: 100 },
  logoutBtn: { color: '#dc3545', fontSize: 14, fontWeight: '500' },
  scrollContent: { padding: 16, paddingBottom: 32 },
  card: {
    backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 16,
    elevation: 2, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  sectionTitle: { fontSize: 15, fontWeight: '600', marginBottom: 12, color: '#212529' },
  hint: { fontSize: 12, color: '#6c757d', marginBottom: 10 },
  scoreRow: { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center' },
  scoreBox: { flex: 1, alignItems: 'center' },
  scoreDivider: { width: 1, height: 40, backgroundColor: '#dee2e6' },
  scoreNum: { fontSize: 32, fontWeight: '700' },
  scoreLabel: { color: '#6c757d', fontSize: 12, marginTop: 2 },
  // Mode selector
  modeRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  modeBtn: {
    flex: 1, paddingVertical: 10, borderRadius: 8,
    borderWidth: 1.5, borderColor: '#dee2e6',
    alignItems: 'center', backgroundColor: '#fff',
  },
  modeBtnActive: { borderColor: '#0d6efd', backgroundColor: '#e7f0ff' },
  modeBtnText: { fontSize: 14, color: '#6c757d', fontWeight: '500' },
  modeBtnTextActive: { color: '#0d6efd', fontWeight: '700' },
  aiNote: { fontSize: 11, color: '#6c757d', marginTop: 6, textAlign: 'center' },
  // Player count row
  row: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  input: {
    borderWidth: 1, borderColor: '#dee2e6', borderRadius: 8,
    padding: 12, fontSize: 15, backgroundColor: '#fff',
  },
  createBtn: {
    backgroundColor: '#0d6efd', borderRadius: 8,
    paddingHorizontal: 20, paddingVertical: 13,
    alignItems: 'center', justifyContent: 'center',
  },
  btnDisabled: { opacity: 0.65 },
  btnText: { color: '#fff', fontWeight: '600', fontSize: 15 },
  listTitle: { fontSize: 15, fontWeight: '600', marginBottom: 10, color: '#212529' },
  empty: { color: '#6c757d', textAlign: 'center', marginTop: 8, marginBottom: 16, fontSize: 14 },
  gameCard: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: '#fff', borderRadius: 10, padding: 14, marginBottom: 10,
    elevation: 1, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
  },
  gameId: { fontFamily: 'monospace', fontSize: 13, color: '#495057', flex: 1 },
  gameMeta: { fontSize: 13, color: '#6c757d', marginLeft: 8 },
});
