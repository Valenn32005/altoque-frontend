import { Link } from 'react-router-dom';
import { Lock, TrendingUp } from 'lucide-react';
import { Button } from '../ui/Button';
import { PLANS_PATH } from '../../constants/routes';

/** Vista de acceso bloqueado con preview y CTA de upgrade (FR-011). */
export function MetricsLockedView() {
  return (
    <section
      className="rounded-card border border-brand-line bg-white p-8 text-center"
      data-testid="metrics-locked"
    >
      <Lock aria-hidden="true" className="mx-auto h-8 w-8 text-brand-warning" />
      <h2 className="mt-4 text-xl font-bold text-brand-ink">
        Métricas exclusivas del Plan Max
      </h2>
      <p className="mx-auto mt-2 max-w-lg text-sm text-brand-muted">
        Conocé los precios promedio de tu zona, la tendencia de la demanda y el tiempo medio de
        adjudicación para decidir mejor tus cotizaciones.
      </p>

      <div className="mx-auto mt-6 flex max-w-md flex-col gap-2 rounded-card bg-brand-ice p-4 text-left">
        {['Precios promedio por oficio y zona', 'Tendencia de demanda', 'Volumen de solicitudes'].map(
          (item) => (
            <p key={item} className="flex items-center gap-2 text-sm text-brand-muted">
              <TrendingUp aria-hidden="true" className="h-4 w-4 flex-none text-brand-muted" />
              {item}
            </p>
          ),
        )}
      </div>

      <Link to={PLANS_PATH} className="mt-7 inline-block">
        <Button variant="secondary" size="lg" shape="pill">
          Hacete Max
        </Button>
      </Link>
    </section>
  );
}
