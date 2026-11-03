import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ClientQuotationSortFilter } from './ClientQuotationSortFilter';

describe('ClientQuotationSortFilter (US 08)', () => {
  it('renderiza selector de ordenamiento y tabs de estado', () => {
    render(
      <ClientQuotationSortFilter
        currentSort="DATE_DESC"
        currentStatus="ALL"
        onSortChange={vi.fn()}
        onStatusChange={vi.fn()}
      />,
    );

    expect(screen.getByLabelText('Ordenar por:')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Todas' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Recibidas' })).toBeInTheDocument();
  });

  it('dispara onSortChange al seleccionar un nuevo criterio', () => {
    const handleSortChange = vi.fn();
    render(
      <ClientQuotationSortFilter
        currentSort="DATE_DESC"
        currentStatus="ALL"
        onSortChange={handleSortChange}
        onStatusChange={vi.fn()}
      />,
    );

    fireEvent.change(screen.getByLabelText('Ordenar por:'), {
      target: { value: 'PRICE_ASC' },
    });

    expect(handleSortChange).toHaveBeenCalledWith('PRICE_ASC');
  });

  it('dispara onStatusChange al presionar un tab de estado', () => {
    const handleStatusChange = vi.fn();
    render(
      <ClientQuotationSortFilter
        currentSort="DATE_DESC"
        currentStatus="ALL"
        onSortChange={vi.fn()}
        onStatusChange={handleStatusChange}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Recibidas' }));
    expect(handleStatusChange).toHaveBeenCalledWith('SENT');
  });
});
