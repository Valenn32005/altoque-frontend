/**
 * Referencia visual del trabajo dentro del modal de calificación (US 6/US 7).
 *
 * Evita calificaciones cruzadas cuando hay varios trabajos finalizados: muestra
 * el título (obligatorio), el oficio, la fecha de finalización y el ID visible
 * de la solicitud. Los campos opcionales ausentes se omiten por completo: la
 * tarjeta nunca muestra "undefined", "null" ni filas vacías.
 */
import { DATE_FALLBACK, formatSolicitudDate } from '../../utils/solicitudFormat';

export type RatingJobTone = 'client' | 'professional';

export interface RatingJobInfo {
  /** ID de la solicitud visible para el usuario. */
  readonly serviceRequestId?: number | null;
  /** Título del trabajo: único dato obligatorio de la tarjeta. */
  readonly title: string;
  /** Oficio/categoría de la solicitud. */
  readonly tradeName?: string | null;
  /** Instante ISO 8601 de finalización/cierre del trabajo. */
  readonly completedAt?: string | null;
  /** Color de acento según el rol que califica. */
  readonly tone?: RatingJobTone;
}

function hasText(value: string | null | undefined): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isValidId(value: number | null | undefined): value is number {
  return (
    typeof value === 'number' &&
    Number.isSafeInteger(value) &&
    value > 0
  );
}

export function RatingJobCard({
  serviceRequestId,
  title,
  tradeName,
  completedAt,
  tone,
}: RatingJobInfo) {
  const safeTitle = hasText(title) ? title.trim() : 'Servicio sin título';
  const showId = isValidId(serviceRequestId);
  const showTrade = hasText(tradeName);
  const formattedDate = hasText(completedAt)
    ? formatSolicitudDate(completedAt)
    : DATE_FALLBACK;
  const showDate = formattedDate !== DATE_FALLBACK;

  const accent =
    tone === 'professional'
      ? 'border-brand-blue/30 bg-brand-blue-tint/40'
      : tone === 'client'
        ? 'border-brand-green/30 bg-brand-green-tint/40'
        : 'border-brand-line bg-brand-ice/50';

  return (
    <section
      aria-label="Trabajo que estás calificando"
      data-testid="rating-job-card"
      className={`mt-3 rounded-card border p-3 ${accent}`}
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-brand-muted">
          Trabajo
        </span>
        {showId && (
          <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-brand-ink ring-1 ring-brand-line">
            #{serviceRequestId}
          </span>
        )}
      </div>

      <p
        className="mt-1 line-clamp-2 break-words text-sm font-semibold leading-snug text-brand-ink"
        title={safeTitle}
      >
        {safeTitle}
      </p>

      {(showTrade || showDate) && (
        <dl className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
          {showTrade && (
            <div className="flex min-w-0 items-center gap-1.5">
              <dt className="text-brand-muted">Oficio</dt>
              <dd className="truncate font-medium text-brand-ink">
                {tradeName.trim()}
              </dd>
            </div>
          )}
          {showDate && (
            <div className="flex items-center gap-1.5">
              <dt className="text-brand-muted">Finalizado</dt>
              <dd className="font-medium text-brand-ink">{formattedDate}</dd>
            </div>
          )}
        </dl>
      )}
    </section>
  );
}
