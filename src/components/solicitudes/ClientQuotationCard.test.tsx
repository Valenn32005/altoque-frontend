import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import type { QuotationSummary } from '../../types/quotation';
import { ClientQuotationCard } from './ClientQuotationCard';

const baseQuotation: QuotationSummary = {
  id: 101,
  professionalId: '00000000-0000-0000-0000-000000000042',
  professionalName: 'Juan García',
  professionalImageUrl: null,
  amount: 45000,
  visitCost: 15000,
  estimatedMinutes: 2880,
  note: 'Incluye mano de obra y materiales básicos.',
  distanceKm: 3.2,
  status: 'SENT',
  createdAt: '2026-10-26T18:00:00Z',
  averageRating: 4.8,
  totalReviews: 25,
};

function renderCard(
  overrides: Partial<QuotationSummary> = {},
  handlers: {
    onAccept?: (q: QuotationSummary) => void;
    isAccepting?: boolean;
  } = {},
) {
  return render(
    <MemoryRouter>
      <ClientQuotationCard
        quotation={{ ...baseQuotation, ...overrides }}
        onAccept={handlers.onAccept}
        isAccepting={handlers.isAccepting}
      />
    </MemoryRouter>,
  );
}

describe('ClientQuotationCard (US 19C, US 9, US 08)', () => {
  it('muestra el badge de distancia congelada', () => {
    renderCard();

    const badge = screen.getByTestId('quotation-distance-badge');
    expect(badge).toHaveTextContent('A 3,2 km');
    expect(
      screen.queryByTestId('quotation-distance-fallback'),
    ).not.toBeInTheDocument();
  });

  it('muestra el fallback cuando la distancia es desconocida', () => {
    renderCard({ distanceKm: null });

    expect(
      screen.getByTestId('quotation-distance-fallback'),
    ).toHaveTextContent('Distancia no disponible');
    expect(
      screen.queryByTestId('quotation-distance-badge'),
    ).not.toBeInTheDocument();
  });

  it('muestra profesional, monto, plazo y reputación con estrellas', () => {
    renderCard();

    expect(
      screen.getByRole('heading', { name: 'Juan García' }),
    ).toBeInTheDocument();
    expect(screen.getByText(/45\.000/)).toBeInTheDocument();
    expect(screen.getByText('Plazo: 2 días')).toBeInTheDocument();
    expect(screen.getByText('4.8')).toBeInTheDocument();
    expect(screen.getByText(/25 trabajos/i)).toBeInTheDocument();
    expect(
      screen.getByText('Incluye mano de obra y materiales básicos.'),
    ).toBeInTheDocument();
  });

  it('enlaza al perfil público desde Ver perfil completo', () => {
    renderCard();

    const link = screen.getByTestId('view-detail-button');
    expect(link).toHaveTextContent('Ver perfil completo');
    expect(link).toHaveAttribute(
      'href',
      '/profesionales/00000000-0000-0000-0000-000000000042',
    );
  });

  it('dispara onAccept al hacer clic en Contratar', () => {
    const handleAccept = vi.fn();
    renderCard({}, { onAccept: handleAccept });

    const btn = screen.getByTestId('accept-quotation-button');
    expect(btn).toHaveTextContent('Contratar');
    fireEvent.click(btn);

    expect(handleAccept).toHaveBeenCalledTimes(1);
  });

  it('muestra el nombre del profesional como texto plano', () => {
    renderCard();

    expect(
      screen.queryByRole('link', { name: 'Juan García' }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Juan García' }),
    ).toBeInTheDocument();
  });

  it('muestra el botón Chat solo en cotizaciones aceptadas con conversación (US 9)', () => {
    const accepted = renderCard({
      status: 'ACCEPTED',
      conversationId: 42,
    });

    expect(
      screen.getByTestId('client-quotation-chat-button'),
    ).toHaveAttribute('href', '/chat?conversation=42');
    accepted.unmount();

    renderCard({ status: 'ACCEPTED', conversationId: null });
    expect(
      screen.queryByTestId('client-quotation-chat-button'),
    ).not.toBeInTheDocument();
  });

  it('US 16: muestra el Chat bloqueado mientras la cotización está pendiente', () => {
    renderCard({ status: 'SENT' });

    const locked = screen.getByTestId('client-quotation-chat-locked');
    expect(locked).toBeDisabled();
    expect(locked).toHaveTextContent('Chat');
    expect(locked).toHaveAttribute(
      'title',
      'El chat se habilita cuando aceptes la cotización',
    );
  });
});
