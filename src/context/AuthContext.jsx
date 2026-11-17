import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { authApi } from '../api/auth';

const AuthContext = createContext(null);

/**
 * Decode a JWT payload and check if it has expired.
 * Returns true if the token is expired or malformed.
 */
function isTokenExpired(token) {
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    if (!payload.exp) return false; // no expiry claim — treat as valid
    return Date.now() >= payload.exp * 1000;
  } catch {
    return true; // malformed token — treat as expired
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);
  const logoutRef = useRef(null); // will be set after logout is defined

  // Restore session on mount — but only if the token hasn't expired
  useEffect(() => {
    const savedToken = localStorage.getItem('token');
    const savedUser = localStorage.getItem('user');
    if (savedToken && savedUser) {
      try {
        if (isTokenExpired(savedToken)) {
          // Token has expired — clear stored credentials
          localStorage.removeItem('token');
          localStorage.removeItem('user');
        } else {
          const parsed = JSON.parse(savedUser);
          setToken(savedToken);
          setUser(parsed);
        }
      } catch {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
      }
    }
    setLoading(false);
  }, []);

  const login = useCallback(async (username, password) => {
    const data = await authApi.login(username, password);
    setToken(data.token);
    setUser(data.user);
    localStorage.setItem('token', data.token);
    localStorage.setItem('user', JSON.stringify(data.user));
    return data.user;
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  }, []);

  // Keep ref in sync so the API client can call it without stale closures
  logoutRef.current = logout;

  // Register a global logout handler that the API client can call on 401
  useEffect(() => {
    window.__authLogout = () => {
      if (logoutRef.current) logoutRef.current();
    };
    return () => { delete window.__authLogout; };
  }, []);

  const value = {
    user,
    token,
    loading,
    login,
    logout,
    isAuthenticated: !!token,
    isStaff: user?.role === 'STAFF',
    isAdmin: user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN',
    isSuperAdmin: user?.role === 'SUPER_ADMIN',
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
