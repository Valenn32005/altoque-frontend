import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { identityVerificationMockService as service } from './identityVerificationService.mock';

const file = (name: string, type = 'image/jpeg') => new File(['x'], name, { type });
const files = {
  dniFront: file('f.jpg'),
  dniBack: file('b.jpg'),
  selfie: file('s.jpg'),
};

async function newGesture() {
  const status = await service.issueChallenge();
  return status.gestureCode!;
}

describe('identityVerificationMockService', () => {
  beforeEach(() => service.reset());
  afterEach(() => vi.useRealTimers());

  it('inicia no verificada, con 3 intentos y sin gesto', async () => {
    await expect(service.getStatus()).resolves.toMatchObject({
      status: 'NO_VERIFICADA',
      attemptsUsed: 0,
      attemptsRemaining: 3,
      gestureCode: null,
      blockingReason: 'CHALLENGE_REQUIRED',
    });
  });

  it('emite un gesto del catálogo con vigencia', async () => {
    const status = await service.issueChallenge();
    expect(['THUMBS_UP', 'VICTORY', 'OPEN_PALM', 'POINTING_UP', 'CLOSED_FIST']).toContain(
      status.gestureCode,
    );
    expect(status.gestureEmoji).toBeTruthy();
    expect(status.canSubmit).toBe(true);
  });

  it('el desafío vence según el TTL configurado', async () => {
    vi.useFakeTimers();
    service.configure({ challengeTtlMs: 1000 });
    await service.issueChallenge();
    vi.advanceTimersByTime(1500);
    const status = await service.getStatus();
    expect(status.gestureCode).toBeNull();
    expect(status.blockingReason).toBe('CHALLENGE_REQUIRED');
  });

  it('verifica y consume el desafío (un solo uso)', async () => {
    const gestureCode = await newGesture();
    const result = await service.submitAttempt({ ...files, gestureCode });
    expect(result.result).toBe('VERIFIED');
    await expect(service.getStatus()).resolves.toMatchObject({ status: 'VERIFICADA' });
    await expect(service.issueChallenge()).rejects.toMatchObject({ code: 'ALREADY_VERIFIED' });
  });

  it('tres FAILED derivan a PENDING_REVIEW', async () => {
    service.configure({ outcomes: ['FAILED'] });
    const results = [];
    for (let i = 0; i < 3; i += 1) {
      const gestureCode = await newGesture();
      results.push(await service.submitAttempt({ ...files, gestureCode }));
    }
    expect(results.map((r) => r.attemptsRemaining)).toEqual([2, 1, 0]);
    expect(results.map((r) => r.result)).toEqual(['FAILED', 'FAILED', 'PENDING_REVIEW']);
    await expect(service.getStatus()).resolves.toMatchObject({
      status: 'PENDIENTE_DE_REVISION',
    });
  });

  it('PENDING_REVIEW por inconsistencia no consume intentos', async () => {
    service.configure({ outcomes: ['PENDING_REVIEW'] });
    const gestureCode = await newGesture();
    const result = await service.submitAttempt({ ...files, gestureCode });
    expect(result).toMatchObject({ result: 'PENDING_REVIEW', attemptsUsed: 0, attemptsRemaining: 3 });
  });

  it('PROVIDER_UNAVAILABLE no consume intento ni desafío', async () => {
    service.configure({ outcomes: ['PROVIDER_UNAVAILABLE', 'VERIFIED'] });
    const gestureCode = await newGesture();
    await expect(service.submitAttempt({ ...files, gestureCode })).rejects.toMatchObject({
      code: 'PROVIDER_UNAVAILABLE',
      statusCode: 503,
    });
    const status = await service.getStatus();
    expect(status.attemptsUsed).toBe(0);
    expect(status.gestureCode).toBe(gestureCode);
    await expect(service.submitAttempt({ ...files, gestureCode })).resolves.toMatchObject({
      result: 'VERIFIED',
    });
  });

  it('rechaza gesto distinto y sin desafío', async () => {
    await expect(
      service.submitAttempt({ ...files, gestureCode: 'VICTORY' }),
    ).rejects.toMatchObject({ code: 'CHALLENGE_REQUIRED' });
    const gestureCode = await newGesture();
    const other = gestureCode === 'VICTORY' ? 'OPEN_PALM' : 'VICTORY';
    await expect(service.submitAttempt({ ...files, gestureCode: other })).rejects.toMatchObject({
      code: 'CHALLENGE_MISMATCH',
    });
  });

  it('reset vuelve al estado inicial', async () => {
    service.configure({ outcomes: ['VERIFIED'] });
    const gestureCode = await newGesture();
    await service.submitAttempt({ ...files, gestureCode });
    service.reset();
    await expect(service.getStatus()).resolves.toMatchObject({ status: 'NO_VERIFICADA' });
  });
});
