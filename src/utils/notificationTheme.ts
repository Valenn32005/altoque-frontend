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
  /** Botón de ícono de la fila (por ejemplo, la tilde de "marcar como leída"). */
  readonly iconButton: string;
  /** Anillo de foco de los botones de la fila. */
  readonly focusRing: string;
  /** Enlaces de texto del panel (por ejemplo, "Marcar todas como leídas"). */
  readonly link: string;
  /** Botón de contorno del panel ("Ver todas las notificaciones"). */
  readonly outlineButton: string;
}

const CLIENT_THEME: NotificationTheme = {
  unreadRow: 'bg-brand-green-tint/70',
  unreadTitle: 'text-brand-green-dark',
  unreadBadge: 'bg-brand-green-tint text-brand-green-dark',
  accentIcon: 'text-brand-green-dark',
  chatIcon: 'text-brand-green',
  iconButton: 'text-brand-green hover:bg-brand-green-tint',
  focusRing: 'focus-visible:ring-brand-green',
  link: 'text-brand-green',
  outlineButton:
    'border-brand-green text-brand-green hover:bg-brand-green-tint focus-visible:ring-brand-green',
};

const PROFESSIONAL_THEME: NotificationTheme = {
  unreadRow: 'bg-brand-blue-tint',
  unreadTitle: 'text-brand-blue-dark',
  unreadBadge: 'bg-brand-blue-tint text-brand-blue-dark',
  accentIcon: 'text-brand-blue',
  chatIcon: 'text-brand-blue',
  iconButton: 'text-brand-blue hover:bg-brand-blue-tint',
  focusRing: 'focus-visible:ring-brand-blue',
  link: 'text-brand-blue',
  outlineButton:
    'border-brand-blue text-brand-blue hover:bg-brand-blue-tint focus-visible:ring-brand-blue',
};

export function notificationTheme(role?: string): NotificationTheme {
  return role === 'PROFESSIONAL' ? PROFESSIONAL_THEME : CLIENT_THEME;
}
