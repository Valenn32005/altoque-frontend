import { useNavigate } from 'react-router-dom';
import { CheckCheck } from 'lucide-react';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { NotificationCard } from '../components/layout/NotificationCard';
import { NotificationCategoryPills } from '../components/layout/NotificationCategoryPills';
import { useNotifications } from '../hooks/useNotifications';
import { chatConversationPath } from '../constants/routes';
import type { AppNotification } from '../types/notification';

export function NotificationsPage() {
  const {
    status,
    filteredNotifications,
    unreadCount,
    selectedCategory,
    setSelectedCategory,
    categoryCounts,
    markRead,
    markAllRead,
    refresh,
  } = useNotifications(true);

  const navigate = useNavigate();

  const handleClickNotification = (notification: AppNotification) => {
    if (notification.readAt === null) {
      void markRead(notification.id);
    }

    if (notification.conversationId !== null) {
      navigate(chatConversationPath(notification.conversationId));
    } else if (
      notification.type === 'QUOTATION_RECEIVED' ||
      notification.type === 'SERVICE_REQUEST_OFFER' ||
      notification.type === 'SERVICE_REQUEST_COMPLETED'
    ) {
      navigate('/solicitudes');
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Cabecera de la página */}
        <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="font-heading text-2xl font-bold text-brand-ink">
                Historial de notificaciones
              </h1>
              {unreadCount > 0 && (
                <span
                  data-testid="page-unread-count-badge"
                  className="inline-flex min-w-[2rem] items-center justify-center rounded-full bg-brand-green-tint px-2.5 py-0.5 text-xs font-bold text-brand-green"
                >
                  {unreadCount} {unreadCount === 1 ? 'nueva' : 'nuevas'}
                </span>
              )}
            </div>
            <p className="mt-1 text-sm text-brand-muted">
              Revisá todas las novedades, presupuestos y actualizaciones sobre tus solicitudes.
            </p>
          </div>

          {unreadCount > 0 && (
            <button
              type="button"
              data-testid="page-mark-all-read"
              onClick={() => void markAllRead()}
              className="inline-flex items-center gap-2 self-start rounded-full border border-brand-green px-4 py-2 text-xs font-semibold text-brand-green transition hover:bg-brand-green-tint focus:outline-none focus:ring-2 focus:ring-brand-green focus:ring-offset-2 sm:self-auto"
            >
              <CheckCheck size={16} aria-hidden="true" />
              <span>Marcar todas como leídas</span>
            </button>
          )}
        </header>

        {/* Panel de filtros y listado */}
        <div className="rounded-card border border-brand-line bg-white shadow-sm overflow-hidden">
          <NotificationCategoryPills
            selectedCategory={selectedCategory}
            onSelectCategory={setSelectedCategory}
            categoryCounts={categoryCounts}
          />

          <div className="divide-y divide-slate-100">
            {status === 'loading' && (
              <div className="p-12 text-center text-sm text-brand-muted">
                Cargando notificaciones...
              </div>
            )}

            {status === 'error' && (
              <div className="p-12 text-center text-sm text-brand-muted">
                No se pudieron cargar las notificaciones.{' '}
                <button
                  type="button"
                  onClick={refresh}
                  className="font-semibold text-brand-blue hover:underline"
                >
                  Reintentar
                </button>
              </div>
            )}

            {status === 'success' && filteredNotifications.length === 0 && (
              <div
                data-testid="page-notification-empty-state"
                className="p-14 text-center text-sm text-brand-muted"
              >
                No tenés notificaciones en esta categoría.
              </div>
            )}

            {status === 'success' &&
              filteredNotifications.map((notification) => (
                <NotificationCard
                  key={notification.id}
                  notification={notification}
                  onClick={handleClickNotification}
                />
              ))}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
