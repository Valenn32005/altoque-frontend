import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useHealthCheck } from '../hooks/useHealthCheck';
import { HealthStatusCard } from '../components/ui/HealthStatusCard';
import { Button } from '../components/ui/Button';

const SAMPLE_PROFESSIONAL_ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';

export function HomePage() {
  const { isLoading, data, errorMessage, lastCheckedAt, retry } = useHealthCheck();

  const databaseHealth = data?.components?.database;

  return (
    <div className="space-y-8">
      <section className="rounded-card bg-gradient-to-r from-brand-blue to-brand-cyan p-8 text-white shadow-lg">
        <h1 className="text-3xl font-bold">Bienvenido a AlToque</h1>
        <p className="mt-2 max-w-2xl text-blue-100">
          Conectamos clientes que necesitan resolver reparaciones, mantenimiento o mejoras en el
          hogar con profesionales de oficio verificados.
        </p>
      </section>

      <section className="rounded-card border border-brand-line bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-heading text-lg font-bold text-brand-ink">
              Profesionales en AlToque
            </h2>
            <p className="mt-1 text-sm text-brand-muted">
              Conocé la ficha pública de un profesional de ejemplo con credenciales, reputación y
              portfolio.
            </p>
          </div>
          <Link
            to={`/profesionales/${SAMPLE_PROFESSIONAL_ID}`}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-brand-blue px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-brand-blue-dark focus:outline-none focus:ring-2 focus:ring-brand-blue focus:ring-offset-2"
          >
            Ver perfil de ejemplo
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>

      <section className="rounded-card border border-brand-line bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-heading text-lg font-bold text-brand-ink">
              US 32 · Ver Perfil del Cliente (Comunidad de Profesionales)
            </h2>
            <p className="mt-1 text-sm text-brand-muted">
              Permite a los profesionales revisar la reputación, historial y calificaciones de un
              cliente antes de cotizar.
            </p>
          </div>
          <span className="inline-flex items-center rounded-full bg-brand-green-tint px-3 py-1 text-xs font-semibold text-brand-green-dark">
            US 32 Activa
          </span>
        </div>

        <div className="mt-4 rounded-mark border border-brand-blue-tint bg-brand-ice p-4 text-xs text-brand-ink">
          <p className="font-semibold">Puntos de acceso en la plataforma:</p>
          <p className="mt-0.5 text-brand-muted">
            El Profesional puede acceder a este perfil desde la visualización del detalle de una
            Solicitud o desde un chat activo. Mientras se desarrollan dichas historias, podés
            utilizar estos accesos de prueba:
          </p>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Link
            to="/clients/1001"
            className="flex flex-col justify-between rounded-mark border border-brand-line p-3.5 transition-colors hover:border-brand-blue hover:bg-brand-ice"
          >
            <div>
              <p className="text-xs font-semibold text-brand-blue">Desde Detalle de Solicitud</p>
              <p className="mt-1 text-sm font-medium text-brand-ink">Cliente con historial</p>
            </div>
            <span className="mt-3 font-mono text-xs text-brand-muted">/clients/1001 →</span>
          </Link>

          <Link
            to="/clients/1002"
            className="flex flex-col justify-between rounded-mark border border-brand-line p-3.5 transition-colors hover:border-brand-green hover:bg-brand-green-tint"
          >
            <div>
              <p className="text-xs font-semibold text-brand-green-dark">Desde Chat Activo</p>
              <p className="mt-1 text-sm font-medium text-brand-ink">Cliente sin reseñas</p>
            </div>
            <span className="mt-3 font-mono text-xs text-brand-muted">/clients/1002 →</span>
          </Link>

          <Link
            to="/clients/id-invalido"
            className="flex flex-col justify-between rounded-mark border border-brand-line p-3.5 transition-colors hover:border-brand-blue hover:bg-brand-ice"
          >
            <div>
              <p className="text-xs font-semibold text-brand-blue">Simulación Error 400</p>
              <p className="mt-1 text-sm font-medium text-brand-ink">ID inválido</p>
            </div>
            <span className="mt-3 font-mono text-xs text-brand-muted">/clients/id-invalido →</span>
          </Link>

          <Link
            to="/clients/999999"
            className="flex flex-col justify-between rounded-mark border border-brand-line p-3.5 transition-colors hover:border-brand-red hover:bg-brand-red-tint"
          >
            <div>
              <p className="text-xs font-semibold text-brand-red">Simulación Error 404</p>
              <p className="mt-1 text-sm font-medium text-brand-ink">Cliente inexistente</p>
            </div>
            <span className="mt-3 font-mono text-xs text-brand-muted">/clients/999999 →</span>
          </Link>
        </div>
      </section>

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
