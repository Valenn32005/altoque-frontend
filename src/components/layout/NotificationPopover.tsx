import type { AppNotification } from '../../types/notification';
import { NotificationCard } from './NotificationCard';
import { notificationTheme } from '../../utils/notificationTheme';

interface NotificationPopoverProps {
  /** Notificaciones a listar, ya ordenadas de la más nueva a la más vieja. */
  notifications: readonly AppNotification[];
  unreadCount: number;
  status: 'idle' | 'loading' | 'success' | 'error';
  onMarkAllRead: () => Promise<void>;
  onClickNotification: (notification: AppNotification) => void;
  onActionNotification?: (notification: AppNotification, to: string) => void;
  onNavigateToHistory: () => void;
  onRetry: () => void;
  role?: string;
}

/**
 * Panel desplegable de la campana: acceso rápido puramente cronológico, sin filtros. Los filtros
 * por categoría viven solo en la página completa de notificaciones (`/notificaciones`).
 */
export function NotificationPopover({
  notifications,
  unreadCount,
  status,
  onMarkAllRead,
  onClickNotification,
  onActionNotification,
  onNavigateToHistory,
  onRetry,
  role,
}: NotificationPopoverProps) {
  const theme = notificationTheme(role);
  return (
    <div
      data-testid="notification-panel"
      className="absolute right-0 top-12 z-50 w-84 sm:w-96 rounded-card border border-brand-line bg-white shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-100"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-brand-line">
        <h2 className="text-sm font-bold text-brand-ink">Notificaciones</h2>
        {unreadCount > 0 && (
          <button
            type="button"
            data-testid="notification-mark-all"
            onClick={() => void onMarkAllRead()}
            className={`text-xs font-semibold ${theme.link} hover:underline`}
          >
            Marcar todas como leídas
          </button>
        )}
      </div>

      {/* Body List */}
      <div className="max-h-[360px] overflow-y-auto divide-y divide-brand-line">
        {status === 'loading' && (
          <div className="px-4 py-8 text-center text-xs text-brand-muted">
            Cargando notificaciones...
          </div>
        )}

        {status === 'error' && (
          <div className="px-4 py-8 text-center text-xs text-brand-muted">
            No se pudieron cargar las notificaciones.{' '}
            <button
              type="button"
              onClick={onRetry}
              className={`font-semibold ${theme.link} hover:underline focus:outline-none focus-visible:ring-2 ${theme.focusRing}`}
            >
              Reintentar
            </button>
          </div>
        )}

        {status === 'success' && notifications.length === 0 && (
          <div
            data-testid="notification-empty-state"
            className="px-4 py-10 text-center text-xs text-brand-muted"
          >
            No tenés notificaciones.
          </div>
        )}

        {status === 'success' &&
          notifications.map((notification) => (
            <NotificationCard
              key={notification.id}
              notification={notification}
              onClick={onClickNotification}
              onAction={onActionNotification}
              role={role}
            />
          ))}
      </div>

      {/* Footer */}
      <div className="p-3 border-t border-brand-line bg-white flex justify-center">
        <button
          type="button"
          data-testid="notification-view-all-button"
          onClick={onNavigateToHistory}
          className={`rounded-full border px-5 py-1.5 text-xs font-semibold transition focus:outline-none focus-visible:ring-2 ${theme.outlineButton}`}
        >
          Ver todas las notificaciones
        </button>
      </div>
    </div>
  );
}
