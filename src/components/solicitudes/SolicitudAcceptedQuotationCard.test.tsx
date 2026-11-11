import { render, screen } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { SolicitudAcceptedQuotationCard } from './SolicitudAcceptedQuotationCard';

describe('SolicitudAcceptedQuotationCard (US 12)', () => {
  it('renderiza correctamente el monto, plazo acordado, profesional contratado y botón de chat', () => {
    render(
      <BrowserRouter>
        <SolicitudAcceptedQuotationCard
          amount={185000}
          estimatedMinutes={2880}
          professionalName="Martín Sosa"
          conversationId={42}
        />
      </BrowserRouter>,
    );

    expect(screen.getByText('Cotización aceptada')).toBeInTheDocument();
    expect(screen.getByText('Aceptada')).toBeInTheDocument();
    expect(screen.getByText(/\$185\.000/)).toBeInTheDocument();
    expect(screen.getByText('2 días')).toBeInTheDocument();
    expect(screen.getByText('Martín Sosa')).toBeInTheDocument();
    expect(screen.getByText('Profesional contratado')).toBeInTheDocument();

    const chatButton = screen.getByRole('link', { name: /abrir chat/i });
    expect(chatButton).toBeInTheDocument();
    expect(chatButton).toHaveAttribute('href', expect.stringContaining('/chat'));
  });

  it('normaliza la URL local de la foto del profesional contratado', () => {
    render(
      <BrowserRouter>
        <SolicitudAcceptedQuotationCard
          amount={185000}
          estimatedMinutes={2880}
          professionalName="Martín Sosa"
          professionalImageUrl="http://localhost:8080/media/profesional.jpg"
          conversationId={42}
        />
      </BrowserRouter>,
    );

    expect(
      screen.getByRole('img', { name: 'Martín Sosa' }),
    ).toHaveAttribute('src', '/media/profesional.jpg');
  });
});
