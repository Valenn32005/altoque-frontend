import { useCallback, useState } from 'react';
import { disputeService } from '../services/disputeService';
import type {
  DisputeReasonCode,
  JobDisputeDetail,
  LocalDisputeEvidenceFile,
} from '../types/dispute';

export interface UseInitiateDisputeResult {
  reason: DisputeReasonCode | null;
  files: LocalDisputeEvidenceFile[];
  isSubmitting: boolean;
  generalError: string | null;
  reasonError: string | null;
  photosError: string | null;
  createdDispute: JobDisputeDetail | null;
  setReason: (reason: DisputeReasonCode) => void;
  setFiles: (files: LocalDisputeEvidenceFile[]) => void;
  submitDispute: (description?: string) => Promise<JobDisputeDetail | null>;
}

export function useInitiateDispute(requestId: number): UseInitiateDisputeResult {
  const [reason, setReasonState] = useState<DisputeReasonCode | null>(null);
  const [files, setFiles] = useState<LocalDisputeEvidenceFile[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [reasonError, setReasonError] = useState<string | null>(null);
  const [photosError, setPhotosError] = useState<string | null>(null);
  const [createdDispute, setCreatedDispute] = useState<JobDisputeDetail | null>(null);

  const setReason = (newReason: DisputeReasonCode) => {
    setReasonState(newReason);
    setReasonError(null);
    setGeneralError(null);
  };

  const submitDispute = useCallback(
    async (description?: string): Promise<JobDisputeDetail | null> => {
      let hasError = false;
      const validFiles = files.filter((f) => f.isValid);

      if (!reason) {
        setReasonError('Seleccioná un motivo.');
        hasError = true;
      } else {
        setReasonError(null);
      }

      if (validFiles.length === 0) {
        setPhotosError('0 fotos válidas. Se requiere al menos 1.');
        hasError = true;
      } else {
        setPhotosError(null);
      }

      if (hasError) {
        setGeneralError(
          'Elegí un motivo y adjuntá al menos una foto válida para continuar.'
        );
        return null;
      }

      setGeneralError(null);
      setIsSubmitting(true);

      try {
        const payload = {
          requestId,
          reason: reason!,
          description: description || 'Reclamo iniciado por el cliente desde la plataforma AlToque.',
          photos: validFiles.map((f) => f.file),
        };

        const result = await disputeService.createDispute(payload);
        setCreatedDispute(result);
        return result;
      } catch (err: unknown) {
        const message =
          err instanceof Error
            ? err.message
            : 'Ocurrió un error al enviar el reclamo. Por favor intentá nuevamente.';
        setGeneralError(message);
        return null;
      } finally {
        setIsSubmitting(false);
      }
    },
    [files, reason, requestId]
  );

  return {
    reason,
    files,
    isSubmitting,
    generalError,
    reasonError,
    photosError,
    createdDispute,
    setReason,
    setFiles,
    submitDispute,
  };
}
