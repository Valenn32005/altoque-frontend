/**
 * Hook de contratación y pago en un solo paso (US 13): Componente UI -> hook -> service.
 *
 * Ciclo de vida de la clave de idempotencia (UUID v4 por intento de pago):
 * - Se REUTILIZA ante un error de red, un 409 PAYMENT_IN_PROGRESS o un error de
 *   servidor sin respuesta clara: el backend responde con el mismo resultado y
 *   nunca cobra dos veces.
 * - Se RENUEVA tras un rechazo 402, PAYMENT_ATTEMPT_EXPIRED / COMPENSATED,
 *   PAYMENT_PERSISTENCE_ERROR y cualquier otro error definitivo, tras un pago
 *   aprobado y cuando el usuario cambia el medio de pago.
 * Incluye anti-doble-envío: mientras hay una petición en curso se ignoran los clics.
 */
import { useCallback, useRef, useState } from 'react';
import { paymentService } from '../services/paymentService';
import type {
  AcceptAndPayResponse,
  PaymentMethodCode,
  PaymentUiError,
} from '../types/payment';
import { shouldReuseIdempotencyKey, toPaymentUiError } from '../types/payment';
import { generateIdempotencyKey } from '../utils/idempotencyKey';

export type AcceptAndPayStatus = 'idle' | 'paying' | 'success' | 'error';

export interface UseAcceptAndPayResult {
  readonly status: AcceptAndPayStatus;
  readonly error: PaymentUiError | null;
  readonly result: AcceptAndPayResponse | null;
  /**
   * Devuelve el pago aprobado o `null` si falló o se ignoró un segundo intento
   * concurrente. El monto y el pagador no se envían: salen del servidor.
   */
  readonly pay: (
    requestId: number,
    quotationId: number,
    paymentMethodCode: PaymentMethodCode,
  ) => Promise<AcceptAndPayResponse | null>;
  /** Limpia el estado y descarta la clave para una operación nueva. */
  readonly reset: () => void;
}

export function useAcceptAndPay(): UseAcceptAndPayResult {
  const [status, setStatus] = useState<AcceptAndPayStatus>('idle');
  const [error, setError] = useState<PaymentUiError | null>(null);
  const [result, setResult] = useState<AcceptAndPayResponse | null>(null);
  const isPayingRef = useRef(false);
  const keyRef = useRef<string | null>(null);
  const keyMethodRef = useRef<PaymentMethodCode | null>(null);
  const keyQuotationRef = useRef<number | null>(null);

  const discardKey = useCallback((): void => {
    keyRef.current = null;
    keyMethodRef.current = null;
    keyQuotationRef.current = null;
  }, []);

  const reset = useCallback((): void => {
    if (isPayingRef.current) {
      return;
    }
    discardKey();
    setStatus('idle');
    setError(null);
    setResult(null);
  }, [discardKey]);

  const pay = useCallback(
    async (
      requestId: number,
      quotationId: number,
      paymentMethodCode: PaymentMethodCode,
    ): Promise<AcceptAndPayResponse | null> => {
      if (isPayingRef.current) {
        return null;
      }

      // Un medio o una cotización distintos son un intento nuevo: clave nueva.
      if (
        keyRef.current === null ||
        keyMethodRef.current !== paymentMethodCode ||
        keyQuotationRef.current !== quotationId
      ) {
        keyRef.current = generateIdempotencyKey();
        keyMethodRef.current = paymentMethodCode;
        keyQuotationRef.current = quotationId;
      }

      isPayingRef.current = true;
      setStatus('paying');
      setError(null);

      try {
        const response = await paymentService.acceptAndPay(requestId, quotationId, {
          idempotencyKey: keyRef.current,
          paymentMethodCode,
        });
        discardKey();
        setResult(response);
        setStatus('success');
        return response;
      } catch (cause: unknown) {
        const uiError = toPaymentUiError(cause);
        if (!shouldReuseIdempotencyKey(uiError)) {
          discardKey();
        }
        setError(uiError);
        setStatus('error');
        return null;
      } finally {
        isPayingRef.current = false;
      }
    },
    [discardKey],
  );

  return { status, error, result, pay, reset };
}
