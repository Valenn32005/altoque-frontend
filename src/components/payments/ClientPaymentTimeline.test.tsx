import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ClientPaymentTimeline } from './ClientPaymentTimeline';

const base = {
  retainedAt: '2026-11-08T13:00:00Z',
  serviceCompletedAt: null,
} as const;

describe('ClientPaymentTimeline', () => {
  it('con el pago recién hecho: "Pago realizado" completo con su fecha en hora de Buenos Aires', () => {
    render(<ClientPaymentTimeline payment={{ ...base, status: 'RETAINED' }} />);

    const paid = screen.getByTestId('timeline-step-paid');
    expect(paid).toHaveAttribute('data-done', 'true');
    expect(paid).toHaveTextContent('Pago realizado');
    expect(within(paid).getByText('08/11/2026 10:00')).toBeInTheDocument();
    expect(screen.getByTestId('timeline-step-completed')).toHaveAttribute('data-done', 'false');
  });

  it('con el servicio realizado completa el segundo paso', () => {
    render(
      <ClientPaymentTimeline
        payment={{ ...base, status: 'PENDING_RELEASE', serviceCompletedAt: '2026-11-09T13:00:00Z' }}
      />,
    );

    expect(screen.getByTestId('timeline-step-completed')).toHaveAttribute('data-done', 'true');
    expect(within(screen.getByTestId('timeline-step-completed')).getByText('09/11/2026 10:00')).toBeInTheDocument();
  });

  it.each(['RETAINED', 'PENDING_RELEASE', 'CREDITED'] as const)(
    '%s: nunca habla de retención, ventana de liberación ni acreditación',
    (status) => {
      const { container } = render(
        <ClientPaymentTimeline
          payment={{ ...base, status, serviceCompletedAt: '2026-11-09T13:00:00Z' }}
        />,
      );

      expect(container).not.toHaveTextContent(/retenid|custodia|ventana|liberaci|acredit|48 horas/i);
      expect(screen.queryByTestId('timeline-step-window')).not.toBeInTheDocument();
      expect(screen.queryByTestId('timeline-step-final')).not.toBeInTheDocument();
    },
  );

  it('REFUNDED: agrega el paso "Reembolsado" sin inventar una fecha', () => {
    render(<ClientPaymentTimeline payment={{ ...base, status: 'REFUNDED' }} />);

    const refunded = screen.getByTestId('timeline-step-refunded');
    expect(refunded).toHaveTextContent('Reembolsado');
    expect(refunded).toHaveAttribute('data-done', 'true');
    expect(refunded).not.toHaveTextContent(/\d{2}\/\d{2}\/\d{4}/);
  });

  it('es una lista accesible que indica el estado de cada paso a lectores de pantalla', () => {
    render(<ClientPaymentTimeline payment={{ ...base, status: 'RETAINED' }} />);

    expect(screen.getByRole('list', { name: 'Ciclo del pago' })).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    expect(screen.getByText('(completado)')).toBeInTheDocument();
    expect(screen.getAllByText('(pendiente)')).toHaveLength(1);
  });
});
