import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { authService, toUserSession } from '../services/authService';
import { setAuthToken } from '../services/apiClient';
import { clientProfileService } from '../services/clientProfile';
import { professionalService } from '../services/professionalService';
import {
  isAuthServiceError,
  type LoginRequest,
  type UserRole,
  type UserSession,
} from '../types/auth';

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
  logout: () => void;
}

/** Datos mínimos para crear una sesión activa sin pasar por el login. */
export interface EstablishSessionInput {
  id: number;
  fullName: string;
  email: string;
  profilePhotoUrl?: string | null;
  role?: UserRole;
  professionalId?: string | null;
  token: string;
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
    let active = true;
    const stored = authService.getStoredSession();
    setUser(stored);
    setIsInitializing(false);

    // Sesiones creadas antes de exponer el rol en el login (o desde el flujo
    // de verificación) no traen `role`. Se completa consultando el perfil
    // propio: primero el de profesional y, si no corresponde, el de cliente.
    if (!stored || stored.role) {
      return () => {
        active = false;
      };
    }

    void (async () => {
      let role: UserRole = 'CLIENT';
      let professionalId: string | null = null;

      try {
        const profile = await professionalService.getMyProfessionalProfile();
        role = 'PROFESSIONAL';
        professionalId = profile.id;
      } catch {
        try {
          await clientProfileService.getMyClientProfile();
        } catch {
          // La sesión no corresponde a un perfil válido o el token ya no es válido.
          return;
        }
      }

      if (!active) {
        return;
      }
      const current = authService.getStoredSession();
      if (!current || current.token !== stored.token) {
        return;
      }

      const hydrated: UserSession = {
        ...stored,
        role,
        professionalId: role === 'PROFESSIONAL' ? professionalId : null,
      };
      authService.saveSession(hydrated);
      setUser(hydrated);
    })();

    return () => {
      active = false;
    };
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
      ...input,
      profilePhotoUrl: input.profilePhotoUrl ?? null,
      authenticatedAt: Date.now(),
    };
    authService.saveSession(session);
    // Sincroniza la clave legada del registro con la sesión persistida, de modo
    // que `apiClient.getAuthToken` resuelva el token vigente sea cual sea el
    // origen (login tradicional o registro completado).
    setAuthToken(session.token);
    setUser(session);
  }, []);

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
      logout,
    }),
    [user, isInitializing, isAuthenticating, login, loginWithGoogle, establishSession, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export { isAuthServiceError };
