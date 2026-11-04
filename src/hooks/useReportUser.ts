import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { reportService, ReportApiError } from '../services/reportService';
import { useAuth } from './useAuth';
import { isSessionExpiredError } from '../utils/profileErrorMessages';
import { isMimeTypeCompatibleWithExtension } from '../utils/fileUpload';
import {
  ALLOWED_REPORT_IMAGE_EXTENSIONS,
  ALLOWED_REPORT_IMAGE_MIME_TYPES,
  MAX_REPORT_DESCRIPTION_LENGTH,
  MAX_REPORT_FILE_SIZE_BYTES,
  MAX_REPORT_FILES,
  type CreateReportPayload,
  type ReportReason,
  type ReportTarget,
} from '../types/reports';

export interface ReportFileItem {
  id: string;
  file: File;
  previewUrl: string;
}

export interface UseReportUserOptions {
  target: ReportTarget;
  onSuccess?: () => void;
}

export function useReportUser({ target, onSuccess }: UseReportUserOptions) {
  const { logout } = useAuth();

  const [reasons, setReasons] = useState<ReportReason[]>([]);
  const [description, setDescriptionState] = useState('');
  const [files, setFiles] = useState<ReportFileItem[]>([]);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const isSubmittingRef = useRef(false);
  const isMountedRef = useRef(true);
  const activeUrlsRef = useRef<Set<string>>(new Set());

  // Limpieza de Object URLs al desmontar
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      activeUrlsRef.current.forEach((url) => {
        try {
          URL.revokeObjectURL(url);
        } catch {
          // ignore
        }
      });
      activeUrlsRef.current.clear();
    };
  }, []);

  const toggleReason = useCallback((reason: ReportReason) => {
    setReasons((prev) =>
      prev.includes(reason) ? prev.filter((r) => r !== reason) : [...prev, reason],
    );
    setValidationError(null);
    setErrorMessage(null);
  }, []);

  const setDescription = useCallback((text: string) => {
    setDescriptionState(text);
    setValidationError(null);
    setErrorMessage(null);
  }, []);

  const addFiles = useCallback((newFiles: FileList | File[]) => {
    setValidationError(null);
    setErrorMessage(null);

    const fileArray = Array.from(newFiles);
    if (fileArray.length === 0) {
      return;
    }

    setFiles((currentFiles) => {
      if (currentFiles.length >= MAX_REPORT_FILES) {
        setValidationError('Solo podés adjuntar hasta 5 imágenes como evidencia.');
        return currentFiles;
      }

      const availableSlots = MAX_REPORT_FILES - currentFiles.length;
      if (fileArray.length > availableSlots) {
        setValidationError('Solo podés adjuntar hasta 5 imágenes como evidencia.');
      }

      const filesToAdd: ReportFileItem[] = [];

      for (const file of fileArray) {
        if (currentFiles.length + filesToAdd.length >= MAX_REPORT_FILES) {
          break;
        }

        // Validación de extensión
        const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
        const isExtensionAllowed = (ALLOWED_REPORT_IMAGE_EXTENSIONS as readonly string[]).includes(
          extension,
        );

        // Validación de tipo MIME
        const mimeType = file.type.trim().toLowerCase();
        const isMimeAllowed =
          mimeType === '' || (ALLOWED_REPORT_IMAGE_MIME_TYPES as readonly string[]).includes(mimeType);

        if (!isExtensionAllowed || !isMimeAllowed || !isMimeTypeCompatibleWithExtension(file.name, mimeType)) {
          setValidationError('Formato no válido. Solo se admiten archivos JPG, PNG o WEBP.');
          continue;
        }

        // Validación de tamaño (máx. 5 MB)
        if (file.size > MAX_REPORT_FILE_SIZE_BYTES) {
          setValidationError('Una de las imágenes supera el tamaño máximo permitido de 5 MB.');
          continue;
        }

        let previewUrl = '';
        try {
          previewUrl = URL.createObjectURL(file);
          activeUrlsRef.current.add(previewUrl);
        } catch {
          // Fallback en entornos donde createObjectURL no esté disponible
        }

        const id =
          typeof crypto !== 'undefined' && 'randomUUID' in crypto
            ? crypto.randomUUID()
            : `${Date.now()}-${Math.random()}`;

        filesToAdd.push({ id, file, previewUrl });
      }

      return [...currentFiles, ...filesToAdd];
    });
  }, []);

  const removeFile = useCallback((index: number) => {
    setValidationError(null);
    setFiles((current) => {
      const targetItem = current[index];
      if (targetItem?.previewUrl) {
        try {
          URL.revokeObjectURL(targetItem.previewUrl);
          activeUrlsRef.current.delete(targetItem.previewUrl);
        } catch {
          // ignore
        }
      }
      return current.filter((_, i) => i !== index);
    });
  }, []);

  const resetForm = useCallback(() => {
    activeUrlsRef.current.forEach((url) => {
      try {
        URL.revokeObjectURL(url);
      } catch {
        // ignore
      }
    });
    activeUrlsRef.current.clear();

    setReasons([]);
    setDescriptionState('');
    setFiles([]);
    setValidationError(null);
    setErrorMessage(null);
    setIsSubmitting(false);
    setIsSuccess(false);
    isSubmittingRef.current = false;
  }, []);

  const isValid = useMemo(() => {
    if (reasons.length === 0) {
      return false;
    }
    if (reasons.includes('OTRO') && description.trim().length === 0) {
      return false;
    }
    if (description.length > MAX_REPORT_DESCRIPTION_LENGTH) {
      return false;
    }
    if (files.length > MAX_REPORT_FILES) {
      return false;
    }
    return true;
  }, [reasons, description, files.length]);

  const submitReport = useCallback(async (): Promise<boolean> => {
    if (!isValid || isSubmittingRef.current) {
      return false;
    }

    isSubmittingRef.current = true;
    setIsSubmitting(true);
    setErrorMessage(null);

    const payload: CreateReportPayload = {
      reportedClientId: target.type === 'client' ? target.clientId : undefined,
      reportedProfessionalId: target.type === 'professional' ? target.professionalId : undefined,
      reasons,
      description: description.trim() ? description.trim() : undefined,
      files: files.length > 0 ? files.map((item) => item.file) : undefined,
    };

    try {
      await reportService.createReport(payload);
      if (isMountedRef.current) {
        setIsSuccess(true);
        onSuccess?.();
      }
      return true;
    } catch (error: unknown) {
      if (!isMountedRef.current) {
        return false;
      }

      if (isSessionExpiredError(error)) {
        logout();
        setErrorMessage('Tu sesión ha expirado. Por favor, iniciá sesión nuevamente.');
      } else if (error instanceof ReportApiError) {
        setErrorMessage(error.message);
      } else if (error instanceof Error) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage('Ocurrió un error inesperado al enviar el reporte. Por favor, intentá nuevamente.');
      }
      return false;
    } finally {
      isSubmittingRef.current = false;
      if (isMountedRef.current) {
        setIsSubmitting(false);
      }
    }
  }, [isValid, target, reasons, description, files, onSuccess, logout]);

  return {
    reasons,
    description,
    files,
    validationError,
    errorMessage,
    isSubmitting,
    isSuccess,
    isValid,
    toggleReason,
    setDescription,
    addFiles,
    removeFile,
    resetForm,
    submitReport,
  };
}
