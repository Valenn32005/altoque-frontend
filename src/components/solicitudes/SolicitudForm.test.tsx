import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SolicitudForm } from './SolicitudForm';
import type { SolicitudFormValues } from './SolicitudForm';
import {
  geocodingService,
  type AddressCandidateDTO,
} from '../../services/geocodingService';

vi.mock('../../services/geocodingService', () => ({
  GEOCODING_DEBOUNCE_MS: 0,
  GEOCODING_MIN_QUERY_LENGTH: 5,
  geocodingService: {
    search: vi.fn(),
  },
}));

const mockedSearch = vi.mocked(geocodingService.search);

const MOCKED_CANDIDATE: AddressCandidateDTO = {
  address: 'AV SIEMPREVIVA 742, La Plata, Buenos Aires',
  street: 'AV SIEMPREVIVA',
  streetNumber: 742,
  locality: 'La Plata',
  province: 'Buenos Aires',
  latitude: -34.9211,
  longitude: -57.9529,
};

const CABA_CANDIDATE: AddressCandidateDTO = {
  address: 'AV PASEO COLON 100, Ciudad Autónoma de Buenos Aires',
  street: 'AV PASEO COLON',
  streetNumber: 100,
  locality: 'Ciudad Autónoma de Buenos Aires',
  province: 'Ciudad Autónoma de Buenos Aires',
  latitude: -34.6177,
  longitude: -58.3712,
};

beforeEach(() => {
  mockedSearch.mockResolvedValue([MOCKED_CANDIDATE]);
});

afterEach(() => {
  mockedSearch.mockReset();
});

function installGeolocation(
  getCurrentPosition: (
    success: PositionCallback,
    error?: PositionErrorCallback | null,
  ) => void,
): void {
  Object.defineProperty(navigator, 'geolocation', {
    configurable: true,
    value: { getCurrentPosition },
  });
}

function position(latitude: number, longitude: number): GeolocationPosition {
  return {
    coords: {
      latitude,
      longitude,
      accuracy: 10,
      altitude: null,
      altitudeAccuracy: null,
      heading: null,
      speed: null,
    },
    timestamp: Date.now(),
  } as GeolocationPosition;
}

function positionError(code: number): GeolocationPositionError {
  return {
    code,
    message: '',
    PERMISSION_DENIED: 1,
    POSITION_UNAVAILABLE: 2,
    TIMEOUT: 3,
  } as GeolocationPositionError;
}

const trades = [{ code: 'PLOMERIA', name: 'Plomería' }];

function renderForm(onSubmit: (values: SolicitudFormValues) => Promise<void>) {
  return render(
    <SolicitudForm
      isSubmitting={false}
      submitLabel="Publicar solicitud"
      submittingLabel="Publicando..."
      requireLocation
      mode="create"
      trades={trades}
      tradesStatus="success"
      onSubmit={onSubmit}
    />,
  );
}

/** Escribe en el autocompletado, dispara la búsqueda y elige el candidato. */
async function fillAddressViaAutocomplete(
  user: ReturnType<typeof userEvent.setup>,
  candidate: AddressCandidateDTO = MOCKED_CANDIDATE,
) {
  const addressInput = screen.getByLabelText(/^Ubicación del servicio/);
  await user.type(addressInput, 'Av Siempreviva 742');
  // La búsqueda solo se dispara con Enter o con el botón Buscar (US 4B).
  await user.keyboard('{Enter}');

  // Las sugerencias se buscan dentro del listbox: el resto del formulario
  // (<select> de oficios) también expone roles de opción.
  const listbox = await screen.findByTestId('solicitud-address-suggestions');
  const option = Array.from(listbox.querySelectorAll('[role="option"]'))[0];
  // mousedown directo: userEvent desmonta la lista antes del click y no
  // propaga la selección de forma confiable.
  fireEvent.mouseDown(option);

  expect(screen.getByLabelText(/^Ubicación del servicio/)).toHaveValue(
    candidate.address,
  );
}

/** Completa disponibilidad semanal estructurada: días + franja (US 4B V116). */
async function fillPreferredSchedule(user: ReturnType<typeof userEvent.setup>) {
  fireEvent.click(screen.getByTestId('solicitud-day-FRIDAY'));
  await user.click(screen.getByLabelText('Tarde (12 a 17)'));
}

async function fillRequiredFields(
  user: ReturnType<typeof userEvent.setup>,
  candidate: AddressCandidateDTO = MOCKED_CANDIDATE,
) {
  await user.type(screen.getByLabelText(/^Título/), 'Reparación canilla');
  await user.type(
    screen.getByLabelText(/Descripción del problema/),
    'Pérdida de agua continua en la bacha',
  );
  await fillAddressViaAutocomplete(user, candidate);
  await fillPreferredSchedule(user);
}

describe('SolicitudForm — ubicación estructurada y disponibilidad (US 4B)', () => {
  afterEach(() => {
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: undefined,
    });
  });

  it('envía la dirección geocodificada con origen GEOCODED aunque el GPS no esté disponible', async () => {
    installGeolocation((_success, error) => error?.(positionError(1)));
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);

    renderForm(onSubmit);

    await fillRequiredFields(user);
    await user.click(screen.getByRole('button', { name: 'Publicar solicitud' }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledTimes(1);
    });

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        serviceLocation: MOCKED_CANDIDATE.address,
        serviceAddressNormalized: MOCKED_CANDIDATE.address,
        locationSource: 'GEOCODED',
        serviceLatitude: MOCKED_CANDIDATE.latitude,
        serviceLongitude: MOCKED_CANDIDATE.longitude,
        availability: '',
        preferredDaysOfWeek: ['FRIDAY'],
        preferredHours: [],
        preferredTimeSlots: ['AFTERNOON'],
      }),
    );
  });

  it('no duplica la zona cuando localidad y provincia son iguales', async () => {
    installGeolocation((_success, error) => error?.(positionError(1)));
    mockedSearch.mockResolvedValueOnce([CABA_CANDIDATE]);
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);

    renderForm(onSubmit);

    await fillRequiredFields(user, CABA_CANDIDATE);
    await user.click(screen.getByRole('button', { name: 'Publicar solicitud' }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          servicePublicLocation: 'Ciudad Autónoma de Buenos Aires',
        }),
      );
    });
  });

  it('no permite publicar con una ubicación escrita a mano sin elegir una sugerencia', async () => {
    installGeolocation((success) => success(position(-34.6037, -58.3816)));
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);

    renderForm(onSubmit);

    await user.type(screen.getByLabelText(/^Título/), 'Reparación canilla');
    await user.type(
      screen.getByLabelText(/Descripción del problema/),
      'Pérdida de agua continua en la bacha',
    );
    await user.type(
      screen.getByLabelText(/^Ubicación del servicio/),
      'Palermo, CABA',
    );
    await fillPreferredSchedule(user);

    await user.click(screen.getByRole('button', { name: 'Publicar solicitud' }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(
      screen.getByText('Buscá y elegí una dirección de las sugerencias.'),
    ).toBeInTheDocument();
  });

  it('valida días y franja horaria por campo y no envía nada', async () => {
    installGeolocation((success) => success(position(-34.6037, -58.3816)));
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);

    renderForm(onSubmit);
    await user.click(screen.getByRole('button', { name: 'Publicar solicitud' }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(
      screen.getByText('El título es obligatorio.'),
    ).toBeInTheDocument();
    expect(screen.getByText('Elegí al menos un día de la semana.')).toBeInTheDocument();
    expect(screen.getByText('Elegí al menos una franja horaria.')).toBeInTheDocument();
  });

  it('envía las horas fraccionadas elegidas dentro de la franja', async () => {
    installGeolocation((success) => success(position(-34.6037, -58.3816)));
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);

    renderForm(onSubmit);

    await user.type(screen.getByLabelText(/^Título/), 'Reparación canilla');
    await user.type(
      screen.getByLabelText(/Descripción del problema/),
      'Pérdida de agua continua en la bacha',
    );
    await fillAddressViaAutocomplete(user);

    fireEvent.click(screen.getByTestId('solicitud-day-MONDAY'));
    await user.click(screen.getByTestId('solicitud-slot-MORNING'));

    // Aparecen solo las horas del rango de la franja elegida (8 a 11 inclusive).
    expect(screen.getByTestId('solicitud-hour-8')).toBeInTheDocument();
    expect(screen.getByTestId('solicitud-hour-11')).toBeInTheDocument();
    expect(screen.queryByTestId('solicitud-hour-12')).not.toBeInTheDocument();

    await user.click(screen.getByTestId('solicitud-hour-8'));
    await user.click(screen.getByTestId('solicitud-hour-11'));

    await user.click(screen.getByRole('button', { name: 'Publicar solicitud' }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          preferredDaysOfWeek: ['MONDAY'],
          preferredTimeSlots: ['MORNING'],
          preferredHours: [8, 11],
        }),
      );
    });
  });

  it('permite elegir varias franjas y muestra sus horas', async () => {
    installGeolocation((success) => success(position(-34.6037, -58.3816)));
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);

    renderForm(onSubmit);

    await user.type(screen.getByLabelText(/^Título/), 'Reparación canilla');
    await user.type(
      screen.getByLabelText(/Descripción del problema/),
      'Pérdida de agua continua en la bacha',
    );
    await fillAddressViaAutocomplete(user);

    fireEvent.click(screen.getByTestId('solicitud-day-MONDAY'));
    await user.click(screen.getByTestId('solicitud-slot-MORNING'));
    await user.click(screen.getByTestId('solicitud-hour-8'));

    expect(screen.getByTestId('solicitud-hour-8')).toBeChecked();
    await user.click(screen.getByTestId('solicitud-slot-EVENING'));

    // Ambos rangos quedan disponibles y ambas franjas viajan a la API.
    expect(screen.getByTestId('solicitud-hour-8')).toBeInTheDocument();
    expect(screen.getByTestId('solicitud-hour-17')).toBeInTheDocument();
    expect(screen.getByTestId('solicitud-hour-17')).not.toBeChecked();

    await user.click(screen.getByRole('button', { name: 'Publicar solicitud' }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          preferredTimeSlots: ['MORNING', 'EVENING'],
          preferredHours: [],
        }),
      );
    });
  });

  it('muestra las horas específicas en orden natural aunque se elija noche antes que mañana', async () => {
    installGeolocation((success) => success(position(-34.6037, -58.3816)));
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);

    renderForm(onSubmit);

    await user.type(screen.getByLabelText(/^Título/), 'Reparación canilla');
    await user.type(
      screen.getByLabelText(/Descripción del problema/),
      'Pérdida de agua continua en la bacha',
    );
    await fillAddressViaAutocomplete(user);

    await user.click(screen.getByTestId('solicitud-slot-EVENING'));
    await user.click(screen.getByTestId('solicitud-slot-MORNING'));

    const hourInputs = Array.from(
      document.querySelectorAll<HTMLInputElement>(
        'input[name="solicitud-preferred-hours"]',
      ),
    );

    expect(hourInputs.map((input) => input.value)).toEqual([
      '8',
      '9',
      '10',
      '11',
      '17',
      '18',
      '19',
      '20',
    ]);
  });

  it('no consulta Georef mientras se escribe: la búsqueda se dispara con Enter o Buscar', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    renderForm(onSubmit);

    await userEvent
      .setup()
      .type(screen.getByLabelText(/^Ubicación del servicio/), 'Av Siempreviva 742');
    expect(mockedSearch).not.toHaveBeenCalled();

    fireEvent.click(screen.getByTestId('solicitud-address-search-button'));
    await screen.findByTestId('solicitud-address-suggestions');
    expect(mockedSearch).toHaveBeenCalledTimes(1);
    expect(mockedSearch).toHaveBeenCalledWith(
      'Av Siempreviva 742',
      'CIUDAD AUTONOMA DE BUENOS AIRES', // CABA por defecto del selector
    );
  });

  it('busca contra la provincia elegida cuando se cambia el selector', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    renderForm(onSubmit);

    const user = userEvent.setup();
    await user.selectOptions(
      screen.getByTestId('solicitud-province'),
      'SANTA FE',
    );
    await user.type(screen.getByLabelText(/^Ubicación del servicio/), 'Bulevar 1234');
    await user.click(screen.getByTestId('solicitud-address-search-button'));

    await screen.findByTestId('solicitud-address-suggestions');
    expect(mockedSearch).toHaveBeenCalledWith('Bulevar 1234', 'SANTA FE');
  });

  it('muestra el estado de sin resultados cuando Georef no arroja candidatos', async () => {
    mockedSearch.mockReset();
    mockedSearch.mockResolvedValue([]);
    const user = userEvent.setup();

    renderForm(vi.fn().mockResolvedValue(undefined));

    await user.type(screen.getByLabelText(/^Ubicación del servicio/), 'Calle inexistente 99');
    await user.click(screen.getByTestId('solicitud-address-search-button'));
    expect(
      await screen.findByText(
        'Sin resultados para esa dirección. Probá con calle y altura.',
      ),
    ).toBeInTheDocument();
  });
});

describe('SolicitudForm — identidad de cliente (verde)', () => {
  function renderForm() {
    return render(
      <SolicitudForm
        isSubmitting={false}
        submitLabel="Publicar solicitud"
        submittingLabel="Publicando..."
        requireLocation
        mode="create"
        trades={[]}
        tradesStatus="success"
        tradesError={null}
        onReloadTrades={vi.fn()}
        onSubmit={vi.fn()}
      />,
    );
  }

  it('el botón "Buscar" de la ubicación es verde', () => {
    renderForm();

    const search = screen.getByTestId('solicitud-address-search-button');
    expect(search.className).toContain('bg-brand-green');
    expect(search.className).not.toMatch(/blue/);
  });

  it('el botón para subir archivos es verde', () => {
    renderForm();

    const fileInput = document.getElementById('solicitud-photos') as HTMLInputElement;
    expect(fileInput.className).toContain('file:bg-brand-green-tint');
    expect(fileInput.className).toContain('file:text-brand-green');
    expect(fileInput.className).not.toMatch(/blue/);
  });

  it('el formulario completo no usa el azul de marca', () => {
    const { container } = renderForm();

    expect(container.innerHTML).not.toMatch(/brand-blue/);
  });
});

describe('SolicitudForm — carga de fotos', () => {
  afterEach(() => {
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: undefined,
    });
  });

  function makePhoto(name: string) {
    return new File([name], name, { type: 'image/png' });
  }

  function pastePhotos(...files: File[]) {
    fireEvent.paste(document, {
      clipboardData: {
        files,
        items: files.map((file) => ({
          kind: 'file',
          type: file.type,
          getAsFile: () => file,
        })),
      },
    });
  }

  function dropPhotos(...files: File[]) {
    fireEvent.drop(screen.getByTestId('solicitud-photos-dropzone'), {
      dataTransfer: { files },
    });
  }

  it('acumula las fotos elegidas en selecciones sucesivas', async () => {
    installGeolocation((success) => success(position(-34.6037, -58.3816)));
    const user = userEvent.setup();
    renderForm(vi.fn().mockResolvedValue(undefined));

    const input = screen.getByLabelText('Fotos');

    await user.upload(input, makePhoto('foto-1.png'));
    expect(screen.getByText('1/5 seleccionadas')).toBeInTheDocument();

    await user.upload(input, makePhoto('foto-2.png'));

    expect(screen.getByText('2/5 seleccionadas')).toBeInTheDocument();
    expect(
      screen.getByAltText('Previsualización de foto-1.png'),
    ).toBeInTheDocument();
    expect(
      screen.getByAltText('Previsualización de foto-2.png'),
    ).toBeInTheDocument();
  });

  it('mantiene las demás fotos al quitar una y permite volver a agregarla', async () => {
    installGeolocation((success) => success(position(-34.6037, -58.3816)));
    const user = userEvent.setup();
    renderForm(vi.fn().mockResolvedValue(undefined));

    const input = screen.getByLabelText('Fotos');
    await user.upload(input, makePhoto('foto-1.png'));
    await user.upload(input, makePhoto('foto-2.png'));

    await user.click(screen.getByRole('button', { name: 'Quitar foto-1.png' }));

    expect(screen.getByText('1/5 seleccionadas')).toBeInTheDocument();
    expect(
      screen.queryByAltText('Previsualización de foto-1.png'),
    ).not.toBeInTheDocument();
    expect(
      screen.getByAltText('Previsualización de foto-2.png'),
    ).toBeInTheDocument();

    await user.upload(input, makePhoto('foto-1.png'));

    expect(screen.getByText('2/5 seleccionadas')).toBeInTheDocument();
    expect(
      screen.getByAltText('Previsualización de foto-1.png'),
    ).toBeInTheDocument();
  });

  it('rechaza una sexta foto sin descartar las cinco ya seleccionadas', async () => {
    installGeolocation((success) => success(position(-34.6037, -58.3816)));
    const user = userEvent.setup();
    renderForm(vi.fn().mockResolvedValue(undefined));

    const input = screen.getByLabelText('Fotos');
    for (let index = 1; index <= 5; index += 1) {
      await user.upload(input, makePhoto(`foto-${index}.png`));
    }

    expect(screen.getByText('5/5 seleccionadas')).toBeInTheDocument();

    await user.upload(input, makePhoto('foto-6.png'));

    expect(
      screen.getByText('Podés adjuntar hasta 5 fotos por solicitud.'),
    ).toBeInTheDocument();
    expect(screen.getByText('5/5 seleccionadas')).toBeInTheDocument();
    expect(
      screen.queryByAltText('Previsualización de foto-6.png'),
    ).not.toBeInTheDocument();
  });

  it('suma una foto pegada con Ctrl+V a las ya seleccionadas', async () => {
    installGeolocation((success) => success(position(-34.6037, -58.3816)));
    const user = userEvent.setup();
    renderForm(vi.fn().mockResolvedValue(undefined));

    await user.upload(screen.getByLabelText('Fotos'), makePhoto('foto-1.png'));
    pastePhotos(makePhoto('pegada.png'));

    expect(screen.getByText('2/5 seleccionadas')).toBeInTheDocument();
    expect(
      screen.getByAltText('Previsualización de foto-1.png'),
    ).toBeInTheDocument();
    expect(
      screen.getByAltText('Previsualización de pegada.png'),
    ).toBeInTheDocument();
  });

  it('completa el nombre de una imagen pegada sin extensión', () => {
    installGeolocation((success) => success(position(-34.6037, -58.3816)));
    renderForm(vi.fn().mockResolvedValue(undefined));

    pastePhotos(new File(['imagen'], 'image', { type: 'image/png' }));

    expect(
      screen.getByAltText('Previsualización de image.png'),
    ).toBeInTheDocument();
  });

  it('rechaza una foto pegada con formato inválido y conserva las anteriores', async () => {
    installGeolocation((success) => success(position(-34.6037, -58.3816)));
    const user = userEvent.setup();
    renderForm(vi.fn().mockResolvedValue(undefined));

    await user.upload(screen.getByLabelText('Fotos'), makePhoto('foto-1.png'));
    pastePhotos(new File(['gif'], 'captura.gif', { type: 'image/gif' }));

    expect(
      screen.getByText('Formato no válido. Solo se admiten JPG, JPEG o PNG.'),
    ).toBeInTheDocument();
    expect(screen.getByText('1/5 seleccionadas')).toBeInTheDocument();
    expect(
      screen.getByAltText('Previsualización de foto-1.png'),
    ).toBeInTheDocument();
    expect(
      screen.queryByAltText('Previsualización de captura.gif'),
    ).not.toBeInTheDocument();
  });

  it('suma una foto arrastrada a la zona de carga', () => {
    installGeolocation((success) => success(position(-34.6037, -58.3816)));
    renderForm(vi.fn().mockResolvedValue(undefined));

    dropPhotos(makePhoto('arrastrada.png'));

    expect(screen.getByText('1/5 seleccionadas')).toBeInTheDocument();
    expect(
      screen.getByAltText('Previsualización de arrastrada.png'),
    ).toBeInTheDocument();
  });

  it('rechaza una foto arrastrada con formato inválido', () => {
    installGeolocation((success) => success(position(-34.6037, -58.3816)));
    renderForm(vi.fn().mockResolvedValue(undefined));

    dropPhotos(new File(['pdf'], 'comprobante.pdf', { type: 'application/pdf' }));

    expect(
      screen.getByText('Formato no válido. Solo se admiten JPG, JPEG o PNG.'),
    ).toBeInTheDocument();
    expect(screen.queryByText('1/5 seleccionadas')).not.toBeInTheDocument();
  });
});

describe('SolicitudForm — variante urgente (US 37)', () => {
  function renderUrgentForm(onSubmit: (values: SolicitudFormValues) => Promise<void>) {
    return render(
      <SolicitudForm
        isSubmitting={false}
        submitLabel="Publicar solicitud urgente"
        submittingLabel="Publicando..."
        requireLocation
        mode="create"
        urgent
        trades={trades}
        tradesStatus="success"
        onSubmit={onSubmit}
      />,
    );
  }

  afterEach(() => {
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: undefined,
    });
  });

  it('oculta días, franjas y horas y muestra "Lo antes posible"', () => {
    installGeolocation((success) => success(position(-34.6037, -58.3816)));
    renderUrgentForm(vi.fn().mockResolvedValue(undefined));

    expect(screen.getByTestId('urgent-availability')).toHaveTextContent('Lo antes posible');
    expect(screen.queryByTestId('solicitud-preferred-days')).not.toBeInTheDocument();
    expect(screen.queryByText('Días de la semana')).not.toBeInTheDocument();
    expect(screen.queryByText('Franja horaria')).not.toBeInTheDocument();
    expect(screen.queryByText(/Horas específicas/)).not.toBeInTheDocument();
  });

  it('omite la validación de días y franjas pero conserva la de título, descripción y ubicación', async () => {
    installGeolocation((success) => success(position(-34.6037, -58.3816)));
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    renderUrgentForm(onSubmit);

    await user.click(screen.getByRole('button', { name: 'Publicar solicitud urgente' }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText('El título es obligatorio.')).toBeInTheDocument();
    expect(screen.getByText('Buscá y elegí una dirección de las sugerencias.')).toBeInTheDocument();
    expect(screen.queryByText('Elegí al menos un día de la semana.')).not.toBeInTheDocument();
    expect(screen.queryByText('Elegí al menos una franja horaria.')).not.toBeInTheDocument();
  });

  it('envía disponibilidad inmediata sin días ni franjas', async () => {
    installGeolocation((success) => success(position(-34.6037, -58.3816)));
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    renderUrgentForm(onSubmit);

    await user.type(screen.getByLabelText(/^Título/), 'Pérdida de agua');
    await user.type(
      screen.getByLabelText(/Descripción del problema/),
      'El caño bajo la mesada pierde',
    );
    await fillAddressViaAutocomplete(user);
    await user.click(screen.getByRole('button', { name: 'Publicar solicitud urgente' }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(onSubmit.mock.calls[0][0]).toMatchObject({
      availability: 'Lo antes posible',
      preferredDaysOfWeek: [],
      preferredTimeSlots: [],
      preferredHours: [],
    });
  });

  it('muestra siempre el aviso de tarifas diferenciadas y pago previo de la visita técnica', () => {
    installGeolocation((success) => success(position(-34.6037, -58.3816)));
    renderUrgentForm(vi.fn().mockResolvedValue(undefined));

    const notice = screen.getByTestId('urgent-costs-notice');
    expect(notice).toHaveTextContent(/tarifas diferenciadas/i);
    expect(notice).toHaveTextContent(/visita técnica se paga por adelantado/i);
  });

  it('no muestra el aviso de costos ni la disponibilidad fija en el formulario convencional', () => {
    installGeolocation((success) => success(position(-34.6037, -58.3816)));
    renderForm(vi.fn().mockResolvedValue(undefined));

    expect(screen.queryByTestId('urgent-costs-notice')).not.toBeInTheDocument();
    expect(screen.queryByTestId('urgent-availability')).not.toBeInTheDocument();
    expect(screen.getByTestId('solicitud-preferred-days')).toBeInTheDocument();
  });
});
