import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

const AuthContext = createContext(null);

/**
 * Decode the middle base64 segment of a JWT without a library.
 * Returns null if the token is malformed or expired.
 */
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

  // Restore session from localStorage on first load
  useEffect(() => {
    const stored = localStorage.getItem('token');
    if (stored) {
      const payload = decodeToken(stored);
      if (payload) {
        setToken(stored);
        setUser({ userId: payload.userId, username: payload.username });
      } else {
        localStorage.removeItem('token');
      }
    }
  }, []);

  const login = useCallback((newToken) => {
    const payload = decodeToken(newToken);
    if (!payload) return;
    localStorage.setItem('token', newToken);
    setToken(newToken);
    setUser({ userId: payload.userId, username: payload.username });
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
  }, []);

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
