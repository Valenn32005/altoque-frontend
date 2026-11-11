import type { Trade, UserRole } from './auth';
import type { SaveBankAccountRequest } from './bankAccount';

/** Resultado de `PATCH /api/v1/onboarding/complete`. */
export interface ProfileCompletionResponse {
  profileCompleted: boolean;
}

/** Resumen normalizado del perfil que consume el wizard, sin importar el rol. */
export interface OnboardingProfileSummary {
  readonly fullName: string;
  readonly phone: string | null;
  readonly photoUrl: string | null;
  readonly tradeNames: readonly string[];
  /** Códigos de los oficios ya declarados en el registro/perfil. */
  readonly tradeCodes: readonly string[];
  readonly visitCost?: number | null;
}

/** Datos reunidos por el wizard y enviados al backend al finalizar. */
export interface OnboardingSubmission {
  readonly fullName: string;
  readonly phone: string;
  readonly photoFile: File | null;
  /** `null` cuando el profesional no modificó los oficios ya registrados. */
  readonly tradeCodes: readonly string[] | null;
  /** Aceptación de la declaración jurada para los oficios elegidos; obligatoria si `tradeCodes` no es null. */
  readonly tradeDeclarationAccepted: boolean;
  /**
   * Zona de cobertura activada durante el onboarding del profesional,
   * persistida vía PATCH del perfil. `null` cuando quedó inactiva y no hay
   * configuración que guardar.
   */
  readonly coverage: OnboardingCoverage | null;
  readonly visitCost: number | null;
  readonly bankAccount: SaveBankAccountRequest | null;
}

/** Cobertura capturada en el paso "Zona de cobertura" del onboarding. */
export interface OnboardingCoverage {
  readonly latitude: number;
  readonly longitude: number;
  readonly radiusKm: number;
}

/** Contrato mínimo del servicio de finalización. */
export interface OnboardingServiceContract {
  completeOnboarding(): Promise<ProfileCompletionResponse>;
}

/** Descriptor de paso para el indicador de progreso. */
export interface OnboardingStepDescriptor {
  readonly number: number;
  readonly label: string;
}

export type OnboardingRole = Extract<UserRole, 'CLIENT' | 'PROFESSIONAL'>;

/** Permite reutilizar el catálogo de oficios sin acoplar el wizard al hook. */
export interface OnboardingTradesState {
  readonly trades: readonly Trade[];
  readonly status: 'loading' | 'success' | 'empty' | 'error';
  readonly error: string | null;
}
