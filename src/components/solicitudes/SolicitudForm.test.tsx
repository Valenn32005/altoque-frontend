import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SolicitudForm } from './SolicitudForm';
import type { SolicitudFormValues } from './SolicitudForm';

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
      trades={trades}
      tradesStatus="success"
      onSubmit={onSubmit}
    />,
  );
}

async function fillRequiredFields(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText(/^Título/), 'Reparación canilla');
  await user.type(
    screen.getByLabelText(/Descripción del problema/),
    'Pérdida de agua continua en la bacha',
  );
  await user.type(screen.getByLabelText(/^Ubicación del servicio/), 'Palermo, CABA');
  await user.type(screen.getByLabelText(/^Disponibilidad horaria/), 'Lunes a viernes 9 a 18');
}

describe('SolicitudForm — geolocalización (US 19B)', () => {
  afterEach(() => {
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: undefined,
    });
  });

  it('envía las coordenadas capturadas al publicar una solicitud', async () => {
    installGeolocation((success) => success(position(-34.6037, -58.3816)));
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);

    renderForm(onSubmit);

    expect(
      await screen.findByText('Ubicación detectada automáticamente'),
    ).toBeInTheDocument();

    await fillRequiredFields(user);
    await user.click(screen.getByRole('button', { name: 'Publicar solicitud' }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledTimes(1);
    });

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        serviceLatitude: -34.6037,
        serviceLongitude: -58.3816,
      }),
    );
  });

  it('bloquea la publicación y muestra un error cuando se deniega el permiso', async () => {
    installGeolocation((_success, error) => error?.(positionError(1)));
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);

    renderForm(onSubmit);

    expect(
      (await screen.findAllByText(/Se requiere acceso a tu ubicación/)).length,
    ).toBeGreaterThan(0);
    expect(
      screen.getByRole('button', { name: /Reintentar detección de ubicación/i }),
    ).toBeInTheDocument();

    await fillRequiredFields(user);
    await user.click(screen.getByRole('button', { name: 'Publicar solicitud' }));

    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('permite reintentar la detección y luego publicar con coordenadas', async () => {
    let attempt = 0;
    installGeolocation((success, error) => {
      attempt += 1;
      if (attempt === 1) {
        error?.(positionError(1));
        return;
      }
      success(position(-31.4201, -64.1888));
    });
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);

    renderForm(onSubmit);

    const retry = await screen.findByRole('button', {
      name: /Reintentar detección de ubicación/i,
    });
    await user.click(retry);

    expect(
      await screen.findByText('Ubicación detectada automáticamente'),
    ).toBeInTheDocument();

    await fillRequiredFields(user);
    await user.click(screen.getByRole('button', { name: 'Publicar solicitud' }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          serviceLatitude: -31.4201,
          serviceLongitude: -64.1888,
        }),
      );
    });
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
