import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { IdentityVerificationStatusCard } from './IdentityVerificationStatusCard';
import type { IdentityVerificationStatus } from '../../types/identityVerification';

const status: IdentityVerificationStatus = {
  status: 'NO_VERIFICADA',
  verified: false,
  attemptsUsed: 1,
  attemptsRemaining: 2,
  gestureCode: null,
  gestureLabel: null,
  gestureEmoji: null,
  gestureExpiresAt: null,
  canSubmit: false,
  blockingReason: 'CHALLENGE_REQUIRED',
};

describe('IdentityVerificationStatusCard', () => {
  it('muestra estado e intentos', () => {
    render(<IdentityVerificationStatusCard status={status} />);
    expect(screen.getByText('No verificada')).toBeInTheDocument();
    expect(screen.getByText('Intentos usados').nextSibling).toHaveTextContent(
      '1'
    );
    expect(
      screen.getByText('Intentos disponibles').nextSibling
    ).toHaveTextContent('2');
  });

  it('muestra pendiente y verificada', () => {
    const { rerender } = render(
      <IdentityVerificationStatusCard
        status={{ ...status, status: 'PENDIENTE_DE_REVISION' }}
      />
    );
    expect(screen.getByText('Pendiente de revisión')).toBeInTheDocument();
    rerender(
      <IdentityVerificationStatusCard
        status={{ ...status, status: 'VERIFICADA' }}
      />
    );
    expect(screen.getByText('Verificada')).toBeInTheDocument();
  });
});
