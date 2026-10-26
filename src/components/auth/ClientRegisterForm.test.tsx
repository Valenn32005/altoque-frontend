import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, vi } from 'vitest';
import type { ComponentProps } from 'react';
import { ClientRegisterForm } from './ClientRegisterForm';

function toBase64Url(value: string): string {
  const bytes = new TextEncoder().encode(value);
  const binary = Array.from(bytes)
    .map((byte) => String.fromCharCode(byte))
    .join('');
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

const GOOGLE_PAYLOAD = {
  name: 'Martín Gómez',
  email: 'martin@example.com',
  picture: 'https://lh3.googleusercontent.com/photo.jpg',
};

function googleToken(
  payload: { name: string; email: string; picture?: string } = GOOGLE_PAYLOAD,
): string {
  return `${toBase64Url('{"alg":"none"}')}.${toBase64Url(
    JSON.stringify(payload),
  )}.signature`;
}

interface GoogleHarness {
  initialize: ReturnType<typeof vi.fn>;
  renderButton: ReturnType<typeof vi.fn>;
  prompt: ReturnType<typeof vi.fn>;
  deliverCredential: (token: string) => void;
  notifyCancelled: () => void;
}

function installGoogle(): GoogleHarness {
  let credentialCallback: ((response: { credential: string }) => void) | undefined;
  let momentCallback:
    | ((notification: {
        isNotDisplayed: () => boolean;
        isSkippedMoment: () => boolean;
        isDismissedMoment: () => boolean;
      }) => void)
    | undefined;

  const initialize = vi.fn(
    (config: { callback: (response: { credential: string }) => void }) => {
      credentialCallback = config.callback;
    },
  );
  const prompt = vi.fn(
    (callback: (notification: {
      isNotDisplayed: () => boolean;
      isSkippedMoment: () => boolean;
      isDismissedMoment: () => boolean;
    }) => void) => {
      momentCallback = callback;
    },
  );
  const renderButton = vi.fn();

  window.google = { accounts: { id: { initialize, renderButton, prompt } } };

  return {
    initialize,
    renderButton,
    prompt,
    deliverCredential: (token) => credentialCallback?.({ credential: token }),
    notifyCancelled: () =>
      momentCallback?.({
        isNotDisplayed: () => false,
        isSkippedMoment: () => true,
        isDismissedMoment: () => false,
      }),
  };
}

function renderForm(overrides: Partial<ComponentProps<typeof ClientRegisterForm>> = {}) {
  const onSubmit = overrides.onSubmit ?? vi.fn().mockResolvedValue(undefined);
  const onGoogleSubmit =
    overrides.onGoogleSubmit ?? vi.fn().mockResolvedValue(undefined);

  const result = render(
    <ClientRegisterForm
      onSubmit={onSubmit}
      onGoogleSubmit={onGoogleSubmit}
      {...overrides}
    />,
  );

  return { onSubmit, onGoogleSubmit, ...result };
}

function acceptTerms() {
  const checkbox = screen.queryByRole('checkbox', {
    name: /Acepto los Términos y Condiciones de AlToque/i,
  });
  if (checkbox && !(checkbox as HTMLInputElement).checked) {
    fireEvent.click(checkbox);
  }
}

function fillValidFields(values: { dni?: string } = {}) {
  fireEvent.change(screen.getByLabelText('Nombre completo'), {
    target: { value: 'Juan Pérez' },
  });
  fireEvent.change(screen.getByLabelText('Email'), {
    target: { value: 'juan.perez@example.com' },
  });
  fireEvent.change(screen.getByLabelText('Contraseña'), {
    target: { value: 'Password123#' },
  });
  fireEvent.change(screen.getByLabelText('DNI'), {
    target: { value: values.dni ?? '12345678' },
  });
  acceptTerms();
}

describe('ClientRegisterForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    delete window.google;
    vi.unstubAllEnvs();
  });

  it('muestra errores de validación al enviar campos vacíos, incluido DNI', () => {
    const { onSubmit } = renderForm();

    acceptTerms();
    fireEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }));

    expect(
      screen.getByText('El nombre completo debe tener al menos 2 caracteres.'),
    ).toBeInTheDocument();
    expect(screen.getByText('Ingresá un correo electrónico válido.')).toBeInTheDocument();
    expect(
      screen.getByText('La contraseña debe tener entre 8 y 20 caracteres.'),
    ).toBeInTheDocument();
    expect(screen.getByText('Ingresá tu DNI.')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('bloquea el envío con un email inválido', () => {
    const { onSubmit } = renderForm();

    fillValidFields();
    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'juan.example.com' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }));

    expect(screen.getByText('Ingresá un correo electrónico válido.')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('bloquea el envío con una contraseña que no cumple la política', () => {
    const { onSubmit } = renderForm();

    fillValidFields();
    fireEvent.change(screen.getByLabelText('Contraseña'), {
      target: { value: 'Password123*' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }));

    expect(
      screen.getByText('La contraseña solo admite letras, números y los caracteres / # $ %.'),
    ).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('limpia el DNI de puntos, espacios y guiones', () => {
    renderForm();
    const dni = screen.getByLabelText('DNI');

    fireEvent.change(dni, { target: { value: '12.345.678' } });
    expect(dni).toHaveValue('12345678');

    fireEvent.change(dni, { target: { value: '12 345 678' } });
    expect(dni).toHaveValue('12345678');

    fireEvent.change(dni, { target: { value: '12-345-678' } });
    expect(dni).toHaveValue('12345678');
  });

  it('conserva los 9 dígitos de un DNI pegado y muestra el error sin truncar', () => {
    const { onSubmit } = renderForm();
    fillValidFields();

    const dniInput = screen.getByLabelText('DNI');
    fireEvent.change(dniInput, { target: { value: '' } });
    fireEvent.paste(dniInput, {
      clipboardData: { getData: () => '123.456.789' },
    });
    expect(screen.getByLabelText('DNI')).toHaveValue('123456789');

    fireEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }));

    expect(
      screen.getByText('El DNI debe tener 7 u 8 dígitos, sin puntos ni espacios.'),
    ).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('acepta DNI de 7 y 8 dígitos y rechaza 6 y 9', async () => {
    const { onSubmit } = renderForm();
    fillValidFields();

    fireEvent.change(screen.getByLabelText('DNI'), {
      target: { value: '1234567' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));

    fireEvent.change(screen.getByLabelText('DNI'), {
      target: { value: '123456' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }));
    expect(
      screen.getByText('El DNI debe tener 7 u 8 dígitos, sin puntos ni espacios.'),
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('DNI'), {
      target: { value: '123456789' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }));
    expect(
      screen.getByText('El DNI debe tener 7 u 8 dígitos, sin puntos ni espacios.'),
    ).toBeInTheDocument();
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('envía los datos recortados y el DNI limpio cuando el formulario es válido', async () => {
    const { onSubmit } = renderForm();

    fireEvent.change(screen.getByLabelText('Nombre completo'), {
      target: { value: '  Juan Pérez  ' },
    });
    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: '  juan.perez@example.com  ' },
    });
    fireEvent.change(screen.getByLabelText('Contraseña'), {
      target: { value: 'Password123#' },
    });
    fireEvent.change(screen.getByLabelText('DNI'), {
      target: { value: '12.345.678' },
    });
    acceptTerms();
    fireEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith({
        full_name: 'Juan Pérez',
        email: 'juan.perez@example.com',
        password: 'Password123#',
        dni: '12345678',
      });
    });
  });

  it('deshabilita el botón y muestra el estado de carga', () => {
    renderForm({ isLoading: true });

    expect(screen.getByRole('button', { name: /Creando cuenta/ })).toBeDisabled();
  });

  it('alterna la visibilidad de la contraseña', () => {
    renderForm();

    const password = screen.getByLabelText('Contraseña');
    expect(password).toHaveAttribute('type', 'password');

    fireEvent.click(screen.getByLabelText('Mostrar contraseña'));

    expect(password).toHaveAttribute('type', 'text');
  });

  it('muestra errores por campo mapeados al español y no el mensaje técnico', () => {
    renderForm({
      serverError: {
        code: 'VALIDATION_ERROR',
        message: 'Technical backend message',
        fields: [{ field: 'email', message: 'Technical backend message' }],
      },
    });

    expect(screen.getByText('Ingresá un correo electrónico válido.')).toBeInTheDocument();
    expect(screen.queryByText('Technical backend message')).not.toBeInTheDocument();
  });

  it('muestra INVALID_DNI y DNI_ALREADY_REGISTERED bajo el campo', () => {
    const { rerender, onSubmit, onGoogleSubmit } = renderForm({
      serverError: { code: 'INVALID_DNI', message: 'Invalid DNI', fields: null },
    });

    expect(
      screen.getByText('El DNI debe tener 7 u 8 dígitos, sin puntos ni espacios.'),
    ).toBeInTheDocument();

    rerender(
      <ClientRegisterForm
        onSubmit={onSubmit}
        onGoogleSubmit={onGoogleSubmit}
        serverError={{ code: 'DNI_ALREADY_REGISTERED', message: 'Duplicated', fields: [] }}
      />,
    );

    expect(screen.getByText('Ya existe una cuenta con ese DNI.')).toBeInTheDocument();
  });

  it('muestra el error de correo inexistente bajo el campo email', () => {
    renderForm({
      serverError: {
        code: 'INVALID_EMAIL',
        message: 'La casilla de correo no es válida o no existe.',
        fields: [{ field: 'email', message: 'La casilla de correo no es válida o no existe.' }],
      },
    });

    expect(
      screen.getAllByText(
        'La casilla de correo no es válida o no existe. Verificá el email ingresado.',
      ).length,
    ).toBeGreaterThan(0);
    expect(
      screen.queryByText('La casilla de correo no es válida o no existe.'),
    ).not.toBeInTheDocument();
  });

  it('ofrece reenviar la verificación ante un 409 de email registrado', async () => {
    const onResendVerification = vi.fn().mockResolvedValue(undefined);

    renderForm({
      serverError: {
        code: 'EMAIL_ALREADY_REGISTERED',
        message: 'Technical backend message',
        fields: [{ field: 'resend_verification', message: 'true' }],
      },
      onResendVerification,
    });

    expect(screen.getByText('El email ya está registrado.')).toBeInTheDocument();
    expect(screen.queryByText('Technical backend message')).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'juan.perez@example.com' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Reenviar verificación' }));

    await waitFor(() => {
      expect(onResendVerification).toHaveBeenCalledWith('juan.perez@example.com');
    });
    expect(
      await screen.findByText(/Te enviamos un nuevo correo de verificación/),
    ).toBeInTheDocument();
  });

  it('informa el límite de reenvíos cuando el backend responde 429', async () => {
    const onResendVerification = vi
      .fn()
      .mockRejectedValue({ code: 'TOO_MANY_RESENDS', message: 'Too many' });

    renderForm({
      serverError: {
        code: 'EMAIL_ALREADY_REGISTERED',
        message: 'Duplicated',
        fields: [{ field: 'resend_verification', message: 'true' }],
      },
      onResendVerification,
    });

    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'juan.perez@example.com' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Reenviar verificación' }));

    expect(
      await screen.findByText(/Alcanzaste el límite de reenvíos/),
    ).toBeInTheDocument();
  });

  it('el botón de Google solo autocompleta y no registra ni guarda sesión', async () => {
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', 'test-client-id');
    const google = installGoogle();
    const token = googleToken();
    const { onSubmit, onGoogleSubmit } = renderForm();

    fireEvent.click(screen.getByRole('button', { name: 'Registrarme con Google' }));

    await waitFor(() => {
      expect(google.initialize).toHaveBeenCalled();
      expect(google.prompt).toHaveBeenCalled();
    });

    await act(async () => {
      google.deliverCredential(token);
    });

    expect(onGoogleSubmit).not.toHaveBeenCalled();
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Nombre completo')).toHaveValue('Martín Gómez');
    expect(screen.getByLabelText('Email')).toHaveValue('martin@example.com');
    expect(screen.getByLabelText('Nombre completo')).toHaveAttribute('readonly');
    expect(screen.getByLabelText('Email')).toHaveAttribute('readonly');
    expect(screen.getByLabelText('Contraseña')).not.toHaveAttribute('readonly');
    expect(screen.getByLabelText('DNI')).not.toHaveAttribute('readonly');
    expect(
      screen.getByText(
        'Completá contraseña y DNI para terminar tu registro. El nombre y el email de Google no se pueden editar.',
      ),
    ).toBeInTheDocument();
    expect(document.querySelector('img')).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Contraseña'), {
      target: { value: 'Password123#' },
    });
    fireEvent.change(screen.getByLabelText('DNI'), {
      target: { value: '12345678' },
    });
    acceptTerms();
    fireEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }));

    await waitFor(() => {
      expect(onGoogleSubmit).toHaveBeenCalledWith({
        id_token: token,
        dni: '12345678',
        password: 'Password123#',
      });
    });
    const payload = vi.mocked(onGoogleSubmit).mock.calls[0][0] as Record<string, unknown>;
    expect(payload).not.toHaveProperty('full_name');
    expect(payload).not.toHaveProperty('email');
    expect(payload).not.toHaveProperty('profile_photo_url');
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('vuelve al formulario sin registrar cuando se cancela Google', async () => {
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', 'test-client-id');
    const google = installGoogle();
    const { onGoogleSubmit } = renderForm();

    fireEvent.click(screen.getByRole('button', { name: 'Registrarme con Google' }));
    await waitFor(() => expect(google.prompt).toHaveBeenCalled());

    act(() => google.notifyCancelled());

    expect(
      screen.getByText(/No se completó el acceso con Google/),
    ).toBeInTheDocument();
    expect(onGoogleSubmit).not.toHaveBeenCalled();
  });

  it('deshabilita Google y avisa cuando falta VITE_GOOGLE_CLIENT_ID', () => {
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', '');
    renderForm();

    expect(screen.getByRole('button', { name: 'Registrarme con Google' })).toBeDisabled();
    expect(
      screen.getByText(
        'El registro con Google no está disponible en este entorno. Podés crear tu cuenta con email.',
      ),
    ).toBeInTheDocument();
  });

  it('conserva los datos ante GOOGLE_INVALID_TOKEN y exige renovar el token', async () => {
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', 'test-client-id');
    const google = installGoogle();
    const expiredToken = googleToken();
    const freshToken = googleToken({
      name: 'Martín Gómez',
      email: 'martin@example.com',
    });
    const { rerender, onGoogleSubmit } = renderForm();

    fillValidFields();
    rerender(
      <ClientRegisterForm
        onSubmit={vi.fn()}
        onGoogleSubmit={onGoogleSubmit}
        serverError={{ code: 'GOOGLE_INVALID_TOKEN', message: 'Invalid token', fields: [] }}
      />,
    );

    expect(
      screen.getByText(
        'El acceso con Google venció o no es válido. Volvé a tocar «Registrarme con Google» para renovarlo; no se perdió nada de lo que completaste.',
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Crear cuenta' })).toBeDisabled();
    expect(screen.getByLabelText('DNI')).toHaveValue('12345678');
    expect(screen.getByLabelText('Contraseña')).toHaveValue('Password123#');

    fireEvent.click(screen.getByRole('button', { name: 'Registrarme con Google' }));
    await waitFor(() => expect(google.prompt).toHaveBeenCalled());
    await act(async () => {
      google.deliverCredential(freshToken);
    });

    acceptTerms();
    fireEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }));

    await waitFor(() => {
      expect(onGoogleSubmit).toHaveBeenCalledWith({
        id_token: freshToken,
        dni: '12345678',
        password: 'Password123#',
      });
    });
    expect(onGoogleSubmit).not.toHaveBeenCalledWith(
      expect.objectContaining({ id_token: expiredToken }),
    );
  });

  it('vuelve a email ante GOOGLE_NOT_CONFIGURED sin perder los datos', async () => {
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', 'test-client-id');
    const google = installGoogle();
    const { rerender, onSubmit, onGoogleSubmit } = renderForm();

    fireEvent.click(screen.getByRole('button', { name: 'Registrarme con Google' }));
    await waitFor(() => expect(google.prompt).toHaveBeenCalled());
    await act(async () => {
      google.deliverCredential(googleToken());
    });
    fireEvent.change(screen.getByLabelText('Contraseña'), {
      target: { value: 'Password123#' },
    });
    fireEvent.change(screen.getByLabelText('DNI'), {
      target: { value: '12345678' },
    });

    rerender(
      <ClientRegisterForm
        onSubmit={onSubmit}
        onGoogleSubmit={onGoogleSubmit}
        serverError={{
          code: 'GOOGLE_NOT_CONFIGURED',
          message: 'Not configured',
          fields: [],
        }}
      />,
    );

    expect(
      screen.getByText(
        'El registro con Google no está disponible en este entorno. Podés crear tu cuenta con email.',
      ),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).not.toHaveAttribute('readonly');
    expect(screen.getByLabelText('Email')).toHaveValue('martin@example.com');

    acceptTerms();
    fireEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith({
        full_name: 'Martín Gómez',
        email: 'martin@example.com',
        password: 'Password123#',
        dni: '12345678',
      });
    });
    expect(onGoogleSubmit).not.toHaveBeenCalled();
  });

  it('deshabilita Crear cuenta hasta que se aceptan los Términos y Condiciones y lo habilita al marcar la casilla', () => {
    render(
      <MemoryRouter>
        <ClientRegisterForm onSubmit={vi.fn()} onGoogleSubmit={vi.fn()} />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText('Nombre completo'), {
      target: { value: 'Juan Pérez' },
    });
    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'juan.perez@example.com' },
    });
    fireEvent.change(screen.getByLabelText('Contraseña'), {
      target: { value: 'Password123#' },
    });
    fireEvent.change(screen.getByLabelText('DNI'), {
      target: { value: '12345678' },
    });

    const submitBtn = screen.getByRole('button', { name: 'Crear cuenta' });
    const termsCheckbox = screen.getByRole('checkbox', {
      name: /Acepto los Términos y Condiciones de AlToque/i,
    });

    expect(termsCheckbox).not.toBeChecked();
    expect(submitBtn).toBeDisabled();

    fireEvent.click(termsCheckbox);
    expect(submitBtn).not.toBeDisabled();

    fireEvent.click(termsCheckbox);
    expect(submitBtn).toBeDisabled();
  });
});
