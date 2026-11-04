import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from './useAuth';
import { professionalService } from '../services/professionalService';
import type { UserSession } from '../types/auth';
import type {
  CreateCredentialRequest,
  CreateProfessionalSpecialtyRequest,
  Credential,
  CredentialResponseDTO,
  ProfessionalProfileOwnResponse,
  UpdateProfessionalProfileRequest,
} from '../types/professional';
import {
  PROFILE_ERROR_MESSAGES,
  getProfileErrorMessage,
  isSessionExpiredError,
} from '../utils/profileErrorMessages';

export interface UseMyProfessionalProfileResult {
  readonly profile: ProfessionalProfileOwnResponse | null;
  readonly isFetching: boolean;
  readonly isSubmitting: boolean;
  readonly errorMessage: string | null;
  readonly successMessage: string | null;
  readonly updateProfile: (data: UpdateProfessionalProfileRequest) => Promise<boolean>;
  /** Cambia la profesión firmando nuevamente la declaración jurada. */
  readonly changeTrades: (trades: readonly string[], accepted: boolean) => Promise<boolean>;
  readonly addCredential: (data: CreateCredentialRequest) => Promise<CredentialResponseDTO | null>;
  readonly updateCredential: (
    credentialId: string,
    data: CreateCredentialRequest,
  ) => Promise<CredentialResponseDTO | null>;
  readonly deleteCredential: (credentialId: string) => Promise<boolean>;
  readonly uploadDocument: (credentialId: string, file: File) => Promise<boolean>;
  readonly uploadPhoto: (file: File) => Promise<boolean>;
  readonly removeSpecialty: (specialtyId: string) => Promise<boolean>;
  readonly addSpecialty: (data: CreateProfessionalSpecialtyRequest) => Promise<boolean>;
  readonly refetch: () => Promise<void>;
  readonly clearMessages: () => void;
}

function normalizeProfile(
  raw: ProfessionalProfileOwnResponse,
): ProfessionalProfileOwnResponse {
  return {
    ...raw,
    phone: raw.phone ?? null,
  };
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

export function useMyProfessionalProfile(): UseMyProfessionalProfileResult {
  const { user, logout, updateSessionUser } = useAuth();
  const [profile, setProfile] = useState<ProfessionalProfileOwnResponse | null>(null);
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
      const data = await professionalService.getMyProfile();
      if (
        !isMountedRef.current ||
        sessionIdRef.current !== currentSession ||
        fetchIdRef.current !== fetchId
      ) {
        return;
      }
      setProfile(normalizeProfile(data));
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
    async (data: UpdateProfessionalProfileRequest): Promise<boolean> => {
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
        const updated = await professionalService.updateMyProfile(data);
        if (!isMountedRef.current || sessionIdRef.current !== currentSession) {
          return false;
        }

        const normalized = normalizeProfile(updated);
        setProfile(normalized);
        setSuccessMessage('Cambios guardados.');
        updateSessionUser({
          fullName: normalized.fullName,
          professionalProfileImageUrl: normalized.profileImageUrl,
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
   * Cambia la profesión del profesional. El backend solo aplica el cambio si
   * la declaración jurada fue aceptada con la nueva selección de oficios.
   */
  const changeTrades = useCallback(
    async (trades: readonly string[], accepted: boolean): Promise<boolean> => {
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
        const updated = await professionalService.changeMyTrades({
          trades,
          declaration_accepted: accepted,
        });
        if (!isMountedRef.current || sessionIdRef.current !== currentSession) {
          return false;
        }

        setProfile(normalizeProfile(updated));
        setSuccessMessage('Profesión actualizada. Se registró la nueva declaración jurada.');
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
    [logout],
  );

  const addCredential = useCallback(    async (data: CreateCredentialRequest): Promise<CredentialResponseDTO | null> => {
      if (!isMountedRef.current || isSubmittingRef.current) {
        return null;
      }

      const currentSession = sessionIdRef.current;
      if (currentSession === null) {
        return null;
      }

      isSubmittingRef.current = true;
      setIsSubmitting(true);
      setErrorMessage(null);
      setSuccessMessage(null);

      try {
        const result = await professionalService.createCredential(data);
        if (!isMountedRef.current || sessionIdRef.current !== currentSession) {
          return null;
        }

        const newCredential: Credential = {
          id: result.id,
          type: result.type,
          title: result.title,
          issuer: result.issuer,
          licenseNumber: result.licenseNumber,
          year: result.year,
          isVerified: false,
        };
        setProfile((prev) =>
          prev ? { ...prev, credentials: [...prev.credentials, newCredential] } : prev,
        );
        setSuccessMessage('Credencial agregada exitosamente.');
        return result;
      } catch (err: unknown) {
        if (!isMountedRef.current || sessionIdRef.current !== currentSession) {
          return null;
        }

        if (isSessionExpiredError(err)) {
          logout();
          setErrorMessage(PROFILE_ERROR_MESSAGES.sessionExpired);
        } else {
          setErrorMessage(getProfileErrorMessage(err, 'profile'));
        }
        return null;
      } finally {
        isSubmittingRef.current = false;
        if (isMountedRef.current && sessionIdRef.current === currentSession) {
          setIsSubmitting(false);
        }
      }
    },
    [logout],
  );

  const updateCredential = useCallback(
    async (
      credentialId: string,
      data: CreateCredentialRequest,
    ): Promise<CredentialResponseDTO | null> => {
      if (!isMountedRef.current || isSubmittingRef.current) {
        return null;
      }

      const currentSession = sessionIdRef.current;
      if (currentSession === null) {
        return null;
      }

      isSubmittingRef.current = true;
      setIsSubmitting(true);
      setErrorMessage(null);
      setSuccessMessage(null);

      try {
        const result = await professionalService.updateCredential(credentialId, data);
        if (!isMountedRef.current || sessionIdRef.current !== currentSession) {
          return null;
        }

        setProfile((prev) => {
          if (!prev) {
            return prev;
          }
          return {
            ...prev,
            credentials: prev.credentials.map((credential) =>
              credential.id === credentialId
                ? {
                    ...credential,
                    type: result.type,
                    title: result.title,
                    issuer: result.issuer,
                    licenseNumber: result.licenseNumber,
                    year: result.year,
                  }
                : credential,
            ),
          };
        });
        setSuccessMessage('Credencial actualizada exitosamente.');
        return result;
      } catch (err: unknown) {
        if (!isMountedRef.current || sessionIdRef.current !== currentSession) {
          return null;
        }

        if (isSessionExpiredError(err)) {
          logout();
          setErrorMessage(PROFILE_ERROR_MESSAGES.sessionExpired);
        } else {
          setErrorMessage(getProfileErrorMessage(err, 'profile'));
        }
        return null;
      } finally {
        isSubmittingRef.current = false;
        if (isMountedRef.current && sessionIdRef.current === currentSession) {
          setIsSubmitting(false);
        }
      }
    },
    [logout],
  );

  const deleteCredential = useCallback(
    async (credentialId: string): Promise<boolean> => {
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
        await professionalService.deleteCredential(credentialId);
        if (!isMountedRef.current || sessionIdRef.current !== currentSession) {
          return false;
        }

        setProfile((prev) =>
          prev
            ? {
                ...prev,
                credentials: prev.credentials.filter(
                  (credential) => credential.id !== credentialId,
                ),
              }
            : prev,
        );
        setSuccessMessage('Credencial eliminada exitosamente.');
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
    [logout],
  );

  const uploadDocument = useCallback(
    async (credentialId: string, file: File): Promise<boolean> => {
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
        await professionalService.uploadCredentialDocument(credentialId, file);
        if (!isMountedRef.current || sessionIdRef.current !== currentSession) {
          return false;
        }

        setSuccessMessage('Comprobante subido exitosamente.');
        return true;
      } catch (err: unknown) {
        if (!isMountedRef.current || sessionIdRef.current !== currentSession) {
          return false;
        }

        if (isSessionExpiredError(err)) {
          logout();
          setErrorMessage(PROFILE_ERROR_MESSAGES.sessionExpired);
        } else {
          setErrorMessage(getProfileErrorMessage(err, 'document-upload'));
        }
        return false;
      } finally {
        isSubmittingRef.current = false;
        if (isMountedRef.current && sessionIdRef.current === currentSession) {
          setIsSubmitting(false);
        }
      }
    },
    [logout],
  );

  /**
   * Sube la foto de perfil del profesional como archivo de imagen.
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
        const updated = await professionalService.uploadMyProfilePhoto(file);
        if (!isMountedRef.current || sessionIdRef.current !== currentSession) {
          return false;
        }

        const normalized = normalizeProfile(updated);
        setProfile(normalized);
        setSuccessMessage('Foto de perfil actualizada.');
        updateSessionUser({
          fullName: normalized.fullName,
          professionalProfileImageUrl: normalized.profileImageUrl,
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

  const removeSpecialty = useCallback(
    async (specialtyId: string): Promise<boolean> => {
      if (!isMountedRef.current || isSubmittingRef.current) {
        return false;
      }

      const currentSession = sessionIdRef.current;
      if (currentSession === null) {
        return false;
      }

      if (!profile || profile.specialties.length <= 1) {
        setErrorMessage('Debés conservar al menos una especialidad.');
        return false;
      }

      isSubmittingRef.current = true;
      setIsSubmitting(true);
      setErrorMessage(null);
      setSuccessMessage(null);

      const remainingIds = profile.specialties
        .filter((s) => s.id !== specialtyId)
        .map((s) => s.id);

      try {
        const updated = await professionalService.updateMyProfile({
          specialty_ids: remainingIds,
        });
        if (!isMountedRef.current || sessionIdRef.current !== currentSession) {
          return false;
        }

        const normalized = normalizeProfile(updated);
        setProfile(normalized);
        setSuccessMessage('Especialidad eliminada.');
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
    [logout, profile],
  );

  const addSpecialty = useCallback(
    async (data: CreateProfessionalSpecialtyRequest): Promise<boolean> => {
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
        const specialty = await professionalService.addMySpecialty(data);
        if (!isMountedRef.current || sessionIdRef.current !== currentSession) {
          return false;
        }
        setProfile((current) => current
          ? {
              ...current,
              specialties: current.specialties.some((item) => item.id === specialty.id)
                ? current.specialties
                : [...current.specialties, specialty],
            }
          : current);
        setSuccessMessage('Especialidad agregada.');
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
    [logout],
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
    changeTrades,
    addCredential,
    updateCredential,
    deleteCredential,
    uploadDocument,
    uploadPhoto,
    removeSpecialty,
    addSpecialty,
    refetch,
    clearMessages,
  };
}
