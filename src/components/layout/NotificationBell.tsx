/**
 * Campana de notificaciones in-app (US 9, US 16, US 26): badge de no leídas,
 * panel flotante tipo popover con las notificaciones más recientes en orden cronológico
 * (sin filtros: esos están solo en la página /notificaciones), marcaje de lectura y acceso
 * al historial.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell } from 'lucide-react';
import { useOpenNotification } from '../../hooks/useOpenNotification';
import { useAuth } from '../../hooks/useAuth';
import { useNotifications } from '../../hooks/useNotifications';
import type { AppNotification } from '../../types/notification';
import { NotificationPopover } from './NotificationPopover';
import { NOTIFICATIONS_PATH } from '../../constants/routes';

export function NotificationBell() {
  const { user } = useAuth();
  const {
    status,
    notifications,
    unreadCount,
    markRead,
    markAllRead,
    refresh,
  } = useNotifications(true);
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const navigate = useNavigate();
  const { openNotification, runNotificationAction } = useOpenNotification();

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
    void openNotification(notification);
  };

  const handleActionNotification = (notification: AppNotification, to: string) => {
    if (notification.readAt === null) {
      void markRead(notification.id);
    }
    setIsOpen(false);
    void runNotificationAction(notification, to);
  };

  const handleNavigateToHistory = () => {
    setIsOpen(false);
    navigate(NOTIFICATIONS_PATH);
  };

  // Estricto orden cronológico descendente: las más nuevas primero (a igual fecha, mayor id).
  const chronologicalNotifications = useMemo(
    () =>
      [...notifications].sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime() || b.id - a.id
      ),
    [notifications]
  );

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-label="Notificaciones"
        aria-expanded={isOpen}
        data-testid="notification-bell-button"
        onClick={handleToggle}
        className="relative flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-brand-ice text-brand-muted transition hover:bg-brand-line focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
      >
        <Bell size={18} aria-hidden="true" />
        {unreadCount > 0 && (
          <span
            data-testid="notification-unread-badge"
            className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand-red px-1 text-xs font-bold text-white"
          >
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <NotificationPopover
          notifications={chronologicalNotifications}
          unreadCount={unreadCount}
          status={status}
          onMarkAllRead={markAllRead}
          onClickNotification={handleClickNotification}
          onActionNotification={handleActionNotification}
          role={user?.role}
          onNavigateToHistory={handleNavigateToHistory}
          onRetry={refresh}
        />
      )}
    </div>
  );
}
