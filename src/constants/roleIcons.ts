/**
 * Trazos SVG de los íconos de rol para AlToque:
 * - CLIENT: Casita
 * - PROFESSIONAL: Maletín
 */
export const ROLE_ICONS = {
  CLIENT: 'M3 11l9-8 9 8M5 10v10h14V10M10 20v-6h4v6',
  PROFESSIONAL: 'M3 8h18v11H3zM9 8V5h6v3M3 13h18',
} as const;

export const CLIENT_ROLE_ICON = ROLE_ICONS.CLIENT;
export const PROFESSIONAL_ROLE_ICON = ROLE_ICONS.PROFESSIONAL;
