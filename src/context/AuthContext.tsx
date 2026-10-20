import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { authService, toUserSession } from '../services/authService';
import { isAuthServiceError, type LoginRequest, type UserSession } from '../types/auth';

/** Contrato del contexto global de autenticación (`contracts/ui-contracts.md`). */
export interface AuthContextType {
  user: UserSession | null;
  isAuthenticated: boolean;
  isInitializing: boolean;
  isAuthenticating: boolean;
  login: (credentials: LoginRequest) => Promise<void>;
  loginWithGoogle: (idToken: string) => Promise<void>;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<UserSession | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);
  const [isAuthenticating, setIsAuthenticating] = useState(false);

  // Hidratación inicial desde localStorage (preserva la sesión al recargar).
  useEffect(() => {
    setUser(authService.getStoredSession());
    setIsInitializing(false);
  }, []);

  const persist = useCallback((session: UserSession) => {
    authService.saveSession(session);
    setUser(session);
  }, []);

  const login = useCallback(
    async (credentials: LoginRequest) => {
      setIsAuthenticating(true);
      try {
        const response = await authService.login(credentials);
        persist(toUserSession(response));
      } finally {
        setIsAuthenticating(false);
      }
    },
    [persist],
  );

  const loginWithGoogle = useCallback(
    async (idToken: string) => {
      setIsAuthenticating(true);
      try {
        const response = await authService.loginWithGoogle({ idToken });
        persist(toUserSession(response));
      } finally {
        setIsAuthenticating(false);
      }
    },
    [persist],
  );

  const logout = useCallback(() => {
    authService.clearSession();
    setUser(null);
  }, []);

  const value = useMemo<AuthContextType>(
    () => ({
      user,
      isAuthenticated: user !== null,
      isInitializing,
      isAuthenticating,
      login,
      loginWithGoogle,
      logout,
    }),
    [user, isInitializing, isAuthenticating, login, loginWithGoogle, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export { isAuthServiceError };
