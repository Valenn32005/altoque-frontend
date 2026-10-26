import { useCallback, useEffect, useRef, useState } from 'react';

export const GEOLOCATION_UNSUPPORTED_MESSAGE =
  'Tu navegador no soporta la geolocalización. No es posible capturar tu ubicación.';
export const GEOLOCATION_PERMISSION_DENIED_MESSAGE =
  'No autorizaste el acceso a tu ubicación. Podés habilitarlo desde los permisos del navegador.';
export const GEOLOCATION_UNAVAILABLE_MESSAGE =
  'No pudimos obtener tu ubicación en este momento. Intentá nuevamente.';
export const GEOLOCATION_TIMEOUT_MESSAGE =
  'La ubicación tardó demasiado en responderse. Intentá nuevamente.';

export interface GeolocationResult {
  readonly latitude: number;
  readonly longitude: number;
  readonly accuracy: number | null;
}

export interface UseGeolocationResult {
  readonly latitude: number | null;
  readonly longitude: number | null;
  readonly accuracy: number | null;
  readonly isLoading: boolean;
  readonly error: string | null;
  readonly isSupported: boolean;
  /** Solicita una lectura puntual al navegador. */
  readonly requestLocation: () => Promise<GeolocationResult | null>;
  readonly clearError: () => void;
}

function hasGeolocationSupport(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    typeof navigator.geolocation?.getCurrentPosition === 'function'
  );
}

function messageForError(error: GeolocationPositionError | null | undefined): string {
  switch (error?.code) {
    case 1:
      return GEOLOCATION_PERMISSION_DENIED_MESSAGE;
    case 2:
      return GEOLOCATION_UNAVAILABLE_MESSAGE;
    case 3:
      return GEOLOCATION_TIMEOUT_MESSAGE;
    default:
      return GEOLOCATION_UNAVAILABLE_MESSAGE;
  }
}

/**
 * Encapsula la Geolocation API del navegador (US 19A).
 *
 * <p>Expone las coordenadas capturadas, los estados de carga y error, y una
 * función `requestLocation` que devuelve la lectura o `null` si el usuario
 * rechaza el permiso o el dispositivo no puede resolverla.</p>
 */
export function useGeolocation(): UseGeolocationResult {
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isMountedRef = useRef(true);
  const isRequestingRef = useRef(false);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const isSupported = hasGeolocationSupport();

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const requestLocation = useCallback((): Promise<GeolocationResult | null> => {
    if (!hasGeolocationSupport()) {
      setError(GEOLOCATION_UNSUPPORTED_MESSAGE);
      return Promise.resolve(null);
    }

    if (isRequestingRef.current) {
      return Promise.resolve(null);
    }

    isRequestingRef.current = true;
    setIsLoading(true);
    setError(null);

    return new Promise<GeolocationResult | null>((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          isRequestingRef.current = false;
          if (!isMountedRef.current) {
            resolve(null);
            return;
          }

          const nextLatitude = position.coords.latitude;
          const nextLongitude = position.coords.longitude;
          const nextAccuracy = Number.isFinite(position.coords.accuracy)
            ? position.coords.accuracy
            : null;

          setLatitude(nextLatitude);
          setLongitude(nextLongitude);
          setAccuracy(nextAccuracy);
          setIsLoading(false);
          resolve({
            latitude: nextLatitude,
            longitude: nextLongitude,
            accuracy: nextAccuracy,
          });
        },
        (positionError) => {
          isRequestingRef.current = false;
          if (!isMountedRef.current) {
            resolve(null);
            return;
          }

          setError(messageForError(positionError));
          setIsLoading(false);
          resolve(null);
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0,
        },
      );
    });
  }, []);

  return {
    latitude,
    longitude,
    accuracy,
    isLoading,
    error,
    isSupported,
    requestLocation,
    clearError,
  };
}
