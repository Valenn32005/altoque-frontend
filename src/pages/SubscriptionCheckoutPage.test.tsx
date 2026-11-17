import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SubscriptionCheckoutPage } from './SubscriptionCheckoutPage';

const mocks = vi.hoisted(() => ({
  checkout: vi.fn(),
  topUp: vi.fn(),
  walletBalance: { current: 20000 },
  subscription: { current: null as unknown },
}));

vi.mock('../components/layout/DashboardLayout', () => ({
  DashboardLayout: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));
vi.mock('../hooks/useSubscriptionPlans', () => ({
  useSubscriptionPlans: () => ({
    plans: [
      { code: 'ESTANDAR', name: 'Plan Estándar', monthlyPrice: 0, annualPrice: 0, maxTrades: 2, visitCommissionDiscountPct: 0, hasEarlyAlerts: false, hasUrgentPriority: false, hasMetricsDashboard: false, badge: null, description: null },
      { code: 'PRO', name: 'Plan Pro', monthlyPrice: 5000, annualPrice: 50000, maxTrades: 5, visitCommissionDiscountPct: 50, hasEarlyAlerts: true, hasUrgentPriority: false, hasMetricsDashboard: false, badge: 'PRO', description: null },
      { code: 'MAX', name: 'Plan Max', monthlyPrice: 9000, annualPrice: 90000, maxTrades: null, visitCommissionDiscountPct: 100, hasEarlyAlerts: true, hasUrgentPriority: true, hasMetricsDashboard: true, badge: 'MAX', description: null },
    ],
    isLoading: false,
    error: null,
    retry: vi.fn(),
  }),
}));
vi.mock('../hooks/useMySubscription', () => ({
  useMySubscription: () => ({ subscription: mocks.subscription.current, isLoading: false, error: null, refetch: vi.fn() }),
}));
vi.mock('../hooks/useAuth', () => ({
  useAuth: () => ({ user: { fullName: 'Pro Test', email: 'pro@test.com', role: 'PROFESSIONAL' } }),
}));
vi.mock('../hooks/useWallet', () => ({
  useWallet: () => ({
    wallet: { balance: mocks.walletBalance.current },
    status: 'success',
    error: null,
    reload: vi.fn(),
    topUp: mocks.topUp,
    isTopUpLoading: false,
    topUpError: null,
    dismissTopUpError: vi.fn(),
  }),
}));
vi.mock('../hooks/useCheckoutSubscription', () => ({
  useCheckoutSubscription: () => ({ checkout: mocks.checkout, isSubmitting: false, error: null, clearError: vi.fn() }),
}));

const renderPage = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/planes/pagar/:planCode" element={<SubscriptionCheckoutPage />} />
        <Route path="/planes" element={<p>Planes</p>} />
      </Routes>
    </MemoryRouter>,
  );

describe('SubscriptionCheckoutPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.walletBalance.current = 20000;
    mocks.subscription.current = {
      id: 1, planCode: 'MAX', planName: 'Plan Max', billingCycle: 'MENSUAL', status: 'ACTIVE',
      startDate: '2026-11-01T00:00:00Z', endDate: '2026-12-01T00:00:00Z', autoRenew: true,
      nextBillingDate: null, badge: 'MAX', activeTradesCount: 1, maxTrades: null, effectiveCommissionRate: null,
    };
  });

  it('avisa que el plan nuevo empieza cuando termine el vigente y no lo reemplaza', () => {
    renderPage('/planes/pagar/PRO?ciclo=MENSUAL');

    const warning = screen.getByTestId('plan-change-warning');
    expect(warning).toHaveTextContent('Tu Plan Max sigue vigente hasta el');
    expect(warning).toHaveTextContent('empieza recién cuando termine el actual');
    expect(screen.getByTestId('checkout-start')).not.toHaveTextContent('Hoy');
  });

  it('sin plan vigente no muestra el aviso y empieza hoy', () => {
    mocks.subscription.current = { planCode: 'ESTANDAR', planName: 'Plan Estándar', endDate: null, status: 'ACTIVE' };
    renderPage('/planes/pagar/PRO?ciclo=MENSUAL');

    expect(screen.queryByTestId('plan-change-warning')).not.toBeInTheDocument();
    expect(screen.getByTestId('checkout-start')).toHaveTextContent('Hoy');
  });

  it('paga con la billetera y muestra la confirmación del cambio programado', async () => {
    mocks.checkout.mockResolvedValue({
      subscriptionId: 2, planCode: 'PRO', status: 'SCHEDULED', transactionReference: 'SIM-SUB-1',
      paymentStatus: 'APPROVED', amount: 5000, startDate: '2026-12-01T00:00:00Z', endDate: '2026-12-31T00:00:00Z',
      message: 'Tu Plan Pro quedó programado.',
    });
    renderPage('/planes/pagar/PRO?ciclo=MENSUAL');

    fireEvent.click(screen.getByLabelText(/Billetera virtual/i));
    fireEvent.click(screen.getByRole('button', { name: /Pagar con billetera virtual/i }));

    await waitFor(() => expect(screen.getByTestId('checkout-success')).toBeInTheDocument());
    expect(mocks.checkout).toHaveBeenCalledWith(
      expect.objectContaining({ planCode: 'PRO', billingCycle: 'MENSUAL', paymentMethodCode: 'WALLET' }),
    );
    expect(screen.getByText('¡Cambio de plan programado!')).toBeInTheDocument();
  });

  it('con la billetera sin saldo suficiente avisa y permite recargar', () => {
    mocks.walletBalance.current = 100;
    renderPage('/planes/pagar/PRO?ciclo=MENSUAL');

    fireEvent.click(screen.getByLabelText(/Billetera virtual/i));

    expect(screen.getByText(/No te alcanza el saldo/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Pagar con billetera virtual/i })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: '+ $5.000' }));
    expect(mocks.topUp).toHaveBeenCalledWith(5000);
  });

  it('un plan inexistente muestra que no está disponible', () => {
    renderPage('/planes/pagar/ESTANDAR');

    expect(screen.getByTestId('checkout-unavailable')).toBeInTheDocument();
  });
});
