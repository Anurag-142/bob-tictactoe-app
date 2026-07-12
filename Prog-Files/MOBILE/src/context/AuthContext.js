import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const AuthContext = createContext(null);

function decodeToken(token) {
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    if (payload.exp && Date.now() / 1000 > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem('token').then((stored) => {
      if (stored) {
        const payload = decodeToken(stored);
        if (payload) {
          setToken(stored);
          setUser({ userId: payload.userId, username: payload.username });
        } else {
          AsyncStorage.removeItem('token');
        }
      }
      setReady(true);
    });
  }, []);

  const login = useCallback(async (newToken) => {
    const payload = decodeToken(newToken);
    if (!payload) return;
    await AsyncStorage.setItem('token', newToken);
    setToken(newToken);
    setUser({ userId: payload.userId, username: payload.username });
  }, []);

  const logout = useCallback(async () => {
    await AsyncStorage.removeItem('token');
    setToken(null);
    setUser(null);
  }, []);

  if (!ready) return null;

  return (
    <AuthContext.Provider value={{ user, token, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}

export default AuthContext;
