import { createContext, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { useInRouterContext, useNavigate } from 'react-router-dom';
import { authService, toUserSession } from '../services/authService';
import { setAuthToken } from '../services/apiClient';
import { clientProfileService } from '../services/clientProfile';
import { professionalService } from '../services/professionalService';
import {
  isAuthServiceError,
  type LoginRequest,
  type PendingRoleSelection,
  type UserRole,
  type UserSession,
} from '../types/auth';

/** Contrato del contexto global de autenticación (`contracts/ui-contracts.md`). */
export interface AuthContextType {
  user: UserSession | null;
  isAuthenticated: boolean;
  isInitializing: boolean;
  isAuthenticating: boolean;
  pendingRoleSelection: PendingRoleSelection | null;
  login: (credentials: LoginRequest) => Promise<void>;
  loginWithGoogle: (idToken: string) => Promise<void>;
  selectRole: (role: UserRole) => void;
  switchRole: (role: UserRole) => Promise<void>;
  /**
   * Establece la sesión actual (sin credenciales) cuando ya se dispone de un
   * token emitido por el backend, por ejemplo al completar el registro
   * (Google) o activar la cuenta desde el enlace de verificación.
   */
  establishSession: (input: EstablishSessionInput) => void;
  /** Actualiza los datos editables del usuario autenticado en la sesión activa y en storage. */
  updateSessionUser: (
    updates: Partial<Pick<UserSession, 'fullName' | 'profilePhotoUrl' | 'profileCompleted'>>,
  ) => void;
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
  /** Por defecto `false`: toda sesión establecida tras un registro pasa por el onboarding. */
  profileCompleted?: boolean;
  token: string;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

function useSafeNavigate() {
  const inRouter = useInRouterContext();
  const routerNavigate = inRouter ? useNavigate() : null;
  return useCallback(
    (to: string, options?: { replace?: boolean }) => {
      if (routerNavigate) {
        routerNavigate(to, options);
      } else if (typeof window !== 'undefined') {
        window.location.assign(to);
      }
    },
    [routerNavigate],
  );
}

export function AuthProvider({ children }: AuthProviderProps) {
  const navigate = useSafeNavigate();
  const [user, setUser] = useState<UserSession | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [pendingRoleSelection, setPendingRoleSelection] = useState<PendingRoleSelection | null>(
    null,
  );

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
    setAuthToken(session.token);
    setUser(session);
  }, []);

  const login = useCallback(
    async (credentials: LoginRequest) => {
      setIsAuthenticating(true);
      try {
        const response = await authService.login(credentials);
        if (response.roles && response.roles.length === 2) {
          setPendingRoleSelection({
            loginResponse: response,
            availableRoles: response.roles as UserRole[],
          });
        } else {
          persist(toUserSession(response));
        }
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
        if (response.roles && response.roles.length === 2) {
          setPendingRoleSelection({
            loginResponse: response,
            availableRoles: response.roles as UserRole[],
          });
        } else {
          persist(toUserSession(response));
        }
      } finally {
        setIsAuthenticating(false);
      }
    },
    [persist],
  );

  const selectRole = useCallback(
    (role: UserRole) => {
      if (!pendingRoleSelection) {
        return;
      }
      const baseSession = toUserSession(pendingRoleSelection.loginResponse);
      const session: UserSession = {
        ...baseSession,
        role,
      };
      persist(session);
      setPendingRoleSelection(null);
    },
    [pendingRoleSelection, persist],
  );

  const switchRole = useCallback(
    async (role: UserRole) => {
      if (!userRef.current) {
        return;
      }
      const response = await authService.switchRole(role);
      setAuthToken(response.token);
      const updatedSession: UserSession = {
        ...userRef.current,
        token: response.token,
        role: response.role as UserRole,
        roles: response.roles,
      };
      authService.saveSession(updatedSession);
      userRef.current = updatedSession;
      setUser(updatedSession);
      navigate('/', { replace: true });
    },
    [navigate],
  );

  const establishSession = useCallback((input: EstablishSessionInput) => {
    const session: UserSession = {
      id: input.id,
      fullName: input.fullName,
      email: input.email,
      profilePhotoUrl: input.profilePhotoUrl ?? null,
      profileCompleted: input.profileCompleted ?? false,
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
    (updates: Partial<Pick<UserSession, 'fullName' | 'profilePhotoUrl' | 'profileCompleted'>>) => {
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
      pendingRoleSelection,
      login,
      loginWithGoogle,
      selectRole,
      switchRole,
      establishSession,
      updateSessionUser,
      logout,
    }),
    [
      user,
      isInitializing,
      isAuthenticating,
      pendingRoleSelection,
      login,
      loginWithGoogle,
      selectRole,
      switchRole,
      establishSession,
      updateSessionUser,
      logout,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export { isAuthServiceError };
