import { Link } from 'react-router-dom';
import { useHealthCheck } from '../hooks/useHealthCheck';
import { HealthStatusCard } from '../components/ui/HealthStatusCard';
import { Button } from '../components/ui/Button';

export function HomePage() {
  const { isLoading, data, errorMessage, lastCheckedAt, retry } = useHealthCheck();

  const databaseHealth = data?.components?.database;

  return (
    <div className="space-y-8">
      <section className="rounded-xl bg-gradient-to-r from-blue-700 to-blue-500 p-8 text-white shadow-lg">
        <h1 className="text-3xl font-bold">Bienvenido a AlToque</h1>
        <p className="mt-2 max-w-2xl text-blue-100">
          Conectamos clientes que necesitan resolver reparaciones, mantenimiento o mejoras en el
          hogar con profesionales de oficio verificados.
        </p>
      </section>

      {/* Acceso y simulación de historias de usuario */}
      <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">
              US 32 · Ver Perfil del Cliente (Comunidad de Profesionales)
            </h2>
            <p className="mt-1 text-sm text-gray-600">
              Permite a los profesionales revisar la reputación, historial y calificaciones de un cliente antes de cotizar.
            </p>
          </div>
          <span className="inline-flex items-center rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
            US 32 Activa
          </span>
        </div>

        <div className="mt-4 rounded-lg border border-blue-100 bg-blue-50/50 p-4 text-xs text-blue-800">
          <p className="font-semibold">Puntos de acceso en la plataforma:</p>
          <p className="mt-0.5 text-blue-700">
            El Profesional puede acceder a este perfil desde la visualización del detalle de una Solicitud o desde un chat activo. Mientras se desarrollan dichas historias, podés utilizar estos accesos de prueba:
          </p>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Link
            to="/clients/8a5c3451-b8f4-4ec5-a0a3-f9382f7cf479"
            className="flex flex-col justify-between rounded-lg border border-gray-200 p-3.5 hover:border-blue-500 hover:bg-blue-50/30 transition-colors"
          >
            <div>
              <p className="text-xs font-semibold text-blue-700">Desde Detalle de Solicitud</p>
              <p className="mt-1 text-sm font-medium text-gray-900">Cliente con historial</p>
            </div>
            <span className="mt-3 text-xs text-gray-500 font-mono">/clients/8a5c3451... →</span>
          </Link>

          <Link
            to="/clients/11111111-2222-3333-4444-555555555555"
            className="flex flex-col justify-between rounded-lg border border-gray-200 p-3.5 hover:border-blue-500 hover:bg-blue-50/30 transition-colors"
          >
            <div>
              <p className="text-xs font-semibold text-emerald-700">Desde Chat Activo</p>
              <p className="mt-1 text-sm font-medium text-gray-900">Cliente sin reseñas</p>
            </div>
            <span className="mt-3 text-xs text-gray-500 font-mono">/clients/11111111... →</span>
          </Link>

          <Link
            to="/clients/id-con-formato-invalido"
            className="flex flex-col justify-between rounded-lg border border-amber-200 p-3.5 hover:border-amber-500 hover:bg-amber-50/30 transition-colors"
          >
            <div>
              <p className="text-xs font-semibold text-amber-700">Simulación Error 400</p>
              <p className="mt-1 text-sm font-medium text-gray-900">UUID inválido</p>
            </div>
            <span className="mt-3 text-xs text-gray-500 font-mono">/clients/id-invalido →</span>
          </Link>

          <Link
            to="/clients/00000000-0000-0000-0000-000000000000"
            className="flex flex-col justify-between rounded-lg border border-red-200 p-3.5 hover:border-red-500 hover:bg-red-50/30 transition-colors"
          >
            <div>
              <p className="text-xs font-semibold text-red-700">Simulación Error 404</p>
              <p className="mt-1 text-sm font-medium text-gray-900">Cliente inexistente</p>
            </div>
            <span className="mt-3 text-xs text-gray-500 font-mono">/clients/00000000... →</span>
          </Link>
        </div>
      </section>

      {/* Sección de Diagnóstico del Sistema */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900">Diagnóstico del Sistema</h2>
          {lastCheckedAt && (
            <span className="text-xs text-gray-400">
              Última verificación: {lastCheckedAt.toLocaleTimeString('es-AR')}
            </span>
          )}
        </div>

        {isLoading && (
          <div className="flex items-center gap-3 rounded-lg border border-blue-100 bg-blue-50 p-4 text-sm text-blue-700">
            <svg className="h-5 w-5 animate-spin" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
            </svg>
            Verificando conectividad con el backend...
          </div>
        )}

        {!isLoading && errorMessage && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-4">
            <p className="text-sm text-red-700">{errorMessage}</p>
            <div className="mt-3">
              <Button variant="danger" size="sm" onClick={retry}>
                Reintentar
              </Button>
            </div>
          </div>
        )}

        {!isLoading && data && (
          <div className="grid gap-4 sm:grid-cols-2">
            <HealthStatusCard
              title="Backend AlToque"
              status={data.status}
              description={`Versión ${data.version}`}
              iconName="globe"
              details={{ timestamp: data.timestamp }}
            />
            {databaseHealth && (
              <HealthStatusCard
                title="Base de Datos PostgreSQL"
                status={databaseHealth.status}
                iconName="database"
                details={databaseHealth.details}
              />
            )}
          </div>
        )}
      </section>
    </div>
  );
}
