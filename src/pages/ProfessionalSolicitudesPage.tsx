/**
 * Panel de solicitudes del profesional (US-4A).
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { MockScenarioSelector } from '../components/solicitudes/MockScenarioSelector';
import { ProfessionalSolicitudCard } from '../components/solicitudes/ProfessionalSolicitudCard';
import { SolicitudListErrorState } from '../components/solicitudes/SolicitudListErrorState';
import { SolicitudListSkeleton } from '../components/solicitudes/SolicitudListSkeleton';
import { SolicitudOutOfRangeState } from '../components/solicitudes/SolicitudOutOfRangeState';
import { SolicitudUrgencyTabs } from '../components/solicitudes/SolicitudUrgencyTabs';
import { SolicitudPagination } from '../components/solicitudes/SolicitudPagination';
import { SolicitudZoneEmptyState } from '../components/solicitudes/SolicitudZoneEmptyState';
import { useMyQuotationRequestIds } from '../hooks/useMyQuotationRequestIds';
import { useProfessionalSolicitudes } from '../hooks/useProfessionalSolicitudes';
import { useMyProfessionalProfile } from '../hooks/useMyProfessionalProfile';
import { useSubmitQuotation } from '../hooks/useSubmitQuotation';
import { useAuth } from '../hooks/useAuth';
import { DistanceSlider } from '../components/ui/DistanceSlider';
import { CancelQuotationDialog } from '../components/quotations/CancelQuotationDialog';
import { quotationService } from '../services/quotationService';
import { toQuotationUiError } from '../types/quotation';
import { QuotationFormDialog } from '../components/solicitudes/QuotationFormDialog';
import { TradeFilterDropdown } from '../components/solicitudes/TradeFilterDropdown';
import type { ProfessionalServiceRequestSummary } from '../types/professionalSolicitud';
import type { CreateQuotationRequest } from '../types/quotation';
import { PageContainer } from '../components/ui/PageContainer';
import {
  FilterBar,
  FilterBarActions,
  FilterField,
  FilterFields,
} from '../components/ui/FilterBar';
import { FilterSelect } from '../components/ui/FilterSelect';
import { getSolicitudTitle } from '../utils/solicitudFormat';
import { useMyProfileVisitCost } from '../hooks/useMyProfileVisitCost';
import type { ProfessionalSolicitudMockScenario } from '../utils/professionalSolicitudMockScenario';
import { getProfessionalSolicitudMockScenario } from '../utils/professionalSolicitudMockScenario';

const PAGE_SUBTITLE =
  'Solicitudes activas que coinciden con tus oficios y tu radio de cobertura.';

const URGENT_FILTER_PARAM = 'filtro';
const URGENT_FILTER_VALUE = 'urgentes';

export function ProfessionalSolicitudesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const urgentOnly = searchParams.get(URGENT_FILTER_PARAM) === URGENT_FILTER_VALUE;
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
  } = useProfessionalSolicitudes(urgentOnly ? { urgentOnly: true } : {});
  const { profile } = useMyProfessionalProfile();
  const { logout } = useAuth();
  const [selectedTradeCodes, setSelectedTradeCodes] = useState<string[]>([]);
  const [maxDistanceKm, setMaxDistanceKm] = useState('');
  const [minClientRating, setMinClientRating] = useState('');
  const [quotingRequest, setQuotingRequest] =
    useState<ProfessionalServiceRequestSummary | null>(null);
  const profileVisitCost = useMyProfileVisitCost(quotingRequest?.isUrgent === true);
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
  const { sentRequestIds, markSent, unmarkSent } = useMyQuotationRequestIds();

  // Cancelación de una cotización enviada desde la lista.
  const [requestToCancel, setRequestToCancel] =
    useState<ProfessionalServiceRequestSummary | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);

  const buildFilters = (urgent: boolean) => ({
    tradeCodes: selectedTradeCodes,
    ...(maxDistanceKm ? { maxDistanceKm: Number(maxDistanceKm) } : {}),
    ...(minClientRating ? { minClientRating: Number(minClientRating) } : {}),
    ...(urgent ? { urgentOnly: true } : {}),
  });

  const handleUrgencyTab = (nextUrgentOnly: boolean): void => {
    if (nextUrgentOnly === urgentOnly) {
      return;
    }
    setSearchParams(
      nextUrgentOnly ? { [URGENT_FILTER_PARAM]: URGENT_FILTER_VALUE } : {},
      { replace: true },
    );
    applyFilters(buildFilters(nextUrgentOnly));
  };

  const closeCancelDialog = (): void => {
    if (isCancelling) return;
    setRequestToCancel(null);
    setCancelError(null);
  };

  const confirmCancel = async (): Promise<void> => {
    if (requestToCancel === null || isCancelling) return;
    setIsCancelling(true);
    setCancelError(null);
    try {
      const quotation = await quotationService.getMyQuotationForRequest(
        requestToCancel.id
      );
      const quotationId = quotation?.id;
      if (quotationId == null) {
        throw new Error('No encontramos la cotización a cancelar.');
      }
      await quotationService.cancelMyQuotation(quotationId);
      unmarkSent(requestToCancel.id);
      setRequestToCancel(null);
      setQuotationFeedback('Cancelaste la cotización.');
      refetch();
    } catch (cause: unknown) {
      setCancelError(toQuotationUiError(cause).message);
    } finally {
      setIsCancelling(false);
    }
  };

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
    <DashboardLayout variant="professional">
      {isMockEnabled && (
        <MockScenarioSelector
          value={scenario}
          onChange={handleScenarioChange}
          className="flex flex-wrap items-center justify-end gap-2"
        />
      )}

      <PageContainer>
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

        <PageContainer variant="contained">
        {quotationFeedback !== null && (
          <p
            role="status"
            className="mt-3 rounded-lg border border-brand-green/30 bg-brand-green-tint px-4 py-2 text-sm font-medium text-brand-green-dark"
          >
            {quotationFeedback}
          </p>
        )}

        <FilterBar
          className="mt-4"
          header={
            <SolicitudUrgencyTabs
              urgentOnly={urgentOnly}
              onSelect={handleUrgencyTab}
              disabled={isLoading}
            />
          }
        >
          <form
            aria-label="Filtros de solicitudes"
            onSubmit={(event) => {
              event.preventDefault();
              applyFilters(buildFilters(urgentOnly));
            }}
          >
            <FilterFields>
              <FilterField label="Oficios">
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
              </FilterField>
              <DistanceSlider
                id="professional-max-distance"
                label="Cercanía máxima (km)"
                value={maxDistanceKm === '' ? 0 : Number(maxDistanceKm)}
                min={0}
                max={100}
                step={5}
                unlimitedLabel="Sin límite de distancia"
                onChange={(value) =>
                  setMaxDistanceKm(value > 0 ? String(value) : '')
                }
              />
              <FilterField label="Calificación mínima del cliente">
                <FilterSelect
                  id="professional-min-client-rating"
                  label="Calificación mínima del cliente"
                  tone="blue"
                  variant="field"
                  value={minClientRating}
                  onChange={(event) => setMinClientRating(event.target.value)}
                >
                  <option value="">Calificación mínima del cliente</option>
                  {[1, 2, 3, 4, 5].map((rating) => (
                    <option key={rating} value={rating}>
                      {rating} estrellas
                    </option>
                  ))}
                </FilterSelect>
              </FilterField>
            </FilterFields>

            <FilterBarActions>
              <button
                type="button"
                onClick={() => {
                  setSelectedTradeCodes([]);
                  setMaxDistanceKm('');
                  setMinClientRating('');
                  if (urgentOnly) {
                    applyFilters({ urgentOnly: true });
                  } else {
                    clearFilters();
                  }
                }}
                className="rounded-lg px-3 py-2 text-sm font-semibold text-brand-red transition hover:bg-brand-red-tint focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-red"
              >
                Limpiar filtros
              </button>
              <button
                type="submit"
                className="rounded-lg bg-brand-blue px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:brightness-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2"
              >
                Aplicar filtros
              </button>
            </FilterBarActions>
          </form>
        </FilterBar>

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
                    <li key={solicitud.id} className="min-w-0">
                      <ProfessionalSolicitudCard
                        solicitud={solicitud}
                        hasSentQuotation={sentRequestIds.has(solicitud.id)}
                        onCancelQuotation={(item) => {
                          setQuotationFeedback(null);
                          setCancelError(null);
                          setRequestToCancel(item);
                        }}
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

        {requestToCancel !== null && (
          <CancelQuotationDialog
            requestTitle={getSolicitudTitle(requestToCancel.title)}
            isSubmitting={isCancelling}
            apiError={cancelError}
            onClose={closeCancelDialog}
            onConfirm={() => void confirmCancel()}
          />
        )}

        {quotingRequest !== null && (
          <QuotationFormDialog
            requestTitle={getSolicitudTitle(quotingRequest.title)}
            isUrgent={quotingRequest.isUrgent === true}
            defaultVisitCost={profileVisitCost}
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
        </PageContainer>
      </PageContainer>
    </DashboardLayout>
  );
}
