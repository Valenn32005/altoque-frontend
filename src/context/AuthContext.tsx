import { createContext, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { authService, toUserSession } from '../services/authService';
import { setAuthToken } from '../services/apiClient';
import { isAuthServiceError, type LoginRequest, type UserRole, type UserSession } from '../types/auth';

/** Contrato del contexto global de autenticación (`contracts/ui-contracts.md`). */
export interface AuthContextType {
  user: UserSession | null;
  isAuthenticated: boolean;
  isInitializing: boolean;
  isAuthenticating: boolean;
  login: (credentials: LoginRequest) => Promise<void>;
  loginWithGoogle: (idToken: string) => Promise<void>;
  /**
   * Establece la sesión actual (sin credenciales) cuando ya se dispone de un
   * token emitido por el backend, por ejemplo al completar el registro
   * (Google) o activar la cuenta desde el enlace de verificación.
   */
  establishSession: (input: EstablishSessionInput) => void;
  /** Actualiza los datos editables del usuario autenticado en la sesión activa y en storage. */
  updateSessionUser: (updates: Partial<Pick<UserSession, 'fullName' | 'profilePhotoUrl'>>) => void;
  logout: () => void;
}

/** Datos mínimos para crear una sesión activa sin pasar por el login. */
export interface EstablishSessionInput {
  id: number;
  fullName: string;
  email: string;
  profilePhotoUrl?: string | null;
  token: string;
  role?: UserRole;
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

  const establishSession = useCallback((input: EstablishSessionInput) => {
    const session: UserSession = {
      id: input.id,
      fullName: input.fullName,
      email: input.email,
      profilePhotoUrl: input.profilePhotoUrl ?? null,
      token: input.token,
      authenticatedAt: Date.now(),
    };
    if (input.role !== undefined) {
      session.role = input.role;
    }
    authService.saveSession(session);
    // Sincroniza la clave legada del registro con la sesión persistida, de modo
    // que `apiClient.getAuthToken` resuelva el token vigente sea cual sea el
    // origen (login tradicional o registro completado).
    setAuthToken(session.token);
    setUser(session);
  }, []);

  const userRef = useRef<UserSession | null>(user);
  useEffect(() => {
    userRef.current = user;
  }, [user]);

  const updateSessionUser = useCallback(
    (updates: Partial<Pick<UserSession, 'fullName' | 'profilePhotoUrl'>>) => {
      const current = userRef.current;
      if (!current) {
        return;
      }
      const updated: UserSession = {
        ...current,
        ...updates,
      };
      authService.saveSession(updated);
      userRef.current = updated;
      setUser(updated);
    },
    [],
  );

  const logout = useCallback(() => {
    authService.clearSession();
    // Limpia también el token que persiste el flujo de registro (`authToken`),
    // para que el interceptor de apiClient deje de enviarlo tras cerrar sesión.
    setAuthToken(null);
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
      establishSession,
      updateSessionUser,
      logout,
    }),
    [
      user,
      isInitializing,
      isAuthenticating,
      login,
      loginWithGoogle,
      establishSession,
      updateSessionUser,
      logout,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export { isAuthServiceError };
