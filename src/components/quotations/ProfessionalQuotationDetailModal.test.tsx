import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BrowserRouter } from 'react-router-dom';
import { useProfessionalQuotationDetail } from '../../hooks/useProfessionalQuotationDetail';
import { ProfessionalQuotationDetailModal } from './ProfessionalQuotationDetailModal';

vi.mock('../../hooks/useProfessionalQuotationDetail');

const mockUseDetail = vi.mocked(useProfessionalQuotationDetail);

const sampleQuotation = {
  id: 101,
  amount: 22000,
  estimatedMinutes: 90,
  note: 'Detalle de trabajo con materiales incluidos.',
  distanceKm: 4.2,
  status: 'SENT' as const,
  createdAt: '2026-10-31T12:00:00Z',
  updatedAt: '2026-10-31T12:30:00Z',
  serviceRequest: {
    id: 45,
    title: 'Reparación de cocina',
    description: 'Pierde agua de cañería',
    status: 'IN_QUOTATION',
    serviceLocation: 'Palermo, CABA',
    serviceAddressNormalized: 'Av. Corrientes 1234, CABA',
    createdAt: '2026-10-31T10:00:00Z',
  },
  client: {
    id: 12,
    fullName: 'Juan Pérez',
    email: 'juan@example.com',
    phone: '+5491112345678',
    profilePhotoUrl: null,
    locationZone: 'Palermo, CABA',
  },
};

describe('ProfessionalQuotationDetailModal (US 23)', () => {
  const onClose = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('no renderiza nada si quotationId es null', () => {
    mockUseDetail.mockReturnValue({
      quotation: null,
      isLoading: false,
      error: null,
      errorCode: null,
      errorStatusCode: null,
      refetch: vi.fn(),
    });

    const { container } = render(
      <BrowserRouter>
        <ProfessionalQuotationDetailModal quotationId={null} onClose={onClose} />
      </BrowserRouter>,
    );

    expect(container.firstChild).toBeNull();
  });

  it('muestra el spinner de carga mientras obtiene el detalle', () => {
    mockUseDetail.mockReturnValue({
      quotation: null,
      isLoading: true,
      error: null,
      errorCode: null,
      errorStatusCode: null,
      refetch: vi.fn(),
    });

    render(
      <BrowserRouter>
        <ProfessionalQuotationDetailModal quotationId={101} onClose={onClose} />
      </BrowserRouter>,
    );

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByLabelText(/cargando detalle/i)).toBeInTheDocument();
  });

  it('renderiza la información completa de la cotización', () => {
    mockUseDetail.mockReturnValue({
      quotation: sampleQuotation,
      isLoading: false,
      error: null,
      errorCode: null,
      errorStatusCode: null,
      refetch: vi.fn(),
    });

    render(
      <BrowserRouter>
        <ProfessionalQuotationDetailModal quotationId={101} onClose={onClose} />
      </BrowserRouter>,
    );

    expect(screen.getByText('Detalle de Cotización #101')).toBeInTheDocument();
    expect(screen.getAllByText('Reparación de cocina')).toHaveLength(2);
    expect(screen.getByText('Juan Pérez')).toBeInTheDocument();
    expect(
      screen.getByText('Detalle de trabajo con materiales incluidos.'),
    ).toBeInTheDocument();
    expect(screen.getByText(/4\.2 km/)).toBeInTheDocument();
    expect(screen.getByText('Palermo, CABA')).toBeInTheDocument();
    expect(screen.queryByText(/Av\. Corrientes 1234/)).not.toBeInTheDocument();
  });

  it('muestra la dirección completa después de aceptar la cotización', () => {
    mockUseDetail.mockReturnValue({
      quotation: { ...sampleQuotation, status: 'ACCEPTED' },
      isLoading: false,
      error: null,
      errorCode: null,
      errorStatusCode: null,
      refetch: vi.fn(),
    });
    render(
      <BrowserRouter>
        <ProfessionalQuotationDetailModal quotationId={101} onClose={onClose} />
      </BrowserRouter>,
    );
    expect(screen.getByText('Dirección: Av. Corrientes 1234, CABA')).toBeInTheDocument();
  });

  it('invoca onClose al hacer clic en el botón de cerrar', () => {
    mockUseDetail.mockReturnValue({
      quotation: sampleQuotation,
      isLoading: false,
      error: null,
      errorCode: null,
      errorStatusCode: null,
      refetch: vi.fn(),
    });

    render(
      <BrowserRouter>
        <ProfessionalQuotationDetailModal quotationId={101} onClose={onClose} />
      </BrowserRouter>,
    );

    fireEvent.click(screen.getByLabelText('Cerrar detalle'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('ante un 404 de trabajo activo, "Ver estado del trabajo" lleva directo al panel de trabajos activos', () => {
    mockUseDetail.mockReturnValue({
      quotation: null,
      isLoading: false,
      error: 'No disponible',
      errorCode: 'NOT_FOUND',
      errorStatusCode: 404,
      refetch: vi.fn(),
    });
    window.history.pushState({}, '', '/mis-cotizaciones');

    render(
      <BrowserRouter>
        <ProfessionalQuotationDetailModal
          quotationId={101}
          serviceRequestId={45}
          onClose={onClose}
        />
      </BrowserRouter>,
    );

    expect(screen.getByText('Este servicio ya está activo')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Reintentar' }),
    ).not.toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: 'Ver estado del trabajo' }),
    );

    // Un solo clic: cierra el detalle y navega, sin un segundo diálogo de confirmación.
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(window.location.pathname).toBe('/dashboard');
    expect(window.location.hash).toBe('#trabajos-activos');
    expect(screen.queryByRole('dialog', { name: /ya está activo/i })).not.toBeInTheDocument();
  });

  it('mantiene el error genérico con reintento cuando no es un trabajo activo', () => {
    const refetch = vi.fn();
    mockUseDetail.mockReturnValue({
      quotation: null,
      isLoading: false,
      error: 'Falla interna',
      errorCode: 'SERVER_ERROR',
      errorStatusCode: 500,
      refetch,
    });

    render(
      <BrowserRouter>
        <ProfessionalQuotationDetailModal
          quotationId={101}
          serviceRequestId={45}
          onClose={onClose}
        />
      </BrowserRouter>,
    );

    expect(screen.getByText('Falla interna')).toBeInTheDocument();
    expect(
      screen.queryByText('Este servicio ya está activo'),
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(refetch).toHaveBeenCalledTimes(1);
  });
});
