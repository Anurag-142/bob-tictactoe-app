import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ActivityIndicator, KeyboardAvoidingView, Platform,
} from 'react-native';
import * as api from '../services/api';

export default function RegisterScreen({ navigation }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleRegister() {
    setError('');
    if (!username.trim() || username.trim().length < 3 || username.trim().length > 30) {
      setError('Username must be 3–30 characters.'); return;
    }
    if (!password || password.length < 6) {
      setError('Password must be at least 6 characters.'); return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.'); return;
    }
    setLoading(true);
    try {
      await api.register(username.trim(), password);
      navigation.navigate('Login');
    } catch (err) {
      if (err?.response?.status === 409) {
        setError('Username already taken.');
      } else {
        setError('Registration failed. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.card}>
        <Text style={styles.title}>Tic-Tac-Toe</Text>
        <Text style={styles.subtitle}>Create Account</Text>
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <TextInput style={styles.input} placeholder="Username" value={username} onChangeText={setUsername} autoCapitalize="none" />
        <TextInput style={styles.input} placeholder="Password" value={password} onChangeText={setPassword} secureTextEntry />
        <TextInput style={styles.input} placeholder="Confirm Password" value={confirmPassword} onChangeText={setConfirmPassword} secureTextEntry />
        <TouchableOpacity style={[styles.btn, { backgroundColor: '#198754' }]} onPress={handleRegister} disabled={loading}>
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Create Account</Text>}
        </TouchableOpacity>
        <TouchableOpacity onPress={() => navigation.navigate('Login')}>
          <Text style={styles.link}>Already have an account? Sign in</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f8f9fa' },
  card: { width: '88%', backgroundColor: '#fff', borderRadius: 12, padding: 28, elevation: 3 },
  title: { fontSize: 26, fontWeight: '700', textAlign: 'center', marginBottom: 4 },
  subtitle: { fontSize: 16, color: '#6c757d', textAlign: 'center', marginBottom: 20 },
  error: { color: '#dc3545', marginBottom: 12, textAlign: 'center', fontSize: 14 },
  input: { borderWidth: 1, borderColor: '#dee2e6', borderRadius: 8, padding: 12, marginBottom: 14, fontSize: 15 },
  btn: { backgroundColor: '#0d6efd', borderRadius: 8, padding: 14, alignItems: 'center', marginBottom: 14 },
  btnText: { color: '#fff', fontWeight: '600', fontSize: 16 },
  link: { color: '#0d6efd', textAlign: 'center', fontSize: 14 },
});
