import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useRefreshOnFocus } from './useRefreshOnFocus';

describe('useRefreshOnFocus', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('ignora el segundo evento cuando focus y visibilitychange llegan juntos', () => {
    vi.useFakeTimers();
    const onRefresh = vi.fn();
    renderHook(() => useRefreshOnFocus(onRefresh));

    vi.advanceTimersByTime(31_000);

    act(() => {
      window.dispatchEvent(new Event('focus'));
      document.dispatchEvent(new Event('visibilitychange'));
      window.dispatchEvent(new Event('focus'));
    });

    expect(onRefresh).toHaveBeenCalledTimes(1);
  });
});
