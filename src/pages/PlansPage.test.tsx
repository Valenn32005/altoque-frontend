import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ProfessionalSubscription, SubscriptionPlan } from '../types/subscription';

const mocks = vi.hoisted(() => ({
  getPlans: vi.fn(),
  getMySubscription: vi.fn(),
  checkout: vi.fn(),
  cancelRenewal: vi.fn(),
  getMyMetrics: vi.fn(),
}));

vi.mock('../services/subscriptionService', () => ({
  subscriptionService: {
    getPlans: mocks.getPlans,
    getMySubscription: mocks.getMySubscription,
    checkout: mocks.checkout,
    cancelRenewal: mocks.cancelRenewal,
    getMyMetrics: mocks.getMyMetrics,
  },
  SUBSCRIPTION_ERROR_MESSAGES: {
    NETWORK: 'No pudimos conectar con el servidor. Revisá tu conexión e intentá nuevamente.',
    PLANS: 'No pudimos obtener los planes. Intentá nuevamente.',
    SUBSCRIPTION: 'No pudimos obtener tu plan vigente. Intentá nuevamente.',
    CHECKOUT: 'No pudimos completar la suscripción. Intentá nuevamente.',
    CANCEL: 'No pudimos cancelar la renovación. Intentá nuevamente.',
    METRICS: 'No pudimos obtener las métricas. Intentá nuevamente.',
  },
}));

import { PlansPage } from './PlansPage';

vi.mock('../components/layout/DashboardLayout', () => ({
  DashboardLayout: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

const plans: SubscriptionPlan[] = [
  {
    code: 'ESTANDAR', name: 'Plan Estándar', monthlyPrice: 0, annualPrice: 0,
    maxTrades: 2, visitCommissionDiscountPct: 0, searchPriorityWeight: 0,
    hasEarlyAlerts: false, hasUrgentPriority: false, hasMetricsDashboard: false, badge: null,
  },
  {
    code: 'PRO', name: 'Plan Pro', monthlyPrice: 4999, annualPrice: 49990,
    maxTrades: null, visitCommissionDiscountPct: 50, searchPriorityWeight: 10,
    hasEarlyAlerts: true, hasUrgentPriority: false, hasMetricsDashboard: false, badge: 'PRO',
  },
  {
    code: 'MAX', name: 'Plan Max', monthlyPrice: 9999, annualPrice: 99990,
    maxTrades: null, visitCommissionDiscountPct: 100, searchPriorityWeight: 20,
    hasEarlyAlerts: true, hasUrgentPriority: true, hasMetricsDashboard: true, badge: 'MAX',
  },
];

const standardSubscription: ProfessionalSubscription = {
  id: null, planCode: 'ESTANDAR', planName: 'Plan Estándar', billingCycle: null,
  status: 'ACTIVE', startDate: null, endDate: null, autoRenew: false,
  nextBillingDate: null, badge: null, activeTradesCount: 2, maxTrades: 2,
  effectiveCommissionRate: 0.1,
};

function renderPage() {
  return render(
    <MemoryRouter>
      <PlansPage />
    </MemoryRouter>,
  );
}

describe('PlansPage', () => {
  beforeEach(() => {
    mocks.getPlans.mockResolvedValue(plans);
    mocks.getMySubscription.mockResolvedValue(standardSubscription);
    vi.clearAllMocks();
    mocks.getPlans.mockResolvedValue(plans);
    mocks.getMySubscription.mockResolvedValue(standardSubscription);
  });

  it('muestra título, tres tarjetas y el plan vigente deshabilitado', async () => {
    renderPage();
    expect(screen.getByTestId('plans-title')).toHaveTextContent('Elegí tu Plan Premium');
    expect(await screen.findByTestId('plans-grid')).toBeInTheDocument();
    expect(screen.getAllByTestId(/plan-card-/)).toHaveLength(3);
    expect(screen.getByRole('button', { name: 'Tu Plan Actual' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Suscribirse' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Hacete Max' })).toBeEnabled();
  });

  it('cambia los precios al activar el ciclo anual sin pedir el catálogo de nuevo', async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findByTestId('plans-grid');
    expect(screen.getByTestId('plan-price-PRO')).toHaveTextContent('4.999');

    await user.click(screen.getByRole('radio', { name: 'Anual (Ahorrá 20%)' }));
    expect(screen.getByTestId('plan-price-PRO')).toHaveTextContent('49.990');
    expect(mocks.getPlans).toHaveBeenCalledTimes(1);
  });

  it('no muestra fechas de facturación para el Plan Estándar', async () => {
    renderPage();
    await screen.findByTestId('plans-grid');
    expect(screen.queryByTestId('current-subscription')).not.toBeInTheDocument();
  });
});
