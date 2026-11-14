import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NewUrgentSolicitudPage } from './NewUrgentSolicitudPage';
import { solicitudService } from '../services/solicitudService';
import { ServiceRequestApiError } from '../types/solicitud';
import { AuthProvider } from '../context/AuthContext';
import { SESSION_STORAGE_KEY } from '../services/apiClient';
import { geocodingService, type AddressCandidateDTO } from '../services/geocodingService';

vi.mock('../services/solicitudService', () => ({
  solicitudService: {
    create: vi.fn(),
  },
}));

vi.mock('../hooks/useTradesCatalog', () => ({
  useTradesCatalog: () => ({
    status: 'success',
    trades: [{ code: 'plomeria', name: 'Plomería' }],
    error: null,
    reload: vi.fn(),
  }),
}));

vi.mock('../services/geocodingService', () => ({
  GEOCODING_DEBOUNCE_MS: 0,
  GEOCODING_MIN_QUERY_LENGTH: 5,
  geocodingService: {
    search: vi.fn(),
  },
}));

const mockedCreate = vi.mocked(solicitudService.create);
const mockedAddressSearch = vi.mocked(geocodingService.search);

const MOCKED_CANDIDATE: AddressCandidateDTO = {
  address: 'AV SIEMPREVIVA 742, La Plata, Buenos Aires',
  street: 'AV SIEMPREVIVA',
  streetNumber: 742,
  locality: 'La Plata',
  province: 'Buenos Aires',
  latitude: -34.9211,
  longitude: -57.9529,
};

const createdRequest = {
  id: 5001,
  title: 'Pérdida de agua',
  description: 'El caño bajo la mesada pierde',
  tradeCode: null,
  tradeName: null,
  serviceLocation: MOCKED_CANDIDATE.address,
  availability: 'Lo antes posible',
  status: 'OPEN' as const,
  isUrgent: true,
  photos: [],
  createdAt: '2026-11-13T18:05:00Z',
  cancelReason: null,
  cancelledAt: null,
  notifiedProfessionalsCount: 3,
};

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/solicitudes/urgente']}>
      <AuthProvider>
        <NewUrgentSolicitudPage />
      </AuthProvider>
    </MemoryRouter>,
  );
}

async function fillRequiredFields(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText(/^Título/), 'Pérdida de agua');
  await user.type(
    screen.getByLabelText(/Descripción del problema/),
    'El caño bajo la mesada pierde',
  );
  await user.type(screen.getByLabelText(/^Ubicación del servicio/), 'Av Siempreviva 742');
  await user.keyboard('{Enter}');
  const listbox = await screen.findByTestId('solicitud-address-suggestions');
  fireEvent.mouseDown(Array.from(listbox.querySelectorAll('[role="option"]'))[0]);
}

async function submitAndOpenDialog(user: ReturnType<typeof userEvent.setup>) {
  await fillRequiredFields(user);
  await user.click(screen.getByRole('button', { name: 'Publicar solicitud urgente' }));
  return screen.findByRole('dialog', { name: 'Confirmá tu solicitud urgente' });
}

describe('NewUrgentSolicitudPage (US 37)', () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify({
        id: 101,
        fullName: 'Carlos Gómez',
        email: 'carlos@altoque.com',
        role: 'CLIENT',
        token: 'jwt-token-123',
        authenticatedAt: Date.now(),
      }),
    );
    mockedCreate.mockReset();
    mockedAddressSearch.mockReset();
    mockedAddressSearch.mockResolvedValue([MOCKED_CANDIDATE]);

    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: {
        getCurrentPosition: vi.fn((success: PositionCallback) => {
          success({
            coords: {
              latitude: -34.6037,
              longitude: -58.3816,
              accuracy: 12,
              altitude: null,
              altitudeAccuracy: null,
              heading: null,
              speed: null,
            },
            timestamp: Date.now(),
          } as GeolocationPosition);
        }),
      },
    });
  });

  it('renderiza el formulario urgente con disponibilidad fija y aviso de costos', () => {
    renderPage();

    expect(screen.getByRole('heading', { name: 'Solicitud urgente' })).toBeInTheDocument();
    expect(screen.getByTestId('urgent-availability')).toHaveTextContent('Lo antes posible');
    expect(screen.getByTestId('urgent-costs-notice')).toBeInTheDocument();
    expect(screen.queryByTestId('solicitud-preferred-days')).not.toBeInTheDocument();
  });

  it('abre el diálogo al enviar y no llama a create hasta confirmar', async () => {
    const user = userEvent.setup();
    renderPage();

    await submitAndOpenDialog(user);

    expect(mockedCreate).not.toHaveBeenCalled();
  });

  it('cancelar el diálogo no publica y conserva los datos', async () => {
    const user = userEvent.setup();
    renderPage();

    await submitAndOpenDialog(user);
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(mockedCreate).not.toHaveBeenCalled();
    expect(screen.getByLabelText(/^Título/)).toHaveValue('Pérdida de agua');
    expect(screen.getByLabelText(/Descripción del problema/)).toHaveValue(
      'El caño bajo la mesada pierde',
    );
  });

  it('confirmar publica una sola vez con isUrgent y disponibilidad inmediata', async () => {
    const user = userEvent.setup();
    mockedCreate.mockResolvedValueOnce(createdRequest);
    renderPage();

    await submitAndOpenDialog(user);
    await user.click(screen.getByRole('button', { name: 'Confirmar y publicar' }));

    await waitFor(() => expect(mockedCreate).toHaveBeenCalledTimes(1));
    const input = mockedCreate.mock.calls[0][0];
    expect(input.isUrgent).toBe(true);
    expect(input.availability).toBe('Lo antes posible');
    expect(input.preferredDaysOfWeek).toEqual([]);
    expect(input.preferredTimeSlots).toBeUndefined();
    expect(input.preferredHours).toBeUndefined();

    expect(await screen.findByText('Solicitud urgente publicada')).toBeInTheDocument();
    expect(screen.getByTestId('solicitud-urgent-badge')).toHaveTextContent('Urgente');
    expect(screen.getByTestId('urgent-success-panel')).toHaveTextContent('Lo antes posible');
    expect(screen.getByTestId('see-my-requests')).toBeInTheDocument();
    expect(screen.getByTestId('back-to-dashboard')).toBeInTheDocument();
  });

  it('informa la cantidad de profesionales alertados cuando el conteo es mayor que 0', async () => {
    const user = userEvent.setup();
    mockedCreate.mockResolvedValueOnce(createdRequest);
    renderPage();

    await submitAndOpenDialog(user);
    await user.click(screen.getByRole('button', { name: 'Confirmar y publicar' }));

    expect(await screen.findByTestId('urgent-notified-message')).toHaveTextContent(
      'Alertamos a 3 profesionales elegibles de tu zona.',
    );
  });

  it('informa que no hubo profesionales disponibles cuando el conteo es 0', async () => {
    const user = userEvent.setup();
    mockedCreate.mockResolvedValueOnce({ ...createdRequest, notifiedProfessionalsCount: 0 });
    renderPage();

    await submitAndOpenDialog(user);
    await user.click(screen.getByRole('button', { name: 'Confirmar y publicar' }));

    const message = await screen.findByTestId('urgent-notified-message');
    expect(message).toHaveTextContent(/No había profesionales disponibles/);
    expect(message).toHaveTextContent(/ya está publicada/);
  });

  it('ante un fallo conserva los datos, muestra el error y permite reintentar una sola vez más', async () => {
    const user = userEvent.setup();
    mockedCreate
      .mockRejectedValueOnce(new ServiceRequestApiError('Error del servidor.', 'SERVER_ERROR', 500))
      .mockResolvedValueOnce(createdRequest);
    renderPage();

    await submitAndOpenDialog(user);
    await user.click(screen.getByRole('button', { name: 'Confirmar y publicar' }));

    const alert = await screen.findByTestId('urgent-error');
    expect(alert).toHaveTextContent('Error del servidor.');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByLabelText(/^Título/)).toHaveValue('Pérdida de agua');
    expect(screen.getByLabelText(/Descripción del problema/)).toHaveValue(
      'El caño bajo la mesada pierde',
    );
    expect(mockedCreate).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: 'Reintentar' }));

    expect(await screen.findByText('Solicitud urgente publicada')).toBeInTheDocument();
    expect(mockedCreate).toHaveBeenCalledTimes(2);
    expect(mockedCreate.mock.calls[1][0]).toEqual(mockedCreate.mock.calls[0][0]);
  });

  it('el frontend no emite notificaciones propias: solo llama a create', async () => {
    const user = userEvent.setup();
    mockedCreate.mockResolvedValueOnce(createdRequest);
    renderPage();

    await submitAndOpenDialog(user);
    await user.click(screen.getByRole('button', { name: 'Confirmar y publicar' }));
    await screen.findByText('Solicitud urgente publicada');

    expect(Object.keys(solicitudService)).toEqual(['create']);
    expect(mockedCreate).toHaveBeenCalledTimes(1);
  });
});
