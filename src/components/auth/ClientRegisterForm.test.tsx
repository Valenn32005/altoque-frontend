import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, vi } from 'vitest';
import type { ComponentProps } from 'react';
import { ClientRegisterForm } from './ClientRegisterForm';

function renderForm(overrides: Partial<ComponentProps<typeof ClientRegisterForm>> = {}) {
  const onSubmit = overrides.onSubmit ?? vi.fn().mockResolvedValue(undefined);
  const onGoogleSuccess = overrides.onGoogleSuccess ?? vi.fn().mockResolvedValue(undefined);

  render(
    <ClientRegisterForm
      onSubmit={onSubmit}
      onGoogleSuccess={onGoogleSuccess}
      {...overrides}
    />,
  );

  return { onSubmit, onGoogleSuccess };
}

function fillValidFields() {
  fireEvent.change(screen.getByLabelText('Nombre completo'), {
    target: { value: 'Juan Pérez' },
  });
  fireEvent.change(screen.getByLabelText('Email'), {
    target: { value: 'juan.perez@example.com' },
  });
  fireEvent.change(screen.getByLabelText('Contraseña'), {
    target: { value: 'Password123#' },
  });
}

describe('ClientRegisterForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    delete window.google;
    vi.unstubAllEnvs();
  });

  it('muestra errores de validación al enviar campos vacíos', () => {
    const { onSubmit } = renderForm();

    fireEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }));

    expect(
      screen.getByText('El nombre completo debe tener al menos 2 caracteres.'),
    ).toBeInTheDocument();
    expect(screen.getByText('Ingresá un correo electrónico válido.')).toBeInTheDocument();
    expect(
      screen.getByText('La contraseña debe tener entre 8 y 20 caracteres.'),
    ).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('bloquea el envío con un email inválido', () => {
    const { onSubmit } = renderForm();

    fireEvent.change(screen.getByLabelText('Nombre completo'), {
      target: { value: 'Juan Pérez' },
    });
    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'juan.example.com' },
    });
    fireEvent.change(screen.getByLabelText('Contraseña'), {
      target: { value: 'Password123#' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }));

    expect(screen.getByText('Ingresá un correo electrónico válido.')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('bloquea el envío con una contraseña que no cumple la política', () => {
    const { onSubmit } = renderForm();

    fireEvent.change(screen.getByLabelText('Nombre completo'), {
      target: { value: 'Juan Pérez' },
    });
    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'juan.perez@example.com' },
    });
    fireEvent.change(screen.getByLabelText('Contraseña'), {
      target: { value: 'Password123*' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }));

    expect(
      screen.getByText('La contraseña solo admite letras, números y los caracteres / # $ %.'),
    ).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('envía los datos recortados cuando el formulario es válido', async () => {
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
    fireEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith({
        full_name: 'Juan Pérez',
        email: 'juan.perez@example.com',
        password: 'Password123#',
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

  it('muestra los errores por campo devueltos por el backend', () => {
    renderForm({
      serverError: {
        code: 'VALIDATION_ERROR',
        message: 'Revisá los datos ingresados.',
        fields: [{ field: 'email', message: 'El email ya está en uso.' }],
      },
    });

    expect(screen.getByText('El email ya está en uso.')).toBeInTheDocument();
  });

  it('ofrece reenviar la verificación ante un 409 con resend_verification', async () => {
    const onResendVerification = vi.fn().mockResolvedValue(undefined);

    renderForm({
      serverError: {
        code: 'EMAIL_ALREADY_REGISTERED',
        message: 'Ya existe una cuenta con ese email.',
        fields: [{ field: 'resend_verification', message: 'true' }],
      },
      onResendVerification,
    });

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
      .mockRejectedValue({ code: 'TOO_MANY_RESENDS', message: 'Demasiados reenvíos' });

    renderForm({
      serverError: {
        code: 'EMAIL_ALREADY_REGISTERED',
        message: 'Ya existe una cuenta con ese email.',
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

  it('despacha el id_token de Google al callback de registro', async () => {
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', 'test-google-client-id');
    let credentialCallback: ((response: { credential: string }) => void) | undefined;
    const initialize = vi.fn((config: { callback: (response: { credential: string }) => void }) => {
      credentialCallback = config.callback;
    });
    const prompt = vi.fn();
    window.google = { accounts: { id: { initialize, prompt } } };

    const { onGoogleSuccess } = renderForm();

    fireEvent.click(screen.getByRole('button', { name: 'Registrarme con Google' }));

    await waitFor(() => {
      expect(initialize).toHaveBeenCalled();
      expect(prompt).toHaveBeenCalled();
    });

    await act(async () => {
      credentialCallback?.({ credential: 'google-id-token' });
    });

    await waitFor(() => {
      expect(onGoogleSuccess).toHaveBeenCalledWith('google-id-token');
    });
  });

  it('deshabilita Google y muestra un aviso ante un 503 de configuración', async () => {
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', 'test-google-client-id');
    let credentialCallback: ((response: { credential: string }) => void) | undefined;
    window.google = {
      accounts: {
        id: {
          initialize: vi.fn((config: { callback: (response: { credential: string }) => void }) => {
            credentialCallback = config.callback;
          }),
          prompt: vi.fn(),
        },
      },
    };

    const onGoogleSuccess = vi
      .fn()
      .mockRejectedValue({ code: 'GOOGLE_NOT_CONFIGURED', message: 'No configurado' });

    renderForm({ onGoogleSuccess });

    fireEvent.click(screen.getByRole('button', { name: 'Registrarme con Google' }));

    await waitFor(() => {
      expect(credentialCallback).toBeDefined();
    });

    await act(async () => {
      credentialCallback?.({ credential: 'google-id-token' });
    });

    expect(
      await screen.findByText(/El registro con Google no está disponible en este entorno/),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Registrarme con Google' })).toBeDisabled();
  });
});
