import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { verifyCredentials } from '../services/auth';
import { clearAuthHeader, setAuthHeader, UNAUTHORIZED_EVENT } from '../services/api';

interface AuthContextValue {
  isAuthenticated: boolean;
  username: string | null;
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [username, setUsername] = useState<string | null>(null);

  const login = useCallback(async (nextUsername: string, password: string) => {
    const trimmedUsername = nextUsername.trim();
    if (!trimmedUsername || !password) {
      throw new Error('Enter your operator username and password.');
    }

    await verifyCredentials(trimmedUsername, password);
    setAuthHeader(trimmedUsername, password);
    setUsername(trimmedUsername);
  }, []);

  const logout = useCallback(() => {
    clearAuthHeader();
    setUsername(null);
    queryClient.clear();
  }, [queryClient]);

  useEffect(() => {
    const handleUnauthorized = () => logout();
    window.addEventListener(UNAUTHORIZED_EVENT, handleUnauthorized);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, handleUnauthorized);
  }, [logout]);

  const value = useMemo<AuthContextValue>(
    () => ({
      isAuthenticated: username !== null,
      username,
      login,
      logout,
    }),
    [login, logout, username],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return context;
}
