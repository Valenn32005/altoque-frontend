import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { WorkHistoryCard } from './WorkHistoryCard';
import type { ProfessionalWorkHistoryItemDTO } from '../../types/workHistory';

const hiredItem: ProfessionalWorkHistoryItemDTO = {
  serviceRequestId: 2072,
  title: 'Instalación de grifería',
  description: 'Colocación de grifería monocomando en cocina.',
  clientName: 'Martín Ríos',
  status: 'HIRED',
  workDate: '2026-11-13',
  hasFinancialSummary: true,
};

const completedItem: ProfessionalWorkHistoryItemDTO = {
  serviceRequestId: 2045,
  title: 'Cambio de válvula de agua',
  description: 'Reemplazo de válvula y ajuste de presión.',
  clientName: 'Ana López',
  status: 'COMPLETED',
  workDate: '2026-11-10',
  hasFinancialSummary: true,
};

const closedItem: ProfessionalWorkHistoryItemDTO = {
  serviceRequestId: 2016,
  title: 'Colocación de cerámicos en baño',
  description: 'Reemplazo e implantado de cerámicos.',
  clientName: 'Hernán Suárez',
  status: 'CLOSED',
  workDate: '2026-11-06',
  hasFinancialSummary: true,
};

describe('WorkHistoryCard', () => {
  it('renderiza la tarjeta de un trabajo en curso con sus datos principales', () => {
    render(
      <MemoryRouter>
        <WorkHistoryCard item={hiredItem} />
      </MemoryRouter>,
    );

    expect(screen.getByText('En curso')).toBeInTheDocument();
    expect(screen.getByText('#SRV-2072')).toBeInTheDocument();
    expect(screen.getByText('Instalación de grifería')).toBeInTheDocument();
    expect(
      screen.getByText('Colocación de grifería monocomando en cocina.'),
    ).toBeInTheDocument();
    expect(screen.getByText(/Martín Ríos/)).toBeInTheDocument();
    expect(screen.getByText(/13 nov 2026/)).toBeInTheDocument();

    const link = screen.getByRole('link', { name: /Ver liquidación/i });
    expect(link).toBeInTheDocument();
    expect(link).toHaveAttribute('href', '/mis-trabajos/2072/liquidacion');
  });

  it('renderiza la tarjeta de un trabajo completado', () => {
    render(
      <MemoryRouter>
        <WorkHistoryCard item={completedItem} />
      </MemoryRouter>,
    );

    expect(screen.getByText('Completado')).toBeInTheDocument();
    expect(screen.getByText('#SRV-2045')).toBeInTheDocument();
    expect(screen.getByText('Cambio de válvula de agua')).toBeInTheDocument();
    expect(screen.getByText(/Ana López/)).toBeInTheDocument();
    expect(screen.getByText(/10 nov 2026/)).toBeInTheDocument();

    const link = screen.getByRole('link', { name: /Ver liquidación/i });
    expect(link).toHaveAttribute('href', '/mis-trabajos/2045/liquidacion');
  });

  it('renderiza la tarjeta de un trabajo pagado (CLOSED) con badge "Pagado"', () => {
    render(
      <MemoryRouter>
        <WorkHistoryCard item={closedItem} />
      </MemoryRouter>,
    );

    expect(screen.getByText('Pagado')).toBeInTheDocument();
    expect(screen.queryByText('Completado')).not.toBeInTheDocument();
    expect(screen.queryByText('En curso')).not.toBeInTheDocument();
    expect(screen.getByText('#SRV-2016')).toBeInTheDocument();
    expect(screen.getByText(/Hernán Suárez/)).toBeInTheDocument();
    expect(screen.getByText(/6 nov 2026/)).toBeInTheDocument();

    // Estilo distinguible: verde más oscuro con check (Enmienda 2, 2026-11-15).
    const badge = screen.getByText('Pagado').parentElement as HTMLElement;
    expect(badge).toHaveClass('bg-emerald-100');
    expect(badge).toHaveClass('text-emerald-800');

    const link = screen.getByRole('link', { name: /Ver liquidación/i });
    expect(link).toHaveAttribute('href', '/mis-trabajos/2016/liquidacion');
  });

  it('invoca el callback onActionClick cuando se proporciona', () => {
    const handleActionClick = vi.fn();

    render(
      <MemoryRouter>
        <WorkHistoryCard item={hiredItem} onActionClick={handleActionClick} />
      </MemoryRouter>,
    );

    const button = screen.getByRole('link', { name: /Ver liquidación/i });
    fireEvent.click(button);

    expect(handleActionClick).toHaveBeenCalledWith(2072);
  });

  it('ofrece el enlace al detalle del trabajo (/solicitudes/:id) en cualquier estado', () => {
    for (const item of [hiredItem, completedItem, closedItem]) {
      const { unmount } = render(
        <MemoryRouter>
          <WorkHistoryCard item={item} />
        </MemoryRouter>,
      );
      expect(
        screen.getByRole('link', { name: /Ver detalle del trabajo/i }),
      ).toHaveAttribute('href', `/solicitudes/${item.serviceRequestId}`);
      unmount();
    }
  });
});
