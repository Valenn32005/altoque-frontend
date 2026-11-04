import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { chatService } from '../services/chatService';
import { useAuth } from './useAuth';
import { PRESENCE_HEARTBEAT_MS, usePresenceHeartbeat } from './usePresenceHeartbeat';

vi.mock('../services/chatService', () => ({
  chatService: {
    sendPresencePing: vi.fn().mockResolvedValue(undefined),
  },
}));

vi.mock('./useAuth', () => ({
  useAuth: vi.fn(),
}));

const mockedSendPresencePing = vi.mocked(chatService.sendPresencePing);
const mockedUseAuth = vi.mocked(useAuth);

describe('usePresenceHeartbeat (US 16)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('envía un ping inmediato y otro por cada intervalo con sesión activa', () => {
    mockedUseAuth.mockReturnValue({ isAuthenticated: true } as ReturnType<
      typeof useAuth
    >);

    renderHook(() => usePresenceHeartbeat());

    expect(mockedSendPresencePing).toHaveBeenCalledTimes(1);

    act(() => {
      vi.advanceTimersByTime(PRESENCE_HEARTBEAT_MS);
    });

    expect(mockedSendPresencePing).toHaveBeenCalledTimes(2);
  });

  it('no envía pings sin sesión activa', () => {
    mockedUseAuth.mockReturnValue({ isAuthenticated: false } as ReturnType<
      typeof useAuth
    >);

    renderHook(() => usePresenceHeartbeat());

    expect(mockedSendPresencePing).not.toHaveBeenCalled();
  });

  it('deja de enviar pings al desmontar', () => {
    mockedUseAuth.mockReturnValue({ isAuthenticated: true } as ReturnType<
      typeof useAuth
    >);

    const { unmount } = renderHook(() => usePresenceHeartbeat());
    expect(mockedSendPresencePing).toHaveBeenCalledTimes(1);

    unmount();

    act(() => {
      vi.advanceTimersByTime(PRESENCE_HEARTBEAT_MS * 2);
    });

    expect(mockedSendPresencePing).toHaveBeenCalledTimes(1);
  });
});
