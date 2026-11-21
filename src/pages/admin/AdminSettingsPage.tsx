import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { DoubleConfirmDialog } from '../../components/admin/DoubleConfirmDialog';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { useCommissionRate } from '../../hooks/useCommissionRate';
import {
  PLATFORM_CONFIG_ERROR_MESSAGES,
  platformConfigService,
  type PlanPriceInput,
} from '../../services/platformConfigService';
import type { SubscriptionPlan } from '../../types/subscription';
import { parseMoneyAmount, sanitizeMoneyInput } from '../../utils/moneyAmount';
import { formatCommissionPercent } from '../../utils/visitCostCommission';

/** Porcentaje con hasta 2 decimales (la tasa se guarda con 4: 12,34 % = 0.1234). */
const PERCENT_PATTERN = /^\d{1,3}(\.\d{1,2})?$/;

const currencyFormatter = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  maximumFractionDigits: 2,
});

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

/** `12500` → `"12500"`, `12500.5` → `"12500,5"`: texto editable de un precio. */
function priceToText(price: number): string {
  return String(price).replace('.', ',');
}

const NOTICE_STYLE = 'text-sm font-medium';

interface CommissionRateFormProps {
  /** Tasa vigente: valor inicial del campo. */
  commissionRate: number;
  onSaved: (rate: number) => void;
}

/**
 * Formulario de la comisión. Se monta recién cuando la tasa está cargada, así el campo arranca con
 * el valor vigente sin un render intermedio vacío. Guardar pide una doble confirmación.
 */
function CommissionRateForm({ commissionRate, onSaved }: CommissionRateFormProps) {
  const [percentText, setPercentText] = useState(() => rateToPercentText(commissionRate));
  const [fieldError, setFieldError] = useState<string | undefined>(undefined);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [pendingRate, setPendingRate] = useState<number | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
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
    setFieldError(nextFieldError);
    if (rate === null || nextFieldError !== undefined) return;
    setPendingRate(rate);
  };

  const confirm = async () => {
    if (pendingRate === null) return;
    setIsSaving(true);
    try {
      const saved = await platformConfigService.updateCommissionRate(pendingRate);
      onSaved(saved);
      setPercentText(rateToPercentText(saved));
      setSuccessMessage(
        `Comisión actualizada al ${formatCommissionPercent(saved)}. Los profesionales recibieron la notificación.`,
      );
    } catch (err: unknown) {
      setSaveError(err instanceof Error ? err.message : PLATFORM_CONFIG_ERROR_MESSAGES.SAVE);
    } finally {
      setIsSaving(false);
      setPendingRate(null);
    }
  };

  return (
    <>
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

        {saveError && (
          <p role="alert" className={`${NOTICE_STYLE} text-brand-red`}>
            {saveError}
          </p>
        )}
        {successMessage && (
          <p role="status" className={`${NOTICE_STYLE} text-brand-green-dark`}>
            {successMessage}
          </p>
        )}

        <Button type="submit" variant="secondary" disabled={isSaving}>
          Guardar comisión
        </Button>
      </form>

      <DoubleConfirmDialog
        isOpen={pendingRate !== null}
        title="Revisá el cambio de comisión"
        summary={
          pendingRate !== null && (
            <p>
              La comisión pasa de <strong>{formatCommissionPercent(commissionRate)}</strong> a{' '}
              <strong>{formatCommissionPercent(pendingRate)}</strong>.
            </p>
          )
        }
        warning="Se va a cambiar la comisión de la plataforma y todos los profesionales recibirán una notificación automática con el cambio. Aplica a los pagos que se confirmen de ahora en adelante."
        confirmLabel="Sí, cambiar comisión y notificar"
        isSubmitting={isSaving}
        onCancel={() => setPendingRate(null)}
        onConfirm={() => void confirm()}
      />
    </>
  );
}

interface PlanDraft {
  monthly: string;
  annual: string;
}

interface PlanPricesFormProps {
  plans: readonly SubscriptionPlan[];
  onSaved: (plans: SubscriptionPlan[]) => void;
}

/**
 * Precios de todos los planes premium en un único formulario: se guardan juntos y con una sola
 * doble confirmación, nunca plan por plan.
 */
function PlanPricesForm({ plans, onSaved }: PlanPricesFormProps) {
  const [drafts, setDrafts] = useState<Record<string, PlanDraft>>(() =>
    Object.fromEntries(
      plans.map((plan) => [
        plan.code,
        { monthly: priceToText(plan.monthlyPrice), annual: priceToText(plan.annualPrice) },
      ]),
    ),
  );
  const [formError, setFormError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [pending, setPending] = useState<PlanPriceInput[] | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const updateDraft = (code: string, field: keyof PlanDraft, value: string) => {
    setDrafts((current) => ({
      ...current,
      [code]: { ...current[code], [field]: sanitizeMoneyInput(value, 8) },
    }));
    setFormError(null);
    setSuccessMessage(null);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaveError(null);
    setSuccessMessage(null);

    const prices: PlanPriceInput[] = [];
    for (const plan of plans) {
      const draft = drafts[plan.code];
      const monthly = parseMoneyAmount(draft?.monthly ?? '');
      const annual = parseMoneyAmount(draft?.annual ?? '');
      if (monthly === null || annual === null) {
        setFormError(PLATFORM_CONFIG_ERROR_MESSAGES.PLANS_INVALID);
        return;
      }
      prices.push({ code: plan.code, monthlyPrice: monthly, annualPrice: annual });
    }

    const changed = prices.some((price) => {
      const plan = plans.find((item) => item.code === price.code);
      return plan?.monthlyPrice !== price.monthlyPrice || plan?.annualPrice !== price.annualPrice;
    });
    if (!changed) {
      setFormError(PLATFORM_CONFIG_ERROR_MESSAGES.PLANS_SAME);
      return;
    }
    setFormError(null);
    setPending(prices);
  };

  const confirm = async () => {
    if (pending === null) return;
    setIsSaving(true);
    try {
      const saved = await platformConfigService.updatePlanPrices(pending);
      onSaved(saved);
      setDrafts(
        Object.fromEntries(
          saved.map((plan) => [
            plan.code,
            { monthly: priceToText(plan.monthlyPrice), annual: priceToText(plan.annualPrice) },
          ]),
        ),
      );
      setSuccessMessage('Precios actualizados. Los profesionales recibieron la notificación.');
    } catch (err: unknown) {
      setSaveError(err instanceof Error ? err.message : PLATFORM_CONFIG_ERROR_MESSAGES.PLANS_SAVE);
    } finally {
      setIsSaving(false);
      setPending(null);
    }
  };

  return (
    <>
      <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-5">
        {plans.map((plan) => (
          <fieldset key={plan.code} className="rounded-lg border border-brand-line p-4">
            <legend className="px-1 text-sm font-bold text-brand-ink">{plan.name}</legend>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                id={`admin-plan-${plan.code}-monthly`}
                label="Precio mensual ($)"
                type="text"
                inputMode="decimal"
                value={drafts[plan.code]?.monthly ?? ''}
                onChange={(event) => updateDraft(plan.code, 'monthly', event.target.value)}
                helperText={`Vigente: ${currencyFormatter.format(plan.monthlyPrice)}`}
                disabled={isSaving}
              />
              <Input
                id={`admin-plan-${plan.code}-annual`}
                label="Precio anual ($)"
                type="text"
                inputMode="decimal"
                value={drafts[plan.code]?.annual ?? ''}
                onChange={(event) => updateDraft(plan.code, 'annual', event.target.value)}
                helperText={`Vigente: ${currencyFormatter.format(plan.annualPrice)}`}
                disabled={isSaving}
              />
            </div>
          </fieldset>
        ))}

        {formError && (
          <p role="alert" className={`${NOTICE_STYLE} text-brand-red`}>
            {formError}
          </p>
        )}
        {saveError && (
          <p role="alert" className={`${NOTICE_STYLE} text-brand-red`}>
            {saveError}
          </p>
        )}
        {successMessage && (
          <p role="status" className={`${NOTICE_STYLE} text-brand-green-dark`}>
            {successMessage}
          </p>
        )}

        <Button type="submit" variant="secondary" disabled={isSaving}>
          Guardar precios de los planes
        </Button>
      </form>

      <DoubleConfirmDialog
        isOpen={pending !== null}
        title="Revisá los nuevos precios"
        summary={
          pending !== null && (
            <ul className="space-y-2">
              {pending.map((price) => {
                const plan = plans.find((item) => item.code === price.code);
                if (!plan) return null;
                return (
                  <li key={price.code}>
                    <strong>{plan.name}</strong>
                    <br />
                    Mensual: {currencyFormatter.format(plan.monthlyPrice)} →{' '}
                    {currencyFormatter.format(price.monthlyPrice)}
                    <br />
                    Anual: {currencyFormatter.format(plan.annualPrice)} →{' '}
                    {currencyFormatter.format(price.annualPrice)}
                  </li>
                );
              })}
            </ul>
          )
        }
        warning="Se van a cambiar los precios de todos los planes premium y todos los profesionales recibirán una notificación automática con los nuevos valores. Rigen para las próximas suscripciones y renovaciones."
        confirmLabel="Sí, cambiar precios y notificar"
        isSubmitting={isSaving}
        onCancel={() => setPending(null)}
        onConfirm={() => void confirm()}
      />
    </>
  );
}

const SECTION_CLASS = 'max-w-xl rounded-card border border-brand-line bg-white p-6 shadow-sm';

/** Panel de administración: precios globales de la plataforma (comisión y planes premium). */
export function AdminSettingsPage() {
  const { commissionRate, isLoading, error: loadError, retry, setCommissionRate } =
    useCommissionRate();

  const [plans, setPlans] = useState<SubscriptionPlan[] | null>(null);
  const [plansLoading, setPlansLoading] = useState(true);
  const [plansError, setPlansError] = useState<string | null>(null);

  const loadPlans = useCallback(async () => {
    setPlansLoading(true);
    setPlansError(null);
    try {
      setPlans(await platformConfigService.getPremiumPlans());
    } catch (err: unknown) {
      setPlansError(err instanceof Error ? err.message : PLATFORM_CONFIG_ERROR_MESSAGES.PLANS_LOAD);
    } finally {
      setPlansLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPlans();
  }, [loadPlans]);

  return (
    <AdminLayout>
      <div className="space-y-8">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-brand-ink tracking-tight">
            Configuración de precios
          </h1>
          <p className="mt-1 text-sm text-brand-muted">
            Ajustá la comisión de la plataforma y los precios de los planes premium. Cada cambio pide
            una doble confirmación y avisa a los profesionales con un mensaje automático.
          </p>
        </div>

        <section aria-labelledby="commission-heading" className={SECTION_CLASS}>
          <h2 id="commission-heading" className="font-heading text-lg font-bold text-brand-ink">
            Comisión de la plataforma
          </h2>
          <p className="mt-1 text-sm text-brand-muted">
            Porcentaje que AlToque retiene de cada cobro del profesional. El cambio aplica a los
            pagos que se confirmen de ahora en adelante; los pagos y liquidaciones ya registrados
            conservan su comisión.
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

        <section aria-labelledby="plans-heading" className={SECTION_CLASS}>
          <h2 id="plans-heading" className="font-heading text-lg font-bold text-brand-ink">
            Planes premium
          </h2>
          <p className="mt-1 text-sm text-brand-muted">
            Los precios de todos los planes se modifican juntos. Rigen para las próximas
            suscripciones y renovaciones.
          </p>

          {plansLoading && <p className="mt-4 text-sm text-brand-muted">Cargando planes…</p>}

          {!plansLoading && plansError && (
            <div className="mt-4 space-y-3">
              <p role="alert" className="text-sm font-medium text-brand-red">
                {plansError}
              </p>
              <Button type="button" variant="outline" size="sm" onClick={() => void loadPlans()}>
                Reintentar
              </Button>
            </div>
          )}

          {!plansLoading && !plansError && plans !== null && (
            <PlanPricesForm plans={plans} onSaved={setPlans} />
          )}
        </section>
      </div>
    </AdminLayout>
  );
}
