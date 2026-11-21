import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ForgotPasswordPage } from './ForgotPasswordPage';
import { ResetPasswordPage } from './ResetPasswordPage';
import { authService } from '../services/authService';

vi.mock('../services/authService', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../services/authService')>();
  return {
    ...actual,
    authService: {
      ...actual.authService,
      forgotPassword: vi.fn(),
      resetPassword: vi.fn(),
    },
  };
});

const forgot = vi.mocked(authService.forgotPassword);
const reset = vi.mocked(authService.resetPassword);

describe('ForgotPasswordPage', () => {
  beforeEach(() => vi.clearAllMocks());

  it('valida el correo y no llama al servicio si es inválido', async () => {
    const user = userEvent.setup();
    render(<MemoryRouter><ForgotPasswordPage /></MemoryRouter>);

    await user.type(screen.getByLabelText('Email'), 'no-es-un-mail');
    await user.click(screen.getByRole('button', { name: 'Enviar enlace' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('correo electrónico válido');
    expect(forgot).not.toHaveBeenCalled();
  });

  it('con un correo válido pide el enlace y muestra la confirmación uniforme', async () => {
    const user = userEvent.setup();
    forgot.mockResolvedValue({ message: 'ok' });
    render(<MemoryRouter><ForgotPasswordPage /></MemoryRouter>);

    await user.type(screen.getByLabelText('Email'), 'ana@example.com');
    await user.click(screen.getByRole('button', { name: 'Enviar enlace' }));

    expect(forgot).toHaveBeenCalledWith('ana@example.com');
    expect(await screen.findByRole('status')).toHaveTextContent('Si el correo está registrado');
  });
});

describe('ResetPasswordPage', () => {
  beforeEach(() => vi.clearAllMocks());

  it('sin token muestra enlace no válido', () => {
    render(
      <MemoryRouter initialEntries={['/restablecer-contrasena']}>
        <ResetPasswordPage />
      </MemoryRouter>,
    );
    expect(screen.getByText('Enlace no válido')).toBeInTheDocument();
  });

  it('rechaza contraseñas que no cumplen las reglas o no coinciden', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/restablecer-contrasena?token=abc']}>
        <ResetPasswordPage />
      </MemoryRouter>,
    );

    await user.type(screen.getByLabelText('Contraseña nueva'), 'corta');
    await user.click(screen.getByRole('button', { name: 'Cambiar contraseña' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('entre 8 y 20');

    await user.clear(screen.getByLabelText('Contraseña nueva'));
    await user.type(screen.getByLabelText('Contraseña nueva'), 'Valida1#x');
    await user.type(screen.getByLabelText('Repetí la contraseña'), 'Otra1#xyz');
    await user.click(screen.getByRole('button', { name: 'Cambiar contraseña' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('no coinciden');
    expect(reset).not.toHaveBeenCalled();
  });

  it('con datos válidos envía token y contraseña y confirma el cambio', async () => {
    const user = userEvent.setup();
    reset.mockResolvedValue({ message: 'ok' });
    render(
      <MemoryRouter initialEntries={['/restablecer-contrasena?token=abc']}>
        <ResetPasswordPage />
      </MemoryRouter>,
    );

    await user.type(screen.getByLabelText('Contraseña nueva'), 'Valida1#x');
    await user.type(screen.getByLabelText('Repetí la contraseña'), 'Valida1#x');
    await user.click(screen.getByRole('button', { name: 'Cambiar contraseña' }));

    expect(reset).toHaveBeenCalledWith('abc', 'Valida1#x');
    expect(await screen.findByText('¡Contraseña actualizada!')).toBeInTheDocument();
  });
});
