import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  LOCATION_PERMISSION_DENIED_MESSAGE,
  LOCATION_TIMEOUT_MESSAGE,
  LOCATION_UNSUPPORTED_MESSAGE,
  useCurrentLocation,
} from './useCurrentLocation';

function installGeolocation(
  getCurrentPosition: (
    success: PositionCallback,
    error?: PositionErrorCallback | null,
    options?: PositionOptions,
  ) => void,
): void {
  Object.defineProperty(navigator, 'geolocation', {
    configurable: true,
    value: { getCurrentPosition },
  });
}

function position(latitude: number, longitude: number): GeolocationPosition {
  return {
    coords: {
      latitude,
      longitude,
      accuracy: 10,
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

describe('useCurrentLocation (US 19B)', () => {
  afterEach(() => {
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: undefined,
    });
  });

  it('captura coordenadas y expone status ready con opciones de alta precisión', async () => {
    const getCurrentPosition = vi.fn(
      (success: PositionCallback, _error?: PositionErrorCallback | null, options?: PositionOptions) => {
        expect(options).toMatchObject({
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 60000,
        });
        success(position(-34.6037, -58.3816));
      },
    );
    installGeolocation(getCurrentPosition);

    const { result } = renderHook(() => useCurrentLocation());

    expect(result.current.status).toBe('idle');
    expect(result.current.isSupported).toBe(true);

    let coordinates: { latitude: number; longitude: number } | null = null;
    await act(async () => {
      coordinates = await result.current.requestLocation();
    });

    expect(coordinates).toEqual({ latitude: -34.6037, longitude: -58.3816 });
    expect(result.current.status).toBe('ready');
    expect(result.current.latitude).toBe(-34.6037);
    expect(result.current.longitude).toBe(-58.3816);
    expect(result.current.errorMessage).toBeNull();
    expect(getCurrentPosition).toHaveBeenCalledTimes(1);
  });

  it('expone status denied y el mensaje explicativo cuando se rechaza el permiso', async () => {
    installGeolocation((_success, error) => {
      error?.(positionError(1));
    });

    const { result } = renderHook(() => useCurrentLocation());

    await act(async () => {
      await result.current.requestLocation();
    });

    expect(result.current.status).toBe('denied');
    expect(result.current.errorMessage).toBe(LOCATION_PERMISSION_DENIED_MESSAGE);
    expect(result.current.latitude).toBeNull();
  });

  it('expone status error ante timeout', async () => {
    installGeolocation((_success, error) => {
      error?.(positionError(3));
    });

    const { result } = renderHook(() => useCurrentLocation());

    await act(async () => {
      await result.current.requestLocation();
    });

    expect(result.current.status).toBe('error');
    expect(result.current.errorMessage).toBe(LOCATION_TIMEOUT_MESSAGE);
  });

  it('informa cuando el navegador no soporta geolocalización', async () => {
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: undefined,
    });

    const { result } = renderHook(() => useCurrentLocation());

    let coordinates: unknown = 'pending';
    await act(async () => {
      coordinates = await result.current.requestLocation();
    });

    expect(coordinates).toBeNull();
    expect(result.current.status).toBe('error');
    expect(result.current.errorMessage).toBe(LOCATION_UNSUPPORTED_MESSAGE);
  });

  it('ignora solicitudes concurrentes mientras una lectura está en curso', async () => {
    let resolveFirst: ((value: GeolocationPosition) => void) | null = null;
    installGeolocation((success) => {
      resolveFirst = success;
    });

    const { result } = renderHook(() => useCurrentLocation());

    let first: unknown;
    let second: unknown;
    await act(async () => {
      const firstPromise = result.current.requestLocation();
      second = await result.current.requestLocation();
      resolveFirst?.(position(-34.6, -58.4));
      first = await firstPromise;
    });

    expect(second).toBeNull();
    expect(first).toEqual({ latitude: -34.6, longitude: -58.4 });
  });
});
