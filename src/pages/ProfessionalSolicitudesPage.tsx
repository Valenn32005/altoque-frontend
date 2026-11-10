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
import { useMyQuotationRequestIds } from '../hooks/useMyQuotationRequestIds';
import { useProfessionalSolicitudes } from '../hooks/useProfessionalSolicitudes';
import { useMyProfessionalProfile } from '../hooks/useMyProfessionalProfile';
import { useSubmitQuotation } from '../hooks/useSubmitQuotation';
import { useAuth } from '../hooks/useAuth';
import { DistanceSlider } from '../components/ui/DistanceSlider';
import { QuotationFormDialog } from '../components/solicitudes/QuotationFormDialog';
import { TradeFilterDropdown } from '../components/solicitudes/TradeFilterDropdown';
import type { ProfessionalServiceRequestSummary } from '../types/professionalSolicitud';
import type { CreateQuotationRequest } from '../types/quotation';
import { getSolicitudTitle } from '../utils/solicitudFormat';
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
    applyFilters,
    clearFilters,
  } = useProfessionalSolicitudes();
  const { profile } = useMyProfessionalProfile();
  const { logout } = useAuth();
  const [selectedTradeCodes, setSelectedTradeCodes] = useState<string[]>([]);
  const [maxDistanceKm, setMaxDistanceKm] = useState('');
  const [minClientRating, setMinClientRating] = useState('');
  const [quotingRequest, setQuotingRequest] =
    useState<ProfessionalServiceRequestSummary | null>(null);
  const quotingRequestRef = useRef<ProfessionalServiceRequestSummary | null>(
    null
  );
  const [quotationFeedback, setQuotationFeedback] = useState<string | null>(
    null
  );
  const {
    status: submitStatus,
    error: submitError,
    quotation: createdQuotation,
    submit: submitQuotation,
    reset: resetQuotationSubmit,
  } = useSubmitQuotation();
  const { sentRequestIds, markSent } = useMyQuotationRequestIds();

  const [scenario, setScenario] = useState<ProfessionalSolicitudMockScenario>(
    getProfessionalSolicitudMockScenario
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
    [refetch]
  );

  const handleOpenQuotation = useCallback(
    (solicitud: ProfessionalServiceRequestSummary): void => {
      resetQuotationSubmit();
      setQuotationFeedback(null);
      quotingRequestRef.current = solicitud;
      setQuotingRequest(solicitud);
    },
    [resetQuotationSubmit]
  );

  const handleSubmitQuotation = useCallback(
    (payload: CreateQuotationRequest): void => {
      if (quotingRequest === null) {
        return;
      }
      void submitQuotation(quotingRequest.id, payload);
    },
    [quotingRequest, submitQuotation]
  );

  useEffect(() => {
    if (submitStatus !== 'success' || createdQuotation === null) {
      return;
    }
    markSent(createdQuotation.serviceRequestId);
    quotingRequestRef.current = null;
    setQuotingRequest(null);
    setQuotationFeedback('Cotización enviada correctamente.');
    refetch();
  }, [createdQuotation, markSent, refetch, submitStatus]);

  useEffect(() => {
    if (submitStatus !== 'error' || submitError === null) {
      return;
    }

    if (submitError.code === 'DUPLICATE') {
      const duplicatedId = quotingRequestRef.current?.id;
      if (duplicatedId !== undefined) {
        markSent(duplicatedId);
      }
      quotingRequestRef.current = null;
      setQuotingRequest(null);
      setQuotationFeedback('Ya enviaste una cotización para esta solicitud.');
      refetch();
      return;
    }

    if (
      submitError.code === 'NOT_QUOTABLE' ||
      submitError.code === 'NOT_FOUND'
    ) {
      quotingRequestRef.current = null;
      setQuotingRequest(null);
      setQuotationFeedback(submitError.message);
      refetch();
      return;
    }

    if (submitError.code === 'UNAUTHORIZED') {
      setQuotingRequest(null);
      logout();
    }
  }, [logout, refetch, submitError, submitStatus]);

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

      {quotationFeedback !== null && (
        <p
          role="status"
          className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm font-medium text-emerald-900"
        >
          {quotationFeedback}
        </p>
      )}

      <form
        aria-label="Filtros de solicitudes"
        className="mt-4 grid gap-4 rounded-xl border border-brand-line bg-white p-4 sm:grid-cols-2 lg:grid-cols-4"
        onSubmit={(event) => {
          event.preventDefault();
          applyFilters({
            tradeCodes: selectedTradeCodes,
            ...(maxDistanceKm ? { maxDistanceKm: Number(maxDistanceKm) } : {}),
            ...(minClientRating
              ? { minClientRating: Number(minClientRating) }
              : {}),
          });
        }}
      >
        <TradeFilterDropdown
          trades={(profile?.trades ?? []).flatMap((trade) =>
            trade.code ? [{ code: trade.code, name: trade.name }] : []
          )}
          selectedCodes={selectedTradeCodes}
          loading={!profile}
          onToggle={(code) =>
            setSelectedTradeCodes((current) =>
              current.includes(code)
                ? current.filter((selected) => selected !== code)
                : [...current, code]
            )
          }
          onClear={() => setSelectedTradeCodes([])}
        />
        <div className="space-y-1">
          <DistanceSlider
            id="professional-max-distance"
            label="Cercanía máxima (km)"
            value={maxDistanceKm === '' ? 0 : Number(maxDistanceKm)}
            min={0}
            max={100}
            step={5}
            onChange={(value) =>
              setMaxDistanceKm(value > 0 ? String(value) : '')
            }
            helperText="0 km = sin límite adicional"
          />
        </div>
        <label className="space-y-1 text-sm font-semibold">
          Calificación mínima del cliente
          <select
            value={minClientRating}
            onChange={(event) => setMinClientRating(event.target.value)}
            className="block w-full rounded border p-2 font-normal"
          >
            <option value="">Cualquiera</option>
            {[1, 2, 3, 4, 5].map((rating) => (
              <option key={rating} value={rating}>
                {rating} estrellas
              </option>
            ))}
          </select>
        </label>
        <div className="flex items-end gap-2">
          <button
            type="submit"
            className="rounded bg-brand-blue px-4 py-2 text-sm font-semibold text-white"
          >
            Aplicar
          </button>
          <button
            type="button"
            onClick={() => {
              setSelectedTradeCodes([]);
              setMaxDistanceKm('');
              setMinClientRating('');
              clearFilters();
            }}
            className="rounded border px-4 py-2 text-sm"
          >
            Limpiar
          </button>
        </div>
      </form>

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
                    <ProfessionalSolicitudCard
                      solicitud={solicitud}
                      hasSentQuotation={sentRequestIds.has(solicitud.id)}
                      onQuote={
                        sentRequestIds.has(solicitud.id)
                          ? undefined
                          : handleOpenQuotation
                      }
                    />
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

      {quotingRequest !== null && (
        <QuotationFormDialog
          requestTitle={getSolicitudTitle(quotingRequest.title)}
          isSubmitting={submitStatus === 'submitting'}
          apiError={submitError?.message ?? null}
          isRetryable={
            submitError?.code === 'SERVER_ERROR' ||
            submitError?.code === 'NETWORK_ERROR'
          }
          onCancel={() => {
            resetQuotationSubmit();
            quotingRequestRef.current = null;
            setQuotingRequest(null);
          }}
          onSubmit={handleSubmitQuotation}
        />
      )}
    </DashboardLayout>
  );
}
