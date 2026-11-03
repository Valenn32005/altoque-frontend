/**
 * Constantes y utilidades reutilizables para el módulo de Reportes y Moderación (US 35)
 */

import type { ReportReason, ReportStatus } from '../types/reports';
import { AdminApiError } from '../services/adminService';
import { isSessionExpiredError } from '../utils/profileErrorMessages';

/** Mapeo estándar de motivos de reporte a etiquetas en español. */
export const REPORT_REASON_LABELS: Record<ReportReason, string> = {
  COMPORTAMIENTO_INADECUADO: 'Comportamiento inadecuado',
  INCUMPLIMIENTO: 'Incumplimiento',
  FRAUDE: 'Fraude',
  OTRO: 'Otro',
};

/** Mapeo estándar de estados de reporte a etiquetas en español. */
export const REPORT_STATUS_LABELS: Record<ReportStatus, string> = {
  PENDIENTE: 'Pendiente',
  REVISADO: 'Revisado',
  DESESTIMADO: 'Desestimado',
};

/** Mapeo de roles a etiquetas en español para la vista de administración. */
export const ADMIN_USER_ROLE_LABELS: Record<'CLIENT' | 'PROFESSIONAL' | 'ADMIN', string> = {
  CLIENT: 'Cliente',
  PROFESSIONAL: 'Profesional',
  ADMIN: 'Administrador',
};

/**
 * Formatea una fecha ISO al estándar local argentino (es-AR).
 */
export function formatReportDate(
  isoDate: string,
  options?: Intl.DateTimeFormatOptions,
): string {
  try {
    const date = new Date(isoDate);
    if (isNaN(date.getTime())) {
      return isoDate;
    }
    return new Intl.DateTimeFormat('es-AR', options ?? {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  } catch {
    return isoDate;
  }
}

export interface AdminErrorInfo {
  message: string;
  isUnauthorized: boolean;
  isForbidden: boolean;
}

/**
 * Normaliza los errores de llamadas administrativas para presentar mensajes
 * accesibles y consistentes en la interfaz.
 */
export function getAdminErrorMessage(error: unknown): AdminErrorInfo {
  if (
    isSessionExpiredError(error) ||
    (error instanceof AdminApiError && (error.code === 'UNAUTHORIZED' || error.status === 401))
  ) {
    return {
      message: 'Tu sesión ha expirado. Por favor, iniciá sesión nuevamente.',
      isUnauthorized: true,
      isForbidden: false,
    };
  }

  if (
    (error instanceof AdminApiError && (error.code === 'FORBIDDEN' || error.status === 403)) ||
    (typeof error === 'object' && error !== null && 'status' in error && (error as { status: unknown }).status === 403)
  ) {
    return {
      message: 'No tenés permisos de administrador.',
      isUnauthorized: false,
      isForbidden: true,
    };
  }

  if (error instanceof AdminApiError) {
    return {
      message: error.message,
      isUnauthorized: false,
      isForbidden: false,
    };
  }

  if (error instanceof Error && error.message.trim().length > 0) {
    return {
      message: error.message,
      isUnauthorized: false,
      isForbidden: false,
    };
  }

  return {
    message: 'Ocurrió un error inesperado al procesar la solicitud.',
    isUnauthorized: false,
    isForbidden: false,
  };
}

export interface ReportedPublicProfileLink {
  label: string;
  path: string;
}

/**
 * Retorna los enlaces a fichas públicas válidas para un usuario reportado.
 * - "Ver ficha profesional" (/profesionales/{professionalPublicId}) SOLO si professionalPublicId existe (nunca ID numérico).
 * - "Ver ficha de cliente" (/clientes/{id}) SOLO si role === 'CLIENT'.
 * - Doble rol devuelve ambos enlaces (profesional primero). Cuentas ADMIN o sin datos retornan arreglo vacío.
 */
export function getReportedPublicProfileLinks(
  user?: {
    id?: number;
    role?: 'CLIENT' | 'PROFESSIONAL' | 'ADMIN';
    professionalPublicId?: string | null;
  } | null,
): ReportedPublicProfileLink[] {
  if (!user) {
    return [];
  }

  const links: ReportedPublicProfileLink[] = [];

  if (
    typeof user.professionalPublicId === 'string' &&
    user.professionalPublicId.trim().length > 0
  ) {
    links.push({
      label: 'Ver ficha profesional',
      path: `/profesionales/${user.professionalPublicId.trim()}`,
    });
  }

  if (user.role === 'CLIENT' && typeof user.id === 'number') {
    links.push({
      label: 'Ver ficha de cliente',
      path: `/clientes/${user.id}`,
    });
  }

  return links;
}

