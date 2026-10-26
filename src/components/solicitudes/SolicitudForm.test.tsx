import { render, screen, waitFor } from '@testing-library/react';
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
