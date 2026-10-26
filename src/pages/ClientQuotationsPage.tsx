/**
 * Presupuestos recibidos por el Cliente para una solicitud (US 19C).
 *
 * <p>Lista las cotizaciones con la distancia congelada al envío. El Cliente
 * solo accede a solicitudes propias: el backend responde 404 en caso
 * contrario.</p>
 */
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { ClientQuotationCard } from '../components/solicitudes/ClientQuotationCard';
import { useClientQuotations } from '../hooks/useClientQuotations';
import { parseSolicitudRouteId } from '../utils/solicitudFormat';
import { MIS_SOLICITUDES_PATH } from './MisSolicitudesPage';

export function ClientQuotationsPage() {
  const { id } = useParams<{ id: string }>();
  const requestId = parseSolicitudRouteId(id);
  const { status, quotations, error, reload } =
    useClientQuotations(requestId);

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-4xl">
        <Link
          to={MIS_SOLICITUDES_PATH}
          className="inline-flex items-center gap-1 text-sm font-semibold text-brand-blue hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Volver a mis solicitudes
        </Link>

        <header className="mt-3">
          <h1 className="font-heading text-2xl font-bold text-brand-ink">
            Presupuestos recibidos
          </h1>
          <p className="mt-1 text-sm text-brand-muted">
            {requestId !== null
              ? `Compará las propuestas para tu solicitud #${requestId}.`
              : 'La solicitud indicada no es válida.'}
          </p>
        </header>

        {status === 'loading' && (
          <div className="mt-8 rounded-card border border-brand-line bg-white p-8 text-center text-sm text-brand-muted shadow-sm">
            Cargando presupuestos...
          </div>
        )}

        {status === 'error' && error !== null && (
          <div
            role="alert"
            className="mt-6 rounded-mark border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800"
          >
            {error.message}
            <button
              type="button"
              onClick={reload}
              className="ml-3 font-semibold text-blue-700 hover:underline"
            >
              Reintentar
            </button>
          </div>
        )}

        {status === 'success' && quotations.length === 0 && (
          <div className="mt-8 rounded-card border border-brand-line bg-white p-8 text-center shadow-sm">
            <h2 className="text-base font-semibold text-slate-800">
              Todavía no recibiste presupuestos
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Cuando un profesional cotice tu solicitud, vas a poder comparar
              las propuestas desde acá.
            </p>
          </div>
        )}

        {status === 'success' && quotations.length > 0 && (
          <ul
            aria-label="Presupuestos recibidos"
            className="mt-6 space-y-4"
          >
            {quotations.map((quotation) => (
              <li key={quotation.id}>
                <ClientQuotationCard quotation={quotation} />
              </li>
            ))}
          </ul>
        )}

        {status === 'idle' && (
          <div className="mt-8 rounded-card border border-brand-line bg-white p-8 text-center shadow-sm">
            <h2 className="text-base font-semibold text-slate-800">
              Solicitud no encontrada
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Revisá el enlace o volvé al listado de tus solicitudes.
            </p>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
