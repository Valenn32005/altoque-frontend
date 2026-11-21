import { Check, Megaphone, Trash2 } from 'lucide-react';
import type { AppNotification } from '../../types/notification';

interface PlatformNoticeBannerProps {
  readonly notification: AppNotification;
  /** Se invoca al abrir el aviso (marca como leído y navega a su destino). */
  readonly onOpen: (notification: AppNotification) => void;
  readonly onMarkRead: (notification: AppNotification) => void;
  readonly onDelete: (notification: AppNotification) => void;
  readonly formatDate: (iso: string) => string;
}

/**
 * Cartel amarillo y blanco para los avisos oficiales de la plataforma. Se distingue a simple vista
 * de las notificaciones comunes de la bandeja (solicitudes, chats, pagos).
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
    <div
      data-testid={`platform-notice-${notification.id}`}
      role="group"
      aria-label={`Aviso de AlToque: ${notification.title}`}
      className="overflow-hidden rounded-card border-2 border-brand-warning-line bg-white shadow-sm"
    >
      <div className="flex items-center justify-between gap-2 bg-brand-warning-tint px-4 py-2">
        <span className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wide text-brand-warning-ink">
          <Megaphone className="h-4 w-4" aria-hidden="true" />
          Aviso de AlToque
        </span>
        {unread && (
          <span className="rounded-full bg-brand-warning px-2 py-0.5 text-xs font-bold uppercase tracking-wide text-white">
            Nuevo
          </span>
        )}
      </div>

      <div className="flex items-start gap-3 px-4 py-3">
        <button
          type="button"
          onClick={() => onOpen(notification)}
          className="min-w-0 flex-1 rounded text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-warning"
        >
          <span className="block text-sm font-bold text-brand-ink">{notification.title}</span>
          <span className="mt-1 block text-sm text-brand-ink/80">{notification.message}</span>
          <time className="mt-2 block text-xs text-brand-muted" dateTime={notification.createdAt}>
            {formatDate(notification.createdAt)}
          </time>
        </button>

        <div className="flex flex-shrink-0 items-center gap-1">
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
      </div>
    </div>
  );
}
