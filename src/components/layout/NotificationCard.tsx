import { AlertTriangle, CheckCircle2, CircleDollarSign, CreditCard, FileText, MessageCircle } from 'lucide-react';
import type { AppNotification } from '../../types/notification';
import { formatRelativeTime, getNotificationCategory } from '../../utils/notificationUtils';

interface NotificationCardProps {
  notification: AppNotification;
  onClick: (notification: AppNotification) => void;
}

export function NotificationCard({ notification, onClick }: NotificationCardProps) {
  const isUnread = notification.readAt === null;
  const isUrgent =
    Boolean(notification.isUrgent) || notification.type === 'URGENT_REQUEST_ALERT';
  const isQuotationAccepted = notification.type === 'QUOTATION_ACCEPTED';
  const isPayment = notification.type === 'PAYMENT_RELEASED';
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
    if (isUrgent) {
      return (
        <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-brand-red-tint text-brand-red">
          <AlertTriangle className="h-4 w-4" aria-hidden="true" />
        </div>
      );
    }
    if (isQuotationAccepted) {
      return (
        <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-brand-blue-tint text-brand-blue">
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
        </div>
      );
    }
    if (isPayment) {
      return (
        <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-brand-ice text-brand-ink">
          <CircleDollarSign className="h-4 w-4" aria-hidden="true" />
        </div>
      );
    }

    switch (category) {
      case 'MESSAGES':
        return (
          <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-brand-green-tint text-brand-green">
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
          </div>
        );
      case 'QUOTES':
        return (
          <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-brand-green-tint text-brand-green">
            <FileText className="h-4 w-4" aria-hidden="true" />
          </div>
        );
      case 'REQUEST_STATUS':
        return (
          <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-brand-green-tint text-brand-green">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          </div>
        );
      case 'PAYMENTS':
        return (
          <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-brand-green-tint text-brand-green">
            <CreditCard className="h-4 w-4" aria-hidden="true" />
          </div>
        );
      default:
        return (
          <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-brand-ice text-brand-muted">
            <FileText className="h-4 w-4" aria-hidden="true" />
          </div>
        );
    }
  };

  const getBackgroundColor = () => {
    if (!isUnread) {
      return 'bg-white';
    }
    if (isUrgent) {
      return 'bg-brand-red-tint/75';
    }
    if (isQuotationAccepted) {
      return 'bg-brand-blue-tint/75';
    }
    return 'bg-brand-green-tint/70';
  };

  const getDotColor = () => {
    if (isUrgent) {
      return 'bg-brand-red';
    }
    if (isQuotationAccepted) {
      return 'bg-brand-blue';
    }
    return 'bg-brand-green';
  };

  const getRequestTitleColor = () => {
    if (isUrgent) {
      return 'text-brand-blue';
    }
    if (isQuotationAccepted || isPayment) {
      return 'text-brand-blue';
    }
    return 'text-brand-green-dark';
  };

  return (
    <button
      type="button"
      data-testid={`notification-item-${notification.id}`}
      onClick={() => onClick(notification)}
      className={`group relative flex w-full items-start gap-3 border-b border-brand-line p-3.5 text-left transition last:border-b-0 hover:bg-brand-ice ${getBackgroundColor()}`}
    >
      {renderIcon()}

      <div className="min-w-0 flex-1 pr-4">
        <div className="flex items-center gap-1.5 flex-wrap">
          {isUrgent && (
            <span className="rounded bg-rose-100 px-1.5 py-0.5 text-xs font-bold uppercase tracking-wide text-rose-600">
              Urgente
            </span>
          )}
          <p className="text-xs font-bold leading-snug text-brand-ink line-clamp-2">
            {notification.title}
          </p>
        </div>

        {notification.requestTitle && (
          <p className={`mt-0.5 text-xs font-semibold ${getRequestTitleColor()}`}>
            Solicitud: {notification.requestTitle}
          </p>
        )}

        <div className="mt-1 flex items-center gap-1.5 text-xs text-brand-muted">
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
          className={`absolute right-3.5 top-1/2 -translate-y-1/2 h-2 w-2 rounded-full ${getDotColor()}`}
          aria-hidden="true"
        />
      )}
    </button>
  );
}
