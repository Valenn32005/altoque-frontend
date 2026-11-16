import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { IdentityVerificationSummaryCard } from './IdentityVerificationSummaryCard';
import { identityVerificationService } from '../../services/identityVerificationService';
import type { IdentityVerificationStatus } from '../../types/identityVerification';

vi.mock('../../services/identityVerificationService', () => ({
  identityVerificationService: { getStatus: vi.fn(), issueChallenge: vi.fn(), submitAttempt: vi.fn() },
}));

const base: IdentityVerificationStatus = {
  status: 'NO_VERIFICADA',
  verified: false,
  attemptsUsed: 0,
  attemptsRemaining: 3,
  gestureCode: null,
  gestureLabel: null,
  gestureEmoji: null,
  gestureExpiresAt: null,
  canSubmit: false,
  blockingReason: 'CHALLENGE_REQUIRED',
};

const renderCard = () =>
  render(
    <MemoryRouter>
      <IdentityVerificationSummaryCard />
    </MemoryRouter>,
  );

describe('IdentityVerificationSummaryCard', () => {
  beforeEach(() => vi.clearAllMocks());

  it('no verificada: CTA hacia la sección y sin emitir desafío', async () => {
    vi.mocked(identityVerificationService.getStatus).mockResolvedValue(base);
    renderCard();
    const link = await screen.findByRole('link', { name: 'Verificar identidad' });
    expect(link).toHaveAttribute('href', '/verificar-identidad');
    expect(screen.getByText('¿Todavía no verificaste tu identidad?')).toBeInTheDocument();
    expect(screen.getByText(/Tenés 3 intentos disponibles/)).toBeInTheDocument();
    expect(identityVerificationService.issueChallenge).not.toHaveBeenCalled();
  });

  it('pendiente de revisión', async () => {
    vi.mocked(identityVerificationService.getStatus).mockResolvedValue({
      ...base,
      status: 'PENDIENTE_DE_REVISION',
    });
    renderCard();
    expect(await screen.findByText(/pendiente de revisión/)).toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  it('verificada: oculta el banner por completo', async () => {
    vi.mocked(identityVerificationService.getStatus).mockResolvedValue({
      ...base,
      status: 'VERIFICADA',
      verified: true,
    });
    const { container } = renderCard();
    await waitFor(() => expect(identityVerificationService.getStatus).toHaveBeenCalled());
    expect(container).toBeEmptyDOMElement();
  });
});
