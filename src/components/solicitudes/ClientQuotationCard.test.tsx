import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import type { QuotationSummary } from '../../types/quotation';
import { ClientQuotationCard } from './ClientQuotationCard';

const baseQuotation: QuotationSummary = {
  id: 101,
  professionalId: '00000000-0000-0000-0000-000000000042',
  professionalName: 'Juan García',
  professionalImageUrl: null,
  amount: 45000,
  estimatedMinutes: 180,
  note: 'Incluye mano de obra y materiales básicos.',
  distanceKm: 3.2,
  status: 'SENT',
  createdAt: '2026-10-26T18:00:00Z',
};

function renderCard(overrides: Partial<QuotationSummary> = {}) {
  return render(
    <MemoryRouter>
      <ClientQuotationCard
        quotation={{ ...baseQuotation, ...overrides }}
      />
    </MemoryRouter>,
  );
}

describe('ClientQuotationCard (US 19C)', () => {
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
    expect(screen.queryByText('A 0,0 km')).not.toBeInTheDocument();
  });

  it('muestra profesional, monto, tiempo y nota sin coordenadas', () => {
    renderCard();

    expect(
      screen.getByRole('heading', { name: 'Juan García' }),
    ).toBeInTheDocument();
    expect(screen.getByText(/45\.000/)).toBeInTheDocument();
    expect(screen.getByText('Tiempo estimado: 180 min')).toBeInTheDocument();
    expect(
      screen.getByText('Incluye mano de obra y materiales básicos.'),
    ).toBeInTheDocument();
    expect(screen.queryByText(/latitude/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/longitude/i)).not.toBeInTheDocument();
  });

  it('enlaza al perfil público del profesional', () => {
    renderCard();

    expect(screen.getByRole('link', { name: 'Juan García' })).toHaveAttribute(
      'href',
      '/profesionales/00000000-0000-0000-0000-000000000042',
    );
  });

  it('US 9: muestra el botón Chat solo en cotizaciones aceptadas con conversación', () => {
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
    expect(
      screen.queryByTestId('accept-quotation-button'),
    ).not.toBeInTheDocument();
  });

  it('US 9: no muestra el botón Chat en cotizaciones enviadas o rechazadas', () => {
    const sent = renderCard({ conversationId: 42 });
    expect(
      screen.queryByTestId('client-quotation-chat-button'),
    ).not.toBeInTheDocument();
    sent.unmount();

    renderCard({ status: 'REJECTED', conversationId: 42 });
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
