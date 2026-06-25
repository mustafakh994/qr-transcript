import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { getSession, login as authLogin, logout as authLogout } from '../auth';
import type { AuthSession } from '../types';

interface AuthContextValue {
  authenticated: boolean;
  session: AuthSession | null;
  ready: boolean;
  login: (username: string, password: string) => Promise<boolean>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    getSession()
      .then(setSession)
      .finally(() => setReady(true));
  }, []);

  const login = useCallback(async (username: string, password: string) => {
    const result = await authLogin(username, password);
    if (result) {
      setSession(result);
      return true;
    }
    return false;
  }, []);

  const logout = useCallback(() => {
    authLogout().finally(() => setSession(null));
  }, []);

  const value = useMemo(
    () => ({
      authenticated: session !== null,
      session,
      ready,
      login,
      logout,
    }),
    [session, ready, login, logout]
  );

  if (!ready) {
    return (
      <div className="app login-page">
        <div className="login-card">
          <p className="login-subtitle">جاري التحميل...</p>
        </div>
      </div>
    );
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
