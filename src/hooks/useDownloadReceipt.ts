/**
 * Hook de descarga del comprobante PDF (US 13): petición autenticada (sin URL pública),
 * descarga en el navegador y liberación de la URL temporal. Un solo comprobante a la vez.
 */
import { useCallback, useRef, useState } from 'react';
import { paymentService } from '../services/paymentService';
import { toPaymentUiError, type PaymentUiError } from '../types/payment';
import { triggerBrowserDownload } from '../utils/downloadBlob';

export interface UseDownloadReceiptResult {
  /** Id del pago cuyo comprobante se está descargando; null si no hay descarga en curso. */
  readonly downloadingPaymentId: number | null;
  readonly isDownloading: boolean;
  readonly error: PaymentUiError | null;
  /** Devuelve true si el archivo se descargó; false si falló o se ignoró por haber otra descarga. */
  readonly download: (paymentId: number, receiptNumber?: string) => Promise<boolean>;
  readonly clearError: () => void;
}

export function useDownloadReceipt(): UseDownloadReceiptResult {
  const [downloadingPaymentId, setDownloadingPaymentId] = useState<number | null>(null);
  const [error, setError] = useState<PaymentUiError | null>(null);
  const busyRef = useRef(false);

  const download = useCallback(async (paymentId: number, receiptNumber?: string): Promise<boolean> => {
    if (busyRef.current) {
      return false;
    }
    busyRef.current = true;
    setDownloadingPaymentId(paymentId);
    setError(null);

    try {
      const file = await paymentService.downloadReceiptPdf(
        paymentId,
        receiptNumber ? `comprobante-${receiptNumber}.pdf` : undefined,
      );
      triggerBrowserDownload(file.blob, file.filename);
      return true;
    } catch (cause: unknown) {
      setError(toPaymentUiError(cause));
      return false;
    } finally {
      busyRef.current = false;
      setDownloadingPaymentId(null);
    }
  }, []);

  const clearError = useCallback(() => setError(null), []);

  return {
    downloadingPaymentId,
    isDownloading: downloadingPaymentId !== null,
    error,
    download,
    clearError,
  };
}
