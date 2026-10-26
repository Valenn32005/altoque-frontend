import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { useProfessionalAvailability } from '../hooks/useProfessionalAvailability';

export function MiDisponibilidadPage() {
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
    <DashboardLayout
      searchPlaceholder="Buscar solicitudes por oficio"
      variant="professional"
    >
      <div className="mx-auto max-w-4xl space-y-6">
        {/* Encabezado de página */}
        <div>
          <h1 className="font-heading text-2xl font-bold text-slate-900 sm:text-3xl">
            Mi disponibilidad
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Configurá si querés recibir solicitudes urgentes.
          </p>
        </div>

        {/* Alerta de Error */}
        {errorMessage && (
          <div
            role="alert"
            aria-live="assertive"
            className="flex items-start justify-between rounded-2xl border border-red-200 bg-red-50 p-4 text-red-900 shadow-sm"
          >
            <div className="flex items-start gap-3">
              <AlertCircle size={20} className="mt-0.5 flex-shrink-0 text-red-600" />
              <div>
                <p className="text-sm font-semibold">{errorMessage}</p>
                <button
                  type="button"
                  onClick={() => void refetch()}
                  className="mt-1 text-xs font-bold text-red-700 underline transition hover:text-red-900"
                >
                  Reintentar
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Banner de confirmación verde (US-21B) */}
        {successMessage && (
          <div
            role="status"
            aria-live="polite"
            className="flex items-start justify-between rounded-2xl border border-emerald-200 bg-emerald-50/90 p-5 text-emerald-950 shadow-sm transition-all"
          >
            <div className="flex items-start gap-3">
              <CheckCircle2 size={22} className="mt-0.5 flex-shrink-0 text-emerald-600" />
              <div>
                <h2 className="text-base font-bold text-emerald-900">
                  ¡Listo, te activaste para trabajos urgentes!
                </h2>
                <p className="mt-0.5 text-sm text-emerald-800">
                  Ahora podés recibir solicitudes urgentes acordes a tu disponibilidad.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={dismissSuccessBanner}
              aria-label="Cerrar notificación"
              className="rounded-lg p-1 text-emerald-700 transition hover:bg-emerald-100 hover:text-emerald-900"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>
        )}

        {/* Tarjeta 1: Aceptar trabajos urgentes */}
        <section
          aria-labelledby="card-config-title"
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition"
        >
          {/* Fila principal: Título, descripción y Switch */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-xl">
              <h2
                id="card-config-title"
                className="text-base font-bold text-slate-900 sm:text-lg"
              >
                Aceptar trabajos urgentes
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Los trabajos urgentes son pedidos que el Cliente necesita resolver con prioridad.
              </p>
            </div>

            {/* Switch interactivo */}
            <div className="flex items-center">
              <button
                type="button"
                role="switch"
                aria-checked={isActive}
                aria-label="Aceptar trabajos urgentes"
                disabled={isLoading || isUpdating}
                onClick={handleToggle}
                className={`relative inline-flex h-8 w-14 flex-shrink-0 cursor-pointer items-center rounded-full transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 ${
                  isActive ? 'bg-emerald-600' : 'bg-slate-300'
                } ${isLoading || isUpdating ? 'cursor-not-allowed opacity-60' : ''}`}
              >
                <span
                  aria-hidden="true"
                  className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                    isActive ? 'translate-x-7' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Fila de Estado actual */}
          <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-5">
            <span className="text-sm font-semibold text-slate-700">Estado actual</span>
            <span
              className={`inline-flex items-center rounded-full px-3.5 py-1 text-xs font-semibold ${
                isActive
                  ? 'border border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border border-slate-200 bg-slate-100 text-slate-600'
              }`}
            >
              {isActive ? 'Activo · Recibís urgentes' : 'Inactivo · No recibís urgentes'}
            </span>
          </div>

          {/* Callouts Informativos */}
          <div className="mt-5 space-y-3">
            {/* Callout Azul: Visibilidad para el sistema */}
            <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-4 text-sm text-slate-700">
              <span className="font-bold text-blue-900">Visible para el sistema:</span>{' '}
              cuando un Cliente publica una solicitud urgente, solo se consideran los
              profesionales que tienen esta opción activada.
            </div>

            {/* Callout Ámbar: No asignación automática */}
            <div className="rounded-xl border border-amber-200/60 bg-amber-50/80 p-4 text-sm text-slate-700">
              El sistema <span className="font-bold text-amber-900">no te asigna</span> trabajos
              automáticamente. Siempre decidís vos si cotizar.
            </div>
          </div>
        </section>

        {/* Tarjeta 2: Cómo funciona */}
        <section
          aria-labelledby="card-how-it-works-title"
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <h2
            id="card-how-it-works-title"
            className="text-base font-bold text-slate-900"
          >
            Cómo funciona
          </h2>

          <ul className="mt-4 space-y-2.5 text-sm text-slate-600">
            <li className="flex items-start gap-2.5">
              <span
                aria-hidden="true"
                className="mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-slate-400"
              />
              <span>Podés activar o desactivar esta opción cuando quieras.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <span
                aria-hidden="true"
                className="mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-slate-400"
              />
              <span>Tu estado se actualiza de inmediato en el sistema.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <span
                aria-hidden="true"
                className="mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-slate-400"
              />
              <span>Desactivarlo no afecta las cotizaciones que ya enviaste.</span>
            </li>
          </ul>
        </section>
      </div>
    </DashboardLayout>
  );
}
