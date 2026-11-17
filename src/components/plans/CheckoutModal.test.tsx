import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { SubscriptionPlan } from '../../types/subscription';

const { checkout } = vi.hoisted(() => ({ checkout: vi.fn() }));
const hookState = vi.hoisted(() => ({ error: null as string | null }));

vi.mock('../../hooks/useCheckoutSubscription', () => ({
  useCheckoutSubscription: () => ({
    checkout,
    cancelRenewal: vi.fn(),
    isSubmitting: false,
    error: hookState.error,
    clearError: vi.fn(),
  }),
}));

import { CheckoutModal } from './CheckoutModal';

const pro: SubscriptionPlan = {
  code: 'PRO', name: 'Plan Pro', monthlyPrice: 4999, annualPrice: 49990,
  maxTrades: null, visitCommissionDiscountPct: 50, searchPriorityWeight: 10,
  hasEarlyAlerts: true, hasUrgentPriority: false, hasMetricsDashboard: false, badge: 'PRO',
};

function renderModal() {
  return render(
    <CheckoutModal
      plan={pro}
      cycle="MENSUAL"
      onClose={vi.fn()}
      onSuccess={vi.fn()}
    />,
  );
}

describe('CheckoutModal', () => {
  beforeEach(() => {
    hookState.error = null;
    checkout.mockReset();
  });

  it('muestra importe exacto y mapea tarjeta a APRO', async () => {
    const user = userEvent.setup();
    checkout.mockResolvedValueOnce({ transactionReference: 'SIM-SUB-123' });
    renderModal();

    expect(screen.getByTestId('checkout-amount')).toHaveTextContent('4.999');
    await user.click(screen.getByRole('button', { name: 'Continuar' }));
    const card = screen.getByLabelText(/Tarjeta de crédito\/débito/);
    await user.click(card);
    await user.click(screen.getByRole('button', { name: 'Confirmar pago' }));

    expect(checkout).toHaveBeenCalledWith({
      planCode: 'PRO',
      billingCycle: 'MENSUAL',
      paymentMethod: 'card',
    });
  });

  it('muestra el error del backend sin cerrar el modal', async () => {
    const user = userEvent.setup();
    hookState.error = 'Fondos insuficientes en el medio de pago seleccionado';
    renderModal();
    await user.click(screen.getByRole('button', { name: 'Continuar' }));
    expect(screen.getByTestId('checkout-error')).toHaveTextContent('Fondos insuficientes');
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });
});
