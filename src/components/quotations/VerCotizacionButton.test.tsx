import { fireEvent, render, screen } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { VerCotizacionButton } from './VerCotizacionButton';

// El detalle real consulta el servidor: aquí solo importa que se abra con la cotización correcta.
vi.mock('./ProfessionalQuotationDetailModal', () => ({
  ProfessionalQuotationDetailModal: ({
    quotationId,
    onClose,
  }: {
    quotationId: number | null;
    onClose: () => void;
  }) =>
    quotationId === null ? null : (
      <div role="dialog" aria-label="Detalle de la cotización">
        Detalle de la cotización {quotationId}
        <button type="button" onClick={onClose}>
          Cerrar
        </button>
      </div>
    ),
}));

function LocationProbe() {
  const location = useLocation();
  return <p data-testid="location">{location.pathname}</p>;
}

function renderButton(
  props: Partial<ComponentProps<typeof VerCotizacionButton>> = {},
) {
  render(
    <MemoryRouter initialEntries={['/cotizaciones']}>
      <Routes>
        <Route
          path="*"
          element={
            <>
              <LocationProbe />
              <VerCotizacionButton
                quotationId={101}
                serviceRequestId={45}
                quotationStatus="SENT"
                serviceRequestStatus="IN_QUOTATION"
                {...props}
              >
                Ver cotización
              </VerCotizacionButton>
            </>
          }
        />
      </Routes>
    </MemoryRouter>,
  );
}

describe('VerCotizacionButton', () => {
  it('navega al detalle de la solicitud cuando la cotización no está aceptada', () => {
    renderButton();

    const link = screen.getByRole('link', { name: 'Ver cotización' });
    expect(link).toHaveAttribute('href', '/solicitudes/45');

    fireEvent.click(link);
    expect(screen.getByTestId('location')).toHaveTextContent('/solicitudes/45');
  });

  it('respeta el destino `to` cuando se indica explícitamente', () => {
    renderButton({ to: '/profesional/solicitudes/45' });

    expect(
      screen.getByRole('link', { name: 'Ver cotización' }),
    ).toHaveAttribute('href', '/profesional/solicitudes/45');
  });

  it('abre directo el detalle de la cotización cuando fue aceptada, sin diálogos intermedios', () => {
    renderButton({ quotationStatus: 'ACCEPTED' });

    expect(
      screen.queryByRole('link', { name: 'Ver cotización' }),
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Ver cotización' }));

    expect(screen.getByRole('dialog', { name: 'Detalle de la cotización' })).toHaveTextContent(
      'Detalle de la cotización 101',
    );
    expect(screen.queryByText('Este servicio ya está activo')).not.toBeInTheDocument();
    expect(screen.getByTestId('location')).toHaveTextContent('/cotizaciones');
  });

  it('abre el detalle cuando el trabajo está activo aunque la cotización no esté aceptada', () => {
    renderButton({ serviceRequestStatus: 'IN_PROGRESS' });

    fireEvent.click(screen.getByRole('button', { name: 'Ver cotización' }));

    expect(screen.getByRole('dialog', { name: 'Detalle de la cotización' })).toBeInTheDocument();
  });

  it('cierra el detalle sin cambiar de ruta', () => {
    renderButton({ quotationStatus: 'ACCEPTED' });

    fireEvent.click(screen.getByRole('button', { name: 'Ver cotización' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByTestId('location')).toHaveTextContent('/cotizaciones');
  });
});
