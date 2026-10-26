import { useCallback, useEffect, useRef, useState } from 'react';

export type CurrentLocationStatus = 'idle' | 'loading' | 'ready' | 'denied' | 'error';

export interface CurrentLocationCoordinates {
  readonly latitude: number;
  readonly longitude: number;
}

export interface UseCurrentLocationResult {
  readonly status: CurrentLocationStatus;
  readonly latitude: number | null;
  readonly longitude: number | null;
  readonly errorMessage: string | null;
  readonly isSupported: boolean;
  /** Solicita una lectura puntual al navegador. */
  readonly requestLocation: () => Promise<CurrentLocationCoordinates | null>;
}

export const LOCATION_UNSUPPORTED_MESSAGE =
  'Tu navegador no soporta la geolocalización. No es posible capturar tu ubicación.';
export const LOCATION_PERMISSION_DENIED_MESSAGE =
  'Se requiere acceso a tu ubicación para publicar la solicitud y calcular la cercanía de los profesionales. Por favor habilita los permisos de ubicación en tu navegador.';
export const LOCATION_UNAVAILABLE_MESSAGE =
  'No pudimos obtener tu ubicación en este momento. Intentá nuevamente.';
export const LOCATION_TIMEOUT_MESSAGE =
  'La ubicación tardó demasiado en responderse. Intentá nuevamente.';

function hasGeolocationSupport(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    typeof navigator.geolocation?.getCurrentPosition === 'function'
  );
}

function toStatusAndMessage(
  error: GeolocationPositionError | null | undefined,
): { status: CurrentLocationStatus; message: string } {
  if (error?.code === 1) {
    return { status: 'denied', message: LOCATION_PERMISSION_DENIED_MESSAGE };
  }
  if (error?.code === 3) {
    return { status: 'error', message: LOCATION_TIMEOUT_MESSAGE };
  }
  return { status: 'error', message: LOCATION_UNAVAILABLE_MESSAGE };
}

/**
 * US 19B: hook reutilizable para obtener la ubicación actual del usuario.
 *
 * <p>Se usa tanto al publicar una solicitud (cliente) como para el tracking
 * pasivo del profesional. No inicia tracking continuo: cada llamada a
 * `requestLocation` hace una lectura puntual con alta precisión.</p>
 */
export function useCurrentLocation(): UseCurrentLocationResult {
  const [status, setStatus] = useState<CurrentLocationStatus>('idle');
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const isMountedRef = useRef(true);
  const isRequestingRef = useRef(false);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const isSupported = hasGeolocationSupport();

  const requestLocation = useCallback((): Promise<CurrentLocationCoordinates | null> => {
    if (!hasGeolocationSupport()) {
      if (isMountedRef.current) {
        setStatus('error');
        setErrorMessage(LOCATION_UNSUPPORTED_MESSAGE);
      }
      return Promise.resolve(null);
    }

    if (isRequestingRef.current) {
      return Promise.resolve(null);
    }

    isRequestingRef.current = true;
    if (isMountedRef.current) {
      setStatus('loading');
      setErrorMessage(null);
    }

    return new Promise<CurrentLocationCoordinates | null>((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          isRequestingRef.current = false;
          if (!isMountedRef.current) {
            resolve(null);
            return;
          }

          const nextLatitude = position.coords.latitude;
          const nextLongitude = position.coords.longitude;
          setLatitude(nextLatitude);
          setLongitude(nextLongitude);
          setStatus('ready');
          setErrorMessage(null);
          resolve({ latitude: nextLatitude, longitude: nextLongitude });
        },
        (positionError) => {
          isRequestingRef.current = false;
          if (!isMountedRef.current) {
            resolve(null);
            return;
          }

          const { status: nextStatus, message } = toStatusAndMessage(positionError);
          setStatus(nextStatus);
          setErrorMessage(message);
          resolve(null);
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 60000,
        },
      );
    });
  }, []);

  return {
    status,
    latitude,
    longitude,
    errorMessage,
    isSupported,
    requestLocation,
  };
}
