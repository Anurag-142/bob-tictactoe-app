import React, { useState, useEffect } from 'react';
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, TextInput, ActivityIndicator, Alert,
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import * as api from '../services/api';
import * as socketService from '../services/socketService';

export default function DashboardScreen({ navigation }) {
  const { user, logout } = useAuth();
  const [activeGames, setActiveGames] = useState([]);
  const [scores, setScores] = useState({ wins: 0, losses: 0, draws: 0 });
  const [playerCount, setPlayerCount] = useState('2');
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    fetchData();

    socketService.connect();
    socketService.onGameOver(async () => {
      const sc = await api.getScores().catch(() => null);
      if (sc) setScores(sc);
      const games = await api.getActiveGames().catch(() => null);
      if (games) setActiveGames(games);
    });

    return () => { socketService.offGameOver(); };
  }, []);

  async function fetchData() {
    setLoading(true);
    try {
      const [games, sc] = await Promise.all([api.getActiveGames(), api.getScores()]);
      setActiveGames(games);
      setScores(sc);
    } catch {
      Alert.alert('Error', 'Failed to load dashboard data.');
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
      const { gameId } = await api.createGame(n);
      navigation.navigate('Game', { gameId });
    } catch (err) {
      Alert.alert('Error', err?.response?.data?.error || 'Failed to create game.');
    } finally {
      setCreating(false);
    }
  }

  async function handleLogout() {
    await logout();
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#0d6efd" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Dashboard</Text>
        <TouchableOpacity onPress={handleLogout}>
          <Text style={styles.logoutBtn}>Logout</Text>
        </TouchableOpacity>
      </View>

      {/* Scoreboard */}
      <View style={styles.scoreRow}>
        <View style={styles.scoreBox}>
          <Text style={[styles.scoreNum, { color: '#198754' }]}>{scores.wins}</Text>
          <Text style={styles.scoreLabel}>Wins</Text>
        </View>
        <View style={styles.scoreBox}>
          <Text style={[styles.scoreNum, { color: '#dc3545' }]}>{scores.losses}</Text>
          <Text style={styles.scoreLabel}>Losses</Text>
        </View>
        <View style={styles.scoreBox}>
          <Text style={[styles.scoreNum, { color: '#6c757d' }]}>{scores.draws}</Text>
          <Text style={styles.scoreLabel}>Draws</Text>
        </View>
      </View>

      {/* New Game */}
      <View style={styles.newGame}>
        <Text style={styles.sectionTitle}>New Game</Text>
        <View style={styles.row}>
          <TextInput
            style={[styles.input, { flex: 1, marginBottom: 0 }]}
            placeholder="Players (2–8)"
            keyboardType="number-pad"
            value={playerCount}
            onChangeText={setPlayerCount}
          />
          <TouchableOpacity style={styles.createBtn} onPress={handleCreateGame} disabled={creating}>
            {creating
              ? <ActivityIndicator color="#fff" />
              : <Text style={styles.btnText}>Create</Text>}
          </TouchableOpacity>
        </View>
      </View>

      {/* Active Games */}
      <Text style={[styles.sectionTitle, { marginHorizontal: 16, marginTop: 16 }]}>Active Games</Text>
      {activeGames.length === 0 ? (
        <Text style={styles.empty}>No active games. Create one above!</Text>
      ) : (
        <FlatList
          data={activeGames}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingHorizontal: 16 }}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.gameCard}
              onPress={() => navigation.navigate('Game', { gameId: item.id })}
            >
              <Text style={styles.gameId}>{item.id.slice(0, 8)}…</Text>
              <Text style={styles.gameMeta}>{item.player_count} players</Text>
              <Text style={[styles.gameMeta, { color: '#0d6efd' }]}>Resume →</Text>
            </TouchableOpacity>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8f9fa' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, backgroundColor: '#fff', borderBottomWidth: 1, borderColor: '#dee2e6' },
  headerTitle: { fontSize: 20, fontWeight: '700' },
  logoutBtn: { color: '#dc3545', fontSize: 14 },
  scoreRow: { flexDirection: 'row', margin: 16, backgroundColor: '#fff', borderRadius: 12, padding: 16, elevation: 2 },
  scoreBox: { flex: 1, alignItems: 'center' },
  scoreNum: { fontSize: 28, fontWeight: '700' },
  scoreLabel: { color: '#6c757d', fontSize: 12 },
  newGame: { marginHorizontal: 16, backgroundColor: '#fff', borderRadius: 12, padding: 16, elevation: 2 },
  sectionTitle: { fontSize: 15, fontWeight: '600', marginBottom: 10 },
  row: { flexDirection: 'row', gap: 10 },
  input: { borderWidth: 1, borderColor: '#dee2e6', borderRadius: 8, padding: 10, fontSize: 15, marginBottom: 14 },
  createBtn: { backgroundColor: '#0d6efd', borderRadius: 8, paddingHorizontal: 20, alignItems: 'center', justifyContent: 'center' },
  btnText: { color: '#fff', fontWeight: '600', fontSize: 15 },
  empty: { color: '#6c757d', textAlign: 'center', marginTop: 20, fontSize: 14 },
  gameCard: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#fff', borderRadius: 10, padding: 14, marginBottom: 10, elevation: 1 },
  gameId: { fontFamily: 'monospace', fontSize: 13, color: '#495057' },
  gameMeta: { fontSize: 13, color: '#6c757d' },
});
