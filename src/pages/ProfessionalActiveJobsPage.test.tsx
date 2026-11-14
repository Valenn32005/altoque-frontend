import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { ProfessionalActiveJobsPage } from './ProfessionalActiveJobsPage';
import { useProfessionalQuotations } from '../hooks/useProfessionalQuotations';
import type { ProfessionalQuotationSummary } from '../types/quotation';

vi.mock('../components/layout/DashboardLayout', () => ({
  DashboardLayout: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));
vi.mock('../hooks/useAuth', () => ({ useAuth: () => ({ user: { role: 'PROFESSIONAL' } }) }));
vi.mock('../hooks/useProfessionalQuotations', () => ({ useProfessionalQuotations: vi.fn() }));
vi.mock('../hooks/useCompleteServiceRequest', () => ({
  useCompleteServiceRequest: () => ({ status: 'idle', error: null, complete: vi.fn(), reset: vi.fn() }),
}));
vi.mock('../components/quotations/ProfessionalQuotationDetailModal', () => ({
  ProfessionalQuotationDetailModal: () => null,
}));

function quotation(id: number, status: ProfessionalQuotationSummary['status'], requestStatus: string) {
  return {
    id,
    amount: 10000,
    estimatedMinutes: 60,
    status,
    createdAt: '2026-11-13T10:00:00Z',
    serviceRequest: { id: id + 100, title: `Trabajo ${id}`, status: requestStatus },
    client: { id: 1, fullName: 'Ana' },
  } as ProfessionalQuotationSummary;
}

describe('ProfessionalActiveJobsPage', () => {
  it('lista solo los trabajos activos (cotización aceptada y solicitud contratada)', () => {
    vi.mocked(useProfessionalQuotations).mockReturnValue({
      quotations: [
        quotation(1, 'ACCEPTED', 'HIRED'),
        quotation(2, 'ACCEPTED', 'COMPLETED'),
        quotation(3, 'SENT', 'OPEN'),
      ],
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    } as never);

    render(
      <MemoryRouter>
        <ProfessionalActiveJobsPage />
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { level: 1, name: 'Trabajos activos' })).toBeInTheDocument();
    expect(screen.getByText('Trabajo 1')).toBeInTheDocument();
    expect(screen.queryByText('Trabajo 2')).not.toBeInTheDocument();
    expect(screen.queryByText('Trabajo 3')).not.toBeInTheDocument();
    expect(useProfessionalQuotations).toHaveBeenCalledWith({ initialFilter: 'ACCEPTED', pageSize: 50 });
  });
});
