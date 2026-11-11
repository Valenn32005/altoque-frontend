import type { OnboardingRole } from '../../types/onboarding';

/** Clases de Tailwind de la identidad visual por rol: verde cliente, azul profesional. */
export interface RoleTheme {
  text: string;
  textDark: string;
  bg: string;
  bgHover: string;
  tintBg: string;
  border: string;
  borderHover: string;
  focusRing: string;
  focusWithinRing: string;
  buttonVariant: 'brand' | 'brand-blue';
}

export const ROLE_THEMES: Record<OnboardingRole, RoleTheme> = {
  CLIENT: {
    text: 'text-brand-green',
    textDark: 'text-brand-green-dark',
    bg: 'bg-brand-green',
    bgHover: 'hover:bg-brand-green-dark',
    tintBg: 'bg-brand-green-tint',
    border: 'border-brand-green',
    borderHover: 'hover:border-brand-green/60',
    focusRing: 'focus:ring-brand-green',
    focusWithinRing: 'focus-within:ring-brand-green',
    buttonVariant: 'brand',
  },
  PROFESSIONAL: {
    text: 'text-brand-blue',
    textDark: 'text-brand-blue-dark',
    bg: 'bg-brand-blue',
    bgHover: 'hover:bg-brand-blue-dark',
    tintBg: 'bg-brand-blue-tint',
    border: 'border-brand-blue',
    borderHover: 'hover:border-brand-blue/60',
    focusRing: 'focus:ring-brand-blue',
    focusWithinRing: 'focus-within:ring-brand-blue',
    buttonVariant: 'brand-blue',
  },
};
