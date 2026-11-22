import { useState } from 'react';
import { Bell, FileText, Landmark, MessageCircle, Check, Trash2 } from 'lucide-react';
import { DASHBOARD_PATH } from '../constants/routes';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { useNotifications } from '../hooks/useNotifications';
import { notificationService } from '../services/notificationService';
import { notificationAction } from '../utils/notifications';
import { useOpenNotification } from '../hooks/useOpenNotification';
import { notificationTheme } from '../utils/notificationTheme';
import { isPlatformNotification } from '../utils/platformNotification';
import { PlatformNoticeBanner } from '../components/layout/PlatformNoticeBanner';
import {
  NOTIFICATION_CATEGORIES,
  PROFESSIONAL_NOTIFICATION_CATEGORIES,
} from '../utils/notificationUtils';
import { NotificationCategoryPills } from '../components/layout/NotificationCategoryPills';
import { FilterChip } from '../components/ui/FilterChip';
import { useAuth } from '../hooks/useAuth';
import type { AppNotification } from '../types/notification';
import { EmptyState } from '../components/ui/EmptyState';
import { PageContainer } from '../components/ui/PageContainer';
import { Button } from '../components/ui/Button';

/** Filtro por estado de lectura: `null` muestra leídas y no leídas. */
type ReadFilter = 'UNREAD' | 'READ' | null;

const dateFormatter = new Intl.DateTimeFormat('es-AR', { dateStyle: 'medium', timeStyle: 'short' });

export function NotificationsPage() {
  const inbox = useNotifications(true);
  const { user } = useAuth();
  const { openNotification: openDestination, runNotificationAction } = useOpenNotification();
  const theme = notificationTheme(user?.role);
  const [isConfirmingDeleteAll, setIsConfirmingDeleteAll] = useState(false);
  const [isDeletingAll, setIsDeletingAll] = useState(false);
  const [deleteAllError, setDeleteAllError] = useState<string | null>(null);
  const [deleteOneError, setDeleteOneError] = useState<string | null>(null);

  const deleteOne = async (notification: AppNotification) => {
    setDeleteOneError(null);
    const deleted = await inbox.deleteOne(notification.id);
    if (!deleted) {
      setDeleteOneError('No se pudo eliminar la notificación. Intentá nuevamente.');
    }
  };
  const hasNotifications = inbox.status === 'success' && inbox.notifications.length > 0;
  const [readFilter, setReadFilter] = useState<ReadFilter>(null);
  // Cada botón se activa y desactiva con un clic; activar uno desactiva el otro.
  const toggleReadFilter = (filter: Exclude<ReadFilter, null>) =>
    setReadFilter((current) => (current === filter ? null : filter));
  const visibleNotifications = inbox.filteredNotifications.filter((notification) =>
    readFilter === null ? true : readFilter === 'UNREAD' ? notification.readAt === null : notification.readAt !== null
  );
  const chipTone = user?.role === 'PROFESSIONAL' ? 'blue' : 'green';

  const confirmDeleteAll = async () => {
    setIsDeletingAll(true);
    setDeleteAllError(null);
    const deleted = await inbox.deleteAll();
    setIsDeletingAll(false);
    setIsConfirmingDeleteAll(false);
    if (!deleted) {
      setDeleteAllError('No se pudieron eliminar las notificaciones. Intentá nuevamente.');
    }
  };

  const openNotification = async (notification: AppNotification) => {
    try {
      const opened = await notificationService.get(notification.id);
      await inbox.markRead(opened.id);
      await openDestination(opened);
    } catch {
      // El hook conserva el estado y la pantalla permite reintentar la carga.
    }
  };

  return (
    <DashboardLayout>
      <PageContainer as="section" aria-labelledby="notifications-heading">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 id="notifications-heading" className="font-heading text-2xl font-bold text-brand-ink">Notificaciones</h1>
            <p className="mt-1 text-sm text-brand-muted">Historial de tus notificaciones recibidas.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" shape="pill" onClick={() => void inbox.markAllRead()} disabled={inbox.unreadCount === 0 || inbox.status === 'loading'}>Marcar todas como leídas</Button>
            <Button
              variant="outline-danger"
              shape="pill"
              onClick={() => {
                setDeleteAllError(null);
                setIsConfirmingDeleteAll(true);
              }}
              disabled={!hasNotifications || isConfirmingDeleteAll || isDeletingAll}
            >
              <Trash2 size={16} aria-hidden="true" />
              Eliminar todas
            </Button>
          </div>
        </div>
        <PageContainer variant="contained" className="space-y-6">
        {isConfirmingDeleteAll && (
          <div
            role="alertdialog"
            aria-labelledby="delete-all-title"
            aria-describedby="delete-all-description"
            className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-card border border-brand-red bg-white p-4"
          >
            <div>
              <p id="delete-all-title" className="text-sm font-bold text-brand-ink">¿Eliminar todas las notificaciones?</p>
              <p id="delete-all-description" className="mt-0.5 text-sm text-brand-muted">Se van a borrar de tu bandeja, leídas y no leídas. Esta acción no se puede deshacer.</p>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" shape="pill" onClick={() => setIsConfirmingDeleteAll(false)} disabled={isDeletingAll}>Cancelar</Button>
              <Button variant="danger" shape="pill" onClick={() => void confirmDeleteAll()} disabled={isDeletingAll}>{isDeletingAll ? 'Eliminando…' : 'Sí, eliminar todas'}</Button>
            </div>
          </div>
        )}
        {deleteOneError && <p role="alert" className="mb-4 rounded-card bg-white p-4 text-sm font-medium text-brand-red">{deleteOneError}</p>}
        {deleteAllError && <p role="alert" className="mb-4 rounded-card bg-white p-4 text-sm font-medium text-brand-red">{deleteAllError}</p>}
        {inbox.status === 'loading' && <p role="status" className="rounded-card bg-white p-5 text-center text-sm text-brand-muted">Cargando notificaciones...</p>}
        {inbox.status === 'error' && <div role="alert" className="rounded-card bg-white p-5 text-center text-sm text-brand-muted">No se pudieron cargar las notificaciones. <button type="button" onClick={inbox.refresh} className="font-semibold text-brand-blue underline focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue rounded">Reintentar</button></div>}
        {inbox.status === 'success' && inbox.notifications.length === 0 && (
          <EmptyState
            icon={Bell}
            tone={user?.role === 'PROFESSIONAL' ? 'blue' : 'green'}
            title="No tenés notificaciones"
            description="Te avisamos acá cuando haya novedades de tus solicitudes, cotizaciones, pagos y chats."
            actions={[{ label: 'Ir al dashboard', to: DASHBOARD_PATH }]}
          />
        )}
        {/* Filtros por categoría: solo en esta página, la campana del header no los muestra. */}
        {hasNotifications && (
          <div className="mb-4 overflow-hidden rounded-card border border-brand-line bg-white">
            <NotificationCategoryPills
              selectedCategory={inbox.selectedCategory}
              onSelectCategory={inbox.setSelectedCategory}
              categoryCounts={inbox.categoryCounts}
              categories={user?.role === 'PROFESSIONAL' ? PROFESSIONAL_NOTIFICATION_CATEGORIES : NOTIFICATION_CATEGORIES}
            />
            <div role="group" aria-label="Filtrar por estado de lectura" className="flex items-center gap-1.5 border-t border-brand-line px-4 py-2.5">
              <FilterChip data-testid="notification-read-filter-UNREAD" tone={chipTone} active={readFilter === 'UNREAD'} aria-pressed={readFilter === 'UNREAD'} onClick={() => toggleReadFilter('UNREAD')}>No leídas</FilterChip>
              <FilterChip data-testid="notification-read-filter-READ" tone={chipTone} active={readFilter === 'READ'} aria-pressed={readFilter === 'READ'} onClick={() => toggleReadFilter('READ')}>Leídas</FilterChip>
            </div>
          </div>
        )}
        {hasNotifications && visibleNotifications.length === 0 && (
          <p data-testid="notification-empty-category" className="rounded-card border border-brand-line bg-white p-5 text-center text-sm text-brand-muted">No tenés notificaciones con estos filtros.</p>
        )}
        {hasNotifications && visibleNotifications.length > 0 && (
          <ul className="divide-y divide-brand-line overflow-hidden rounded-card border border-brand-line bg-white">
            {visibleNotifications.map((notification) => {
              const unread = notification.readAt === null;
              // Los avisos de la plataforma se destacan con un cartel amarillo y blanco.
              if (isPlatformNotification(notification)) {
                return (
                  <li key={notification.id} className="p-3 sm:p-4">
                    <PlatformNoticeBanner
                      notification={notification}
                      onOpen={(item) => void openNotification(item)}
                      onMarkRead={(item) => void inbox.markRead(item.id)}
                      onDelete={(item) => void deleteOne(item)}
                      formatDate={(iso) => dateFormatter.format(new Date(iso))}
                    />
                  </li>
                );
              }
              return <li key={notification.id} className={`relative flex items-start gap-3 p-4 pb-12 sm:p-5 sm:pb-12 ${unread ? theme.unreadRow : ''}`}>
                <span className={`mt-1 ${notification.type.startsWith('CHAT') ? theme.chatIcon : theme.accentIcon}`} aria-hidden="true">{notification.type.startsWith('CHAT') ? <MessageCircle size={19} /> : notification.type.startsWith('QUOTATION') ? <FileText size={19} /> : notification.type.startsWith('PAYMENT') ? <Landmark size={19} /> : <Bell size={19} />}</span>
                <button type="button" onClick={() => void openNotification(notification)} className="min-w-0 flex-1 rounded text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue">
                  <span className="flex items-center gap-2"><span className={`text-sm ${unread ? 'font-bold text-brand-ink' : 'font-semibold text-brand-ink'}`}>{notification.title}</span>{unread && <span className={`rounded-full ${theme.unreadBadge} px-2 py-0.5 text-xs font-bold uppercase tracking-wide`}>No leída</span>}</span>
                  <span className="mt-1 block text-sm text-brand-muted">{notification.message}</span>
                  <time className="mt-2 block text-xs text-brand-muted" dateTime={notification.createdAt}>{dateFormatter.format(new Date(notification.createdAt))}</time>
                </button>
                {notificationAction(notification, user?.role) && (
                  <button
                    type="button"
                    data-testid={`notification-action-${notification.id}`}
                    onClick={() => {
                      const action = notificationAction(notification, user?.role);
                      if (!action) return;
                      if (unread) void inbox.markRead(notification.id);
                      void runNotificationAction(notification, action.to);
                    }}
                    className="absolute bottom-3 left-14 inline-flex items-center rounded-full border border-brand-warning-line bg-brand-warning-tint px-3.5 py-1.5 text-xs font-bold text-brand-warning-ink transition hover:opacity-80 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
                  >
                    {notificationAction(notification, user?.role)?.label}
                  </button>
                )}
                {unread && <button type="button" aria-label={`Marcar como leída: ${notification.title}`} onClick={() => void inbox.markRead(notification.id)} className="rounded-full p-2 text-brand-blue hover:bg-brand-blue-tint focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"><Check size={18} aria-hidden="true" /></button>}
                <button
                  type="button"
                  aria-label={`Eliminar notificación: ${notification.title}`}
                  data-testid={`notification-delete-${notification.id}`}
                  onClick={() => void deleteOne(notification)}
                  className="absolute bottom-3 right-3 inline-flex items-center rounded-full border border-brand-line bg-white p-2 text-brand-muted transition hover:border-brand-red hover:bg-brand-red-tint hover:text-brand-red focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-red"
                >
                  <Trash2 size={16} aria-hidden="true" />
                </button>
              </li>;
            })}
          </ul>
        )}
        </PageContainer>
      </PageContainer>
    </DashboardLayout>
  );
}
