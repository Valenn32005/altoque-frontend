import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { ClientWorkHistoryCard } from './ClientWorkHistoryCard';
import type { ClientWorkHistoryItemDTO } from '../../types/clientWorkHistory';

const completedItemWithPayment: ClientWorkHistoryItemDTO = {
  serviceRequestId: 2072,
  title: 'Fuga de agua en cocina',
  description: 'La canilla pierde desde hace dos días.',
  professionalName: 'Carlos Gómez',
  status: 'COMPLETED',
  workDate: '2026-11-08',
  paymentId: 881,
};

const completedItemWithoutPayment: ClientWorkHistoryItemDTO = {
  serviceRequestId: 2048,
  title: 'Limpieza profunda de depto',
  description: 'Limpieza integral post mudanza.',
  professionalName: 'Verónica Salas',
  status: 'COMPLETED',
  workDate: '2026-11-01',
  paymentId: null,
};

const closedItemWithPayment: ClientWorkHistoryItemDTO = {
  serviceRequestId: 2067,
  title: 'Reparación de puerta de placard',
  description: 'Cambio de riel y puertas de placard.',
  professionalName: 'Facundo Ríos',
  status: 'CLOSED',
  workDate: '2026-10-20',
  paymentId: 899,
};

describe('ClientWorkHistoryCard', () => {
  it('renderiza la tarjeta de un trabajo completado con su pago', () => {
    render(
      <MemoryRouter>
        <ClientWorkHistoryCard item={completedItemWithPayment} />
      </MemoryRouter>,
    );

    expect(screen.getByText('Completado')).toBeInTheDocument();
    expect(screen.getByText('#SRV-2072')).toBeInTheDocument();
    expect(screen.getByText('Fuga de agua en cocina')).toBeInTheDocument();
    expect(
      screen.getByText('La canilla pierde desde hace dos días.'),
    ).toBeInTheDocument();
    expect(screen.getByText(/Carlos Gómez/)).toBeInTheDocument();
    expect(screen.getByText(/8 nov 2026/)).toBeInTheDocument();

    const link = screen.getByRole('link', { name: /Ver pago/i });
    expect(link).toBeInTheDocument();
    expect(link).toHaveAttribute('href', '/mis-pagos/881');
  });

  it('deshabilita la acción "Ver pago" cuando paymentId es null', () => {
    render(
      <MemoryRouter>
        <ClientWorkHistoryCard item={completedItemWithoutPayment} />
      </MemoryRouter>,
    );

    expect(screen.getByText('#SRV-2048')).toBeInTheDocument();
    expect(screen.getByText(/Verónica Salas/)).toBeInTheDocument();

    const action = screen.getByRole('button', { name: /Ver pago/i });
    expect(action).toBeDisabled();
  });

  it('renderiza la tarjeta de un trabajo pagado (CLOSED) con badge "Pagado"', () => {
    render(
      <MemoryRouter>
        <ClientWorkHistoryCard item={closedItemWithPayment} />
      </MemoryRouter>,
    );

    expect(screen.getByText('Pagado')).toBeInTheDocument();
    expect(screen.queryByText('Completado')).not.toBeInTheDocument();
    expect(screen.getByText('#SRV-2067')).toBeInTheDocument();
    expect(screen.getByText(/Facundo Ríos/)).toBeInTheDocument();
    expect(screen.getByText(/20 oct 2026/)).toBeInTheDocument();

    // Estilo distinguible: verde más oscuro con check (Enmienda 2, 2026-11-15).
    const badge = screen.getByText('Pagado').parentElement as HTMLElement;
    expect(badge).toHaveClass('bg-emerald-100');
    expect(badge).toHaveClass('text-emerald-800');

    const link = screen.getByRole('link', { name: /Ver pago/i });
    expect(link).toHaveAttribute('href', '/mis-pagos/899');
  });

  it('invoca el callback onActionClick cuando se proporciona', () => {
    const handleActionClick = vi.fn();

    render(
      <MemoryRouter>
        <ClientWorkHistoryCard
          item={completedItemWithPayment}
          onActionClick={handleActionClick}
        />
      </MemoryRouter>,
    );

    const link = screen.getByRole('link', { name: /Ver pago/i });
    fireEvent.click(link);

    expect(handleActionClick).toHaveBeenCalledWith(2072);
  });

  it('ofrece el enlace al detalle del trabajo (/solicitudes/:id) con y sin pago', () => {
    for (const item of [completedItemWithPayment, completedItemWithoutPayment, closedItemWithPayment]) {
      const { unmount } = render(
        <MemoryRouter>
          <ClientWorkHistoryCard item={item} />
        </MemoryRouter>,
      );
      expect(
        screen.getByRole('link', { name: /Ver detalle del trabajo/i }),
      ).toHaveAttribute('href', `/solicitudes/${item.serviceRequestId}`);
      unmount();
    }
  });
});
