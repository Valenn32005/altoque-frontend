import { beforeEach, describe, expect, it } from 'vitest';
import {
  SESSION_IDLE_LIMIT_MS,
  clearLastActive,
  isSessionIdleExpired,
  touchLastActive,
} from './sessionActivity';

describe('sessionActivity', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('sin marca de actividad la sesión se considera vigente', () => {
    expect(isSessionIdleExpired()).toBe(false);
  });

  it('dentro de las 12 hs sigue vigente', () => {
    const now = 1_000_000_000_000;
    touchLastActive(now - SESSION_IDLE_LIMIT_MS + 1000);
    expect(isSessionIdleExpired(now)).toBe(false);
  });

  it('pasadas las 12 hs vence', () => {
    const now = 1_000_000_000_000;
    touchLastActive(now - SESSION_IDLE_LIMIT_MS - 1000);
    expect(isSessionIdleExpired(now)).toBe(true);
  });

  it('al limpiar la marca deja de vencer', () => {
    touchLastActive(1);
    clearLastActive();
    expect(isSessionIdleExpired()).toBe(false);
  });
});
