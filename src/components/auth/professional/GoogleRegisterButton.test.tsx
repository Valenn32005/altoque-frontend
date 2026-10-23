import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, vi } from 'vitest';
import { GoogleRegisterButton } from './GoogleRegisterButton';

function toBase64Url(value: string): string {
  const bytes = new TextEncoder().encode(value);
  const binary = Array.from(bytes)
    .map((byte) => String.fromCharCode(byte))
    .join('');
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

const GOOGLE_TOKEN = `${toBase64Url('{"alg":"none"}')}.${toBase64Url(
  JSON.stringify({ name: 'Martín Gómez', email: 'martin@example.com' }),
)}.signature`;

interface Notification {
  isNotDisplayed: () => boolean;
  isSkippedMoment: () => boolean;
}

describe('GoogleRegisterButton', () => {
  afterEach(() => {
    delete window.google;
    vi.unstubAllEnvs();
  });

  it('deshabilita el botón y avisa cuando falta VITE_GOOGLE_CLIENT_ID', () => {
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', '');
    render(
      <GoogleRegisterButton
        status="idle"
        onIdentity={vi.fn()}
        onStatusChange={vi.fn()}
      />,
    );

    expect(screen.getByRole('button', { name: 'Registrarme con Google' })).toBeDisabled();
    expect(
      screen.getByText('El registro con Google no está disponible en este entorno. Podés crear tu cuenta con email.'),
    ).toBeInTheDocument();
  });

  it('obtiene el id_token y entrega la identidad sin crear cuenta ni sesión', async () => {
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', 'test-client-id');
    let credentialCallback: ((response: { credential: string }) => void) | undefined;
    const initialize = vi.fn(
      (config: { callback: (response: { credential: string }) => void }) => {
        credentialCallback = config.callback;
      },
    );
    const prompt = vi.fn();
    window.google = { accounts: { id: { initialize, renderButton: vi.fn(), prompt } } };

    const onIdentity = vi.fn();
    const onStatusChange = vi.fn();

    render(
      <GoogleRegisterButton
        status="idle"
        onIdentity={onIdentity}
        onStatusChange={onStatusChange}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Registrarme con Google' }));

    await waitFor(() => {
      expect(initialize).toHaveBeenCalled();
      expect(prompt).toHaveBeenCalled();
    });
    expect(onStatusChange).toHaveBeenCalledWith('authorizing', null);

    await act(async () => {
      credentialCallback?.({ credential: GOOGLE_TOKEN });
    });

    expect(onIdentity).toHaveBeenCalledWith(GOOGLE_TOKEN, {
      full_name: 'Martín Gómez',
      email: 'martin@example.com',
    });
    expect(onStatusChange).toHaveBeenCalledWith('ready', null);
  });

  it('vuelve al formulario sin perder datos cuando se cancela el consentimiento', async () => {
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', 'test-client-id');
    let notificationCallback: ((notification: Notification) => void) | undefined;
    window.google = {
      accounts: {
        id: {
          initialize: vi.fn(),
          renderButton: vi.fn(),
          prompt: vi.fn((callback: (notification: Notification) => void) => {
            notificationCallback = callback;
          }),
        },
      },
    };

    const onIdentity = vi.fn();
    const onStatusChange = vi.fn();
    render(
      <GoogleRegisterButton
        status="idle"
        onIdentity={onIdentity}
        onStatusChange={onStatusChange}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Registrarme con Google' }));

    await waitFor(() => {
      expect(notificationCallback).toBeDefined();
    });

    act(() => {
      notificationCallback?.({ isNotDisplayed: () => true, isSkippedMoment: () => false });
    });

    expect(onIdentity).not.toHaveBeenCalled();
    expect(onStatusChange).toHaveBeenCalledWith('idle', {
      type: 'info',
      message:
        'No se completó el acceso con Google. Podés intentarlo nuevamente o continuar con email.',
    });
  });

  it('muestra el estado de carga mientras autoriza', () => {
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', 'test-client-id');
    render(
      <GoogleRegisterButton
        status="authorizing"
        onIdentity={vi.fn()}
        onStatusChange={vi.fn()}
      />,
    );

    expect(screen.getByRole('button', { name: /Conectando con Google/ })).toBeDisabled();
  });

  it('permite renovar el token cuando el estado es expired', () => {
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', 'test-client-id');
    window.google = {
      accounts: {
        id: { initialize: vi.fn(), renderButton: vi.fn(), prompt: vi.fn() },
      },
    };

    render(
      <GoogleRegisterButton
        status="expired"
        notice={{
          type: 'error',
          message:
            'El acceso con Google venció o no es válido. Volvé a tocar «Registrarme con Google» para renovarlo; no se perdió nada de lo que completaste.',
        }}
        onIdentity={vi.fn()}
        onStatusChange={vi.fn()}
      />,
    );

    expect(screen.getByRole('button', { name: 'Registrarme con Google' })).toBeEnabled();
    expect(screen.getByText(/no se perdió nada de lo que completaste/)).toBeInTheDocument();
  });
});
