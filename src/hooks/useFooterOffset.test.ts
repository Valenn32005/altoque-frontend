import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useFooterOffset } from './useFooterOffset';

describe('useFooterOffset', () => {
  let originalIO: typeof IntersectionObserver | undefined;

  beforeEach(() => {
    originalIO = globalThis.IntersectionObserver;
    // jsdom may not provide IntersectionObserver; provide a minimal mock.
    class MockIO {
      observe = vi.fn();
      unobserve = vi.fn();
      disconnect = vi.fn();
      takeRecords = vi.fn(() => []);
      root = null;
      rootMargin = '';
      thresholds = [];
      constructor() {}
    }
    globalThis.IntersectionObserver = MockIO;
    vi.stubGlobal('requestAnimationFrame', () => {
      // No se invoca sincrónicamente para evitar recursión infinita en tests.
      return 1;
    });
    vi.stubGlobal('cancelAnimationFrame', vi.fn());
  });

  afterEach(() => {
    if (originalIO) globalThis.IntersectionObserver = originalIO;
    vi.unstubAllGlobals();
    document.body.innerHTML = '';
  });

  it('returns 0 when there is no footer', () => {
    const { result } = renderHook(() => useFooterOffset());
    expect(result.current).toBe(0);
  });

  it('returns a positive offset when a footer is already visible', () => {
    const footer = document.createElement('footer');
    footer.getBoundingClientRect = () =>
      ({ top: window.innerHeight - 40, bottom: window.innerHeight + 10, left: 0, right: 0, width: 0, height: 50, x: 0, y: 0, toJSON: () => ({}) } as DOMRect);
    document.body.appendChild(footer);

    const { result } = renderHook(() => useFooterOffset());
    expect(result.current).toBeGreaterThan(0);
  });
});
