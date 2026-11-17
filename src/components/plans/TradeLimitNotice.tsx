import { Link } from 'react-router-dom';
import { PLANS_PATH } from '../../constants/routes';
import { UPGRADE_CTA_LABEL } from '../../utils/planBenefits';

export interface TradeLimitNoticeProps {
  /** Texto del límite; `null` oculta el aviso. */
  readonly notice: string | null;
  /** Solo en contextos autenticados: registro nunca muestra CTA. */
  readonly showUpgradeCta?: boolean;
  /** Mensaje del backend ante un 409: se muestra tal cual. */
  readonly error?: string | null;
}

/** Aviso de límite de oficios por plan, opcionalmente con CTA a `/planes`. */
export function TradeLimitNotice({
  notice,
  showUpgradeCta = false,
  error = null,
}: TradeLimitNoticeProps) {
  if (notice === null && error === null) return null;

  return (
    <div
      role="status"
      data-testid="trade-limit-notice"
      className="mt-3 rounded-card border border-brand-warning-line bg-brand-warning-tint p-3 text-sm text-brand-warning-ink"
    >
      <p>{error ?? notice}</p>
      {showUpgradeCta && (
        <Link
          to={PLANS_PATH}
          className="mt-2 inline-block font-semibold text-brand-blue underline hover:no-underline"
        >
          {UPGRADE_CTA_LABEL}
        </Link>
      )}
    </div>
  );
}
