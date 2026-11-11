import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import type { ReactElement } from 'react';
import { QuotationSentIndicator } from './QuotationSentIndicator';

function renderIndicator(element: ReactElement) {
  return render(<MemoryRouter>{element}</MemoryRouter>);
}

describe('QuotationSentIndicator (US 4B)', () => {
  it('muestra el monto y los minutos de la cotización enviada', () => {
    render(
      <QuotationSentIndicator
        quotation={{ amount: 15000, estimatedMinutes: 120 }}
      />,
    );

    expect(
      screen.getByRole('heading', { name: /Cotización enviado/ }),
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

  it('muestra un mensaje genérico cuando no hay datos de la cotización', () => {
    render(<QuotationSentIndicator />);

    expect(
      screen.getByText('Ya enviaste una cotización a esta solicitud.'),
    ).toBeInTheDocument();
  });

  it('US 9: refleja el estado ACEPTADO con el mensaje de contratación confirmada', () => {
    render(
      <QuotationSentIndicator
        quotation={{ amount: 15000, estimatedMinutes: 120 }}
        status="ACCEPTED"
      />,
    );

    expect(
      screen.getByRole('heading', { name: /Tu cotización fue aceptada/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/El cliente confirmó la contratación/),
    ).toBeInTheDocument();
  });

  it('una cotización COMPLETED (aceptada con el trabajo finalizado) se muestra como aceptada', () => {
    render(
      <QuotationSentIndicator
        quotation={{ amount: 15000, estimatedMinutes: 120 }}
        status="COMPLETED"
      />,
    );

    expect(
      screen.getByRole('heading', { name: /Tu cotización fue aceptada/ }),
    ).toBeInTheDocument();
  });

  it('US 9: refleja el estado RECHAZADO con testid y mensaje dedicados', () => {
    render(
      <QuotationSentIndicator
        quotation={{ amount: 15000, estimatedMinutes: 120 }}
        status="REJECTED"
      />,
    );

    expect(screen.getByTestId('quotation-sent-indicator-rejected')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /Tu cotización no fue seleccionada/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/El cliente eligió otra cotización/),
    ).toBeInTheDocument();
  });

  it('US 9: muestra el botón Chat cuando la cotización aceptada tiene conversación', () => {
    const { unmount } = renderIndicator(
      <QuotationSentIndicator
        quotation={{ amount: 15000, estimatedMinutes: 120 }}
        status="ACCEPTED"
        conversationId={17}
      />,
    );

    expect(
      screen.getByTestId('professional-quotation-chat-button'),
    ).toHaveAttribute('href', '/chat?conversation=17');
    unmount();

    renderIndicator(
      <QuotationSentIndicator
        quotation={{ amount: 15000, estimatedMinutes: 120 }}
        status="SENT"
        conversationId={17}
      />,
    );
    expect(
      screen.queryByTestId('professional-quotation-chat-button'),
    ).not.toBeInTheDocument();
  });

  it('US 9: aceptado y rechazado son visualmente distinguibles del estado enviado', () => {    const sent = render(
      <QuotationSentIndicator
        quotation={{ amount: 15000, estimatedMinutes: 120 }}
        status="SENT"
      />,
    );
    const sentClasses = screen.getByTestId('quotation-sent-indicator').className;
    sent.unmount();

    render(
      <QuotationSentIndicator
        quotation={{ amount: 15000, estimatedMinutes: 120 }}
        status="REJECTED"
      />,
    );
    const rejectedClasses = screen.getByTestId(
      'quotation-sent-indicator-rejected',
    ).className;

    expect(rejectedClasses).not.toBe(sentClasses);
  });
});
