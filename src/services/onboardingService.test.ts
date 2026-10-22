import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AxiosError, AxiosHeaders } from 'axios';
import apiClient from './apiClient';
import {
  ONBOARDING_ERROR_MESSAGES,
  OnboardingApiError,
  onboardingServiceReal,
} from './onboardingService';

vi.mock('./apiClient', () => ({
  default: {
    patch: vi.fn(),
  },
}));

const mockPatch = apiClient.patch as unknown as ReturnType<typeof vi.fn>;

function buildHttpError(status: number, data?: unknown): AxiosError {
  const error = new AxiosError('Request failed');
  error.response = {
    status,
    statusText: '',
    data,
    headers: new AxiosHeaders(),
    config: { headers: new AxiosHeaders() },
  } as AxiosError['response'];
  return error;
}

describe('onboardingService', () => {
  beforeEach(() => {
    mockPatch.mockReset();
  });

  it('marca el onboarding como completado con PATCH /api/v1/onboarding/complete', async () => {
    mockPatch.mockResolvedValueOnce({ data: { profileCompleted: true } });

    await expect(onboardingServiceReal.completeOnboarding()).resolves.toEqual({
      profileCompleted: true,
    });
    expect(mockPatch).toHaveBeenCalledWith('/api/v1/onboarding/complete');
  });

  it('conserva el mensaje de validación enviado por el backend', async () => {
    mockPatch.mockRejectedValueOnce(
      buildHttpError(400, { message: 'Los profesionales deben cargar una foto.' }),
    );

    await expect(onboardingServiceReal.completeOnboarding()).rejects.toMatchObject({
      name: 'OnboardingApiError',
      statusCode: 400,
      message: 'Los profesionales deben cargar una foto.',
    });
  });

  it('usa un mensaje genérico ante errores inesperados del servidor', async () => {
    mockPatch.mockRejectedValueOnce(buildHttpError(500));

    await expect(onboardingServiceReal.completeOnboarding()).rejects.toEqual(
      new OnboardingApiError(ONBOARDING_ERROR_MESSAGES.generic, 500),
    );
  });
});
