import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { IdentityVerificationPage } from './IdentityVerificationPage';
import { identityVerificationMockService } from '../services/identityVerificationService.mock';
import { IdentityVerificationApiError } from '../types/identityVerification';

// El servicio activo en los tests es el mock real (sin red).
vi.mock('../services/identityVerificationService', async () => {
  const mock = await import('../services/identityVerificationService.mock');
  return { identityVerificationService: mock.identityVerificationMockService };
});

vi.mock('../components/layout/DashboardLayout', () => ({
  DashboardLayout: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

const service = identityVerificationMockService;
const jpg = (name: string) => new File(['x'], name, { type: 'image/jpeg' });

function renderPage() {
  return render(
    <MemoryRouter>
      <IdentityVerificationPage />
    </MemoryRouter>,
  );
}

function attachAll() {
  fireEvent.change(screen.getByLabelText('Frente del DNI'), { target: { files: [jpg('f.jpg')] } });
  fireEvent.change(screen.getByLabelText('Dorso del DNI'), { target: { files: [jpg('b.jpg')] } });
  fireEvent.change(screen.getByLabelText('Selfie con el gesto'), {
    target: { files: [jpg('s.jpg')] },
  });
}

const submitButton = () => screen.getByRole('button', { name: /Enviar para verificar/ });

describe('IdentityVerificationPage', () => {
  beforeEach(() => service.reset());

  it('muestra skeleton y luego estado No verificada con 3 intentos y gesto', async () => {
    renderPage();
    expect(screen.getByRole('status', { name: /Cargando verificación/ })).toBeInTheDocument();
    expect(await screen.findByText('No verificada')).toBeInTheDocument();
    expect(screen.getByText('Intentos disponibles').nextSibling).toHaveTextContent('3');
    expect(await screen.findByText('Imitá este gesto en tu selfie')).toBeInTheDocument();
    expect(screen.getByRole('timer')).toBeInTheDocument();
  });

  it('muestra error de carga y permite reintentar', async () => {
    const spy = vi
      .spyOn(service, 'getStatus')
      .mockRejectedValueOnce(new IdentityVerificationApiError('Sin conexión', 'NETWORK_ERROR', undefined, true));
    renderPage();
    expect(await screen.findByText('Sin conexión')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByText('No verificada')).toBeInTheDocument();
    spy.mockRestore();
  });

  it('perfil inexistente enlaza a completar perfil', async () => {
    const spy = vi
      .spyOn(service, 'getStatus')
      .mockRejectedValueOnce(
        new IdentityVerificationApiError('Sin perfil', 'PROFESSIONAL_PROFILE_NOT_FOUND', 404),
      );
    renderPage();
    expect(await screen.findByRole('link', { name: 'Completar mi perfil' })).toBeInTheDocument();
    spy.mockRestore();
  });

  it('bloquea el envío hasta tener las tres fotos y valida formato', async () => {
    renderPage();
    await screen.findByRole('timer');
    expect(submitButton()).toBeDisabled();

    fireEvent.change(screen.getByLabelText('Frente del DNI'), {
      target: { files: [new File(['x'], 'a.gif', { type: 'image/gif' })] },
    });
    expect(
      await screen.findByText('La foto del frente del DNI debe ser JPG, JPEG o PNG.'),
    ).toBeInTheDocument();
    expect(submitButton()).toBeDisabled();

    attachAll();
    await waitFor(() => expect(submitButton()).toBeEnabled());
    expect(screen.getByText(/Tus fotos son privadas/)).toBeInTheDocument();
  });

  it('envía con éxito: confirma verificada, oculta el formulario y revoca previews', async () => {
    const revoke = vi.spyOn(URL, 'revokeObjectURL');
    renderPage();
    await screen.findByRole('timer');
    attachAll();
    await userEvent.click(submitButton());

    expect(await screen.findByText('¡Identidad verificada!')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ir a mi perfil' })).toBeInTheDocument();
    expect(screen.queryByLabelText('Frente del DNI')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Enviar para verificar/ })).not.toBeInTheDocument();
    expect(revoke).toHaveBeenCalled();
  });

  it('tres fallos muestran 2, 1 y 0 intentos y terminan en revisión', async () => {
    service.configure({ outcomes: ['FAILED'] });
    renderPage();
    await screen.findByRole('timer');

    attachAll();
    await userEvent.click(submitButton());
    expect(await screen.findByText('Te quedan 2 intentos')).toBeInTheDocument();
    expect(screen.getByText(/frente del DNI no es legible/)).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole('timer')).toBeInTheDocument());

    attachAll();
    await userEvent.click(submitButton());
    expect(await screen.findByText('Te queda 1 intento')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole('timer')).toBeInTheDocument());

    attachAll();
    await userEvent.click(submitButton());
    expect(await screen.findByText(/pendiente de revisión por un administrador/)).toBeInTheDocument();
    expect(screen.queryByLabelText('Frente del DNI')).not.toBeInTheDocument();
  });

  it('un 503 conserva las fotos y permite reintentar', async () => {
    service.configure({ outcomes: ['PROVIDER_UNAVAILABLE', 'VERIFIED'] });
    renderPage();
    await screen.findByRole('timer');
    attachAll();
    await userEvent.click(submitButton());

    expect(await screen.findByText(/No se descontó ningún intento/)).toBeInTheDocument();
    expect(screen.getByAltText('Vista previa del frente del DNI')).toBeInTheDocument();
    expect(screen.getByText('Intentos disponibles').nextSibling).toHaveTextContent('3');

    await userEvent.click(submitButton());
    expect(await screen.findByText('¡Identidad verificada!')).toBeInTheDocument();
  });

  it('estado pendiente de revisión: informativo y sin formulario', async () => {
    service.configure({ outcomes: ['PENDING_REVIEW'] });
    // Se llega al estado mediante un envío y se recarga la página.
    const first = renderPage();
    await screen.findByRole('timer');
    attachAll();
    await userEvent.click(submitButton());
    await screen.findByText(/pendiente de revisión por un administrador/);
    first.unmount();

    renderPage();
    expect(await screen.findAllByText('Pendiente de revisión')).not.toHaveLength(0);
    expect(screen.queryByLabelText('Frente del DNI')).not.toBeInTheDocument();
  });

  it('no escribe imágenes en storage ni las muestra tras el envío', async () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem');
    renderPage();
    await screen.findByRole('timer');
    attachAll();
    await userEvent.click(submitButton());
    await screen.findByText('¡Identidad verificada!');
    expect(setItem).not.toHaveBeenCalled();
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    setItem.mockRestore();
  });
});
