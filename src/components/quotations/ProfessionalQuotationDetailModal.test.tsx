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
      refetch: vi.fn(),
    });

    const { container } = render(
      <ProfessionalQuotationDetailModal quotationId={null} onClose={onClose} />,
    );

    expect(container.firstChild).toBeNull();
  });

  it('muestra el spinner de carga mientras obtiene el detalle', () => {
    mockUseDetail.mockReturnValue({
      quotation: null,
      isLoading: true,
      error: null,
      refetch: vi.fn(),
    });

    render(
      <ProfessionalQuotationDetailModal quotationId={101} onClose={onClose} />,
    );

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByLabelText(/cargando detalle/i)).toBeInTheDocument();
  });

  it('renderiza la información completa de la cotización', () => {
    mockUseDetail.mockReturnValue({
      quotation: sampleQuotation,
      isLoading: false,
      error: null,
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
});
