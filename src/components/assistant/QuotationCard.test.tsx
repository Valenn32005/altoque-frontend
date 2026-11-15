import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { QuotationCard } from './QuotationCard';
import { type QuotationCardItem } from '../../types/assistantChat';

describe('QuotationCard', () => {
  const sampleQuotation: QuotationCardItem = {
    quotationId: 42,
    professionalName: 'Lucas Martínez',
    amount: 18500,
    estimatedDays: 3,
    rating: 4.7,
    hasDocumentation: true,
  };

  it('renders professional name, amount, days, rating and verified badge', () => {
    render(<QuotationCard quotation={sampleQuotation} />);

    expect(screen.getByText('Lucas Martínez')).toBeInTheDocument();
    expect(screen.getByText('4.7')).toBeInTheDocument();
    expect(screen.getByText(/3 días/i)).toBeInTheDocument();
    expect(screen.getByText(/Documentación verificada/i)).toBeInTheDocument();
  });

  it('renders unverified badge when hasDocumentation is false', () => {
    const unverified = { ...sampleQuotation, hasDocumentation: false };
    render(<QuotationCard quotation={unverified} />);

    expect(screen.getByText(/Sin documentación/i)).toBeInTheDocument();
  });

  it('renders "Sin reseñas" when the professional has no rating', () => {
    const withoutRating = { ...sampleQuotation, rating: null };
    render(<QuotationCard quotation={withoutRating} />);

    expect(screen.getByText('Sin reseñas')).toBeInTheDocument();
  });

  it('shows the accept button only when onAcceptQuotation is provided', () => {
    const onAccept = vi.fn();
    const { rerender } = render(<QuotationCard quotation={sampleQuotation} />);

    expect(
      screen.queryByRole('button', { name: /Aceptar propuesta/i }),
    ).not.toBeInTheDocument();

    rerender(<QuotationCard quotation={sampleQuotation} onAcceptQuotation={onAccept} />);
    fireEvent.click(screen.getByRole('button', { name: /Aceptar propuesta/i }));

    expect(onAccept).toHaveBeenCalledWith(42);
  });

  it('triggers onSelectQuotation on button click', () => {
    const onSelect = vi.fn();
    render(<QuotationCard quotation={sampleQuotation} onSelectQuotation={onSelect} />);

    const button = screen.getByRole('button', { name: /Ver detalle de la cotización/i });
    fireEvent.click(button);

    expect(onSelect).toHaveBeenCalledWith(42);
  });

  it('formats the estimated time in hours when under one day', () => {
    const quotation = { ...sampleQuotation, estimatedMinutes: 960, estimatedDays: 1 };
    render(<QuotationCard quotation={quotation} />);

    expect(screen.getByText('16 hs')).toBeInTheDocument();
  });

  it('formats the estimated time in days when one day or more', () => {
    const quotation = { ...sampleQuotation, estimatedMinutes: 4320, estimatedDays: 3 };
    render(<QuotationCard quotation={quotation} />);

    expect(screen.getByText('3 días')).toBeInTheDocument();
  });

  it('hides actions in mock mode because mock quotation ids do not exist', () => {
    vi.stubEnv('VITE_ENABLE_MOCK_API', 'true');
    try {
      render(
        <QuotationCard
          quotation={sampleQuotation}
          onSelectQuotation={vi.fn()}
          onAcceptQuotation={vi.fn()}
        />
      );

      expect(
        screen.queryByRole('button', { name: /Ver detalle de la cotización/i }),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole('button', { name: /Aceptar propuesta/i }),
      ).not.toBeInTheDocument();
    } finally {
      vi.unstubAllEnvs();
    }
  });
});
