import { useState, useEffect, useCallback } from 'react';
import { disputeService } from '../services/disputeService';
import type { ProfessionalDisputeDetail, SubmitDisputeEvidencePayload } from '../types/dispute';

export function useProfessionalDispute(disputeId: number | undefined) {
  const [dispute, setDispute] = useState<ProfessionalDisputeDetail | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const fetchDispute = useCallback(async () => {
    if (!disputeId || isNaN(disputeId)) {
      setIsLoading(false);
      setError('Identificador de disputa inválido.');
      return;
    }

    try {
      setIsLoading(true);
      setError(null);
      const data = await disputeService.getProfessionalDispute(disputeId);
      setDispute(data);
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : 'No se pudo cargar la información de la disputa.';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, [disputeId]);

  useEffect(() => {
    fetchDispute();
  }, [fetchDispute]);

  const submitEvidence = async (payload: Omit<SubmitDisputeEvidencePayload, 'disputeId'>) => {
    if (!disputeId) {
      throw new Error('Identificador de disputa inválido.');
    }

    try {
      setIsSubmitting(true);
      const updated = await disputeService.submitDisputeEvidence({
        ...payload,
        disputeId,
      });
      setDispute(updated);
      return updated;
    } finally {
      // El error de envío lo propaga el llamador y lo muestra el formulario: marcar `error`
      // desmontaría la pantalla y haría perder lo que el profesional ya escribió y adjuntó.
      setIsSubmitting(false);
    }
  };

  return {
    dispute,
    isLoading,
    isSubmitting,
    error,
    refresh: fetchDispute,
    submitEvidence,
  };
}
