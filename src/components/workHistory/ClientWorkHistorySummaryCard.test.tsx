import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ClientWorkHistorySummaryCard } from './ClientWorkHistorySummaryCard';

describe('ClientWorkHistorySummaryCard', () => {
  it('renderiza el mes, el contador de trabajos completados y el período', () => {
    render(
      <ClientWorkHistorySummaryCard
        monthLabel="Noviembre 2026"
        periodDescription="Mostrando del 1 nov – 30 nov 2026."
        completedCount={3}
      />,
    );

    expect(screen.getByText('Noviembre 2026')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
    expect(screen.getByText(/trabajos completados/i)).toBeInTheDocument();
    expect(screen.getByText(/Mostrando del 1 nov – 30 nov 2026\./i)).toBeInTheDocument();
  });

  it('usa el singular cuando hay un único trabajo', () => {
    render(
      <ClientWorkHistorySummaryCard
        monthLabel="Noviembre 2026"
        periodDescription="Mostrando del 1 nov – 30 nov 2026."
        completedCount={1}
      />,
    );

    expect(screen.getByText('1')).toBeInTheDocument();
    expect(screen.getByText(/trabajo completado/i)).toBeInTheDocument();
  });

  it('muestra el botón de actualización cuando se pasa onRefresh', () => {
    const handleRefresh = vi.fn();

    render(
      <ClientWorkHistorySummaryCard
        monthLabel="Noviembre 2026"
        periodDescription="Mostrando del 1 nov – 30 nov 2026."
        completedCount={3}
        onRefresh={handleRefresh}
      />,
    );

    expect(screen.getByRole('button', { name: /Actualizar historial/i })).toBeInTheDocument();
  });

  it('no muestra el botón de actualización sin onRefresh', () => {
    render(
      <ClientWorkHistorySummaryCard
        monthLabel="Noviembre 2026"
        periodDescription="Mostrando del 1 nov – 30 nov 2026."
        completedCount={3}
      />,
    );

    expect(
      screen.queryByRole('button', { name: /Actualizar historial/i }),
    ).not.toBeInTheDocument();
  });
});
