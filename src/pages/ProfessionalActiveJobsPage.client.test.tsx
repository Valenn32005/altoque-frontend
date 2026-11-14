import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { ProfessionalActiveJobsPage } from './ProfessionalActiveJobsPage';
import { useMisSolicitudes } from '../hooks/useMisSolicitudes';

vi.mock('../components/layout/DashboardLayout', () => ({
  DashboardLayout: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));
vi.mock('../hooks/useAuth', () => ({ useAuth: () => ({ user: { role: 'CLIENT' } }) }));
vi.mock('../hooks/useMisSolicitudes', () => ({ useMisSolicitudes: vi.fn() }));

function request(id: number, status: string) {
  return {
    id,
    title: `Solicitud ${id}`,
    description: 'd',
    tradeCode: null,
    tradeName: null,
    serviceLocation: 'Palermo',
    availability: null,
    status,
    photos: [],
    createdAt: '2026-11-01T10:00:00Z',
    cancelReason: null,
    cancelledAt: null,
  };
}

describe('ProfessionalActiveJobsPage (cliente)', () => {
  it('lista solo las solicitudes con profesional contratado', () => {
    vi.mocked(useMisSolicitudes).mockReturnValue({
      status: 'success',
      requests: [request(1, 'HIRED'), request(2, 'OPEN'), request(3, 'COMPLETED')],
      error: null,
      reload: vi.fn(),
    } as never);

    render(
      <MemoryRouter>
        <ProfessionalActiveJobsPage />
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { level: 1, name: 'Trabajos activos' })).toBeInTheDocument();
    expect(screen.getByText('Solicitud 1')).toBeInTheDocument();
    expect(screen.queryByText('Solicitud 2')).not.toBeInTheDocument();
    expect(screen.queryByText('Solicitud 3')).not.toBeInTheDocument();
  });
});
