import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DeleteAccountSection } from './DeleteAccountSection';
import { authService } from '../../../services/authService';

const mockNavigate = vi.fn();
const mockLogout = vi.fn();

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

vi.mock('../../../hooks/useAuth', () => ({
  useAuth: () => ({
    logout: mockLogout,
  }),
}));

vi.mock('../../../services/authService', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('../../../services/authService')>();
  return {
    ...actual,
    authService: {
      ...actual.authService,
      deleteAccount: vi.fn(),
    },
  };
});

const mockDeleteAccount = vi.mocked(authService.deleteAccount);

describe('DeleteAccountSection', () => {
  beforeEach(() => {
    mockNavigate.mockClear();
    mockLogout.mockClear();
    mockDeleteAccount.mockReset();
  });

  it('muestra el botón de baja al final de la sección', () => {
    render(<DeleteAccountSection />);

    expect(
      screen.getByRole('heading', { name: 'Eliminar cuenta' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Eliminar cuenta/i }),
    ).toBeInTheDocument();
  });

  it('abre una tarjeta modal con fondo difuminado y exige escribir "eliminar"', () => {
    render(<DeleteAccountSection />);

    fireEvent.click(screen.getByRole('button', { name: /Eliminar cuenta/i }));

    const dialog = screen.getByRole('dialog', {
      name: 'Eliminar cuenta definitivamente',
    });
    expect(dialog).toBeInTheDocument();
    expect(document.querySelector('.backdrop-blur-sm')).not.toBeNull();

    const confirmButton = within(dialog).getByRole('button', {
      name: 'Eliminar cuenta',
    });
    expect(confirmButton).toBeDisabled();

    fireEvent.change(
      screen.getByLabelText(/Escribe eliminar para confirmar/i),
      { target: { value: 'eliminar' } },
    );

    expect(confirmButton).toBeEnabled();
  });

  it('elimina la cuenta, cierra la sesión y redirige al login', async () => {
    mockDeleteAccount.mockResolvedValueOnce(undefined);

    render(<DeleteAccountSection />);

    fireEvent.click(screen.getByRole('button', { name: /Eliminar cuenta/i }));
    const dialog = screen.getByRole('dialog', {
      name: 'Eliminar cuenta definitivamente',
    });
    fireEvent.change(
      screen.getByLabelText(/Escribe eliminar para confirmar/i),
      { target: { value: '  Eliminar  ' } },
    );
    fireEvent.click(within(dialog).getByRole('button', { name: 'Eliminar cuenta' }));

    await waitFor(() => {
      expect(mockDeleteAccount).toHaveBeenCalledTimes(1);
      expect(mockLogout).toHaveBeenCalledTimes(1);
      expect(mockNavigate).toHaveBeenCalledWith('/login', { replace: true });
    });
  });

  it('muestra un error y no cierra la sesión si la eliminación falla', async () => {
    mockDeleteAccount.mockRejectedValueOnce(
      new Error('No se pudo eliminar la cuenta.'),
    );

    render(<DeleteAccountSection />);

    fireEvent.click(screen.getByRole('button', { name: /Eliminar cuenta/i }));
    const dialog = screen.getByRole('dialog', {
      name: 'Eliminar cuenta definitivamente',
    });
    fireEvent.change(
      screen.getByLabelText(/Escribe eliminar para confirmar/i),
      { target: { value: 'eliminar' } },
    );
    fireEvent.click(within(dialog).getByRole('button', { name: 'Eliminar cuenta' }));

    expect(
      await screen.findByText('No se pudo eliminar la cuenta.'),
    ).toBeInTheDocument();
    expect(mockLogout).not.toHaveBeenCalled();
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it('permite cancelar sin eliminar la cuenta', () => {
    render(<DeleteAccountSection />);

    fireEvent.click(screen.getByRole('button', { name: /Eliminar cuenta/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(
      screen.queryByRole('dialog', { name: 'Eliminar cuenta definitivamente' }),
    ).not.toBeInTheDocument();
    expect(mockDeleteAccount).not.toHaveBeenCalled();
  });
});
