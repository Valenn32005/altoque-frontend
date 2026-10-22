import axios from 'axios';
import apiClient from './apiClient';
import type {
  OnboardingServiceContract,
  ProfileCompletionResponse,
} from '../types/onboarding';

export const ONBOARDING_ERROR_MESSAGES = {
  network:
    'No pudimos conectar con el servidor. Revisá tu conexión e intentá nuevamente.',
  generic:
    'No pudimos completar tu onboarding. Intentá nuevamente en unos instantes.',
  validation:
    'Faltan datos obligatorios para completar tu perfil. Revisá la información e intentá nuevamente.',
} as const;

export class OnboardingApiError extends Error {
  readonly statusCode?: number;

  constructor(message: string, statusCode?: number) {
    super(message);
    this.name = 'OnboardingApiError';
    this.statusCode = statusCode;
  }
}

function mapOnboardingError(error: unknown): never {
  if (axios.isAxiosError(error)) {
    const status = error.response?.status;
    const rawMessage = error.response?.data as { message?: unknown } | undefined;
    const message =
      typeof rawMessage?.message === 'string' && rawMessage.message.length > 0
        ? rawMessage.message
        : status === 400
          ? ONBOARDING_ERROR_MESSAGES.validation
          : ONBOARDING_ERROR_MESSAGES.generic;

    throw new OnboardingApiError(message, status);
  }

  if (error instanceof Error) {
    throw new OnboardingApiError(error.message);
  }

  throw new OnboardingApiError(ONBOARDING_ERROR_MESSAGES.generic);
}

export const onboardingServiceReal: OnboardingServiceContract = {
  async completeOnboarding(): Promise<ProfileCompletionResponse> {
    try {
      const response = await apiClient.patch<ProfileCompletionResponse>(
        '/api/v1/onboarding/complete',
      );
      return response.data;
    } catch (error) {
      mapOnboardingError(error);
    }
  },
};

/** En modo demo no hay backend: el flujo local se considera completado. */
const onboardingServiceMock: OnboardingServiceContract = {
  async completeOnboarding(): Promise<ProfileCompletionResponse> {
    return { profileCompleted: true };
  },
};

export const onboardingService: OnboardingServiceContract =
  import.meta.env.VITE_ENABLE_MOCK_API === 'true'
    ? onboardingServiceMock
    : onboardingServiceReal;
