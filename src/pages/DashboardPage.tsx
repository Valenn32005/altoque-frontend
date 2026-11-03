import { useCallback, useEffect, useRef } from 'react';
import { Star } from 'lucide-react';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { OnboardingFlow } from '../components/onboarding/OnboardingFlow';
import { Link } from 'react-router-dom';
import { PROFESSIONAL_QUOTATIONS_PATH } from '../constants/routes';
import { useAuth } from '../hooks/useAuth';
import { FAVORITES_PATH } from '../constants/routes';

interface Quote {
  name: string;
  initials: string;
  trade: string;
  distance: string;
  amount: string;
}

const QUOTES: Quote[] = [
  {
    name: 'Laura M.',
    initials: 'LM',
    trade: 'Electricidad',
    distance: 'a 2,4 km',
    amount: '$7.900',
  },
  {
    name: 'Juan P.',
    initials: 'JP',
    trade: 'Plomería',
    distance: 'a 1,2 km',
    amount: '$8.500',
  },
];

const FAVORITES = [
  {
    name: 'Diego P.',
    initials: 'DP',
    trade: 'Gasista',
    distance: 'a 3 km',
    rating: '4,7',
  },
];

function ProfileAvatar({ initials }: { initials: string }) {
  return (
    <span
      aria-hidden="true"
      className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-brand-blue text-xs font-bold text-white"
    >
      {initials}
    </span>
  );
}

function ProfileButton({ name }: { name: string }) {
  return (
    <button
      type="button"
      aria-label={`Ver perfil de ${name}`}
      className="rounded-full border border-brand-blue px-4 py-1.5 text-xs font-medium text-brand-blue transition hover:bg-brand-blue-tint"
    >
      Ver perfil
    </button>
  );
}

function StarRating({ rating }: { rating: string }) {
  return (
    <div
      role="img"
      aria-label={`Calificación ${rating} de 5`}
      className="flex items-center gap-1 text-xs font-bold text-brand-green-dark"
    >
      <span className="flex gap-0.5" aria-hidden="true">
        {Array.from({ length: 5 }, (_, index) => (
          <Star key={index} size={12} fill="currentColor" />
        ))}
      </span>
      <span className="text-slate-600" aria-hidden="true">
        {rating}
      </span>
    </div>
  );
}

/**
 * Dashboard del área privada. La estructura sigue la maqueta
 * `docs/ui-reference/dashboard-layout.html` y conserva la paleta clara y la
 * tipografía de la aplicación.
 */
export function DashboardPage() {
  const { user, updateSessionUser } = useAuth();
  const dashboardRef = useRef<HTMLDivElement>(null);
  const isProfessional = user?.role === 'PROFESSIONAL';
  const onboardingPending = user?.profileCompleted === false;
  const shouldShowOnboarding = onboardingPending && user?.role !== undefined;

  useEffect(() => {
    const node = dashboardRef.current;
    if (!node) {
      return;
    }

    if (shouldShowOnboarding) {
      node.setAttribute('inert', '');
      node.setAttribute('aria-hidden', 'true');
    } else {
      node.removeAttribute('inert');
      node.removeAttribute('aria-hidden');
    }
  }, [shouldShowOnboarding]);

  const handleOnboardingFinished = useCallback(() => {
    updateSessionUser({ profileCompleted: true });
  }, [updateSessionUser]);

  return (
    <>
      <div ref={dashboardRef}>
        <DashboardLayout>
          <h1 className="sr-only">Dashboard</h1>

        <section
          aria-labelledby="active-jobs-title"
          className="rounded-card border border-brand-line bg-white p-6 shadow-sm"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <h2 id="active-jobs-title" className="text-lg font-bold text-slate-900">
              Trabajos activos
            </h2>
            {!isProfessional && (
              <div className="flex flex-wrap gap-2">
                <Link
                  to="/solicitudes"
                  data-testid="my-solicitudes-cta"
                  className="inline-flex items-center justify-center rounded-full border border-brand-green px-4 py-2 text-sm font-bold text-brand-green transition-colors hover:bg-brand-ice"
                >
                  Mis solicitudes
                </Link>
                <Link
                  to="/solicitudes/nueva"
                  data-testid="new-solicitud-cta"
                  className="inline-flex items-center justify-center rounded-full bg-brand-green px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-brand-green-dark"
                >
                  Nueva solicitud
                </Link>
              </div>
            )}
          </div>
          <div className="py-6 text-center">
            <h3 className="mb-1 text-base font-semibold text-slate-800">
              Todavía no tenés trabajos activos
            </h3>
            <p className="text-sm text-slate-500">
              Cuando publiques o aceptes una solicitud, la vas a ver acá.
            </p>
          </div>
        </section>

        <section
          aria-labelledby="quotes-title"
          className="rounded-card border border-brand-line bg-white p-6 shadow-sm"
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 id="quotes-title" className="text-lg font-bold text-slate-900">
                {isProfessional ? 'Cotizaciones enviadas' : 'Cotizaciones recibidas'}
              </h2>
              <p className="text-xs text-slate-500">
                Pérdida de agua en la cocina · Publicada hoy, a 1,2 km
              </p>
            </div>
            {isProfessional && (
              <Link
                to={PROFESSIONAL_QUOTATIONS_PATH}
                className="inline-flex items-center justify-center rounded-full border border-brand-blue px-3.5 py-1.5 text-xs font-bold text-brand-blue transition hover:bg-brand-blue-tint"
              >
                Ver todas mis cotizaciones
              </Link>
            )}
          </div>

          <div className="space-y-3">
            {QUOTES.map((quote) => (
              <div
                key={quote.name}
                className="flex flex-col gap-3 border-b border-slate-100 py-2 last:border-0 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-center gap-3">
                  <ProfileAvatar initials={quote.initials} />
                  <div>
                    <h3 className="text-sm font-semibold text-slate-800">{quote.name}</h3>
                    <p className="text-xs text-slate-500">
                      {quote.trade} · {quote.distance}
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-4 sm:justify-end">
                  <span className="font-bold text-slate-900">{quote.amount}</span>
                  <ProfileButton name={quote.name} />
                </div>
              </div>
            ))}
          </div>
        </section>

        {!isProfessional && (
          <section
            aria-labelledby="favorites-title"
            className="rounded-card border border-brand-line bg-white p-6 shadow-sm"
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 id="favorites-title" className="text-lg font-bold text-slate-900">
                Favoritos
              </h2>
              <Link
                to={FAVORITES_PATH}
                className="text-sm font-semibold text-brand-blue transition hover:text-brand-blue-dark"
              >
                Ver todos mis favoritos →
              </Link>
            </div>

            {FAVORITES.map((favorite) => (
              <div
                key={favorite.name}
                className="flex flex-col gap-3 py-2 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-center gap-3">
                  <ProfileAvatar initials={favorite.initials} />
                  <div>
                    <h3 className="text-sm font-semibold text-slate-800">{favorite.name}</h3>
                    <p className="text-xs text-slate-500">
                      {favorite.trade} · {favorite.distance}
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-4 sm:justify-end">
                  <StarRating rating={favorite.rating} />
                  <ProfileButton name={favorite.name} />
                </div>
              </div>
            ))}

            <p className="mt-6 text-center text-xs text-slate-400">
              Listas con datos de ejemplo: muestran cómo se navega cada perfil.
            </p>
          </section>
        )}
        </DashboardLayout>
      </div>

      {shouldShowOnboarding && (user?.role === 'CLIENT' || user?.role === 'PROFESSIONAL') && (
        <OnboardingFlow
          role={user.role}
          onFinished={handleOnboardingFinished}
        />
      )}
    </>
  );
}
