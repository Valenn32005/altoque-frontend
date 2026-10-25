import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { vi } from 'vitest';
import { ProfessionalVerificationNotice } from './ProfessionalVerificationNotice';

describe('ProfessionalVerificationNotice', () => {
  it('muestra el correo pendiente y permite reenviar con cooldown', async () => {
    const onResend = vi.fn().mockResolvedValue(undefined);
    render(
      <ProfessionalVerificationNotice
        variant="email-pending"
        email="ana@example.com"
        onResend={onResend}
        onBackHome={vi.fn()}
      />,
    );

    expect(screen.getByRole('heading', { name: 'Revisá tu correo' })).toBeInTheDocument();
    expect(screen.getByText('ana@example.com')).toBeInTheDocument();
    expect(
      screen.getByText(
        'Te enviamos un enlace de verificación a ',
        { exact: false },
      ),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Reenviar verificación' }));

    await waitFor(() => {
      expect(onResend).toHaveBeenCalledWith('ana@example.com');
    });
    expect(
      await screen.findByText(
        'Te enviamos un nuevo correo de verificación. Revisá tu bandeja de entrada.',
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Reenviar en 30s/ })).toBeDisabled();
  });

  it('informa ACCOUNT_ALREADY_VERIFIED al reenviar', async () => {
    const onResend = vi
      .fn()
      .mockRejectedValue({ code: 'ACCOUNT_ALREADY_VERIFIED', message: 'Already verified' });

    render(
      <ProfessionalVerificationNotice
        variant="email-pending"
        email="ana@example.com"
        onResend={onResend}
        onBackHome={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Reenviar verificación' }));

    expect(
      await screen.findByText(
        'La cuenta ya está activa. No es necesario reenviar la verificación.',
      ),
    ).toBeInTheDocument();
  });

  it('informa TOO_MANY_RESENDS al reenviar', async () => {
    const onResend = vi
      .fn()
      .mockRejectedValue({ code: 'TOO_MANY_RESENDS', message: 'Too many' });

    render(
      <ProfessionalVerificationNotice
        variant="email-pending"
        email="ana@example.com"
        onResend={onResend}
        onBackHome={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Reenviar verificación' }));

    expect(
      await screen.findByText(
        'Alcanzaste el límite de reenvíos. Esperá unos minutos antes de solicitar otro correo.',
      ),
    ).toBeInTheDocument();
  });

  it('muestra un error de red amigable al reenviar', async () => {
    const onResend = vi.fn().mockRejectedValue(new Error('Network Error'));

    render(
      <ProfessionalVerificationNotice
        variant="email-pending"
        email="ana@example.com"
        onResend={onResend}
        onBackHome={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Reenviar verificación' }));

    expect(
      await screen.findByText(
        'No pudimos conectarnos con el servidor. Revisá tu conexión e intentá nuevamente.',
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText('Network Error')).not.toBeInTheDocument();
  });

  it('vuelve al inicio desde el correo pendiente', () => {
    const onBackHome = vi.fn();
    render(
      <ProfessionalVerificationNotice
        variant="email-pending"
        email="ana@example.com"
        onBackHome={onBackHome}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Volver al inicio' }));
    expect(onBackHome).toHaveBeenCalledTimes(1);
  });

  it('muestra la cuenta activa de Google y permite continuar', () => {
    const onContinue = vi.fn();
    const onBackHome = vi.fn();
    render(
      <ProfessionalVerificationNotice
        variant="google-active"
        onContinue={onContinue}
        onBackHome={onBackHome}
      />,
    );

    expect(
      screen.getByRole('heading', { name: 'Tu cuenta ya está activa' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Reenviar verificación' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Continuar a la aplicación' }));
    expect(onContinue).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Volver al inicio' }));
    expect(onBackHome).toHaveBeenCalledTimes(1);
  });

  it('muestra la cuenta existente vinculada y permite ir a iniciar sesión', () => {
    const onContinue = vi.fn();
    const onBackHome = vi.fn();
    render(
      <ProfessionalVerificationNotice
        variant="existing-account"
        email="ana@example.com"
        onContinue={onContinue}
        onBackHome={onBackHome}
      />,
    );

    expect(
      screen.getByRole('heading', { name: 'Perfil profesional vinculado' }),
    ).toBeInTheDocument();
    expect(screen.getByText('ana@example.com')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Reenviar verificación' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }));
    expect(onContinue).toHaveBeenCalledTimes(1);
  });
});
