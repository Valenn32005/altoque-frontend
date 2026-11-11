import { PageContainer } from '../components/ui/PageContainer';
import { useCallback, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { OnboardingFlow } from '../components/onboarding/OnboardingFlow';
import { useAuth } from '../hooks/useAuth';
import { DashboardSummaryPanel } from '../components/dashboard/DashboardSummaryPanel';
import { DashboardQuickActions } from '../components/dashboard/DashboardQuickActions';
import { ActiveJobsSection } from '../components/dashboard/ActiveJobsSection';
import { ClientQuotationsSection } from '../components/dashboard/ClientQuotationsSection';
import { ProfessionalQuotationsSection } from '../components/dashboard/ProfessionalQuotationsSection';
import { DirectOffersSection } from '../components/dashboard/DirectOffersSection';
import { FavoritesSection } from '../components/dashboard/FavoritesSection';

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

  // Los enlaces a un trabajo activo llegan con #trabajos-activos: se baja hasta ese bloque.
  const { hash } = useLocation();
  useEffect(() => {
    if (hash.length > 1) {
      document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [hash]);

  const handleOnboardingFinished = useCallback(() => {
    updateSessionUser({ profileCompleted: true });
  }, [updateSessionUser]);

  return (
    <>
      <div ref={dashboardRef}>
        <DashboardLayout>
          <h1 className="sr-only">Dashboard</h1>

          <PageContainer
            variant="contained"
            className={isProfessional ? 'grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]' : 'space-y-6'}
          >
            <div className="min-w-0 space-y-6">
              {isProfessional && <DashboardQuickActions isProfessional />}
              <ActiveJobsSection isProfessional={isProfessional} />

              {isProfessional ? (
                <>
                  <DirectOffersSection />
                  <ProfessionalQuotationsSection />
                </>
              ) : (
                <>
                  <ClientQuotationsSection />
                  <FavoritesSection />
                </>
              )}
            </div>

            {/* Resumen del profesional: arranca a la altura de los accesos rápidos, no de su título */}
            {isProfessional && (
              <div className="lg:mt-10">
                <DashboardSummaryPanel />
              </div>
            )}
          </PageContainer>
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
