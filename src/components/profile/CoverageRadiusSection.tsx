import React from 'react';
import { useGeolocation } from '../../hooks/useGeolocation';
import { useProfessionalLocationSync } from '../../hooks/useProfessionalLocationSync';

/** Valor por defecto del radio de cobertura en km cuando no hay uno guardado o se vuelve a activar. */
export const DEFAULT_COVERAGE_RADIUS_KM = 10;
/** Límites del rango de cobertura expresado en kilómetros. */
export const MIN_COVERAGE_RADIUS_KM = 0;
export const MAX_COVERAGE_RADIUS_KM = 100;

export interface CoverageRadiusSectionProps {
  /** Estado del interruptor "Zona de cobertura activa", controlado por el contenedor. */
  enabled: boolean;
  /** Coordenadas vigentes en el estado del contenedor (precargadas del perfil o capturadas). */
  latitude: number | null;
  longitude: number | null;
  /** Valor del slider de radio en km, controlado por el contenedor. */
  radiusKm: number;
  /** El contenedor actualiza su estado cuando el usuario mueve el slider. */
  onRadiusChange: (radiusKm: number) => void;
  /** Captura exitosa al activar el interruptor: el contenedor guarda las coordenadas. */
  onLocationCaptured: (latitude: number, longitude: number) => void;
  /** Desactivación del interruptor: el contenedor pausa el tracking y baja el radio a 0 km. */
  onDeactivate: () => void;
  /** Mensaje de error de cobertura que muestra el contenedor (captura, soporte, etc.). */
  error: string | null;
  /** Propaga mensajes de error al estado del contenedor. */
  onError: (message: string | null) => void;
  /** Deshabilita los controles durante envíos al backend. */
  busy?: boolean;
}

/**
 * Sección compartida de "Zona de cobertura" del profesional (US 19A / 19B).
 *
 * <p>Sustituye la captura manual por un toggle: al activarlo se solicita el
 * permiso de geolocalización del navegador automáticamente, la ubicación
 * capturada queda como centro de la zona y se inicia el tracking pasivo
 * (refresco cada 5 minutos reutilizando {@link useProfessionalLocationSync}).
 * Al desactivarlo el tracking se pausa y el slider queda inhabilitado en
 * 0 km. El usuario nunca ve coordenadas crudas: solo el toggle y el radio.</p>
 */
export function CoverageRadiusSection({
  enabled,
  latitude,
  longitude,
  radiusKm,
  onRadiusChange,
  onLocationCaptured,
  onDeactivate,
  error,
  onError,
  busy = false,
}: CoverageRadiusSectionProps) {
  const geolocation = useGeolocation();
  // El tracking pasivo (US 19B) vive con esta sección: sync inicial + refresco
  // cada 5 minutos mientras la zona esté activa; cuando se apaga, se pausa.
  const locationSync = useProfessionalLocationSync({ enabled, intervalEnabled: enabled });

  const handleToggleChange = async (checked: boolean): Promise<void> => {
    if (!checked) {
      onError(null);
      onDeactivate();
      return;
    }

    onError(null);
    if (!geolocation.isSupported) {
      onError(
        'Tu navegador no soporta geolocalización. Configurá tu zona desde un dispositivo con GPS o con un navegador compatible.',
      );
      return;
    }

    const result = await geolocation.requestLocation();
    if (result === null) {
      onError(
        geolocation.error ??
          'No pudimos obtener tu ubicación. Revisá el permiso del navegador e intentá nuevamente.',
      );
      return;
    }

    onLocationCaptured(result.latitude, result.longitude);
    // Primer envío del tracking con la ubicación activa (ignora el throttle).
    void locationSync.sync(true);
  };

  const hasCoordinates = latitude !== null && longitude !== null;
  const radiusDisabled = Boolean(busy) || !enabled || geolocation.isLoading;

  return (
    <section
      aria-labelledby="coverage-section-title"
      className="space-y-4 rounded-lg border border-brand-line bg-brand-ice/60 p-4"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-0.5">
          <h3 id="coverage-section-title" className="text-sm font-semibold text-brand-ink">
            Radio de cobertura
          </h3>
          <p className="text-xs text-brand-muted">
            {enabled
              ? 'Usamos tu ubicación como centro de la zona, con refresco automático en segundo plano.'
              : 'Capturamos tu ubicación del navegador y definís tu radio de atención en kilómetros.'}
          </p>
        </div>

        <div className="flex items-center justify-between gap-3">
          <label
            htmlFor="coverage-enabled-toggle"
            className="text-sm font-semibold text-brand-ink cursor-pointer"
          >
            Zona de cobertura activa
          </label>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              id="coverage-enabled-toggle"
              type="checkbox"
              checked={enabled}
              onChange={(event) => void handleToggleChange(event.target.checked)}
              disabled={busy}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-brand-line peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-brand-blue rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-brand-line after:border after:rounded-full after:h-5 after:w-5 after:transition peer-checked:bg-brand-blue" />
            <span className="ml-3 text-sm font-medium text-brand-ink">
              {enabled ? 'Activa' : 'Inactiva'}
            </span>
          </label>
        </div>
      </div>

      {geolocation.isLoading && (
        <p role="status" className="text-xs font-medium text-brand-blue-dark">
          Obteniendo ubicación...
        </p>
      )}
      {!geolocation.isSupported && (
        <p className="text-xs font-medium text-brand-warning-ink">
          Tu navegador no soporta geolocalización.
        </p>
      )}

      <div>
        <label
          htmlFor="coverage-radius"
          className="block text-sm font-medium text-brand-ink"
        >
          Radio de cobertura (km)
        </label>
        <div className="mt-1 flex items-center gap-3">
          <input
            id="coverage-radius"
            type="range"
            min={MIN_COVERAGE_RADIUS_KM}
            max={MAX_COVERAGE_RADIUS_KM}
            step={1}
            value={radiusKm}
            onChange={(event) => {
              const next = Number(event.target.value);
              onRadiusChange(Number.isFinite(next) ? next : DEFAULT_COVERAGE_RADIUS_KM);
            }}
            disabled={radiusDisabled}
            aria-describedby="coverage-radius-value"
            style={{
              '--slider-fill': `${((radiusKm - MIN_COVERAGE_RADIUS_KM) / (MAX_COVERAGE_RADIUS_KM - MIN_COVERAGE_RADIUS_KM)) * 100}%`,
            } as React.CSSProperties}
            className="distance-slider distance-slider--blue w-full cursor-pointer disabled:opacity-50"
          />
          <span
            id="coverage-radius-value"
            className="min-w-14 text-right text-sm font-semibold tabular-nums text-brand-ink"
          >
            {radiusKm} km
          </span>
        </div>
        <p className="mt-1 text-xs text-brand-muted">
          {enabled
            ? 'Entre 0 y 100 km. Con 0 km no recibís solicitudes (sin cobertura).'
            : 'Activá la zona de cobertura para configurar el radio de atención.'}
        </p>
        {(error || geolocation.error) && (
          <p role="alert" className="mt-1 text-xs font-medium text-brand-red">
            {error ?? geolocation.error}
          </p>
        )}
        {!enabled && hasCoordinates && (
          <span className="sr-only" data-testid="coverage-coordinates-held">
            Hay coordenadas guardadas en el formulario.
          </span>
        )}
      </div>
    </section>
  );
}
