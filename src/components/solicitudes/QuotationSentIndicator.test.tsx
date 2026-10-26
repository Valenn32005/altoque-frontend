import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { QuotationSentIndicator } from './QuotationSentIndicator';

describe('QuotationSentIndicator (US 4B)', () => {
  it('muestra el monto y los minutos del presupuesto enviado', () => {
    render(
      <QuotationSentIndicator
        quotation={{ amount: 15000, estimatedMinutes: 120 }}
      />,
    );

    expect(
      screen.getByRole('heading', { name: /Presupuesto enviado/ }),
    ).toBeInTheDocument();
    expect(screen.getByText(/15\.000/)).toBeInTheDocument();
    expect(screen.getByText('120 min')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('muestra la distancia congelada cuando está disponible (US 19C)', () => {
    render(
      <QuotationSentIndicator
        quotation={{ amount: 15000, estimatedMinutes: 120, distanceKm: 2.4 }}
      />,
    );

    expect(screen.getByTestId('quotation-sent-distance')).toHaveTextContent(
      'A 2,4 km',
    );
  });

  it('oculta la distancia cuando no está disponible', () => {
    render(
      <QuotationSentIndicator
        quotation={{ amount: 15000, estimatedMinutes: 120, distanceKm: null }}
      />,
    );

    expect(
      screen.queryByTestId('quotation-sent-distance'),
    ).not.toBeInTheDocument();
  });

  it('muestra un mensaje genérico cuando no hay datos del presupuesto', () => {
    render(<QuotationSentIndicator />);

    expect(
      screen.getByText('Ya enviaste un presupuesto a esta solicitud.'),
    ).toBeInTheDocument();
  });
});
