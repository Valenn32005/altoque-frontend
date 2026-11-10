import { fireEvent, render, screen } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { VerCotizacionButton } from './VerCotizacionButton';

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

  it('abre un modal en lugar de navegar cuando la cotización fue aceptada', () => {
    renderButton({ quotationStatus: 'ACCEPTED' });

    expect(
      screen.queryByRole('link', { name: 'Ver cotización' }),
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Ver cotización' }));

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('Este servicio ya está activo')).toBeInTheDocument();
    expect(screen.getByTestId('location')).toHaveTextContent('/cotizaciones');
  });

  it('abre el modal cuando el trabajo está activo aunque la cotización no esté aceptada', () => {
    renderButton({ serviceRequestStatus: 'IN_PROGRESS' });

    fireEvent.click(screen.getByRole('button', { name: 'Ver cotización' }));

    expect(screen.getByText('Este servicio ya está activo')).toBeInTheDocument();
  });

  it('navega al estado del trabajo desde la acción principal del modal', () => {
    renderButton({ quotationStatus: 'ACCEPTED' });

    fireEvent.click(screen.getByRole('button', { name: 'Ver cotización' }));
    fireEvent.click(
      screen.getByRole('button', { name: 'Ver estado del trabajo' }),
    );

    expect(screen.getByTestId('location')).toHaveTextContent('/solicitudes/45');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('cierra el modal con Cancelar sin cambiar de ruta', () => {
    renderButton({ quotationStatus: 'ACCEPTED' });

    fireEvent.click(screen.getByRole('button', { name: 'Ver cotización' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByTestId('location')).toHaveTextContent('/cotizaciones');
  });

  it('cierra el modal con la tecla Escape', () => {
    renderButton({ quotationStatus: 'ACCEPTED' });

    fireEvent.click(screen.getByRole('button', { name: 'Ver cotización' }));
    fireEvent.keyDown(document, { key: 'Escape' });

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('cierra el modal al hacer clic en el fondo', () => {
    renderButton({ quotationStatus: 'ACCEPTED' });

    fireEvent.click(screen.getByRole('button', { name: 'Ver cotización' }));
    const dialog = screen.getByRole('dialog');
    fireEvent.click(dialog.parentElement as HTMLElement);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
