import { CheckCircle2, CreditCard, FileText, MessageCircle } from 'lucide-react';
import type { AppNotification } from '../../types/notification';
import { formatRelativeTime, getNotificationCategory } from '../../utils/notificationUtils';

interface NotificationCardProps {
  notification: AppNotification;
  onClick: (notification: AppNotification) => void;
}

export function NotificationCard({ notification, onClick }: NotificationCardProps) {
  const isUnread = notification.readAt === null;
  const category = getNotificationCategory(notification);

  const getCategoryLabel = () => {
    switch (category) {
      case 'MESSAGES':
        return 'Mensajes';
      case 'QUOTES':
        return 'Cotizaciones';
      case 'REQUEST_STATUS':
        return 'Estado de solicitudes';
      case 'PAYMENTS':
        return 'Pagos';
      default:
        return 'General';
    }
  };

  const renderIcon = () => {
    switch (category) {
      case 'MESSAGES':
        return (
          <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-emerald-100 text-brand-green">
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
          </div>
        );
      case 'QUOTES':
        return (
          <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-emerald-100 text-brand-green">
            <FileText className="h-4 w-4" aria-hidden="true" />
          </div>
        );
      case 'REQUEST_STATUS':
        return (
          <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-emerald-100 text-brand-green">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          </div>
        );
      case 'PAYMENTS':
        return (
          <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-emerald-100 text-brand-green">
            <CreditCard className="h-4 w-4" aria-hidden="true" />
          </div>
        );
      default:
        return (
          <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600">
            <FileText className="h-4 w-4" aria-hidden="true" />
          </div>
        );
    }
  };

  return (
    <button
      type="button"
      data-testid={`notification-item-${notification.id}`}
      onClick={() => onClick(notification)}
      className={`group relative flex w-full items-start gap-3 border-b border-slate-100 p-3.5 text-left transition last:border-b-0 hover:bg-slate-50 ${
        isUnread ? 'bg-emerald-50/70' : 'bg-white'
      }`}
    >
      {renderIcon()}

      <div className="min-w-0 flex-1 pr-4">
        <p className="text-xs font-bold leading-snug text-slate-800 line-clamp-2">
          {notification.title}
        </p>

        {notification.requestTitle && (
          <p className="mt-0.5 text-[11px] font-semibold text-emerald-800">
            Solicitud: {notification.requestTitle}
          </p>
        )}

        <div className="mt-1 flex items-center gap-1.5 text-[10px] text-slate-400">
          <span>{formatRelativeTime(notification.createdAt)}</span>
          <span>·</span>
          <span>{getCategoryLabel()}</span>
          <span>·</span>
          <span>{isUnread ? 'No leída' : 'Leída'}</span>
        </div>
      </div>

      {isUnread && (
        <span
          data-testid={`notification-unread-dot-${notification.id}`}
          className="absolute right-3.5 top-1/2 -translate-y-1/2 h-2 w-2 rounded-full bg-brand-green"
          aria-hidden="true"
        />
      )}
    </button>
  );
}
