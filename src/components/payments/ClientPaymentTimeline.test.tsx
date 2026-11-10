import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ClientPaymentTimeline } from './ClientPaymentTimeline';

const base = {
  retainedAt: '2026-11-08T13:00:00Z',
  serviceCompletedAt: null,
  releaseDueAt: null,
  creditedAt: null,
} as const;

describe('ClientPaymentTimeline', () => {
  it('RETAINED: solo el primer paso está completo y muestra su fecha en hora de Buenos Aires', () => {
    render(<ClientPaymentTimeline payment={{ ...base, status: 'RETAINED' }} />);

    expect(screen.getByTestId('timeline-step-retained')).toHaveAttribute('data-done', 'true');
    expect(within(screen.getByTestId('timeline-step-retained')).getByText('08/11/2026 10:00')).toBeInTheDocument();
    expect(screen.getByTestId('timeline-step-completed')).toHaveAttribute('data-done', 'false');
    expect(screen.getByTestId('timeline-step-window')).toHaveAttribute('data-done', 'false');
    expect(screen.getByTestId('timeline-step-final')).toHaveAttribute('data-done', 'false');
    expect(screen.getByTestId('timeline-step-final')).toHaveTextContent('Acreditado');
  });

  it('PENDING_RELEASE: servicio realizado y ventana con su vencimiento', () => {
    render(
      <ClientPaymentTimeline
        payment={{
          ...base,
          status: 'PENDING_RELEASE',
          serviceCompletedAt: '2026-11-09T13:00:00Z',
          releaseDueAt: '2026-11-11T13:00:00Z',
        }}
      />,
    );

    expect(screen.getByTestId('timeline-step-completed')).toHaveAttribute('data-done', 'true');
    expect(screen.getByTestId('timeline-step-window')).toHaveAttribute('data-done', 'true');
    expect(within(screen.getByTestId('timeline-step-window')).getByText('11/11/2026 10:00')).toBeInTheDocument();
    expect(screen.getByTestId('timeline-step-final')).toHaveAttribute('data-done', 'false');
  });

  it('CREDITED: todos los pasos completos con la fecha de acreditación', () => {
    render(
      <ClientPaymentTimeline
        payment={{
          ...base,
          status: 'CREDITED',
          serviceCompletedAt: '2026-11-09T13:00:00Z',
          releaseDueAt: '2026-11-11T13:00:00Z',
          creditedAt: '2026-11-11T13:15:00Z',
        }}
      />,
    );

    for (const key of ['retained', 'completed', 'window', 'final']) {
      expect(screen.getByTestId(`timeline-step-${key}`)).toHaveAttribute('data-done', 'true');
    }
    expect(within(screen.getByTestId('timeline-step-final')).getByText('11/11/2026 10:15')).toBeInTheDocument();
  });

  it('REFUNDED: el paso final es "Reembolsado" y no inventa una fecha', () => {
    render(<ClientPaymentTimeline payment={{ ...base, status: 'REFUNDED' }} />);

    const final = screen.getByTestId('timeline-step-final');
    expect(final).toHaveTextContent('Reembolsado');
    expect(final).toHaveAttribute('data-done', 'true');
    expect(final).not.toHaveTextContent(/\d{2}\/\d{2}\/\d{4}/);
  });

  it('es una lista accesible que indica el estado de cada paso a lectores de pantalla', () => {
    render(<ClientPaymentTimeline payment={{ ...base, status: 'RETAINED' }} />);

    expect(screen.getByRole('list', { name: 'Ciclo del pago' })).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(4);
    expect(screen.getByText('(completado)')).toBeInTheDocument();
    expect(screen.getAllByText('(pendiente)')).toHaveLength(3);
  });
});
