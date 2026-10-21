import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from './useAuth';
import { professionalService } from '../services/professionalService';
import {
  PROFILE_ERROR_MESSAGES,
  getProfileErrorMessage,
  isSessionExpiredError,
} from '../utils/profileErrorMessages';

export interface UseCredentialDocumentResult {
  readonly isLoading: boolean;
  readonly blobUrl: string | null;
  readonly errorMessage: string | null;
  readonly fetchDocument: (publicId: string, credentialId: string) => Promise<void>;
  readonly closeDocument: () => void;
}

export function useCredentialDocument(): UseCredentialDocumentResult {
  const { logout } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const isMountedRef = useRef(true);
  const requestIdRef = useRef(0);
  const activeBlobUrlRef = useRef<string | null>(null);

  const revokeActiveBlobUrl = useCallback((): void => {
    if (activeBlobUrlRef.current) {
      URL.revokeObjectURL(activeBlobUrlRef.current);
      activeBlobUrlRef.current = null;
    }
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      requestIdRef.current++;
      revokeActiveBlobUrl();
    };
  }, [revokeActiveBlobUrl]);

  const closeDocument = useCallback((): void => {
    requestIdRef.current++;
    revokeActiveBlobUrl();
    setBlobUrl(null);
    setErrorMessage(null);
    setIsLoading(false);
  }, [revokeActiveBlobUrl]);

  const fetchDocument = useCallback(
    async (publicId: string, credentialId: string): Promise<void> => {
      const requestId = ++requestIdRef.current;

      revokeActiveBlobUrl();
      setIsLoading(true);
      setErrorMessage(null);
      setBlobUrl(null);

      try {
        const blob = await professionalService.getCredentialDocument(publicId, credentialId);
        if (!isMountedRef.current || requestIdRef.current !== requestId) {
          return;
        }

        const url = URL.createObjectURL(blob);
        activeBlobUrlRef.current = url;
        setBlobUrl(url);
      } catch (err: unknown) {
        if (!isMountedRef.current || requestIdRef.current !== requestId) {
          return;
        }

        if (isSessionExpiredError(err)) {
          logout();
          setErrorMessage(PROFILE_ERROR_MESSAGES.sessionExpired);
        } else {
          setErrorMessage(getProfileErrorMessage(err, 'document-view'));
        }
      } finally {
        if (isMountedRef.current && requestIdRef.current === requestId) {
          setIsLoading(false);
        }
      }
    },
    [logout, revokeActiveBlobUrl],
  );

  return {
    isLoading,
    blobUrl,
    errorMessage,
    fetchDocument,
    closeDocument,
  };
}
