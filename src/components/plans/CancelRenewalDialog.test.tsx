import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { cancelRenewal } = vi.hoisted(() => ({ cancelRenewal: vi.fn() }));

vi.mock('../../hooks/useCheckoutSubscription', () => ({
  useCheckoutSubscription: () => ({
    checkout: vi.fn(),
    cancelRenewal,
    isSubmitting: false,
    error: null,
    clearError: vi.fn(),
  }),
}));

import { CancelRenewalDialog } from './CancelRenewalDialog';

function renderDialog() {
  return render(
    <CancelRenewalDialog
      endDate="2026-12-17T12:00:00Z"
      onClose={vi.fn()}
      onSuccess={vi.fn()}
    />,
  );
}

describe('CancelRenewalDialog', () => {
  beforeEach(() => cancelRenewal.mockReset());

  it('exige confirmación explícita', () => {
    renderDialog();
    expect(screen.getByRole('button', { name: 'Cancelar renovación' })).toBeDisabled();
    expect(screen.getByText(/Tus beneficios se mantienen hasta el final del período/)).toBeInTheDocument();
  });

  it('confirma la baja de renovación', async () => {
    const user = userEvent.setup();
    const onSuccess = vi.fn();
    render(
      <CancelRenewalDialog
        endDate={null}
        onClose={vi.fn()}
        onSuccess={onSuccess}
      />,
    );
    cancelRenewal.mockResolvedValueOnce({ subscriptionId: 1, status: 'CANCELLED_PENDING_EXPIRATION' });
    await user.click(screen.getByRole('checkbox'));
    await user.click(screen.getByRole('button', { name: 'Cancelar renovación' }));
    expect(cancelRenewal).toHaveBeenCalledTimes(1);
    expect(onSuccess).toHaveBeenCalledTimes(1);
  });
});
