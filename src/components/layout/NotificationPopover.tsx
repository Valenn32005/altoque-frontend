import type { AppNotification, NotificationCategory } from '../../types/notification';
import type { CategoryTabConfig } from '../../utils/notificationUtils';
import { NotificationCard } from './NotificationCard';
import { NotificationCategoryPills } from './NotificationCategoryPills';

interface NotificationPopoverProps {
  notifications: readonly AppNotification[];
  unreadCount: number;
  status: 'idle' | 'loading' | 'success' | 'error';
  selectedCategory: NotificationCategory;
  onSelectCategory: (category: NotificationCategory) => void;
  categoryCounts: Record<NotificationCategory, number>;
  onMarkAllRead: () => Promise<void>;
  onClickNotification: (notification: AppNotification) => void;
  onNavigateToHistory: () => void;
  onRetry: () => void;
  categories?: readonly CategoryTabConfig[];
  role?: string;
}

export function NotificationPopover({
  notifications,
  unreadCount,
  status,
  selectedCategory,
  onSelectCategory,
  categoryCounts,
  onMarkAllRead,
  onClickNotification,
  onNavigateToHistory,
  onRetry,
  categories,
  role,
}: NotificationPopoverProps) {
  return (
    <div
      data-testid="notification-panel"
      className="absolute right-0 top-12 z-50 w-84 sm:w-96 rounded-2xl border border-brand-line bg-white shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-100"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-brand-line">
        <h2 className="text-sm font-bold text-brand-ink">Notificaciones</h2>
        {unreadCount > 0 && (
          <button
            type="button"
            data-testid="notification-mark-all"
            onClick={() => void onMarkAllRead()}
            className="text-xs font-semibold text-brand-blue hover:underline"
          >
            Marcar todas como leídas
          </button>
        )}
      </div>

      {/* Tabs / Pills */}
      <NotificationCategoryPills
        selectedCategory={selectedCategory}
        onSelectCategory={onSelectCategory}
        categoryCounts={categoryCounts}
        categories={categories}
      />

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
              className="font-semibold text-brand-blue hover:underline"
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
            No tenés notificaciones en esta categoría.
          </div>
        )}

        {status === 'success' &&
          notifications.map((notification) => (
            <NotificationCard
              key={notification.id}
              notification={notification}
              onClick={onClickNotification}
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
          className="rounded-full border border-brand-green px-5 py-1.5 text-xs font-semibold text-brand-green transition hover:bg-brand-green-tint"
        >
          Ver todas las notificaciones
        </button>
      </div>
    </div>
  );
}
