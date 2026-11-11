import { useNavigate } from 'react-router-dom';
import { Bell, FileText, Landmark, MessageCircle, Check } from 'lucide-react';
import { DASHBOARD_PATH } from '../constants/routes';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { useNotifications } from '../hooks/useNotifications';
import { notificationService } from '../services/notificationService';
import { notificationDestination } from '../utils/notifications';
import { notificationTheme } from '../utils/notificationTheme';
import { useAuth } from '../hooks/useAuth';
import type { AppNotification } from '../types/notification';
import { EmptyState } from '../components/ui/EmptyState';
import { PageContainer } from '../components/ui/PageContainer';

const dateFormatter = new Intl.DateTimeFormat('es-AR', { dateStyle: 'medium', timeStyle: 'short' });

export function NotificationsPage() {
  const inbox = useNotifications(true);
  const navigate = useNavigate();
  const { user } = useAuth();
  const theme = notificationTheme(user?.role);

  const openNotification = async (notification: AppNotification) => {
    try {
      const opened = await notificationService.get(notification.id);
      await inbox.markRead(opened.id);
      const destination = notificationDestination(opened, user?.role);
      if (destination) navigate(destination);
    } catch {
      // El hook conserva el estado y la pantalla permite reintentar la carga.
    }
  };

  return (
    <DashboardLayout>
      <PageContainer variant="contained" as="section" aria-labelledby="notifications-heading">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 id="notifications-heading" className="font-heading text-2xl font-bold text-brand-ink">Notificaciones</h1>
            <p className="mt-1 text-sm text-brand-muted">Historial de tus notificaciones recibidas.</p>
          </div>
          <button type="button" onClick={() => void inbox.markAllRead()} disabled={inbox.unreadCount === 0 || inbox.status === 'loading'} className="rounded-full border border-brand-line bg-white px-4 py-2 text-sm font-semibold text-brand-blue disabled:cursor-not-allowed disabled:opacity-50">Marcar todas como leídas</button>
        </div>
        {inbox.status === 'loading' && <p role="status" className="mx-auto max-w-[800px] rounded-card bg-white p-5 text-center text-sm text-brand-muted">Cargando notificaciones...</p>}
        {inbox.status === 'error' && <div role="alert" className="mx-auto max-w-[800px] rounded-card bg-white p-5 text-center text-sm text-brand-muted">No se pudieron cargar las notificaciones. <button type="button" onClick={inbox.refresh} className="font-semibold text-brand-blue underline">Reintentar</button></div>}
        {inbox.status === 'success' && inbox.notifications.length === 0 && (
          <EmptyState
            icon={Bell}
            tone={user?.role === 'PROFESSIONAL' ? 'blue' : 'green'}
            title="No tenés notificaciones"
            description="Te avisamos acá cuando haya novedades de tus solicitudes, cotizaciones, pagos y chats."
            actions={[{ label: 'Ir al dashboard', to: DASHBOARD_PATH }]}
          />
        )}
        {inbox.status === 'success' && inbox.notifications.length > 0 && (
          <ul className="divide-y divide-brand-line overflow-hidden rounded-card border border-brand-line bg-white">
            {inbox.notifications.map((notification) => {
              const unread = notification.readAt === null;
              return <li key={notification.id} className={`flex items-start gap-3 p-4 sm:p-5 ${unread ? theme.unreadRow : ''}`}>
                <span className="mt-1 text-brand-blue" aria-hidden="true">{notification.type.startsWith('CHAT') ? <MessageCircle size={19} /> : notification.type.startsWith('QUOTATION') ? <FileText size={19} /> : notification.type.startsWith('PAYMENT') ? <Landmark size={19} /> : <Bell size={19} />}</span>
                <button type="button" onClick={() => void openNotification(notification)} className="min-w-0 flex-1 text-left">
                  <span className="flex items-center gap-2"><span className={`text-sm ${unread ? 'font-bold text-brand-ink' : 'font-semibold text-brand-ink'}`}>{notification.title}</span>{unread && <span className={`rounded-full ${theme.unreadBadge} px-2 py-0.5 text-xs font-bold uppercase tracking-wide`}>No leída</span>}</span>
                  <span className="mt-1 block text-sm text-brand-muted">{notification.message}</span>
                  <time className="mt-2 block text-xs text-brand-muted" dateTime={notification.createdAt}>{dateFormatter.format(new Date(notification.createdAt))}</time>
                </button>
                {unread && <button type="button" aria-label={`Marcar como leída: ${notification.title}`} onClick={() => void inbox.markRead(notification.id)} className="rounded-full p-2 text-brand-blue hover:bg-brand-blue-tint"><Check size={18} aria-hidden="true" /></button>}
              </li>;
            })}
          </ul>
        )}
      </PageContainer>
    </DashboardLayout>
  );
}
