import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { QuotationSummary } from '../../types/quotation';
import { ClientQuotationDetailView } from './ClientQuotationDetailView';

describe('ClientQuotationDetailView (US 08 - Referencia 8.2)', () => {
  const mockQuotation: QuotationSummary = {
    id: 10421,
    professionalId: '00000000-0000-0000-0000-000000000001',
    professionalName: 'Valeria Ortiz',
    professionalImageUrl: null,
    professionalDescription: 'Técnica en refrigeración con 9 años de experiencia.',
    amount: 178000,
    visitCost: 15000,
    estimatedMinutes: 2880,
    note: 'Incluye soporte, 3 m de cañería y puesta en marcha. Garantía de 6 meses.',
    distanceKm: 2.4,
    status: 'SENT',
    createdAt: '2026-11-02T10:00:00Z',
    averageRating: 4.9,
    totalReviews: 62,
  };

  it('renderiza la ficha del profesional y la cotización en 2 columnas', () => {
    render(
      <ClientQuotationDetailView
        quotation={mockQuotation}
        onBack={vi.fn()}
        onAccept={vi.fn()}
      />,
    );

    expect(screen.getByText('Volver a las cotizaciones')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Valeria Ortiz' })).toBeInTheDocument();
    expect(screen.getByText('4.9')).toBeInTheDocument();
    expect(screen.getByText(/62 trabajos completados/i)).toBeInTheDocument();
    expect(
      screen.getByText('Técnica en refrigeración con 9 años de experiencia.'),
    ).toBeInTheDocument();

    expect(screen.getByRole('heading', { name: 'Su cotización' })).toBeInTheDocument();
    expect(screen.getByText(/178\.000/)).toBeInTheDocument();
    expect(screen.getByText('Plazo: 2 días')).toBeInTheDocument();
    expect(
      screen.getByText(/Incluye soporte, 3 m de cañería/i),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Aceptar cotización' }),
    ).toBeInTheDocument();
  });

  it('dispara onBack al presionar Volver a las cotizaciones', () => {
    const handleBack = vi.fn();
    render(
      <ClientQuotationDetailView
        quotation={mockQuotation}
        onBack={handleBack}
      />,
    );

    fireEvent.click(screen.getByText('Volver a las cotizaciones'));
    expect(handleBack).toHaveBeenCalledTimes(1);
  });

  it('dispara onAccept al presionar Aceptar cotización', () => {
    const handleAccept = vi.fn();
    render(
      <ClientQuotationDetailView
        quotation={mockQuotation}
        onBack={vi.fn()}
        onAccept={handleAccept}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Aceptar cotización' }));
    expect(handleAccept).toHaveBeenCalledWith(mockQuotation);
  });
});
