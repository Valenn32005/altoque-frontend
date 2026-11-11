import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { ProfessionalQuotationCard } from './ProfessionalQuotationCard';
import type { ProfessionalQuotationSummary } from '../../types/quotation';

function createQuotation(
  client: ProfessionalQuotationSummary['client'],
): ProfessionalQuotationSummary {
  return {
    id: 10,
    amount: 15000,
    estimatedMinutes: 90,
    status: 'SENT',
    createdAt: '2026-11-01T12:00:00Z',
    serviceRequest: {
      id: 7,
      title: 'Pérdida de agua',
      status: 'IN_QUOTATION',
    },
    client,
  };
}

function renderCard(quotation: ProfessionalQuotationSummary): void {
  render(
    <MemoryRouter>
      <ProfessionalQuotationCard quotation={quotation} onOpenDetail={() => {}} />
    </MemoryRouter>,
  );
}

describe('ProfessionalQuotationCard', () => {
  it('muestra la miniatura del cliente que hizo la solicitud', () => {
    renderCard(
      createQuotation({
        id: 3,
        fullName: 'Ana Martínez',
        profilePhotoUrl: 'https://cdn.altoque.com/ana.jpg',
      }),
    );

    expect(screen.getByTestId('user-avatar')).toHaveAttribute(
      'src',
      'https://cdn.altoque.com/ana.jpg',
    );
    expect(screen.getByText('Cliente: Ana Martínez')).toBeInTheDocument();
  });

  it('cae a las iniciales cuando el cliente no tiene foto', () => {
    renderCard(
      createQuotation({
        id: 3,
        fullName: 'Ana Martínez',
        profilePhotoUrl: null,
      }),
    );

    expect(screen.getByTestId('user-avatar')).toHaveTextContent('AM');
  });
});
