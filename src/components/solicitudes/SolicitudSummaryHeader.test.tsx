import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SolicitudSummaryHeader } from './SolicitudSummaryHeader';

describe('SolicitudSummaryHeader (US 08 - Referencia 8.0 / 8.3)', () => {
  const mockSolicitud = {
    id: 1042,
    title: 'Instalación de aire acondicionado split',
    description:
      'Split 3000 frigorías en dormitorio, segundo piso. Necesito provisión de soporte y cañería.',
    status: 'OPEN',
    serviceLocation: 'Palermo, CABA',
    tradeName: 'Aire acondicionado',
    availability: 'Jue 5/11 · Tarde',
    createdAt: '2026-11-01T14:30:00Z',
  };

  it('renderiza cabecera con ID, estado Activa y badge con contador de cotizaciones', () => {
    render(
      <SolicitudSummaryHeader
        solicitud={mockSolicitud}
        quotationsCount={3}
      />,
    );

    expect(screen.getByText(/Solicitud #1042 · Activa/i)).toBeInTheDocument();
    expect(screen.getByText('3 cotizaciones')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', {
        name: 'Instalación de aire acondicionado split',
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Split 3000 frigorías en dormitorio/i),
    ).toBeInTheDocument();
  });

  it('muestra los metadatos con iconos de oficio, ubicación y turno', () => {
    render(
      <SolicitudSummaryHeader
        solicitud={mockSolicitud}
        quotationsCount={0}
      />,
    );

    expect(screen.getByText('Aire acondicionado')).toBeInTheDocument();
    expect(screen.getByText('Palermo, CABA')).toBeInTheDocument();
    expect(screen.getByText('Jue 5/11 · Tarde')).toBeInTheDocument();
    expect(screen.getByText('0 cotizaciones')).toBeInTheDocument();
  });

  it('muestra 1 cotización en singular si el contador es 1', () => {
    render(
      <SolicitudSummaryHeader
        solicitud={mockSolicitud}
        quotationsCount={1}
      />,
    );

    expect(screen.getByText('1 cotización')).toBeInTheDocument();
  });

  it('US 13: muestra "Cerrado" para una solicitud en estado CLOSED', () => {
    render(
      <SolicitudSummaryHeader
        solicitud={{ ...mockSolicitud, status: 'CLOSED' }}
        quotationsCount={1}
      />,
    );

    expect(screen.getByText(/Solicitud #1042 · Cerrado/i)).toBeInTheDocument();
    expect(screen.queryByText(/CLOSED/)).not.toBeInTheDocument();
  });

  it('US 37: muestra la insignia Urgente y la disponibilidad inmediata solo en solicitudes urgentes', () => {
    const { rerender } = render(
      <SolicitudSummaryHeader
        solicitud={{ ...mockSolicitud, isUrgent: true, availability: 'Lo antes posible' }}
        quotationsCount={1}
      />,
    );

    expect(screen.getByTestId('solicitud-urgent-badge')).toHaveTextContent('Urgente');
    expect(screen.getByText('Lo antes posible')).toBeInTheDocument();

    rerender(<SolicitudSummaryHeader solicitud={mockSolicitud} quotationsCount={1} />);

    expect(screen.queryByTestId('solicitud-urgent-badge')).not.toBeInTheDocument();
    expect(screen.queryByText('Lo antes posible')).not.toBeInTheDocument();
  });
});
