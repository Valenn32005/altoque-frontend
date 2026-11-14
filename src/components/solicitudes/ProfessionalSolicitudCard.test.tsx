import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import type { ProfessionalServiceRequestSummary } from '../../types/professionalSolicitud';
import { formatSolicitudDate } from '../../utils/solicitudFormat';
import { ProfessionalSolicitudCard } from './ProfessionalSolicitudCard';

const baseSolicitud: ProfessionalServiceRequestSummary = {
  id: 42,
  title: 'Arreglo de pérdida de agua',
  description:
    'Se rompió una cañería debajo de la pileta de la cocina y pierde agua constantemente.',
  tradeCode: 'PLOMERIA',
  tradeName: 'Plomería',
  serviceLocation: 'Caballito',
  distanceKm: 2.4,
  status: 'OPEN',
  isUrgent: false,
  createdAt: '2026-10-24T12:00:00Z',
};

function renderCard(
  overrides: Partial<ProfessionalServiceRequestSummary> = {}
) {
  return render(
    <MemoryRouter>
      <ProfessionalSolicitudCard
        solicitud={{ ...baseSolicitud, ...overrides }}
      />
    </MemoryRouter>
  );
}

describe('ProfessionalSolicitudCard', () => {
  it('renderiza oficio, título, descripción, zona, distancia, fecha y estado', () => {
    renderCard();

    expect(screen.getByText('Plomería')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Arreglo de pérdida de agua' })
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        'Se rompió una cañería debajo de la pileta de la cocina y pierde agua constantemente.'
      )
    ).toBeInTheDocument();
    expect(screen.getByText('Caballito')).toBeInTheDocument();
    expect(screen.getByText('A 2,4 km')).toBeInTheDocument();
    expect(
      screen.getByText(formatSolicitudDate(baseSolicitud.createdAt))
    ).toBeInTheDocument();
    expect(screen.getByTestId('solicitud-status-badge')).toHaveTextContent(
      'Abierta'
    );
  });

  it('muestra la descripción completa con line-clamp-2 sin truncar el dato', () => {
    renderCard();

    const description = screen.getByText(baseSolicitud.description);
    expect(description).toHaveClass('line-clamp-2');
    expect(description.textContent).toBe(baseSolicitud.description);
  });

  it('enlaza al detalle con nombre accesible y href correcto', () => {
    renderCard();

    const link = screen.getByRole('link', {
      name: 'Ver detalle de Arreglo de pérdida de agua',
    });

    expect(link).toHaveTextContent('Ver detalle');
    expect(link).toHaveAttribute('href', '/solicitudes/42');
  });

  it('usa el estado En cotización cuando corresponde', () => {
    renderCard({ status: 'IN_QUOTATION' });

    expect(screen.getByTestId('solicitud-status-badge')).toHaveTextContent(
      'En cotización'
    );
  });

  it('aplica fallbacks en todos los campos opcionales o vacíos', () => {
    renderCard({
      title: '   ',
      description: '',
      tradeName: null,
      serviceLocation: '  ',
      distanceKm: null,
      createdAt: 'fecha-inválida',
    });

    expect(screen.getByText('Oficio no especificado')).toBeInTheDocument();
    expect(screen.getByText('Sin título')).toBeInTheDocument();
    expect(screen.getByText('Sin descripción')).toBeInTheDocument();
    expect(screen.getByText('Zona no especificada')).toBeInTheDocument();
    expect(screen.getByText('Distancia no disponible')).toBeInTheDocument();
    expect(screen.getByText('Fecha no disponible')).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Ver detalle de Sin título' })
    ).toBeInTheDocument();
  });

  it('no expone datos privados ni acciones prohibidas', () => {
    renderCard();

    expect(screen.queryByText(/clientId/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/contacto/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/precio/i)).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /cotizar/i })
    ).not.toBeInTheDocument();
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });

  it('muestra el botón Cotizar y avisa la solicitud elegida', () => {
    const onQuote = vi.fn();
    render(
      <MemoryRouter>
        <ProfessionalSolicitudCard
          solicitud={baseSolicitud}
          onQuote={onQuote}
        />
      </MemoryRouter>
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Enviar cotización para Arreglo de pérdida de agua',
      })
    );

    expect(onQuote).toHaveBeenCalledWith(baseSolicitud);
  });

  it('destaca las solicitudes urgentes con un badge', () => {
    renderCard({ isUrgent: true });

    expect(screen.getByTestId('solicitud-urgent-badge')).toHaveTextContent(
      'Urgente'
    );
  });

  it('usa el badge compartido UrgentBadge con sus estilos', () => {
    renderCard({ isUrgent: true });

    const badge = screen.getByTestId('solicitud-urgent-badge');
    expect(badge.className).toContain('bg-brand-red-tint');
    expect(badge.className).toContain('text-brand-red');
  });

  it('no muestra el badge urgente en solicitudes normales', () => {
    renderCard({ isUrgent: false });

    expect(
      screen.queryByTestId('solicitud-urgent-badge')
    ).not.toBeInTheDocument();
  });

  describe('cotización ya enviada (anti-duplicado US-4B)', () => {
    it('reemplaza el botón Cotizar por el badge Cotización enviada', () => {
      render(
        <MemoryRouter>
          <ProfessionalSolicitudCard
            solicitud={baseSolicitud}
            onQuote={vi.fn()}
            hasSentQuotation
          />
        </MemoryRouter>
      );

      const badge = screen.getByTestId('quotation-sent-badge');
      expect(badge).toHaveTextContent('Cotización enviada');
      expect(
        screen.queryByRole('button', {
          name: 'Enviar cotización para Arreglo de pérdida de agua',
        })
      ).not.toBeInTheDocument();
    });

    it('no muestra el badge cuando aún no hay cotización enviada', () => {
      renderCard();

      expect(
        screen.queryByTestId('quotation-sent-badge')
      ).not.toBeInTheDocument();
    });
  });
});
