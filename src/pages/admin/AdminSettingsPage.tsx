import { useState, type FormEvent } from 'react';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { useCommissionRate } from '../../hooks/useCommissionRate';
import {
  PLATFORM_CONFIG_ERROR_MESSAGES,
  PROFESSIONAL_MESSAGE_MAX_LENGTH,
  platformConfigService,
} from '../../services/platformConfigService';
import { formatCommissionPercent } from '../../utils/visitCostCommission';

/** Porcentaje con hasta 2 decimales (la tasa se guarda con 4: 12,34 % = 0.1234). */
const PERCENT_PATTERN = /^\d{1,3}(\.\d{1,2})?$/;

/** `0.125` → `"12.5"`: valor del input a partir de la tasa. */
function rateToPercentText(rate: number): string {
  return String(Math.round(rate * 10000) / 100);
}

/** `"12,5"` → `0.125`, o `null` si no es un porcentaje válido (0 < % <= 100, hasta 2 decimales). */
function parsePercentToRate(raw: string): number | null {
  const text = raw.trim().replace(',', '.');
  if (!PERCENT_PATTERN.test(text)) return null;
  const percent = Number(text);
  if (percent <= 0 || percent > 100) return null;
  return Math.round(percent * 100) / 10000;
}

interface CommissionRateFormProps {
  /** Tasa vigente: valor inicial del campo. */
  commissionRate: number;
  onSaved: (rate: number) => void;
}

/**
 * Formulario de la comisión. Se monta recién cuando la tasa está cargada, así el campo arranca con
 * el valor vigente sin un render intermedio vacío.
 */
function CommissionRateForm({ commissionRate, onSaved }: CommissionRateFormProps) {
  const [percentText, setPercentText] = useState(() => rateToPercentText(commissionRate));
  const [fieldError, setFieldError] = useState<string | undefined>(undefined);
  const [professionalMessage, setProfessionalMessage] = useState('');
  const [messageError, setMessageError] = useState<string | undefined>(undefined);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaveError(null);
    setSuccessMessage(null);

    const rate = parsePercentToRate(percentText);
    const nextFieldError =
      rate === null
        ? PLATFORM_CONFIG_ERROR_MESSAGES.INVALID
        : rate === commissionRate
          ? PLATFORM_CONFIG_ERROR_MESSAGES.SAME_RATE
          : undefined;
    const message = professionalMessage.trim();
    const nextMessageError =
      message === '' ? PLATFORM_CONFIG_ERROR_MESSAGES.MESSAGE_REQUIRED : undefined;
    setFieldError(nextFieldError);
    setMessageError(nextMessageError);
    if (rate === null || nextFieldError !== undefined || nextMessageError !== undefined) {
      return;
    }

    setIsSaving(true);
    try {
      const saved = await platformConfigService.updateCommissionRate(rate, message);
      onSaved(saved);
      setPercentText(rateToPercentText(saved));
      setProfessionalMessage('');
      setSuccessMessage(
        `Comisión actualizada al ${formatCommissionPercent(saved)}. Los profesionales recibieron la notificación con tu mensaje.`
      );
    } catch (err: unknown) {
      setSaveError(err instanceof Error ? err.message : PLATFORM_CONFIG_ERROR_MESSAGES.SAVE);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-4">
      <p className="text-sm text-brand-ink">
        Comisión vigente:{' '}
        <strong data-testid="current-commission">{formatCommissionPercent(commissionRate)}</strong>
      </p>

      <Input
        id="admin-commission-percent"
        label="Comisión (%)"
        type="text"
        inputMode="decimal"
        required
        value={percentText}
        onChange={(event) => {
          setPercentText(event.target.value);
          setFieldError(undefined);
          setSuccessMessage(null);
        }}
        error={fieldError}
        helperText="Mayor a 0 y hasta 100, con hasta dos decimales. Ej. 10 o 12,5."
        disabled={isSaving}
      />

      <div className="flex flex-col gap-1">
        <label htmlFor="admin-commission-message" className="text-sm font-medium text-brand-ink">
          Mensaje para los profesionales
          <span className="ml-0.5 text-brand-red" aria-hidden="true">
            *
          </span>
        </label>
        <textarea
          id="admin-commission-message"
          required
          rows={4}
          maxLength={PROFESSIONAL_MESSAGE_MAX_LENGTH}
          value={professionalMessage}
          onChange={(event) => {
            setProfessionalMessage(event.target.value);
            setMessageError(undefined);
            setSuccessMessage(null);
          }}
          aria-invalid={messageError ? true : undefined}
          aria-describedby={
            messageError ? 'admin-commission-message-error' : 'admin-commission-message-helper'
          }
          disabled={isSaving}
          placeholder="Ej. Ajustamos la comisión para sumar nuevas funciones de pago."
          className={`w-full rounded-lg border px-3 py-2 text-sm text-brand-ink shadow-sm transition-colors placeholder:text-brand-muted focus:outline-none focus:ring-2 focus:ring-offset-0 disabled:cursor-not-allowed disabled:bg-brand-ice ${
            messageError
              ? 'border-brand-red focus:border-brand-red focus:ring-brand-red/30'
              : 'border-brand-line focus:border-brand-blue focus:ring-brand-blue'
          }`}
        />
        {messageError ? (
          <p
            id="admin-commission-message-error"
            role="alert"
            className="text-xs font-medium text-brand-red"
          >
            {messageError}
          </p>
        ) : (
          <p id="admin-commission-message-helper" className="text-xs text-brand-muted">
            Obligatorio. Todos los profesionales lo reciben en sus notificaciones junto con el
            porcentaje anterior y el nuevo.
          </p>
        )}
      </div>

      {saveError && (
        <p role="alert" className="text-sm font-medium text-brand-red">
          {saveError}
        </p>
      )}
      {successMessage && (
        <p role="status" className="text-sm font-medium text-brand-green-dark">
          {successMessage}
        </p>
      )}

      <Button type="submit" variant="secondary" isLoading={isSaving}>
        {isSaving ? 'Guardando…' : 'Guardar comisión'}
      </Button>
    </form>
  );
}

/** Panel de administración: configuración global de la plataforma (comisión por uso). */
export function AdminSettingsPage() {
  const { commissionRate, isLoading, error: loadError, retry, setCommissionRate } =
    useCommissionRate();

  return (
    <AdminLayout>
      <div className="space-y-8">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-brand-ink tracking-tight">
            Configuración de la plataforma
          </h1>
          <p className="mt-1 text-sm text-brand-muted">
            Ajustá los parámetros globales que aplican a todos los usuarios.
          </p>
        </div>

        <section
          aria-labelledby="commission-heading"
          className="max-w-xl rounded-card border border-brand-line bg-white p-6 shadow-sm"
        >
          <h2 id="commission-heading" className="font-heading text-lg font-bold text-brand-ink">
            Comisión de la plataforma
          </h2>
          <p className="mt-1 text-sm text-brand-muted">
            Porcentaje que AlToque retiene de cada cobro del profesional. El cambio aplica a los
            pagos que se confirmen de ahora en adelante; los pagos y liquidaciones ya registrados
            conservan su comisión. Al guardarlo se notifica a todos los profesionales.
          </p>

          {isLoading && <p className="mt-4 text-sm text-brand-muted">Cargando comisión vigente…</p>}

          {!isLoading && loadError && (
            <div className="mt-4 space-y-3">
              <p role="alert" className="text-sm font-medium text-brand-red">
                {loadError}
              </p>
              <Button type="button" variant="outline" size="sm" onClick={retry}>
                Reintentar
              </Button>
            </div>
          )}

          {!isLoading && !loadError && commissionRate !== null && (
            <CommissionRateForm commissionRate={commissionRate} onSaved={setCommissionRate} />
          )}
        </section>
      </div>
    </AdminLayout>
  );
}
