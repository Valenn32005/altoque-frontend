import { useCallback, useEffect, useRef, useState } from 'react';
import { adminService } from '../services/adminService';
import type { AdminEvidence } from '../types/admin';

export type EvidenceStatus = 'loading' | 'ready' | 'error';

export interface AdminEvidenceItemState {
  evidence: AdminEvidence;
  status: EvidenceStatus;
  blobUrl: string | null;
  errorMessage: string | null;
}

export interface UseAdminEvidenceResult {
  items: AdminEvidenceItemState[];
  retryEvidence: (evidenceId: number) => Promise<void>;
  isLoadingAny: boolean;
}

export function useAdminEvidence(
  reportId: number,
  evidences: AdminEvidence[],
): UseAdminEvidenceResult {
  const [items, setItems] = useState<AdminEvidenceItemState[]>(() =>
    evidences.map((evidence) => ({
      evidence,
      status: 'loading',
      blobUrl: null,
      errorMessage: null,
    })),
  );

  const isMountedRef = useRef(true);
  const activeUrlsRef = useRef<Map<number, string>>(new Map());
  const reportIdRef = useRef(reportId);
  reportIdRef.current = reportId;

  // Limpieza centralizada de URLs de objeto
  const revokeAllUrls = useCallback(() => {
    activeUrlsRef.current.forEach((url) => {
      URL.revokeObjectURL(url);
    });
    activeUrlsRef.current.clear();
  }, []);

  const fetchEvidenceItem = useCallback(
    async (currentReportId: number, evidence: AdminEvidence) => {
      try {
        const blob = await adminService.getEvidenceBlob(currentReportId, evidence.id);

        if (!isMountedRef.current || reportIdRef.current !== currentReportId) {
          return;
        }

        const url = URL.createObjectURL(blob);

        // Revocar URL previa de este id si existía
        const existingUrl = activeUrlsRef.current.get(evidence.id);
        if (existingUrl) {
          URL.revokeObjectURL(existingUrl);
        }
        activeUrlsRef.current.set(evidence.id, url);

        setItems((prevItems) =>
          prevItems.map((item) =>
            item.evidence.id === evidence.id
              ? {
                  ...item,
                  status: 'ready',
                  blobUrl: url,
                  errorMessage: null,
                }
              : item,
          ),
        );
      } catch {
        if (!isMountedRef.current || reportIdRef.current !== currentReportId) {
          return;
        }

        setItems((prevItems) =>
          prevItems.map((item) =>
            item.evidence.id === evidence.id
              ? {
                  ...item,
                  status: 'error',
                  blobUrl: null,
                  errorMessage: 'No se pudo cargar la imagen',
                }
              : item,
          ),
        );
      }
    },
    [],
  );

  useEffect(() => {
    isMountedRef.current = true;
    reportIdRef.current = reportId;

    // Inicializar estado de las evidencias y revocar URLs viejas
    revokeAllUrls();
    setItems(
      evidences.map((evidence) => ({
        evidence,
        status: 'loading',
        blobUrl: null,
        errorMessage: null,
      })),
    );

    if (evidences.length > 0) {
      // Descarga de todas las evidencias en paralelo
      void Promise.all(
        evidences.map((evidence) => fetchEvidenceItem(reportId, evidence)),
      );
    }

    return () => {
      isMountedRef.current = false;
      revokeAllUrls();
    };
  }, [reportId, evidences, fetchEvidenceItem, revokeAllUrls]);

  const retryEvidence = useCallback(
    async (evidenceId: number) => {
      const targetEvidence = evidences.find((e) => e.id === evidenceId);
      if (!targetEvidence) {
        return;
      }

      // Marcar ítem como cargando
      setItems((prevItems) =>
        prevItems.map((item) =>
          item.evidence.id === evidenceId
            ? { ...item, status: 'loading', errorMessage: null }
            : item,
        ),
      );

      await fetchEvidenceItem(reportId, targetEvidence);
    },
    [reportId, evidences, fetchEvidenceItem],
  );

  const isLoadingAny = items.some((item) => item.status === 'loading');

  return {
    items,
    retryEvidence,
    isLoadingAny,
  };
}
