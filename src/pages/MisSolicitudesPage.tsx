/**
 * Pantalla mínima "Mis solicitudes" del cliente (US 17): listado con estado,
 * acceso a edición (bloqueada cuando la solicitud ya no es editable) y
 * placeholder de cancelación que se completa en US 18.
 */
import { Link } from 'react-router-dom';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { Button } from '../components/ui/Button';
import { SolicitudStatusBadge } from '../components/solicitudes/SolicitudStatusBadge';
import { useMisSolicitudes } from '../hooks/useMisSolicitudes';
import { isEditableStatus } from '../utils/solicitudStatus';

export const MIS_SOLICITUDES_PATH = '/solicitudes';

function formatDate(isoDate: string): string {
  try {
    return new Intl.DateTimeFormat('es-AR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }).format(new Date(isoDate));
  } catch {
    return isoDate;
  }
}

export function MisSolicitudesPage() {
  const { status, requests, error, reload } = useMisSolicitudes();

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-4xl">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="font-heading text-2xl font-bold text-brand-ink">Mis solicitudes</h1>
            <p className="mt-1 text-sm text-brand-muted">
              Seguí el estado de tus solicitudes y editá las que todavía están activas.
            </p>
          </div>
          <Link to="/solicitudes/nueva" data-testid="new-solicitud-link">
            <Button variant="brand">Nueva solicitud</Button>
          </Link>
        </div>

        {status === 'loading' && (
          <div className="mt-8 rounded-card border border-brand-line bg-white p-8 text-center text-sm text-brand-muted shadow-sm">
            Cargando tus solicitudes...
          </div>
        )}

        {status === 'error' && error && (
          <div className="mt-6" role="alert">
            <div className="rounded-mark border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800">
              {error.message}
              <button
                type="button"
                onClick={reload}
                className="ml-3 font-semibold text-blue-700 hover:underline"
              >
                Reintentar
              </button>
            </div>
          </div>
        )}

        {status === 'success' && requests.length === 0 && (
          <div className="mt-8 rounded-card border border-brand-line bg-white p-8 text-center shadow-sm">
            <h2 className="text-base font-semibold text-slate-800">
              Todavía no publicaste solicitudes
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Cuando publiques una, vas a poder seguir su estado desde acá.
            </p>
            <Link to="/solicitudes/nueva" className="mt-4 inline-block">
              <Button variant="brand">Publicar mi primera solicitud</Button>
            </Link>
          </div>
        )}

        {status === 'success' && requests.length > 0 && (
          <ul className="mt-6 space-y-4" aria-label="Listado de solicitudes">
            {requests.map((request) => {
              const editable = isEditableStatus(request.status);
              return (
                <li
                  key={request.id}
                  className="rounded-card border border-brand-line bg-white p-5 shadow-sm"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="truncate text-base font-bold text-slate-900">
                          {request.title}
                        </h2>
                        <SolicitudStatusBadge status={request.status} />
                      </div>
                      <p className="mt-1 line-clamp-2 text-sm text-slate-600">
                        {request.description}
                      </p>
                      <p className="mt-2 text-xs text-slate-500">
                        {request.tradeName ? `${request.tradeName} · ` : ''}
                        {request.serviceLocation} · Publicada el {formatDate(request.createdAt)}
                        {request.photos.length > 0
                          ? ` · ${request.photos.length} ${
                              request.photos.length === 1 ? 'foto' : 'fotos'
                            }`
                          : ''}
                      </p>
                      {!editable && (
                        <p className="mt-2 text-xs font-medium text-slate-500" data-testid="not-editable-hint">
                          Esta solicitud ya no puede editarse porque tiene una cotización aceptada
                          o el trabajo avanzó.
                        </p>
                      )}
                    </div>
                    <Link
                      to={
                        editable
                          ? `/solicitudes/${request.id}/editar`
                          : '/solicitudes'
                      }
                      aria-disabled={!editable}
                      onClick={(event) => {
                        if (!editable) {
                          event.preventDefault();
                        }
                      }}
                    >
                      <Button variant="outline" disabled={!editable}>
                        Editar
                      </Button>
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </DashboardLayout>
  );
}
