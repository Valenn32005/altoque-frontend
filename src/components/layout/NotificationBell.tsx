/**
 * Campana de notificaciones in-app (US 9, US 16, US 26): badge de no leídas,
 * panel flotante tipo popover con diseño fiel a docs/ui-reference/Us-26.png,
 * filtrado por categorías, marcaje de lectura y acceso a historial.
 */
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Briefcase, FileText, Landmark, MessageCircle } from 'lucide-react';
import { notificationDestination } from '../../utils/notifications';
import { notificationTheme } from '../../utils/notificationTheme';
import { useAuth } from '../../hooks/useAuth';
import { useNotifications } from '../../hooks/useNotifications';
import type { AppNotification } from '../../types/notification';
import {
  NOTIFICATION_CATEGORIES,
  PROFESSIONAL_NOTIFICATION_CATEGORIES,
} from '../../utils/notificationUtils';
import { NotificationPopover } from './NotificationPopover';

export function NotificationBell() {
  const { user } = useAuth();
  const isProfessional = user?.role === 'PROFESSIONAL';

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
  const { user } = useAuth();
  const theme = notificationTheme(user?.role);
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    const handleClickOutside = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node | null)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const handleToggle = () => {
    const nextOpen = !isOpen;
    setIsOpen(nextOpen);
    if (nextOpen) {
      refresh();
    }
  };

  const handleClickNotification = (notification: AppNotification) => {
    if (notification.readAt === null) {
      void markRead(notification.id);
    }
    setIsOpen(false);
    const destination = notificationDestination(notification, user?.role);
    if (destination) {
      navigate(destination);
    }
  };

  const handleNavigateToHistory = () => {
    setIsOpen(false);
    navigate(NOTIFICATIONS_PATH);
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-label="Notificaciones"
        aria-expanded={isOpen}
        data-testid="notification-bell-button"
        onClick={handleToggle}
        className="relative flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition hover:bg-slate-200"
      >
        <Bell size={18} aria-hidden="true" />
        {unreadCount > 0 && (
          <span
            data-testid="notification-unread-badge"
            className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white"
          >
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div
          data-testid="notification-panel"
          className="absolute right-0 top-11 z-50 w-80 rounded-card border border-brand-line bg-white shadow-lg"
        >
          <div className="flex items-center justify-between border-b border-brand-line px-4 py-3">
            <h2 className="text-sm font-bold text-slate-800">Notificaciones</h2>
            {unreadCount > 0 && (
              <button
                type="button"
                data-testid="notification-mark-all"
                onClick={() => void markAllRead()}
                className="text-xs font-semibold text-brand-blue hover:underline"
              >
                Marcar todas como leídas
              </button>
            )}
          </div>

          <ul className="max-h-96 overflow-y-auto">
            {status === 'loading' && (
              <li className="px-4 py-6 text-center text-sm text-slate-500">
                Cargando notificaciones...
              </li>
            )}

            {status === 'error' && error !== null && (
              <li className="px-4 py-6 text-center text-sm text-slate-500">
                No se pudieron cargar las notificaciones.{' '}
                <button
                  type="button"
                  onClick={refresh}
                  className="font-semibold text-blue-700 hover:underline"
                >
                  Reintentar
                </button>
              </li>
            )}

            {status === 'success' && notifications.length === 0 && (
              <li className="px-4 py-6 text-center text-sm text-slate-500">
                No tenés notificaciones nuevas.
              </li>
            )}

            {status === 'success' &&
              notifications.map((notification) => (
                <li key={notification.id}>
                  <button
                    type="button"
                    data-testid={`notification-item-${notification.id}`}
                    onClick={() => handleClickNotification(notification)}
                    className={`block w-full border-b border-slate-100 px-4 py-3 text-left transition last:border-b-0 hover:bg-slate-50 ${
                      notification.readAt === null ? theme.unreadRow : ''
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      {notification.type === 'QUOTATION_RECEIVED' && (
                        <FileText
                          className={`mt-0.5 h-4 w-4 flex-shrink-0 ${theme.accentIcon}`}
                          aria-hidden="true"
                        />
                      )}
                      {notification.type === 'CHAT_MESSAGE' && (
                        <MessageCircle
                          className={`mt-0.5 h-4 w-4 flex-shrink-0 ${theme.chatIcon}`}
                          aria-hidden="true"
                        />
                      )}
                      {(notification.type === 'PAYMENT_SETTLED' ||
                        notification.type === 'PAYMENT_BANK_ACCOUNT_REQUIRED') && (
                        <Landmark
                          data-testid={`notification-icon-payment-${notification.id}`}
                          className="mt-0.5 h-4 w-4 flex-shrink-0 text-brand-blue"
                          aria-hidden="true"
                        />
                      )}
                      {notification.type === 'SERVICE_REQUEST_OFFER' && (
                        <Briefcase
                          className={`mt-0.5 h-4 w-4 flex-shrink-0 ${theme.accentIcon}`}
                          aria-hidden="true"
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <p
                          className={`text-sm font-semibold ${
                            notification.readAt === null
                              ? theme.unreadTitle
                              : 'text-slate-800'
                          }`}
                        >
                          {notification.title}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-600">
                          {notification.message}
                        </p>
                        <time className="mt-1 block text-[10px] text-slate-400">
                          {dateFormatter.format(new Date(notification.createdAt))}
                        </time>
                      </div>
                    </div>
                  </button>
                </li>
              ))}
          </ul>
        </div>
      )}
    </div>
  );
}
