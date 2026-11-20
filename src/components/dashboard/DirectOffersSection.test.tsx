import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DirectOffersSection } from './DirectOffersSection';
import { professionalSolicitudService } from '../../services/professionalSolicitudService';
import { resetDirectOffersForTests } from '../../hooks/useDirectOffers';

vi.mock('../../services/professionalSolicitudService', () => ({
  professionalSolicitudService: { listDirectOffers: vi.fn() },
}));

const listDirectOffers = vi.mocked(professionalSolicitudService.listDirectOffers);

function renderSection() {
  return render(
    <MemoryRouter>
      <DirectOffersSection />
    </MemoryRouter>,
  );
}

describe('DirectOffersSection', () => {
  beforeEach(() => {
    listDirectOffers.mockReset();
    resetDirectOffersForTests();
  });

  it('muestra las ofertas directas recibidas', async () => {
    listDirectOffers.mockResolvedValue({
      content: [
        {
          id: 7,
          title: 'Arreglar canilla',
          description: 'Pierde agua',
          tradeCode: 'plomeria',
          tradeName: 'Plomería',
          serviceLocation: 'Palermo, CABA',
          distanceKm: null,
          status: 'OPEN',
          createdAt: '2026-11-07T10:00:00Z',
        },
      ],
      page: 0,
      size: 6,
      totalElements: 1,
      totalPages: 1,
      hasNext: false,
    } as never);

    renderSection();

    expect(await screen.findByText('Arreglar canilla')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Ofertas de trabajo recibidas' })).toBeInTheDocument();
  });

  it('muestra estado vacío sin ofertas', async () => {
    listDirectOffers.mockResolvedValue({
      content: [], page: 0, size: 6, totalElements: 0, totalPages: 0, hasNext: false,
    } as never);

    renderSection();

    expect(await screen.findByText('Todavía no recibiste ofertas de trabajo')).toBeInTheDocument();
  });
});
