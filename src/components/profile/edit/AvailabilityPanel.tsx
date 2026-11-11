import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import { useProfessionalAvailability } from '../../../hooks/useProfessionalAvailability';
import { ProfessionalScheduleSection } from '../ProfessionalScheduleSection';

export function AvailabilityPanel() {
  const {
    isActive,
    isLoading,
    isUpdating,
    errorMessage,
    successMessage,
    toggleAvailability,
    dismissSuccessBanner,
    refetch,
  } = useProfessionalAvailability();

  const handleToggle = () => {
    if (isUpdating || isLoading) return;
    void toggleAvailability();
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-heading text-xl font-bold text-brand-ink">Mi disponibilidad</h2>
        <p className="mt-1 text-sm text-brand-muted">
          Configurá si querés recibir solicitudes urgentes.
        </p>
      </div>

      {errorMessage && (
        <div
          role="alert"
          aria-live="assertive"
          className="flex items-start gap-3 rounded-card border border-brand-red/30 bg-brand-red-tint p-4 text-brand-red"
        >
          <AlertCircle size={20} className="mt-0.5 flex-shrink-0 text-brand-red" aria-hidden="true" />
          <div>
            <p className="text-sm font-semibold">{errorMessage}</p>
            <button
              type="button"
              onClick={() => void refetch()}
              className="mt-1 text-xs font-bold text-brand-red underline transition hover:text-brand-red"
            >
              Reintentar
            </button>
          </div>
        </div>
      )}

      {successMessage && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-start justify-between gap-3 rounded-card border border-brand-blue/30 bg-brand-blue-tint p-4 text-brand-blue-dark"
        >
          <div className="flex items-start gap-3">
            <CheckCircle2 size={20} className="mt-0.5 flex-shrink-0 text-brand-blue" aria-hidden="true" />
            <div>
              <h3 className="text-sm font-bold">¡Listo, te activaste para trabajos urgentes!</h3>
              <p className="mt-0.5 text-sm">
                Ahora podés recibir solicitudes urgentes acordes a tu disponibilidad.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={dismissSuccessBanner}
            aria-label="Cerrar notificación"
            className="rounded-lg p-1 transition hover:bg-white/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
      )}

      <section
        aria-labelledby="card-config-title"
        className="rounded-card border border-brand-line bg-white p-6 shadow-sm sm:p-8"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <h3 id="card-config-title" className="font-heading text-lg font-bold text-brand-ink">
                Aceptar trabajos urgentes
              </h3>
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  isActive
                    ? 'bg-brand-blue-tint text-brand-blue-dark'
                    : 'bg-brand-soft text-brand-muted'
                }`}
              >
                {isActive ? 'Activo · Recibís urgentes' : 'Inactivo · No recibís urgentes'}
              </span>
            </div>
            <p className="mt-1 text-sm text-brand-muted">
              Los trabajos urgentes son pedidos que el Cliente necesita resolver con prioridad.
            </p>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={isActive}
            aria-label="Aceptar trabajos urgentes"
            disabled={isLoading || isUpdating}
            onClick={handleToggle}
            className={`relative inline-flex h-8 w-14 flex-shrink-0 cursor-pointer items-center rounded-full transition-colors duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2 ${
              isActive ? 'bg-brand-blue' : 'bg-brand-line'
            } ${isLoading || isUpdating ? 'cursor-not-allowed opacity-60' : ''}`}
          >
            <span
              aria-hidden="true"
              className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow-md transition duration-200 ease-in-out ${
                isActive ? 'translate-x-7' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        <p className="mt-5 border-t border-brand-line pt-5 text-sm leading-relaxed text-brand-muted">
          Solo se consideran los profesionales con esta opción activa cuando un Cliente publica
          una solicitud urgente. El sistema <strong className="text-brand-ink">no te asigna</strong>{' '}
          trabajos automáticamente: siempre decidís vos si cotizar. Podés cambiarlo cuando quieras y
          no afecta las cotizaciones que ya enviaste.
        </p>
      </section>

      {/* Agenda semanal para alertas de solicitudes urgentes (US 19A) */}
      <ProfessionalScheduleSection />
    </div>
  );
}
