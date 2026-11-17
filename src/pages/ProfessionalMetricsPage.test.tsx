import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SubscriptionServiceError } from '../types/subscription';

const { getMyMetrics } = vi.hoisted(() => ({ getMyMetrics: vi.fn() }));

vi.mock('../services/subscriptionService', () => ({
  subscriptionService: { getMyMetrics },
  SUBSCRIPTION_ERROR_MESSAGES: {
    NETWORK: 'No pudimos conectar con el servidor. Revisá tu conexión e intentá nuevamente.',
    METRICS: 'No pudimos obtener las métricas. Intentá nuevamente.',
  },
}));

import { ProfessionalMetricsPage } from './ProfessionalMetricsPage';

vi.mock('../components/layout/DashboardLayout', () => ({
  DashboardLayout: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

function renderPage() {
  return render(
    <MemoryRouter>
      <ProfessionalMetricsPage />
    </MemoryRouter>,
  );
}

describe('ProfessionalMetricsPage', () => {
  beforeEach(() => vi.clearAllMocks());

  it('muestra el panel con datos cuando el backend responde 200', async () => {
    getMyMetrics.mockResolvedValueOnce({
      tradeCode: 'PLOMERIA', tradeName: 'Plomería', zoneName: 'Palermo / CABA',
      averageQuotationPrice: 24500, medianPrice: 23000, minPrice: 12000, maxPrice: 45000,
      totalCompletedRequestsInZone: 128, averageAwardTimeHours: 3.5, demandTrend: 'ALTA',
    });

    renderPage();
    expect(await screen.findByTestId('metrics-panel')).toBeInTheDocument();
    expect(screen.getByText('Palermo / CABA · Plomería')).toBeInTheDocument();
  });

  it('muestra la vista bloqueada con CTA ante 403 PLAN_UPGRADE_REQUIRED', async () => {
    getMyMetrics.mockRejectedValueOnce(
      new SubscriptionServiceError({
        status: 403,
        code: 'PLAN_UPGRADE_REQUIRED',
        message: 'Esta herramienta analítica es exclusiva para suscriptores del Plan Max.',
      }),
    );

    renderPage();
    expect(await screen.findByTestId('metrics-locked')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Hacete Max' })).toHaveAttribute('href', '/planes');
  });
});
