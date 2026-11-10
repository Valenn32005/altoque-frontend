import { afterEach, describe, expect, it, vi } from 'vitest';
import { generateIdempotencyKey } from './idempotencyKey';

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('generateIdempotencyKey', () => {
  it('genera un UUID v4 distinto en cada llamada y de menos de 100 caracteres', () => {
    const first = generateIdempotencyKey();
    const second = generateIdempotencyKey();

    expect(first).toMatch(UUID_V4);
    expect(second).toMatch(UUID_V4);
    expect(first).not.toBe(second);
    expect(first.length).toBeLessThanOrEqual(100);
  });

  it('arma un UUID v4 válido con getRandomValues cuando no existe randomUUID', () => {
    vi.stubGlobal('crypto', {
      getRandomValues: (array: Uint8Array) => {
        array.fill(255);
        return array;
      },
    });

    expect(generateIdempotencyKey()).toMatch(UUID_V4);
  });

  it('usa un respaldo aleatorio si no hay API de criptografía', () => {
    vi.stubGlobal('crypto', undefined);

    expect(generateIdempotencyKey()).toMatch(UUID_V4);
  });
});
