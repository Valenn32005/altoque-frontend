import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AxiosError } from 'axios';
import apiClient from './apiClient';
import { identityVerificationServiceReal } from './identityVerificationService';
import { IdentityVerificationApiError } from '../types/identityVerification';

vi.mock('./apiClient', () => ({
  default: { get: vi.fn(), post: vi.fn() },
}));

const mockedGet = vi.mocked(apiClient.get);
const mockedPost = vi.mocked(apiClient.post);
const BASE = '/api/v1/professionals/me/identity-verification';

const status = {
  status: 'NO_VERIFICADA',
  verified: false,
  attemptsUsed: 0,
  attemptsRemaining: 3,
  gestureCode: null,
  gestureLabel: null,
  gestureEmoji: null,
  gestureExpiresAt: null,
  canSubmit: false,
  blockingReason: 'CHALLENGE_REQUIRED',
};

function axiosError(statusCode: number | null, data?: unknown): AxiosError {
  const error = new AxiosError('fail');
  if (statusCode !== null) {
    error.response = { status: statusCode, data } as AxiosError['response'];
  }
  return error;
}

describe('identityVerificationServiceReal', () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(() => vi.restoreAllMocks());

  it('consulta el estado con la URL correcta', async () => {
    mockedGet.mockResolvedValue({ data: status });
    await expect(identityVerificationServiceReal.getStatus()).resolves.toMatchObject({
      status: 'NO_VERIFICADA',
    });
    expect(mockedGet).toHaveBeenCalledWith(BASE);
  });

  it('genera el desafío con POST sin cuerpo', async () => {
    mockedPost.mockResolvedValue({ data: status });
    await identityVerificationServiceReal.issueChallenge();
    expect(mockedPost).toHaveBeenCalledWith(`${BASE}/challenge`);
  });

  it('envía multipart con las cuatro partes y sin tocar el timeout', async () => {
    const result = {
      attemptId: 1,
      result: 'VERIFIED',
      status: 'VERIFICADA',
      attemptsUsed: 1,
      attemptsRemaining: 2,
      failureReasons: [],
      message: 'ok',
    };
    mockedPost.mockResolvedValue({ data: result });
    const setItem = vi.spyOn(Storage.prototype, 'setItem');
    const front = new File(['a'], 'f.jpg', { type: 'image/jpeg' });
    const back = new File(['b'], 'b.jpg', { type: 'image/jpeg' });
    const selfie = new File(['c'], 's.png', { type: 'image/png' });

    await identityVerificationServiceReal.submitAttempt({
      dniFront: front,
      dniBack: back,
      selfie,
      gestureCode: 'VICTORY',
    });

    const [url, body, config] = mockedPost.mock.calls[0];
    expect(url).toBe(`${BASE}/attempts`);
    const form = body as FormData;
    expect(form.get('dniFront')).toBeInstanceOf(File);
    expect(form.get('dniBack')).toBeInstanceOf(File);
    expect(form.get('selfie')).toBeInstanceOf(File);
    expect(form.get('gestureCode')).toBe('VICTORY');
    expect(config).toEqual({ headers: { 'Content-Type': 'multipart/form-data' } });
    expect(setItem).not.toHaveBeenCalled();
  });

  it('prioriza ErrorResponse.code sobre el derivado del HTTP', async () => {
    mockedPost.mockRejectedValue(
      axiosError(409, { code: 'PENDING_ADMIN_REVIEW', message: 'En revisión' }),
    );
    await expect(identityVerificationServiceReal.issueChallenge()).rejects.toMatchObject({
      code: 'PENDING_ADMIN_REVIEW',
      message: 'En revisión',
      statusCode: 409,
    });
  });

  it('mapea 503, red y 5xx', async () => {
    mockedGet.mockRejectedValueOnce(axiosError(503));
    await expect(identityVerificationServiceReal.getStatus()).rejects.toMatchObject({
      code: 'PROVIDER_UNAVAILABLE',
    });
    mockedGet.mockRejectedValueOnce(axiosError(null));
    await expect(identityVerificationServiceReal.getStatus()).rejects.toMatchObject({
      code: 'NETWORK_ERROR',
      isNetworkError: true,
    });
    mockedGet.mockRejectedValueOnce(axiosError(500));
    await expect(identityVerificationServiceReal.getStatus()).rejects.toMatchObject({
      code: 'SERVER_ERROR',
    });
  });

  it('lanza SERVER_ERROR si la respuesta tiene forma inválida', async () => {
    mockedGet.mockResolvedValue({ data: { foo: 'bar' } });
    const error = await identityVerificationServiceReal.getStatus().catch((e: unknown) => e);
    expect(error).toBeInstanceOf(IdentityVerificationApiError);
    expect((error as IdentityVerificationApiError).code).toBe('SERVER_ERROR');
  });
});
