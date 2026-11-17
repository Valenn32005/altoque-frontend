import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { OnboardingGate } from '../../App';

let mockUser: { role: string; profileCompleted?: boolean } | null = null;

vi.mock('../../hooks/useAuth', () => ({
  useAuth: () => ({ user: mockUser }),
}));

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <OnboardingGate>
        <Routes>
          <Route path="/dashboard" element={<div>Dashboard</div>} />
          <Route path="/planes" element={<div>Planes</div>} />
          <Route path="/mis-trabajos" element={<div>Trabajos</div>} />
        </Routes>
      </OnboardingGate>
    </MemoryRouter>,
  );
}

describe('OnboardingGate', () => {
  beforeEach(() => {
    mockUser = null;
  });

  it.each(['/planes', '/mis-trabajos'])('con onboarding pendiente %s vuelve al dashboard', (path) => {
    mockUser = { role: 'PROFESSIONAL', profileCompleted: false };
    renderAt(path);
    expect(screen.getByText('Dashboard')).toBeInTheDocument();
  });

  it('también bloquea al cliente con onboarding pendiente', () => {
    mockUser = { role: 'CLIENT', profileCompleted: false };
    renderAt('/planes');
    expect(screen.getByText('Dashboard')).toBeInTheDocument();
  });

  it('con el perfil completo deja navegar', () => {
    mockUser = { role: 'PROFESSIONAL', profileCompleted: true };
    renderAt('/planes');
    expect(screen.getByText('Planes')).toBeInTheDocument();
  });

  it('no afecta a administradores', () => {
    mockUser = { role: 'ADMIN', profileCompleted: false };
    renderAt('/planes');
    expect(screen.getByText('Planes')).toBeInTheDocument();
  });
});
