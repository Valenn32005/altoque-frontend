import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { IdentityVerificationResult } from './IdentityVerificationResult';
import type { IdentityVerificationAttemptResult } from '../../types/identityVerification';

const base: IdentityVerificationAttemptResult = {
  attemptId: 1,
  result: 'VERIFIED',
  status: 'VERIFICADA',
  attemptsUsed: 1,
  attemptsRemaining: 2,
  gestureExpected: 'VICTORY',
  gestureDetected: 'VICTORY',
  failureReasons: [],
  message: 'Listo',
  resolvedAt: null,
};

const renderResult = (over: Partial<IdentityVerificationAttemptResult>) =>
  render(
    <MemoryRouter>
      <IdentityVerificationResult result={{ ...base, ...over }} />
    </MemoryRouter>
  );

describe('IdentityVerificationResult', () => {
  it('verificado: confirma, enlaza al perfil y no ofrece reintento', () => {
    renderResult({});
    expect(screen.getByText('¡Identidad verificada!')).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Ir a mi perfil' })
    ).toHaveAttribute('href', '/mi-perfil');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('fallido: lista motivos e intentos restantes', () => {
    renderResult({
      result: 'FAILED',
      status: 'NO_VERIFICADA',
      attemptsRemaining: 2,
      failureReasons: ['El frente del DNI no es legible'],
      message: 'No pudimos verificar',
    });
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(
      screen.getByText('El frente del DNI no es legible')
    ).toBeInTheDocument();
    expect(screen.getByText('Te quedan 2 intentos')).toBeInTheDocument();
  });

  it('pendiente de revisión: explica sin ofrecer envío', () => {
    renderResult({ result: 'PENDING_REVIEW', status: 'PENDIENTE_DE_REVISION' });
    expect(
      screen.getByText(/pendiente de revisión por un administrador/)
    ).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('mueve el foco al encabezado del resultado', () => {
    renderResult({});
    expect(screen.getByText('¡Identidad verificada!')).toHaveFocus();
  });
});
