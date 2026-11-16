import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useIdentityVerification } from './useIdentityVerification';
import { identityVerificationService } from '../services/identityVerificationService';
import { IdentityVerificationApiError } from '../types/identityVerification';
import type {
  IdentityVerificationAttemptResult,
  IdentityVerificationStatus,
} from '../types/identityVerification';

vi.mock('../services/identityVerificationService', () => ({
  identityVerificationService: {
    getStatus: vi.fn(),
    issueChallenge: vi.fn(),
    submitAttempt: vi.fn(),
  },
}));

const service = vi.mocked(identityVerificationService);

const base: IdentityVerificationStatus = {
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

function withGesture(expiresInMs = 600_000): IdentityVerificationStatus {
  return {
    ...base,
    gestureCode: 'VICTORY',
    gestureLabel: 'Victoria',
    gestureEmoji: '✌️',
    gestureExpiresAt: new Date(Date.now() + expiresInMs).toISOString(),
    canSubmit: true,
    blockingReason: null,
  };
}

const result = (over: Partial<IdentityVerificationAttemptResult>): IdentityVerificationAttemptResult => ({
  attemptId: 1,
  result: 'VERIFIED',
  status: 'VERIFICADA',
  attemptsUsed: 1,
  attemptsRemaining: 2,
  gestureExpected: 'VICTORY',
  gestureDetected: 'VICTORY',
  failureReasons: [],
  message: 'ok',
  resolvedAt: null,
  ...over,
});

const img = (name: string) => new File(['x'], name, { type: 'image/jpeg' });

async function ready() {
  const hook = renderHook(() => useIdentityVerification());
  await waitFor(() => expect(hook.result.current.isLoading).toBe(false));
  await waitFor(() => expect(hook.result.current.isStartingChallenge).toBe(false));
  return hook;
}

function fillAll(hook: Awaited<ReturnType<typeof ready>>) {
  act(() => {
    hook.result.current.setFile('DNI_FRONT', img('f.jpg'));
    hook.result.current.setFile('DNI_BACK', img('b.jpg'));
    hook.result.current.setFile('SELFIE', img('s.jpg'));
  });
}

describe('useIdentityVerification', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    service.getStatus.mockResolvedValue(base);
    service.issueChallenge.mockResolvedValue(withGesture());
  });

  it('carga el estado y emite un gesto automáticamente una vez', async () => {
    const { result: hook } = await ready();
    expect(service.getStatus).toHaveBeenCalledTimes(1);
    expect(service.issueChallenge).toHaveBeenCalledTimes(1);
    expect(hook.current.status?.gestureCode).toBe('VICTORY');
    expect(hook.current.secondsRemaining).toBeGreaterThan(590);
  });

  it('no emite gesto con autoIssueChallenge desactivado', async () => {
    const hook = renderHook(() => useIdentityVerification({ autoIssueChallenge: false }));
    await waitFor(() => expect(hook.result.current.isLoading).toBe(false));
    expect(service.issueChallenge).not.toHaveBeenCalled();
  });

  it('expone error de carga y permite reintentar', async () => {
    service.getStatus.mockRejectedValueOnce(
      new IdentityVerificationApiError('boom', 'NETWORK_ERROR', undefined, true),
    );
    const hook = renderHook(() => useIdentityVerification());
    await waitFor(() => expect(hook.result.current.error?.code).toBe('NETWORK_ERROR'));
    expect(hook.result.current.error?.retryable).toBe(true);
    await act(async () => {
      await hook.result.current.refetch();
    });
    await waitFor(() => expect(hook.result.current.error).toBeNull());
    expect(hook.result.current.status).not.toBeNull();
  });

  it('marca el desafío vencido y regenera sin tocar intentos', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    service.issueChallenge.mockResolvedValueOnce(withGesture(2000));
    const hook = renderHook(() => useIdentityVerification());
    await vi.waitFor(() => expect(hook.result.current.status?.gestureCode).toBe('VICTORY'));
    act(() => {
      vi.advanceTimersByTime(3500);
    });
    expect(hook.result.current.challengeExpired).toBe(true);
    expect(hook.result.current.canSubmit).toBe(false);

    service.issueChallenge.mockResolvedValueOnce(withGesture());
    await act(async () => {
      await hook.result.current.issueChallenge();
    });
    expect(hook.result.current.challengeExpired).toBe(false);
    expect(hook.result.current.status?.attemptsUsed).toBe(0);
    vi.useRealTimers();
  });

  it('valida localmente y habilita el envío solo con las tres fotos', async () => {
    const hook = await ready();
    act(() => hook.result.current.setFile('DNI_FRONT', new File(['x'], 'a.gif', { type: 'image/gif' })));
    expect(hook.result.current.fileErrors.DNI_FRONT).toContain('JPG, JPEG o PNG');
    expect(hook.result.current.canSubmit).toBe(false);

    fillAll(hook);
    expect(hook.result.current.fileErrors).toEqual({});
    expect(hook.result.current.canSubmit).toBe(true);

    act(() => hook.result.current.removeFile('SELFIE'));
    expect(hook.result.current.canSubmit).toBe(false);
  });

  it('envía una sola vez ante doble disparo y descarta fotos tras éxito', async () => {
    let resolve: (value: IdentityVerificationAttemptResult) => void = () => undefined;
    service.submitAttempt.mockReturnValue(new Promise((r) => (resolve = r)));
    service.getStatus.mockResolvedValueOnce(base).mockResolvedValue({
      ...base,
      status: 'VERIFICADA',
      verified: true,
      attemptsUsed: 1,
      attemptsRemaining: 2,
      blockingReason: 'ALREADY_VERIFIED',
    });
    const hook = await ready();
    fillAll(hook);

    let first!: Promise<boolean>;
    let second!: Promise<boolean>;
    act(() => {
      first = hook.result.current.submit();
      second = hook.result.current.submit();
    });
    await act(async () => {
      resolve(result({}));
      await Promise.all([first, second]);
    });
    expect(service.submitAttempt).toHaveBeenCalledTimes(1);
    expect(service.submitAttempt.mock.calls[0][0].gestureCode).toBe('VICTORY');
    expect(hook.result.current.result?.result).toBe('VERIFIED');
    expect(hook.result.current.files).toEqual({ DNI_FRONT: null, DNI_BACK: null, SELFIE: null });
    expect(hook.result.current.status?.status).toBe('VERIFICADA');
  });

  it('un FAILED incrementa intentos, señala la imagen y emite nuevo gesto', async () => {
    service.submitAttempt.mockResolvedValue(
      result({
        result: 'FAILED',
        status: 'NO_VERIFICADA',
        attemptsUsed: 1,
        attemptsRemaining: 2,
        failureReasons: ['El frente del DNI no es legible'],
      }),
    );
    const hook = await ready();
    fillAll(hook);
    service.issueChallenge.mockClear();
    await act(async () => {
      await hook.result.current.submit();
    });
    expect(hook.result.current.failedImageKinds).toEqual(['DNI_FRONT']);
    expect(service.issueChallenge).toHaveBeenCalledTimes(1);
  });

  it('PENDING_REVIEW no emite nuevo gesto', async () => {
    service.submitAttempt.mockResolvedValue(
      result({ result: 'PENDING_REVIEW', status: 'PENDIENTE_DE_REVISION', attemptsRemaining: 3, attemptsUsed: 0 }),
    );
    const hook = await ready();
    fillAll(hook);
    service.issueChallenge.mockClear();
    await act(async () => {
      await hook.result.current.submit();
    });
    expect(service.issueChallenge).not.toHaveBeenCalled();
  });

  it('conserva fotos y gesto ante PROVIDER_UNAVAILABLE / red', async () => {
    service.submitAttempt.mockRejectedValue(
      new IdentityVerificationApiError('no disponible', 'PROVIDER_UNAVAILABLE', 503),
    );
    const hook = await ready();
    fillAll(hook);
    await act(async () => {
      await hook.result.current.submit();
    });
    expect(hook.result.current.submitError).toMatchObject({
      code: 'PROVIDER_UNAVAILABLE',
      retryable: true,
    });
    expect(hook.result.current.files.DNI_FRONT).not.toBeNull();
    expect(hook.result.current.status?.gestureCode).toBe('VICTORY');
    expect(hook.result.current.canSubmit).toBe(true);
  });

  it('regenera el gesto ante CHALLENGE_EXPIRED conservando las fotos', async () => {
    service.submitAttempt.mockRejectedValue(
      new IdentityVerificationApiError('venció', 'CHALLENGE_EXPIRED', 400),
    );
    const hook = await ready();
    fillAll(hook);
    service.issueChallenge.mockClear();
    await act(async () => {
      await hook.result.current.submit();
    });
    expect(service.issueChallenge).toHaveBeenCalledTimes(1);
    expect(hook.result.current.files.SELFIE).not.toBeNull();
  });

  it('no escribe en localStorage ni sessionStorage', async () => {
    const local = vi.spyOn(Storage.prototype, 'setItem');
    service.submitAttempt.mockResolvedValue(result({}));
    const hook = await ready();
    fillAll(hook);
    await act(async () => {
      await hook.result.current.submit();
    });
    expect(local).not.toHaveBeenCalled();
    local.mockRestore();
  });
});
