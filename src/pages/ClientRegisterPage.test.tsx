import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { vi } from 'vitest';
import { ClientRegisterPage } from './ClientRegisterPage';
import { authService } from '../services/authService';

vi.mock('../services/authService', async () => {
  const actual =
    await vi.importActual<typeof import('../services/authService')>('../services/authService');
  return {
    ...actual,
    authService: {
      ...actual.authService,
      registerClient: vi.fn(),
      resendVerification: vi.fn(),
      registerWithGoogle: vi.fn(),
    },
  };
});

const mockedRegisterClient = vi.mocked(authService.registerClient);

function renderPage() {
  render(
    <MemoryRouter initialEntries={['/registro/cliente']}>
      <Routes>
        <Route path="/registro/cliente" element={<ClientRegisterPage />} />
        <Route path="/" element={<p>Inicio autenticado</p>} />
      </Routes>
    </MemoryRouter>,
  );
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

describe('ClientRegisterPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('muestra el panel informativo de cliente y el formulario', () => {
    renderPage();

    expect(screen.getByText('Cliente')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Necesito resolver un problema en casa' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Registro de cliente' })).toBeInTheDocument();
  });

  it('transiciona a la vista de confirmación tras un registro exitoso', async () => {
    mockedRegisterClient.mockResolvedValueOnce({
      user_id: 42,
      message: 'Registro exitoso',
    });

    renderPage();
    fillValidFields();
    fireEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }));

    await waitFor(() => {
      expect(mockedRegisterClient).toHaveBeenCalledWith({
        full_name: 'Juan Pérez',
        email: 'juan.perez@example.com',
        password: 'Password123#',
      });
    });

    expect(
      await screen.findByRole('heading', { name: 'Revisá tu correo' }),
    ).toBeInTheDocument();
    expect(screen.getByText('juan.perez@example.com')).toBeInTheDocument();
  });
});
