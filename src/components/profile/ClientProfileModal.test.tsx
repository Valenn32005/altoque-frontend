import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ClientProfileModal } from './ClientProfileModal';
import { useClientProfile } from '../../hooks/useClientProfile';
import type { ClientProfile } from '../../types/clientProfile';

vi.mock('../../hooks/useClientProfile', () => ({
  useClientProfile: vi.fn(),
}));

vi.mock('../reports/ReportUserButton', () => ({
  ReportUserButton: vi.fn(({ targetFullName }) => (
    <button type="button">Reportar {targetFullName}</button>
  )),
}));

const mockUseClientProfile = vi.mocked(useClientProfile);

const mockProfile: ClientProfile = {
  clientId: 101,
  fullName: 'Valentina Rossi',
  avatarUrl: 'https://example.com/avatar.jpg',
  phone: '+54 11 5555-1234',
  approximateZone: 'Palermo, CABA',
  memberSince: '2026-01-15T10:00:00Z',
  averageRating: 4.8,
  totalReviewsCount: 3,
  totalRequestsCount: 5,
  completedHiringsCount: 4,
  reviews: [],
};

describe('ClientProfileModal', () => {
  const onClose = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('no renderiza nada cuando isOpen es false', () => {
    mockUseClientProfile.mockReturnValue({
      isLoading: false,
      data: mockProfile,
      errorType: null,
      errorMessage: null,
      statusCode: 200,
      retry: vi.fn(),
    });

    render(
      <MemoryRouter>
        <ClientProfileModal clientId={101} isOpen={false} onClose={onClose} />
      </MemoryRouter>,
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('muestra estado de carga cuando isLoading es true', () => {
    mockUseClientProfile.mockReturnValue({
      isLoading: true,
      data: null,
      errorType: null,
      errorMessage: null,
      statusCode: null,
      retry: vi.fn(),
    });

    render(
      <MemoryRouter>
        <ClientProfileModal clientId={101} isOpen={true} onClose={onClose} />
      </MemoryRouter>,
    );

    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeInTheDocument();
    expect(screen.getByRole('status', { name: 'Cargando perfil del cliente...' })).toBeInTheDocument();
  });

  it('renderiza la información del perfil del solicitante cuando carga exitosamente', () => {
    mockUseClientProfile.mockReturnValue({
      isLoading: false,
      data: mockProfile,
      errorType: null,
      errorMessage: null,
      statusCode: 200,
      retry: vi.fn(),
    });

    render(
      <MemoryRouter>
        <ClientProfileModal clientId={101} isOpen={true} onClose={onClose} />
      </MemoryRouter>,
    );

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('Perfil de Valentina Rossi')).toBeInTheDocument();
    expect(screen.getByText('Palermo, CABA')).toBeInTheDocument();
    expect(screen.getByText('Información para Profesionales')).toBeInTheDocument();
  });

  it('muestra el estado de error cuando la carga falla', () => {
    const mockRetry = vi.fn();
    mockUseClientProfile.mockReturnValue({
      isLoading: false,
      data: null,
      errorType: 'NOT_FOUND',
      errorMessage: 'El cliente no existe o no se encuentra disponible.',
      statusCode: 404,
      retry: mockRetry,
    });

    render(
      <MemoryRouter>
        <ClientProfileModal clientId={999} isOpen={true} onClose={onClose} />
      </MemoryRouter>,
    );

    expect(screen.getByText('El cliente no existe o no se encuentra disponible.')).toBeInTheDocument();
  });

  it('llama a onClose al presionar el botón de cerrar', () => {
    mockUseClientProfile.mockReturnValue({
      isLoading: false,
      data: mockProfile,
      errorType: null,
      errorMessage: null,
      statusCode: 200,
      retry: vi.fn(),
    });

    render(
      <MemoryRouter>
        <ClientProfileModal clientId={101} isOpen={true} onClose={onClose} />
      </MemoryRouter>,
    );

    const closeButton = screen.getByRole('button', { name: /Cerrar perfil/i });
    fireEvent.click(closeButton);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('llama a onClose al hacer clic en el backdrop', () => {
    mockUseClientProfile.mockReturnValue({
      isLoading: false,
      data: mockProfile,
      errorType: null,
      errorMessage: null,
      statusCode: 200,
      retry: vi.fn(),
    });

    render(
      <MemoryRouter>
        <ClientProfileModal clientId={101} isOpen={true} onClose={onClose} />
      </MemoryRouter>,
    );

    const backdrop = screen.getByTestId('client-profile-modal-backdrop');
    fireEvent.click(backdrop);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('llama a onClose al presionar Escape', () => {
    mockUseClientProfile.mockReturnValue({
      isLoading: false,
      data: mockProfile,
      errorType: null,
      errorMessage: null,
      statusCode: 200,
      retry: vi.fn(),
    });

    render(
      <MemoryRouter>
        <ClientProfileModal clientId={101} isOpen={true} onClose={onClose} />
      </MemoryRouter>,
    );

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
