import { AlertTriangle, CheckCircle2, CircleDollarSign, CreditCard, FileText, Megaphone, MessageCircle } from 'lucide-react';
import type { AppNotification } from '../../types/notification';
import { notificationAction } from '../../utils/notifications';
import { formatRelativeTime, getNotificationCategory } from '../../utils/notificationUtils';
import { isPlatformNotification } from '../../utils/platformNotification';

interface NotificationCardProps {
  notification: AppNotification;
  onClick: (notification: AppNotification) => void;
  /** Se invoca al pulsar el botón de acción de la notificación (si tiene uno). */
  onAction?: (notification: AppNotification, to: string) => void;
  /** Rol activo: el profesional ve sus no leídas en azul y el cliente en verde. */
  role?: string;
}

/**
 * Notificaciones de liquidación y cuenta bancaria (US 13) y de cambio de la comisión de la
 * plataforma: muestran su mensaje y un ícono propio.
 */
const PAYMENT_EVENT_TYPES: ReadonlySet<string> = new Set([
  'PAYMENT_SETTLED',
  'PAYMENT_BANK_ACCOUNT_REQUIRED',
  'PLATFORM_COMMISSION_UPDATED',
  'PLATFORM_PLANS_UPDATED',
]);

export function NotificationCard({ notification, onClick, onAction, role }: NotificationCardProps) {
  const action = onAction ? notificationAction(notification, role) : null;
  const isProfessional = role === 'PROFESSIONAL';
  const isPaymentEvent = PAYMENT_EVENT_TYPES.has(notification.type);
  // Identidad por rol: azul para el profesional, verde para el cliente.
  const accent = isProfessional
    ? { tint: 'bg-brand-blue-tint', text: 'text-brand-blue', dark: 'text-brand-blue-dark', solid: 'bg-brand-blue' }
    : { tint: 'bg-brand-green-tint', text: 'text-brand-green', dark: 'text-brand-green-dark', solid: 'bg-brand-green' };
  const isUnread = notification.readAt === null;
  // Avisos de la plataforma: se distinguen en amarillo del resto de la bandeja.
  const isPlatform = isPlatformNotification(notification);
  const isUrgent =
    Boolean(notification.isUrgent) ||
    notification.type === 'URGENT_REQUEST' ||
    notification.type === 'URGENT_REQUEST_ALERT';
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
    if (isPlatform) {
      return (
        <div
          data-testid={`notification-icon-platform-${notification.id}`}
          className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-brand-warning-line text-brand-warning-ink"
        >
          <Megaphone className="h-4 w-4" aria-hidden="true" />
        </div>
      );
    }
    if (isPaymentEvent) {
      return (
        <div
          data-testid={`notification-icon-payment-${notification.id}`}
          className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full ${accent.tint} ${accent.text}`}
        >
          <CircleDollarSign className="h-4 w-4" aria-hidden="true" />
        </div>
      );
    }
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
          <div className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full ${accent.tint} ${accent.text}`}>
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
          </div>
        );
      case 'QUOTES':
        return (
          <div className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full ${accent.tint} ${accent.text}`}>
            <FileText className="h-4 w-4" aria-hidden="true" />
          </div>
        );
      case 'REQUEST_STATUS':
        return (
          <div className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full ${accent.tint} ${accent.text}`}>
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          </div>
        );
      case 'PAYMENTS':
        return (
          <div className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full ${accent.tint} ${accent.text}`}>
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
    if (isPlatform) {
      return isUnread ? 'bg-brand-warning-tint' : 'bg-brand-warning-tint/50';
    }
    if (!isUnread) {
      return 'bg-white';
    }
    if (isUrgent) {
      return 'bg-brand-red-tint/75';
    }
    if (isQuotationAccepted) {
      return 'bg-brand-blue-tint/75';
    }
    return isProfessional ? 'bg-brand-blue-tint' : 'bg-brand-green-tint/70';
  };

  const getDotColor = () => {
    if (isPlatform) {
      return 'bg-brand-warning';
    }
    if (isUrgent) {
      return 'bg-brand-red';
    }
    if (isQuotationAccepted) {
      return 'bg-brand-blue';
    }
    return accent.solid;
  };

  const getRequestTitleColor = () => {
    if (isUrgent) {
      return 'text-brand-blue';
    }
    if (isQuotationAccepted || isPayment) {
      return 'text-brand-blue';
    }
    return accent.dark;
  };

  return (
    <div className="border-b border-brand-line last:border-b-0">
    <button
      type="button"
      data-testid={`notification-item-${notification.id}`}
      onClick={() => onClick(notification)}
      className={`group relative flex w-full items-start gap-3 p-3.5 text-left transition hover:bg-brand-ice ${
        isPlatform ? 'border-l-4 border-brand-warning' : ''
      } ${getBackgroundColor()}`}
    >
      {renderIcon()}

      <div className="min-w-0 flex-1 pr-4">
        <div className="flex items-center gap-1.5 flex-wrap">
          {isUrgent && (
            <span className="rounded bg-brand-danger-tint px-1.5 py-0.5 text-xs font-bold uppercase tracking-wide text-brand-danger">
              Urgente
            </span>
          )}
          <p
            className={`text-xs font-bold leading-snug line-clamp-2 ${
              isPlatform ? 'text-brand-warning-ink' : isUnread && isProfessional ? accent.dark : 'text-brand-ink'
            }`}
          >
            {notification.title}
          </p>
        </div>

        {isPaymentEvent && notification.message && (
          <p className="mt-0.5 text-xs text-brand-muted">{notification.message}</p>
        )}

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
    {action && (
      <div className={`px-3.5 pb-3 pl-[3.75rem] ${getBackgroundColor()}`}>
        <button
          type="button"
          data-testid={`notification-action-${notification.id}`}
          onClick={() => onAction?.(notification, action.to)}
          className="inline-flex items-center rounded-full border border-brand-warning-line bg-brand-warning-tint px-3.5 py-1.5 text-xs font-bold text-brand-warning-ink transition hover:opacity-80 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
        >
          {action.label}
        </button>
      </div>
    )}
    </div>
  );
}
