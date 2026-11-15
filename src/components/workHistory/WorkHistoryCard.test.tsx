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
});
