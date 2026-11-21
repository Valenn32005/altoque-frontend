import { Check, Info, Trash2 } from 'lucide-react';
import type { AppNotification } from '../../types/notification';

interface PlatformNoticeBannerProps {
  readonly notification: AppNotification;
  /** Se invoca al abrir el aviso (marca como leído y navega a su destino). */
  readonly onOpen: (notification: AppNotification) => void;
  readonly onMarkRead: (notification: AppNotification) => void;
  readonly onDelete: (notification: AppNotification) => void;
  readonly formatDate: (iso: string) => string;
}

/** Etiqueta chica sobre el título, según el tipo de aviso. */
function eyebrowFor(type: string): string {
  switch (type) {
    case 'PLATFORM_COMMISSION_UPDATED':
      return 'Cambio de comisión';
    case 'PLATFORM_PLANS_UPDATED':
      return 'Cambio de precios';
    default:
      return 'Novedad de la plataforma';
  }
}

/**
 * Card amarilla y blanca para los avisos oficiales de la plataforma, con el formato de los mails
 * de AlToque: encabezado de marca, etiqueta, título, texto y pie. Se distingue a simple vista de
 * las notificaciones comunes de la bandeja.
 */
export function PlatformNoticeBanner({
  notification,
  onOpen,
  onMarkRead,
  onDelete,
  formatDate,
}: PlatformNoticeBannerProps) {
  const unread = notification.readAt === null;

  return (
    <article
      data-testid={`platform-notice-${notification.id}`}
      aria-label={`Aviso de AlToque: ${notification.title}`}
      className="mx-auto w-full max-w-2xl overflow-hidden rounded-2xl border border-brand-warning-line bg-white shadow-md"
    >
      <header className="flex items-center justify-between gap-3 bg-brand-warning-line px-6 py-4">
        <span className="font-heading text-lg font-extrabold tracking-tight text-brand-warning-ink">
          AlToque
        </span>
        <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-brand-warning-ink">
          {unread ? 'Aviso nuevo' : 'Aviso de AlToque'}
        </span>
      </header>

      <div className="px-6 pb-2 pt-5">
        <p className="text-xs font-extrabold uppercase tracking-wider text-brand-warning">
          {eyebrowFor(notification.type)}
        </p>
        <button
          type="button"
          onClick={() => onOpen(notification)}
          className="mt-1 block w-full rounded text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-warning"
        >
          <span className="block font-heading text-xl font-extrabold leading-snug text-brand-ink sm:text-2xl">
            {notification.title}
          </span>
          <span className="mt-3 block text-sm leading-relaxed text-brand-ink/80">
            {notification.message}
          </span>
        </button>

        <div className="mt-4 flex items-start gap-2 rounded-xl bg-brand-warning-tint px-4 py-3 text-sm text-brand-warning-ink">
          <Info className="mt-0.5 h-4 w-4 flex-shrink-0" aria-hidden="true" />
          <span>Este aviso lo envía AlToque a todos los profesionales de la plataforma.</span>
        </div>
      </div>

      <footer className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-brand-line px-6 py-3">
        <div className="text-xs text-brand-muted">
          <p className="font-semibold text-brand-ink">AlToque · Marketplace de servicios</p>
          <time dateTime={notification.createdAt}>{formatDate(notification.createdAt)}</time>
          <span> · Mensaje automático</span>
        </div>

        <div className="flex items-center gap-1">
          {unread && (
            <button
              type="button"
              aria-label={`Marcar como leída: ${notification.title}`}
              onClick={() => onMarkRead(notification)}
              className="rounded-full p-2 text-brand-warning-ink hover:bg-brand-warning-tint focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-warning"
            >
              <Check size={18} aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            aria-label={`Eliminar notificación: ${notification.title}`}
            data-testid={`notification-delete-${notification.id}`}
            onClick={() => onDelete(notification)}
            className="rounded-full p-2 text-brand-muted transition hover:bg-brand-red-tint hover:text-brand-red focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-red"
          >
            <Trash2 size={16} aria-hidden="true" />
          </button>
        </div>
      </footer>
    </article>
  );
}
