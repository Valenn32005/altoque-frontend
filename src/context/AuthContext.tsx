import { createContext, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { useInRouterContext, useNavigate } from 'react-router-dom';
import { authService, toUserSession } from '../services/authService';
import {
  registerSanctionListener,
  resetSanctionHandling,
  setAuthToken,
} from '../services/apiClient';
import { clientProfileService } from '../services/clientProfile';
import { professionalService } from '../services/professionalService';
import {
  ACTIVITY_HEARTBEAT_MS,
  clearLastActive,
  isSessionIdleExpired,
  touchLastActive,
} from '../utils/sessionActivity';
import {
  isAuthServiceError,
  type LoginRequest,
  type PendingRoleSelection,
  type SwitchRoleResponse,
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
  selectRole: (role: UserRole) => Promise<void>;
  /** Cambia de perfil; por defecto vuelve al inicio, o a `redirectTo` si se indica. */
  switchRole: (role: UserRole, options?: { redirectTo?: string }) => Promise<void>;
  /**
   * Establece la sesión actual (sin credenciales) cuando ya se dispone de un
   * token emitido por el backend, por ejemplo al completar el registro
   * (Google) o activar la cuenta desde el enlace de verificación.
   */
  establishSession: (input: EstablishSessionInput) => void;
  /** Actualiza los datos editables del usuario autenticado en la sesión activa y en storage. */
  updateSessionUser: (
    updates: Partial<
      Pick<
        UserSession,
        'fullName' | 'profilePhotoUrl' | 'professionalProfileImageUrl' | 'profileCompleted'
      >
    >,
  ) => void;
  logout: () => void;
}

/** Datos mínimos para crear una sesión activa sin pasar por el login. */
export interface EstablishSessionInput {
  id: number;
  fullName: string;
  email: string;
  profilePhotoUrl?: string | null;
  /** Foto independiente del perfil profesional. */
  professionalProfileImageUrl?: string | null;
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
    let stored = authService.getStoredSession();
    // Más de 12 hs sin abrir la web: se descarta la sesión y se muestra la presentación.
    if (stored && isSessionIdleExpired()) {
      authService.clearSession();
      clearLastActive();
      setAuthToken(null);
      stored = null;
    }
    setUser(stored);
    setIsInitializing(false);

    // Sesiones creadas antes de exponer el rol en el login (o desde el flujo
    // de verificación) no traen `role`. Se completa consultando el perfil
    // propio: primero el de profesional y, si no corresponde, el de cliente.
    if (!stored) {
      return () => {
        active = false;
      };
    }

    if (stored.role) {
      if (stored.role === 'ADMIN') {
        return () => {
          active = false;
        };
      }
      // Sesiones previas a la separación de fotos no traen la foto profesional.
      // Se hidrata una única vez para que el avatar del rol activo sea correcto.
      if (
        stored.role === 'PROFESSIONAL' &&
        stored.professionalProfileImageUrl === undefined
      ) {
        void professionalService
          .getMyProfessionalProfile()
          .then((profile) => {
            if (!active) {
              return;
            }
            const current = authService.getStoredSession();
            if (!current || current.token !== stored.token) {
              return;
            }
            const hydrated: UserSession = {
              ...current,
              professionalProfileImageUrl: profile.profileImageUrl ?? null,
            };
            authService.saveSession(hydrated);
            setUser(hydrated);
          })
          .catch(() => {
            // Sin perfil accesible se conserva el avatar por defecto.
          });
      }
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
    resetSanctionHandling();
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
    async (role: UserRole) => {
      resetSanctionHandling();
      if (!pendingRoleSelection) {
        return;
      }
      const baseSession = toUserSession(pendingRoleSelection.loginResponse);
      // Sincroniza la elección con el backend: el rol activo vive en la base
      // (users.role) y alimenta los guards (@PreAuthorize) del back vía JWT.
      // Sin la commutación, la cuenta queda con el rol previo y el front
      // terminaría operando como un rol que el backend no reconoce.
      setAuthToken(baseSession.token);
      let switchResponse: SwitchRoleResponse;
      try {
        switchResponse = await authService.switchRole(role);
      } catch (error) {
        // El rol no quedó activo: se limpia el token cedido y se mantiene el
        // modal abierto para que el usuario reintente o elija el otro rol.
        setAuthToken(null);
        throw error;
      }
      const session: UserSession = {
        ...baseSession,
        token: switchResponse.token,
        role: switchResponse.role as UserRole,
        roles: switchResponse.roles,
        profilePhotoUrl:
          switchResponse.profilePhotoUrl !== undefined
            ? switchResponse.profilePhotoUrl
            : baseSession.profilePhotoUrl,
        professionalProfileImageUrl:
          switchResponse.professionalProfileImageUrl !== undefined
            ? switchResponse.professionalProfileImageUrl
            : baseSession.professionalProfileImageUrl,
      };
      persist(session);
      setPendingRoleSelection(null);
    },
    [pendingRoleSelection, persist],
  );

  const switchRole = useCallback(
    async (role: UserRole, options?: { redirectTo?: string }) => {
      if (!userRef.current || userRef.current.role === 'ADMIN') {
        return;
      }
      const response = await authService.switchRole(role);
      setAuthToken(response.token);
      const updatedSession: UserSession = {
        ...userRef.current,
        token: response.token,
        role: response.role as UserRole,
        roles: response.roles,
        profilePhotoUrl:
          response.profilePhotoUrl !== undefined
            ? response.profilePhotoUrl
            : userRef.current.profilePhotoUrl,
        professionalProfileImageUrl:
          response.professionalProfileImageUrl !== undefined
            ? response.professionalProfileImageUrl
            : userRef.current.professionalProfileImageUrl,
      };
      authService.saveSession(updatedSession);
      userRef.current = updatedSession;
      setUser(updatedSession);
      navigate(options?.redirectTo ?? '/', { replace: true });
    },
    [navigate],
  );

  const establishSession = useCallback((input: EstablishSessionInput) => {
    resetSanctionHandling();
    const session: UserSession = {
      id: input.id,
      fullName: input.fullName,
      email: input.email,
      profilePhotoUrl: input.profilePhotoUrl ?? null,
      professionalProfileImageUrl: input.professionalProfileImageUrl ?? null,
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
    (
      updates: Partial<
        Pick<
          UserSession,
          'fullName' | 'profilePhotoUrl' | 'professionalProfileImageUrl' | 'profileCompleted'
        >
      >,
    ) => {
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
    clearLastActive();
    setUser(null);
  }, []);

  // Mientras hay sesión y la página está abierta se renueva la marca de actividad. Al
  // volver a la pestaña (por ejemplo tras suspender el equipo) se revisa el vencimiento.
  const isLoggedIn = user !== null;
  useEffect(() => {
    if (!isLoggedIn) {
      return;
    }
    const checkAndTouch = () => {
      if (isSessionIdleExpired()) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      touchLastActive();
    };
    touchLastActive();
    const interval = window.setInterval(checkAndTouch, ACTIVITY_HEARTBEAT_MS);
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        checkAndTouch();
      }
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [isLoggedIn, logout, navigate]);

  // Escucha del evento global de cuenta sancionada (403 ACCOUNT_BANNED / ACCOUNT_RESTRICTED).
  useEffect(() => {
    const unregister = registerSanctionListener(() => {
      logout();
      navigate('/login', { replace: true });
    });
    return () => {
      unregister();
    };
  }, [logout, navigate]);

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
