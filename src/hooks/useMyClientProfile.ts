import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from './useAuth';
import { clientProfileService } from '../services/clientProfile';
import type { UserSession } from '../types/auth';
import type { ClientProfile, UpdateClientProfileRequest } from '../types/clientProfile';
import {
  PROFILE_ERROR_MESSAGES,
  getProfileErrorMessage,
  isSessionExpiredError,
} from '../utils/profileErrorMessages';

export interface UseMyClientProfileResult {
  readonly profile: ClientProfile | null;
  readonly isFetching: boolean;
  readonly isSubmitting: boolean;
  readonly errorMessage: string | null;
  readonly successMessage: string | null;
  readonly updateProfile: (data: UpdateClientProfileRequest) => Promise<boolean>;
  readonly uploadPhoto: (file: File) => Promise<boolean>;
  readonly refetch: () => Promise<void>;
  readonly clearMessages: () => void;
}

function getSessionId(user: UserSession | null | undefined): string | null {
  if (user === undefined) {
    return 'default-session';
  }
  if (user === null) {
    return null;
  }
  return `${user.id}:${user.token}`;
}

export function useMyClientProfile(): UseMyClientProfileResult {
  const { user, logout, updateSessionUser } = useAuth();
  const [profile, setProfile] = useState<ClientProfile | null>(null);
  const [isFetching, setIsFetching] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const isMountedRef = useRef(true);
  const isSubmittingRef = useRef(false);
  const fetchIdRef = useRef(0);

  const sessionId = getSessionId(user);
  const sessionIdRef = useRef<string | null>(sessionId);
  sessionIdRef.current = sessionId;

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const loadProfile = useCallback(async (): Promise<void> => {
    if (!isMountedRef.current) {
      return;
    }

    const currentSession = sessionIdRef.current;
    if (currentSession === null) {
      setIsFetching(false);
      return;
    }

    const fetchId = ++fetchIdRef.current;
    setIsFetching(true);
    setErrorMessage(null);

    try {
      const data = await clientProfileService.getMyProfile();
      if (
        !isMountedRef.current ||
        sessionIdRef.current !== currentSession ||
        fetchIdRef.current !== fetchId
      ) {
        return;
      }
      setProfile(data);
    } catch (err: unknown) {
      if (
        !isMountedRef.current ||
        sessionIdRef.current !== currentSession ||
        fetchIdRef.current !== fetchId
      ) {
        return;
      }
      if (isSessionExpiredError(err)) {
        logout();
        setErrorMessage(PROFILE_ERROR_MESSAGES.sessionExpired);
      } else {
        setErrorMessage(getProfileErrorMessage(err, 'profile'));
      }
    } finally {
      if (
        isMountedRef.current &&
        sessionIdRef.current === currentSession &&
        fetchIdRef.current === fetchId
      ) {
        setIsFetching(false);
      }
    }
  }, [logout]);

  useEffect(() => {
    if (sessionId === null) {
      setProfile(null);
      setIsFetching(false);
      setErrorMessage(null);
      setSuccessMessage(null);
      return;
    }
    void loadProfile();
  }, [sessionId, loadProfile]);

  const updateProfile = useCallback(
    async (data: UpdateClientProfileRequest): Promise<boolean> => {
      if (!isMountedRef.current || isSubmittingRef.current) {
        return false;
      }

      const currentSession = sessionIdRef.current;
      if (currentSession === null) {
        return false;
      }

      isSubmittingRef.current = true;
      setIsSubmitting(true);
      setErrorMessage(null);
      setSuccessMessage(null);

      try {
        const updated = await clientProfileService.updateMyProfile(data);
        if (!isMountedRef.current || sessionIdRef.current !== currentSession) {
          return false;
        }

        setProfile(updated);
        setSuccessMessage('Cambios guardados.');
        updateSessionUser({
          fullName: updated.fullName,
          profilePhotoUrl: updated.avatarUrl,
        });
        return true;
      } catch (err: unknown) {
        if (!isMountedRef.current || sessionIdRef.current !== currentSession) {
          return false;
        }

        if (isSessionExpiredError(err)) {
          logout();
          setErrorMessage(PROFILE_ERROR_MESSAGES.sessionExpired);
        } else {
          setErrorMessage(getProfileErrorMessage(err, 'profile'));
        }
        return false;
      } finally {
        isSubmittingRef.current = false;
        if (isMountedRef.current && sessionIdRef.current === currentSession) {
          setIsSubmitting(false);
        }
      }
    },
    [logout, updateSessionUser],
  );

  /**
   * Sube la foto de perfil del cliente como archivo de imagen.
   * El backend valida el archivo con las reglas de imagen de la plataforma
   * (JPG, JPEG, PNG o WEBP de hasta 5 MB) y devuelve el perfil con la nueva URL.
   */
  const uploadPhoto = useCallback(
    async (file: File): Promise<boolean> => {
      if (!isMountedRef.current || isSubmittingRef.current) {
        return false;
      }

      const currentSession = sessionIdRef.current;
      if (currentSession === null) {
        return false;
      }

      isSubmittingRef.current = true;
      setIsSubmitting(true);
      setErrorMessage(null);
      setSuccessMessage(null);

      try {
        const updated = await clientProfileService.uploadMyProfilePhoto(file);
        if (!isMountedRef.current || sessionIdRef.current !== currentSession) {
          return false;
        }

        setProfile(updated);
        setSuccessMessage('Foto de perfil actualizada.');
        updateSessionUser({
          fullName: updated.fullName,
          profilePhotoUrl: updated.avatarUrl,
        });
        return true;
      } catch (err: unknown) {
        if (!isMountedRef.current || sessionIdRef.current !== currentSession) {
          return false;
        }

        if (isSessionExpiredError(err)) {
          logout();
          setErrorMessage(PROFILE_ERROR_MESSAGES.sessionExpired);
        } else {
          setErrorMessage(getProfileErrorMessage(err, 'photo-upload'));
        }
        return false;
      } finally {
        isSubmittingRef.current = false;
        if (isMountedRef.current && sessionIdRef.current === currentSession) {
          setIsSubmitting(false);
        }
      }
    },
    [logout, updateSessionUser],
  );

  const refetch = useCallback(async (): Promise<void> => {
    await loadProfile();
  }, [loadProfile]);
  const clearMessages = useCallback((): void => {
    setErrorMessage(null);
    setSuccessMessage(null);
  }, []);

  return {
    profile,
    isFetching,
    isSubmitting,
    errorMessage,
    successMessage,
    updateProfile,
    uploadPhoto,
    refetch,
    clearMessages,
  };
}
