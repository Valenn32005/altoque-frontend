import { render, screen, fireEvent } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { WorkHistorySummaryCard } from './WorkHistorySummaryCard';

describe('WorkHistorySummaryCard', () => {
  it('muestra únicamente el conteo de trabajos completados', () => {
    render(
      <WorkHistorySummaryCard
        monthLabel="Noviembre 2026"
        periodDescription="Mostrando del 1 nov – 30 nov 2026."
        completedCount={3}
      />,
    );

    expect(screen.getByText('Tu actividad, al día')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
    expect(screen.getByText('trabajos completados')).toBeInTheDocument();
    expect(screen.queryByText(/trabajos en curso/)).not.toBeInTheDocument();
    expect(screen.getByText('Mostrando del 1 nov – 30 nov 2026.')).toBeInTheDocument();
  });

  it('muestra el texto en singular cuando hay un solo trabajo completado', () => {
    render(
      <WorkHistorySummaryCard
        monthLabel="Noviembre 2026"
        periodDescription="Mostrando del 1 nov – 30 nov 2026."
        completedCount={1}
      />,
    );

    expect(screen.getByText('trabajo completado')).toBeInTheDocument();
    expect(screen.queryByText(/trabajos completados/)).not.toBeInTheDocument();
  });

  it('invoca onRefresh al presionar "Actualizar historial"', () => {
    const handleRefresh = vi.fn();

    render(
      <WorkHistorySummaryCard
        monthLabel="Noviembre 2026"
        periodDescription="Mostrando del 1 nov – 30 nov 2026."
        completedCount={2}
        onRefresh={handleRefresh}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /Actualizar historial/i }));

    expect(handleRefresh).toHaveBeenCalledTimes(1);
  });
});
