import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  GEOLOCATION_PERMISSION_DENIED_MESSAGE,
  GEOLOCATION_TIMEOUT_MESSAGE,
  GEOLOCATION_UNSUPPORTED_MESSAGE,
  useGeolocation,
  type GeolocationResult,
} from './useGeolocation';

function installGeolocation(
  getCurrentPosition: (
    success: PositionCallback,
    error?: PositionErrorCallback | null,
  ) => void,
): void {
  Object.defineProperty(navigator, 'geolocation', {
    configurable: true,
    value: { getCurrentPosition },
  });
}

function position(
  latitude: number,
  longitude: number,
  accuracy = 12,
): GeolocationPosition {
  return {
    coords: {
      latitude,
      longitude,
      accuracy,
      altitude: null,
      altitudeAccuracy: null,
      heading: null,
      speed: null,
    },
    timestamp: Date.now(),
  } as GeolocationPosition;
}

function positionError(code: number): GeolocationPositionError {
  return {
    code,
    message: '',
    PERMISSION_DENIED: 1,
    POSITION_UNAVAILABLE: 2,
    TIMEOUT: 3,
  } as GeolocationPositionError;
}

describe('useGeolocation', () => {
  afterEach(() => {
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: undefined,
    });
  });

  it('captura latitud y longitud al autorizar el permiso', async () => {
    installGeolocation((success) => {
      success(position(-34.6037, -58.3816, 18));
    });

    const { result } = renderHook(() => useGeolocation());

    expect(result.current.isSupported).toBe(true);
    expect(result.current.latitude).toBeNull();

    let coordinates: GeolocationResult | null = null;
    await act(async () => {
      coordinates = await result.current.requestLocation();
    });

    expect(coordinates).toEqual({
      latitude: -34.6037,
      longitude: -58.3816,
      accuracy: 18,
    });
    expect(result.current.latitude).toBe(-34.6037);
    expect(result.current.longitude).toBe(-58.3816);
    expect(result.current.accuracy).toBe(18);
    expect(result.current.isLoading).toBe(false);
    expect(result.current.error).toBeNull();
  });

  it('expone un mensaje cuando el usuario niega el permiso', async () => {
    installGeolocation((_success, error) => {
      error?.(positionError(1));
    });

    const { result } = renderHook(() => useGeolocation());

    let coordinates: GeolocationResult | null = null;
    await act(async () => {
      coordinates = await result.current.requestLocation();
    });

    expect(coordinates).toBeNull();
    expect(result.current.error).toBe(GEOLOCATION_PERMISSION_DENIED_MESSAGE);
    expect(result.current.latitude).toBeNull();
    expect(result.current.isLoading).toBe(false);
  });

  it('distingue el timeout del navegador', async () => {
    installGeolocation((_success, error) => {
      error?.(positionError(3));
    });

    const { result } = renderHook(() => useGeolocation());

    await act(async () => {
      await result.current.requestLocation();
    });

    expect(result.current.error).toBe(GEOLOCATION_TIMEOUT_MESSAGE);
  });

  it('informa cuando el navegador no soporta geolocalización', async () => {
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: undefined,
    });

    const { result } = renderHook(() => useGeolocation());

    let coordinates: GeolocationResult | null = null;
    await act(async () => {
      coordinates = await result.current.requestLocation();
    });

    expect(result.current.isSupported).toBe(false);
    expect(coordinates).toBeNull();
    expect(result.current.error).toBe(GEOLOCATION_UNSUPPORTED_MESSAGE);
  });

  it('permite limpiar el error sin perder las coordenadas capturadas', async () => {
    installGeolocation((success) => {
      success(position(10, 20));
    });

    const { result } = renderHook(() => useGeolocation());

    await act(async () => {
      await result.current.requestLocation();
    });

    act(() => {
      result.current.clearError();
    });

    expect(result.current.error).toBeNull();
    expect(result.current.latitude).toBe(10);
    expect(result.current.longitude).toBe(20);
  });
});
