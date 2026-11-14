import { PageContainer } from '../components/ui/PageContainer';
import { useCallback, useEffect, useRef } from 'react';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { OnboardingFlow } from '../components/onboarding/OnboardingFlow';
import { useAuth } from '../hooks/useAuth';
import { ProfessionalOverview } from '../components/dashboard/ProfessionalOverview';
import { ClientOverview } from '../components/dashboard/ClientOverview';
import { DashboardQuickActions } from '../components/dashboard/DashboardQuickActions';
import { UrgentRequestsSection } from '../components/dashboard/UrgentRequestsSection';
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

  const handleOnboardingFinished = useCallback(() => {
    updateSessionUser({ profileCompleted: true });
  }, [updateSessionUser]);

  return (
    <>
      <div ref={dashboardRef}>
        <DashboardLayout>
          <h1 className="sr-only">Dashboard</h1>

          <PageContainer variant="contained" className="space-y-6">
            <div className="min-w-0 space-y-6">
              {isProfessional && <DashboardQuickActions isProfessional />}
              {isProfessional ? <ProfessionalOverview /> : <ClientOverview />}

              {isProfessional ? (
                <>
                  <DirectOffersSection />
                  <UrgentRequestsSection />
                </>
              ) : (
                <FavoritesSection />
              )}
            </div>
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
