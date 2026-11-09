import { useCallback, useEffect, useRef } from 'react';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { OnboardingFlow } from '../components/onboarding/OnboardingFlow';
import { useAuth } from '../hooks/useAuth';
import { ActiveJobsSection } from '../components/dashboard/ActiveJobsSection';
import { ClientQuotationsSection } from '../components/dashboard/ClientQuotationsSection';
import { ProfessionalQuotationsSection } from '../components/dashboard/ProfessionalQuotationsSection';
import { DirectOffersSection } from '../components/dashboard/DirectOffersSection';
import { FavoritesSection } from '../components/dashboard/FavoritesSection';
import { NotificationDemoBar } from '../components/dashboard/NotificationDemoBar';
import { useNotifications } from '../hooks/useNotifications';

/**
 * Dashboard del área privada. La estructura sigue la maqueta
 * `docs/ui-reference/dashboard-layout.html` y conserva la paleta clara y la
 * tipografía de la aplicación.
 */
export function DashboardPage() {
  const { user, updateSessionUser } = useAuth();
  const { simulateEvent, resetSimulation } = useNotifications(true);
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
              <NotificationDemoBar
                onSimulate={simulateEvent}
                onReset={resetSimulation}
              />
            </>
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
