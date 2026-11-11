import type { OnboardingRole } from '../../types/onboarding';

/** Duración de la animación de cierre del asistente antes de desmontarlo. */
export const CLOSE_ANIMATION_MS = 220;

/** Errores de validación por campo de los pasos de datos, foto y oficios. */
export interface FormErrors {
  fullName?: string;
  phone?: string;
  visitCost?: string;
  photo?: string;
  trades?: string;
}

export function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  return (
    parts
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join('') || 'A'
  );
}

export function getSteps(role: OnboardingRole) {
  const steps = [
    { number: 1, label: 'Bienvenida' },
    { number: 2, label: 'Datos' },
    { number: 3, label: 'Foto' },
  ];
  if (role === 'PROFESSIONAL') {
    steps.push({ number: 4, label: 'Oficios' });
    steps.push({ number: 5, label: 'Cobertura' });
    steps.push({ number: 6, label: 'Cuenta bancaria' });
  }
  return steps;
}

export function normalizeTradeName(value: string): string {
  return value
    .trim()
    .toLocaleLowerCase('es')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}
