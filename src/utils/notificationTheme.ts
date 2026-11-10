/**
 * Colores de las notificaciones no leídas según el rol activo (identidad por rol):
 * verde para el cliente y azul de marca para el profesional. Cada rol ve su propia
 * identidad y nunca la del otro.
 */
export interface NotificationTheme {
  /** Fondo de la fila no leída. */
  readonly unreadRow: string;
  /** Color del título de una notificación no leída. */
  readonly unreadTitle: string;
  /** Etiqueta "No leída". */
  readonly unreadBadge: string;
  /** Ícono de acento (cotizaciones y ofertas). */
  readonly accentIcon: string;
  /** Ícono de mensajes de chat. */
  readonly chatIcon: string;
}

const CLIENT_THEME: NotificationTheme = {
  unreadRow: 'bg-emerald-50/70',
  unreadTitle: 'text-emerald-900',
  unreadBadge: 'bg-emerald-100 text-emerald-900',
  accentIcon: 'text-emerald-700',
  chatIcon: 'text-brand-green',
};

const PROFESSIONAL_THEME: NotificationTheme = {
  unreadRow: 'bg-brand-blue-tint',
  unreadTitle: 'text-brand-blue-dark',
  unreadBadge: 'bg-brand-blue-tint text-brand-blue-dark',
  accentIcon: 'text-brand-blue',
  chatIcon: 'text-brand-blue',
};

export function notificationTheme(role?: string): NotificationTheme {
  return role === 'PROFESSIONAL' ? PROFESSIONAL_THEME : CLIENT_THEME;
}
