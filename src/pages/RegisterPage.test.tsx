import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { RegisterPage } from './RegisterPage';
import { authService } from '../services/authService';

const { mockEstablishSession } = vi.hoisted(() => ({ mockEstablishSession: vi.fn() }));

vi.mock('../hooks/useAuth', () => ({
  useAuth: () => ({ establishSession: mockEstablishSession }),
}));

vi.mock('../services/apiClient', () => ({
  default: {},
  setAuthToken: vi.fn(),
}));

vi.mock('../services/authService', async () => {
  const actual =
    await vi.importActual<typeof import('../services/authService')>('../services/authService');
  return {
    ...actual,
    authService: {
      ...actual.authService,
      listTrades: vi.fn(),
    },
  };
});

const mockedListTrades = vi.mocked(authService.listTrades);

function renderUnified(initialEntries: string[] = ['/registro']) {
  render(
    <MemoryRouter initialEntries={initialEntries}>
      <Routes>
        <Route path="/registro" element={<RegisterPage />} />
        <Route path="/registro/cliente" element={<RegisterPage initialRole="client" />} />
        <Route
          path="/registro/profesional"
          element={<RegisterPage initialRole="professional" />}
        />
      </Routes>
    </MemoryRouter>,
  );
}

describe('RegisterPage unificada', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockedListTrades.mockResolvedValue([]);
  });

  it('muestra el selector de rol de la maqueta en /registro', () => {
    renderUnified();

    expect(
      screen.getByRole('heading', { name: '¿Cómo querés usar AlToque?' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Soy cliente')).toBeInTheDocument();
    expect(screen.getByText('Soy profesional')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Necesito resolver un problema en casa' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Ofrezco mis servicios de oficio' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Crear cuenta de cliente/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Crear cuenta de profesional/ }),
    ).toBeInTheDocument();
  });

  it('abre el registro de cliente en la misma vista', async () => {
    renderUnified();

    fireEvent.click(screen.getByRole('button', { name: /Crear cuenta de cliente/ }));

    expect(
      await screen.findByRole('heading', { name: 'Registro de cliente' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Soy cliente')).toBeInTheDocument();
    expect(screen.getByLabelText('DNI')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Volver a elegir el rol' })).toBeInTheDocument();
  });

  it('abre el registro profesional en la misma vista', async () => {
    renderUnified();

    fireEvent.click(screen.getByRole('button', { name: /Crear cuenta de profesional/ }));

    expect(
      await screen.findByRole('heading', { name: 'Datos de cuenta' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Soy profesional')).toBeInTheDocument();
    expect(screen.getByLabelText('DNI')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Volver a elegir el rol' }),
    ).toBeInTheDocument();
  });

  it('vuelve al selector de rol sin recargar la página', async () => {
    renderUnified(['/registro/cliente']);

    fireEvent.click(screen.getByRole('button', { name: 'Volver a elegir el rol' }));

    expect(
      await screen.findByRole('heading', { name: '¿Cómo querés usar AlToque?' }),
    ).toBeInTheDocument();
  });

  it('respeta el rol del acceso directo', async () => {
    renderUnified(['/registro/profesional']);

    expect(
      await screen.findByRole('heading', { name: 'Datos de cuenta' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Ofrezco mis servicios de oficio' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: '¿Cómo querés usar AlToque?' }),
    ).not.toBeInTheDocument();
  });
});
