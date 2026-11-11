import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NewSolicitudPage } from './NewSolicitudPage';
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
    trades: [
      { code: 'plomeria', name: 'Plomería' },
      { code: 'electricidad', name: 'Electricidad' },
    ],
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
  title: 'Reparación canilla',
  description: 'Pérdida de agua',
  tradeCode: 'plomeria',
  tradeName: 'Plomería',
  serviceLocation: 'Palermo, CABA',
  availability: 'Lunes a viernes 9 a 18',
  status: 'OPEN' as const,
  photos: [],
  createdAt: '2026-10-23T12:00:00Z',
  cancelReason: null,
  cancelledAt: null,
};

function renderPage(initialEntry = '/solicitudes/nueva') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <AuthProvider>
        <NewSolicitudPage />
      </AuthProvider>
    </MemoryRouter>,
  );
}

async function fillAddressViaAutocomplete(
  user: ReturnType<typeof userEvent.setup>,
) {
  const addressInput = screen.getByLabelText(/^Ubicación del servicio/);
  // La búsqueda solo se dispara con Enter o con el botón Buscar (US 4B).
  await user.type(addressInput, 'Av Siempreviva 742');
  await user.keyboard('{Enter}');

  const listbox = await screen.findByTestId('solicitud-address-suggestions');
  const option = Array.from(listbox.querySelectorAll('[role="option"]'))[0];
  fireEvent.mouseDown(option);
}

async function fillPreferredSchedule(
  user: ReturnType<typeof userEvent.setup>,
) {
  checkDay('FRIDAY');
  await user.click(screen.getByText('Tarde (12 a 17)'));
}

function checkDay(testId: string) {
  fireEvent.click(screen.getByTestId(`solicitud-day-${testId}`));
}

async function fillRequiredFields(user: ReturnType<typeof userEvent.setup>) {
  await screen.findByText('Ubicación detectada automáticamente');
  await user.type(screen.getByLabelText(/^Título/), 'Reparación canilla');
  await user.type(
    screen.getByLabelText(/Descripción del problema/),
    'Pérdida de agua continua en la bacha',
  );
  await fillAddressViaAutocomplete(user);
  await fillPreferredSchedule(user);
}

describe('NewSolicitudPage (US 5)', () => {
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

  afterEach(() => {
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: undefined,
    });
  });

  it('muestra el formulario completo con oficios del catálogo', () => {
    renderPage();

    expect(screen.getByRole('heading', { name: 'Nueva solicitud' })).toBeInTheDocument();
    expect(screen.getByLabelText(/^Título/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Descripción del problema/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Tipo de servicio \/ oficio/)).toBeInTheDocument();
    expect(screen.getByLabelText(/^Fotos/)).toBeInTheDocument();
    expect(screen.getByLabelText(/^Ubicación del servicio/)).toBeInTheDocument();
    expect(screen.getByLabelText(/^Provincia/)).toBeInTheDocument();
    expect(screen.getByText('Días de la semana')).toBeInTheDocument();
    expect(screen.getByText('Franja horaria')).toBeInTheDocument();

    const tradeSelect = screen.getByLabelText(/Tipo de servicio \/ oficio/) as HTMLSelectElement;
    expect(tradeSelect.options).toHaveLength(3); // vacío + 2 oficios
    expect(tradeSelect.options[1]).toHaveTextContent('Plomería');

    const provinceSelect = screen.getByLabelText(/^Provincia/) as HTMLSelectElement;
    expect((provinceSelect.options).length).toBe(24); // 24 provincias (CABA primero)
    expect(provinceSelect).toHaveValue('CIUDAD AUTONOMA DE BUENOS AIRES'); // CABA por defecto
  });

  it('muestra el título y el botón de envío correctos para una oferta directa', () => {
    renderPage('/solicitudes/nueva?profesional=prof-42');

    expect(
      screen.getByRole('heading', { name: 'Enviar oferta de trabajo' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Enviar oferta de trabajo' }),
    ).toBeInTheDocument();
  });

  it('valida los campos obligatorios con errores por campo y no envía nada', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(screen.getByRole('button', { name: 'Publicar solicitud' }));

    expect(await screen.findByText('El título es obligatorio.')).toBeInTheDocument();
    expect(screen.getByText('La descripción del problema es obligatoria.')).toBeInTheDocument();
    expect(screen.getByText('Buscá y elegí una dirección de las sugerencias.')).toBeInTheDocument();
    expect(screen.getByText('Elegí al menos un día de la semana.')).toBeInTheDocument();
    expect(screen.getByText('Elegí al menos una franja horaria.')).toBeInTheDocument();

    expect(mockedCreate).not.toHaveBeenCalled();
  });

  it('no consulta Georef mientras se escribe: la búsqueda se dispara con Enter o Buscar', async () => {
    const user = userEvent.setup();
    renderPage();

    await screen.findByText('Ubicación detectada automáticamente');
    await user.type(screen.getByLabelText(/^Ubicación del servicio/), 'Av Siempreviva 742');
    expect(mockedAddressSearch).not.toHaveBeenCalled();

    await user.click(screen.getByTestId('solicitud-address-search-button'));
    expect(mockedAddressSearch).toHaveBeenCalledTimes(1);
    expect(mockedAddressSearch).toHaveBeenCalledWith(
      'Av Siempreviva 742',
      'CIUDAD AUTONOMA DE BUENOS AIRES', // provincia seleccionada (CABA por defecto)
    );
  });

  it('muestra el contador de 500 caracteres de la descripción', () => {
    renderPage();

    expect(screen.getByTestId('description-counter')).toHaveTextContent('0/500');
  });

  it('rechaza más de 5 fotos con el mensaje del modo', async () => {
    const user = userEvent.setup();
    renderPage();

    const files = Array.from({ length: 6 }, (_, index) =>
      new File(['data'], `foto-${index}.jpg`, { type: 'image/jpeg' }),
    );
    await user.upload(screen.getByLabelText(/^Fotos/), files);

    expect(
      await screen.findByText('Podés adjuntar hasta 5 fotos por solicitud.'),
    ).toBeInTheDocument();
  });

  it('rechaza un formato de archivo no permitido', async () => {
    const user = userEvent.setup();
    renderPage();

    // userEvent respeta el atributo accept; lo removemos para poder simular
    // también la defensa del backend frente a formatos no permitidos.
    const photosInput = screen.getByLabelText(/^Fotos/);
    photosInput.removeAttribute('accept');

    await user.upload(
      photosInput,
      new File(['data'], 'documento.pdf', { type: 'application/pdf' }),
    );

    expect(
      await screen.findByText('Formato no válido. Solo se admiten JPG, JPEG o PNG.'),
    ).toBeInTheDocument();
  });

  it('publica la solicitud válida y muestra la confirmación con estado Abierta', async () => {
    const user = userEvent.setup();
    mockedCreate.mockResolvedValueOnce(createdRequest);
    renderPage();

    await fillRequiredFields(user);

    const tradeSelect = screen.getByLabelText(/Tipo de servicio \/ oficio/) as HTMLSelectElement;
    await user.selectOptions(tradeSelect, 'plomeria');

    await user.upload(
      screen.getByLabelText(/^Fotos/),
      new File([new Uint8Array(10)], 'foto.jpg', { type: 'image/jpeg' }),
    );

    await user.click(screen.getByRole('button', { name: 'Publicar solicitud' }));

    await waitFor(() => {
      expect(mockedCreate).toHaveBeenCalledTimes(1);
    });

    const input = mockedCreate.mock.calls[0][0];
    expect(input.title).toBe('Reparación canilla');
    expect(input.tradeCode).toBe('plomeria');
    expect(input.serviceLocation).toBe('AV SIEMPREVIVA 742, La Plata, Buenos Aires');
    expect(input.serviceAddressNormalized).toBe('AV SIEMPREVIVA 742, La Plata, Buenos Aires');
    expect(input.locationSource).toBe('GEOCODED');
    expect(input.serviceLatitude).toBe(-34.9211);
    expect(input.serviceLongitude).toBe(-57.9529);
    expect(input.preferredDaysOfWeek).toEqual(['FRIDAY']);
    expect(input.preferredTimeSlots).toEqual(['AFTERNOON']);
    expect(input.preferredHours).toBeUndefined(); // franja completa, sin horas
    expect(input.availability).toBeUndefined();
    expect(input.photos).toHaveLength(1);

    expect(await screen.findByText('¡Solicitud publicada!')).toBeInTheDocument();
    expect(screen.getByText(/estado/i)).toHaveTextContent('Abierta');
  });

  it('publica sin oficio cuando no se selecciona uno', async () => {
    const user = userEvent.setup();
    mockedCreate.mockResolvedValueOnce({ ...createdRequest, tradeCode: null, tradeName: null });
    renderPage();

    await fillRequiredFields(user);
    await user.click(screen.getByRole('button', { name: 'Publicar solicitud' }));

    await waitFor(() => {
      expect(mockedCreate).toHaveBeenCalledWith(
        expect.objectContaining({ tradeCode: null, photos: [] }),
      );
    });
  });

  it('muestra el mensaje del backend cuando la publicación es rechazada', async () => {
    const user = userEvent.setup();
    mockedCreate.mockRejectedValueOnce(
      new ServiceRequestApiError('Esta sección es exclusiva para clientes.', 'FORBIDDEN', 403),
    );
    renderPage();

    await fillRequiredFields(user);
    await user.click(screen.getByRole('button', { name: 'Publicar solicitud' }));

    expect(
      await screen.findByText('Esta sección es exclusiva para clientes.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Publicar solicitud' })).toBeInTheDocument();
  });
});
