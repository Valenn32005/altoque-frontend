/**
 * Campana de notificaciones in-app (US 9, US 16, US 26): badge de no leídas,
 * panel flotante tipo popover con diseño fiel a docs/ui-reference/Us-26.png,
 * filtrado por categorías, marcaje de lectura y acceso a historial.
 */
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell } from 'lucide-react';
import { notificationDestination } from '../../utils/notifications';
import { useAuth } from '../../hooks/useAuth';
import { useNotifications } from '../../hooks/useNotifications';
import type { AppNotification } from '../../types/notification';
import {
  NOTIFICATION_CATEGORIES,
  PROFESSIONAL_NOTIFICATION_CATEGORIES,
} from '../../utils/notificationUtils';
import { NotificationPopover } from './NotificationPopover';
import { NOTIFICATIONS_PATH } from '../../constants/routes';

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

  const categories = isProfessional
    ? PROFESSIONAL_NOTIFICATION_CATEGORIES
    : NOTIFICATION_CATEGORIES;

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-label="Notificaciones"
        aria-expanded={isOpen}
        data-testid="notification-bell-button"
        onClick={handleToggle}
        className="relative flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-brand-ice text-brand-muted transition hover:bg-brand-line"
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
          notifications={filteredNotifications}
          unreadCount={unreadCount}
          status={status}
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
          categoryCounts={categoryCounts}
          onMarkAllRead={markAllRead}
          onClickNotification={handleClickNotification}
          role={user?.role}
          onNavigateToHistory={handleNavigateToHistory}
          onRetry={refresh}
          categories={categories}
        />
      )}
    </div>
  );
}
