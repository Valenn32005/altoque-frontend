/**
 * Colores del chat según el rol activo (identidad por rol): verde para el cliente y azul de
 * marca para el profesional. Las clases van completas y literales para que Tailwind las genere.
 */
export interface ChatTheme {
  /** Ícono del estado vacío ("Elegí una conversación"). */
  readonly emptyIcon: string;
  /** Fondo de la conversación seleccionada en la lista. */
  readonly selectedRow: string;
  /** Etiqueta "En línea" del encabezado. */
  readonly presenceOnline: string;
  /** Burbuja de los mensajes propios. */
  readonly ownBubble: string;
  /** Texto de acento (por ejemplo, los archivos adjuntos del compositor). */
  readonly accentText: string;
  /** Botón punteado de adjuntar. */
  readonly dashedButton: string;
  /** Anillo de foco de los campos de texto. */
  readonly fieldRing: string;
  /** Botones de ícono con borde del compositor (hover). */
  readonly iconButton: string;
  /** Anillo de foco de botones y enlaces. */
  readonly focusRing: string;
}

const CLIENT_THEME: ChatTheme = {
  emptyIcon: 'text-brand-green',
  selectedRow: 'bg-brand-green-tint',
  presenceOnline: 'bg-brand-green-tint text-brand-green',
  ownBubble: 'bg-brand-green text-white',
  accentText: 'text-brand-green',
  dashedButton: 'text-brand-green hover:border-brand-green hover:bg-brand-green-tint',
  fieldRing: 'focus:ring-brand-green',
  iconButton: 'hover:border-brand-green hover:text-brand-green',
  focusRing: 'focus-visible:ring-brand-green',
};

const PROFESSIONAL_THEME: ChatTheme = {
  emptyIcon: 'text-brand-blue',
  selectedRow: 'bg-brand-blue-tint',
  presenceOnline: 'bg-brand-blue-tint text-brand-blue',
  ownBubble: 'bg-brand-blue text-white',
  accentText: 'text-brand-blue',
  dashedButton: 'text-brand-blue hover:border-brand-blue hover:bg-brand-blue-tint',
  fieldRing: 'focus:ring-brand-blue',
  iconButton: 'hover:border-brand-blue hover:text-brand-blue',
  focusRing: 'focus-visible:ring-brand-blue',
};

export function chatTheme(role?: string): ChatTheme {
  return role === 'PROFESSIONAL' ? PROFESSIONAL_THEME : CLIENT_THEME;
}
