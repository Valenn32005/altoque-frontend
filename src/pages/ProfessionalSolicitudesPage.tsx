/**
 * Panel de solicitudes del profesional (US-4A).
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { MockScenarioSelector } from '../components/solicitudes/MockScenarioSelector';
import { ProfessionalSolicitudCard } from '../components/solicitudes/ProfessionalSolicitudCard';
import { SolicitudListErrorState } from '../components/solicitudes/SolicitudListErrorState';
import { SolicitudListSkeleton } from '../components/solicitudes/SolicitudListSkeleton';
import { SolicitudOutOfRangeState } from '../components/solicitudes/SolicitudOutOfRangeState';
import { SolicitudPagination } from '../components/solicitudes/SolicitudPagination';
import { SolicitudZoneEmptyState } from '../components/solicitudes/SolicitudZoneEmptyState';
import { useProfessionalSolicitudes } from '../hooks/useProfessionalSolicitudes';
import type { ProfessionalSolicitudMockScenario } from '../utils/professionalSolicitudMockScenario';
import { getProfessionalSolicitudMockScenario } from '../utils/professionalSolicitudMockScenario';

const PAGE_SUBTITLE =
  'Solicitudes activas que coinciden con tus oficios y tu radio de cobertura.';

export function ProfessionalSolicitudesPage() {
  const {
    status,
    requests,
    error,
    page,
    totalElements,
    totalPages,
    hasNext,
    isLoading,
    goToPage,
    goToFirstPage,
    retry,
    refetch,
  } = useProfessionalSolicitudes();

  const [scenario, setScenario] = useState<ProfessionalSolicitudMockScenario>(
    getProfessionalSolicitudMockScenario,
  );
  const headingRef = useRef<HTMLHeadingElement>(null);
  const lastFocusedPageRef = useRef<number | null>(null);
  const isMockEnabled = import.meta.env.VITE_ENABLE_MOCK_API === 'true';

  useEffect(() => {
    if (status !== 'success') {
      return;
    }
    if (lastFocusedPageRef.current === page) {
      return;
    }

    lastFocusedPageRef.current = page;
    headingRef.current?.focus();
    headingRef.current?.scrollIntoView?.();
  }, [page, status]);

  const handleScenarioChange = useCallback(
    (nextScenario: ProfessionalSolicitudMockScenario): void => {
      setScenario(nextScenario);
      refetch();
    },
    [refetch],
  );

  if (status === 'unauthorized') {
    return null;
  }

  return (
    <DashboardLayout variant="professional" searchPlaceholder={null}>
      {isMockEnabled && (
        <MockScenarioSelector
          value={scenario}
          onChange={handleScenarioChange}
          className="flex flex-wrap items-center justify-end gap-2"
        />
      )}

      <header>
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="font-heading text-2xl font-bold text-brand-ink focus:outline-none"
        >
          Solicitudes en tu zona
        </h1>
        <p className="mt-1 text-sm text-brand-muted">{PAGE_SUBTITLE}</p>
      </header>

      {status === 'loading' && <SolicitudListSkeleton />}

      {status === 'error' && error !== null && (
        <SolicitudListErrorState
          error={error}
          onRetry={retry}
          isRetrying={isLoading}
        />
      )}

      {status === 'success' && (
        <>
          {totalElements > 0 && (
            <p className="mt-4 text-sm font-medium text-brand-muted">
              {totalElements} solicitudes
            </p>
          )}

          {totalElements === 0 ? (
            <SolicitudZoneEmptyState />
          ) : requests.length === 0 ? (
            <SolicitudOutOfRangeState onGoToFirstPage={goToFirstPage} />
          ) : (
            <>
              <ul
                aria-label="Solicitudes disponibles"
                className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3"
              >
                {requests.map((solicitud) => (
                  <li key={solicitud.id}>
                    <ProfessionalSolicitudCard solicitud={solicitud} />
                  </li>
                ))}
              </ul>

              {totalPages > 1 && (
                <SolicitudPagination
                  page={page}
                  totalPages={totalPages}
                  hasNext={hasNext}
                  disabled={isLoading}
                  onPrevious={() => goToPage(page - 1)}
                  onNext={() => goToPage(page + 1)}
                />
              )}
            </>
          )}
        </>
      )}
    </DashboardLayout>
  );
}
