import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { identityVerificationService } from '../services/identityVerificationService';
import {
  IDENTITY_IMAGE_KINDS,
  IdentityVerificationApiError,
} from '../types/identityVerification';
import type {
  IdentityVerificationAttemptResult,
  IdentityVerificationErrorCode,
  IdentityVerificationImageKind,
  IdentityVerificationStatus,
  IdentityVerificationUiError,
} from '../types/identityVerification';
import {
  inferIdentityImageKind,
  validateIdentityImage,
} from '../utils/identityImageValidation';

export type IdentityFilesState = Readonly<
  Record<IdentityVerificationImageKind, File | null>
>;
export type IdentityFileErrors = Readonly<
  Partial<Record<IdentityVerificationImageKind, string>>
>;

export interface UseIdentityVerificationResult {
  readonly status: IdentityVerificationStatus | null;
  readonly isLoading: boolean;
  /** Error al cargar el estado o al generar el gesto. */
  readonly error: IdentityVerificationUiError | null;
  /** Error del último envío (red, proveedor, desafío, etc.). */
  readonly submitError: IdentityVerificationUiError | null;
  readonly isStartingChallenge: boolean;
  readonly isSubmitting: boolean;
  readonly result: IdentityVerificationAttemptResult | null;
  readonly secondsRemaining: number | null;
  readonly challengeExpired: boolean;
  readonly files: IdentityFilesState;
  readonly fileErrors: IdentityFileErrors;
  /** Imágenes que el backend señaló como a corregir en el último intento fallido. */
  readonly failedImageKinds: readonly IdentityVerificationImageKind[];
  readonly canSubmit: boolean;
  readonly issueChallenge: () => Promise<void>;
  readonly setFile: (kind: IdentityVerificationImageKind, file: File) => void;
  readonly removeFile: (kind: IdentityVerificationImageKind) => void;
  readonly submit: () => Promise<boolean>;
  readonly refetch: () => Promise<void>;
}

const EMPTY_FILES: IdentityFilesState = {
  DNI_FRONT: null,
  DNI_BACK: null,
  SELFIE: null,
};

const RETRYABLE_CODES: readonly IdentityVerificationErrorCode[] = [
  'PROVIDER_UNAVAILABLE',
  'NETWORK_ERROR',
  'SERVER_ERROR',
];

const CHALLENGE_CODES: readonly IdentityVerificationErrorCode[] = [
  'CHALLENGE_REQUIRED',
  'CHALLENGE_EXPIRED',
  'CHALLENGE_MISMATCH',
  'INVALID_GESTURE',
];

const STATE_CODES: readonly IdentityVerificationErrorCode[] = [
  'ALREADY_VERIFIED',
  'PENDING_ADMIN_REVIEW',
  'ATTEMPTS_EXHAUSTED',
];

function toUiError(error: unknown): IdentityVerificationUiError {
  if (error instanceof IdentityVerificationApiError) {
    return {
      code: error.code,
      message: error.message,
      statusCode: error.statusCode,
      imageKind: inferIdentityImageKind(error.message),
      retryable: RETRYABLE_CODES.includes(error.code),
    };
  }
  return {
    code: 'UNKNOWN',
    message: 'Ocurrió un error inesperado.',
    retryable: false,
  };
}

function omitKey(
  errors: IdentityFileErrors,
  kind: IdentityVerificationImageKind,
): IdentityFileErrors {
  const next = { ...errors };
  delete next[kind];
  return next;
}

function computeSecondsRemaining(expiresAt: string | null): number | null {
  if (expiresAt === null) {
    return null;
  }
  const expiresMs = Date.parse(expiresAt);
  if (Number.isNaN(expiresMs)) {
    return null;
  }
  return Math.max(0, Math.ceil((expiresMs - Date.now()) / 1000));
}

export interface UseIdentityVerificationOptions {
  /**
   * Genera un gesto una vez al montar cuando hace falta. Las vistas de solo
   * lectura (resumen en "Mi perfil") lo desactivan para no emitir desafíos.
   */
  readonly autoIssueChallenge?: boolean;
}

export function useIdentityVerification(
  options: UseIdentityVerificationOptions = {},
): UseIdentityVerificationResult {
  const { autoIssueChallenge = true } = options;
  const [status, setStatus] = useState<IdentityVerificationStatus | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<IdentityVerificationUiError | null>(null);
  const [submitError, setSubmitError] = useState<IdentityVerificationUiError | null>(null);
  const [isStartingChallenge, setIsStartingChallenge] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState<IdentityVerificationAttemptResult | null>(null);
  const [files, setFiles] = useState<IdentityFilesState>(EMPTY_FILES);
  const [fileErrors, setFileErrors] = useState<IdentityFileErrors>({});
  const [secondsRemaining, setSecondsRemaining] = useState<number | null>(null);

  const submittingRef = useRef(false);
  const autoIssuedRef = useRef(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const applyStatus = useCallback((next: IdentityVerificationStatus) => {
    setStatus(next);
    setSecondsRemaining(computeSecondsRemaining(next.gestureExpiresAt));
  }, []);

  const requestChallenge = useCallback(async (): Promise<void> => {
    setIsStartingChallenge(true);
    setError(null);
    try {
      const next = await identityVerificationService.issueChallenge();
      if (mountedRef.current) {
        applyStatus(next);
      }
    } catch (caught: unknown) {
      if (mountedRef.current) {
        setError(toUiError(caught));
      }
    } finally {
      if (mountedRef.current) {
        setIsStartingChallenge(false);
      }
    }
  }, [applyStatus]);

  const loadStatus = useCallback(
    async (options: { readonly silent: boolean }): Promise<void> => {
      if (!options.silent) {
        setIsLoading(true);
      }
      setError(null);
      try {
        const next = await identityVerificationService.getStatus();
        if (!mountedRef.current) {
          return;
        }
        applyStatus(next);
        if (
          autoIssueChallenge &&
          !autoIssuedRef.current &&
          next.status === 'NO_VERIFICADA' &&
          next.attemptsRemaining > 0 &&
          next.blockingReason === 'CHALLENGE_REQUIRED'
        ) {
          autoIssuedRef.current = true;
          await requestChallenge();
        }
      } catch (caught: unknown) {
        if (mountedRef.current) {
          setError(toUiError(caught));
        }
      } finally {
        if (mountedRef.current && !options.silent) {
          setIsLoading(false);
        }
      }
    },
    [applyStatus, autoIssueChallenge, requestChallenge],
  );

  useEffect(() => {
    void loadStatus({ silent: false });
  }, [loadStatus]);

  // Cuenta regresiva del desafío vigente.
  const expiresAt = status?.gestureExpiresAt ?? null;
  useEffect(() => {
    if (expiresAt === null) {
      setSecondsRemaining(null);
      return undefined;
    }
    setSecondsRemaining(computeSecondsRemaining(expiresAt));
    const timer = window.setInterval(() => {
      const remaining = computeSecondsRemaining(expiresAt);
      setSecondsRemaining(remaining);
      if (remaining === 0) {
        window.clearInterval(timer);
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [expiresAt]);

  const challengeExpired =
    status?.gestureCode != null && secondsRemaining !== null && secondsRemaining <= 0;

  const issueChallenge = useCallback(async (): Promise<void> => {
    setSubmitError(null);
    await requestChallenge();
  }, [requestChallenge]);

  const setFile = useCallback(
    (kind: IdentityVerificationImageKind, file: File): void => {
      const message = validateIdentityImage(kind, file);
      setSubmitError(null);
      if (message !== null) {
        setFileErrors((current) => ({ ...current, [kind]: message }));
        setFiles((current) => ({ ...current, [kind]: null }));
        return;
      }
      setFileErrors((current) => omitKey(current, kind));
      setFiles((current) => ({ ...current, [kind]: file }));
    },
    [],
  );

  const removeFile = useCallback((kind: IdentityVerificationImageKind): void => {
    setFileErrors((current) => omitKey(current, kind));
    setFiles((current) => ({ ...current, [kind]: null }));
  }, []);

  const hasActiveChallenge =
    status !== null &&
    status.status === 'NO_VERIFICADA' &&
    status.gestureCode !== null &&
    !challengeExpired;

  const canSubmit =
    hasActiveChallenge &&
    !isSubmitting &&
    IDENTITY_IMAGE_KINDS.every((kind) => files[kind] !== null);

  const failedImageKinds = useMemo<readonly IdentityVerificationImageKind[]>(() => {
    if (result === null || result.result !== 'FAILED') {
      return [];
    }
    const kinds = new Set<IdentityVerificationImageKind>();
    result.failureReasons.forEach((reason) => {
      const kind = inferIdentityImageKind(reason);
      if (kind !== undefined) {
        kinds.add(kind);
      }
    });
    return [...kinds];
  }, [result]);

  const submit = useCallback(async (): Promise<boolean> => {
    if (submittingRef.current) {
      return false;
    }

    const localErrors: Partial<Record<IdentityVerificationImageKind, string>> = {};
    IDENTITY_IMAGE_KINDS.forEach((kind) => {
      const message = validateIdentityImage(kind, files[kind]);
      if (message !== null) {
        localErrors[kind] = message;
      }
    });
    if (Object.keys(localErrors).length > 0) {
      setFileErrors(localErrors);
      return false;
    }

    const { DNI_FRONT: dniFront, DNI_BACK: dniBack, SELFIE: selfie } = files;
    if (!hasActiveChallenge || !status?.gestureCode || !dniFront || !dniBack || !selfie) {
      setSubmitError({
        code: status?.gestureCode ? 'CHALLENGE_EXPIRED' : 'CHALLENGE_REQUIRED',
        message: status?.gestureCode
          ? 'El gesto venció. Generá uno nuevo para continuar.'
          : 'Generá un gesto antes de enviar las fotos.',
        retryable: false,
      });
      return false;
    }

    submittingRef.current = true;
    setIsSubmitting(true);
    setSubmitError(null);
    setResult(null);

    try {
      const outcome = await identityVerificationService.submitAttempt({
        dniFront,
        dniBack,
        selfie,
        gestureCode: status.gestureCode,
      });
      if (!mountedRef.current) {
        return true;
      }
      // Intento procesado: se descartan las fotos y el desafío (un solo uso).
      setFiles(EMPTY_FILES);
      setFileErrors({});
      setResult(outcome);
      setStatus((current) =>
        current
          ? {
              ...current,
              status: outcome.status,
              verified: outcome.status === 'VERIFICADA',
              attemptsUsed: outcome.attemptsUsed,
              attemptsRemaining: outcome.attemptsRemaining,
              gestureCode: null,
              gestureLabel: null,
              gestureEmoji: null,
              gestureExpiresAt: null,
              canSubmit: false,
            }
          : current,
      );
      setSecondsRemaining(null);

      try {
        const fresh = await identityVerificationService.getStatus();
        if (mountedRef.current) {
          applyStatus(fresh);
        }
      } catch {
        // El resultado ya es definitivo; el estado se vuelve a consultar al reingresar.
      }

      if (outcome.result === 'FAILED' && outcome.attemptsRemaining > 0) {
        await requestChallenge();
      }
      return true;
    } catch (caught: unknown) {
      if (!mountedRef.current) {
        return false;
      }
      const uiError = toUiError(caught);
      setSubmitError(uiError);

      if (CHALLENGE_CODES.includes(uiError.code)) {
        // Se conservan las fotos; solo se renueva el gesto.
        await requestChallenge();
      } else if (STATE_CODES.includes(uiError.code)) {
        setFiles(EMPTY_FILES);
        await loadStatus({ silent: true });
      } else if (uiError.code === 'SERVER_ERROR') {
        await loadStatus({ silent: true });
      }
      return false;
    } finally {
      submittingRef.current = false;
      if (mountedRef.current) {
        setIsSubmitting(false);
      }
    }
  }, [applyStatus, files, hasActiveChallenge, loadStatus, requestChallenge, status]);

  const refetch = useCallback(async (): Promise<void> => {
    autoIssuedRef.current = false;
    await loadStatus({ silent: false });
  }, [loadStatus]);

  return {
    status,
    isLoading,
    error,
    submitError,
    isStartingChallenge,
    isSubmitting,
    result,
    secondsRemaining,
    challengeExpired,
    files,
    fileErrors,
    failedImageKinds,
    canSubmit,
    issueChallenge,
    setFile,
    removeFile,
    submit,
    refetch,
  };
}
