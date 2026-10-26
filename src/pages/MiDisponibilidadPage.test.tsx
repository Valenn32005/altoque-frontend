import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { MiDisponibilidadPage } from './MiDisponibilidadPage';
import * as useAvailabilityModule from '../hooks/useProfessionalAvailability';
import { AuthProvider } from '../context/AuthContext';
import { authService } from '../services/authService';
import type { UseProfessionalAvailabilityResult } from '../types/professional';

vi.mock('../services/authService', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../services/authService')>();
  return {
    ...actual,
    authService: {
      ...actual.authService,
      getStoredSession: vi.fn(),
      clearSession: vi.fn(),
      saveSession: vi.fn(),
      switchRole: vi.fn(),
    },
  };
});

const mockAuthService = authService as unknown as {
  getStoredSession: ReturnType<typeof vi.fn>;
};

function renderComponent() {
  return render(
    <MemoryRouter>
      <AuthProvider>
        <MiDisponibilidadPage />
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe('MiDisponibilidadPage (US 21)', () => {
  const defaultHookMock: UseProfessionalAvailabilityResult = {
    isActive: false,
    isLoading: false,
    isUpdating: false,
    errorMessage: null,
    successMessage: null,
    toggleAvailability: vi.fn().mockResolvedValue(true),
    dismissSuccessBanner: vi.fn(),
    refetch: vi.fn().mockResolvedValue(undefined),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mockAuthService.getStoredSession.mockReturnValue({
      id: 1,
      fullName: 'Daniel Pérez',
      email: 'daniel@altoque.com',
      role: 'PROFESSIONAL',
      token: 'jwt-token',
      profilePhotoUrl: null,
      authenticatedAt: Date.now(),
    });
  });

  describe('US 1 - Activar disponibilidad para trabajos urgentes (P1)', () => {
    it('muestra el switch desactivado e insignia inactiva en el estado inicial', () => {
      vi.spyOn(useAvailabilityModule, 'useProfessionalAvailability').mockReturnValue({
        ...defaultHookMock,
        isActive: false,
      });

      renderComponent();

      const switchBtn = screen.getByRole('switch', { name: /aceptar trabajos urgentes/i });
      expect(switchBtn).toBeInTheDocument();
      expect(switchBtn).toHaveAttribute('aria-checked', 'false');
      expect(screen.getByText('Inactivo · No recibís urgentes')).toBeInTheDocument();
      expect(
        screen.queryByText(/¡Listo, te activaste para trabajos urgentes!/i),
      ).not.toBeInTheDocument();
    });

    it('llama a toggleAvailability al hacer clic en el switch cuando está inactivo', async () => {
      const toggleMock = vi.fn().mockResolvedValue(true);
      vi.spyOn(useAvailabilityModule, 'useProfessionalAvailability').mockReturnValue({
        ...defaultHookMock,
        isActive: false,
        toggleAvailability: toggleMock,
      });

      renderComponent();
      const user = userEvent.setup();

      const switchBtn = screen.getByRole('switch', { name: /aceptar trabajos urgentes/i });
      await user.click(switchBtn);

      expect(toggleMock).toHaveBeenCalledTimes(1);
    });

    it('renderiza la insignia activa y el banner verde de confirmación cuando isActive es true (US-21B)', () => {
      vi.spyOn(useAvailabilityModule, 'useProfessionalAvailability').mockReturnValue({
        ...defaultHookMock,
        isActive: true,
        successMessage:
          '¡Listo, te activaste para trabajos urgentes! Ahora podés recibir solicitudes urgentes acordes a tu disponibilidad.',
      });

      renderComponent();

      const switchBtn = screen.getByRole('switch', { name: /aceptar trabajos urgentes/i });
      expect(switchBtn).toHaveAttribute('aria-checked', 'true');
      expect(screen.getByText('Activo · Recibís urgentes')).toBeInTheDocument();

      expect(
        screen.getByText('¡Listo, te activaste para trabajos urgentes!'),
      ).toBeInTheDocument();
      expect(
        screen.getByText(
          'Ahora podés recibir solicitudes urgentes acordes a tu disponibilidad.',
        ),
      ).toBeInTheDocument();
    });

    it('permite cerrar el banner de confirmación haciendo clic en el botón de cerrar', async () => {
      const dismissMock = vi.fn();
      vi.spyOn(useAvailabilityModule, 'useProfessionalAvailability').mockReturnValue({
        ...defaultHookMock,
        isActive: true,
        successMessage: '¡Listo, te activaste para trabajos urgentes!',
        dismissSuccessBanner: dismissMock,
      });

      renderComponent();
      const user = userEvent.setup();

      const closeBtn = screen.getByRole('button', { name: /cerrar notificación/i });
      await user.click(closeBtn);

      expect(dismissMock).toHaveBeenCalledTimes(1);
    });
  });

  describe('US 2 - Desactivar disponibilidad para trabajos urgentes (P1)', () => {
    it('llama a toggleAvailability al hacer clic en el switch cuando está activo', async () => {
      const toggleMock = vi.fn().mockResolvedValue(true);
      vi.spyOn(useAvailabilityModule, 'useProfessionalAvailability').mockReturnValue({
        ...defaultHookMock,
        isActive: true,
        toggleAvailability: toggleMock,
      });

      renderComponent();
      const user = userEvent.setup();

      const switchBtn = screen.getByRole('switch', { name: /aceptar trabajos urgentes/i });
      await user.click(switchBtn);

      expect(toggleMock).toHaveBeenCalledTimes(1);
    });

    it('muestra alerta de error cuando errorMessage está presente y permite reintentar', async () => {
      const refetchMock = vi.fn().mockResolvedValue(undefined);
      vi.spyOn(useAvailabilityModule, 'useProfessionalAvailability').mockReturnValue({
        ...defaultHookMock,
        isActive: false,
        errorMessage: 'Fallo de red al comunicarse con el servidor.',
        refetch: refetchMock,
      });

      renderComponent();
      const user = userEvent.setup();

      const errorAlert = screen.getByRole('alert');
      expect(errorAlert).toBeInTheDocument();
      expect(
        screen.getByText('Fallo de red al comunicarse con el servidor.'),
      ).toBeInTheDocument();

      const retryBtn = screen.getByRole('button', { name: /reintentar/i });
      await user.click(retryBtn);

      expect(refetchMock).toHaveBeenCalledTimes(1);
    });

    it('deshabilita el switch durante la actualización o carga para evitar doble clic', () => {
      vi.spyOn(useAvailabilityModule, 'useProfessionalAvailability').mockReturnValue({
        ...defaultHookMock,
        isUpdating: true,
      });

      renderComponent();

      const switchBtn = screen.getByRole('switch', { name: /aceptar trabajos urgentes/i });
      expect(switchBtn).toBeDisabled();
    });
  });

  describe('US 3 - Consulta de estado actual y reglas de funcionamiento (P2)', () => {
    it('renderiza el título principal y subtítulo de la página', () => {
      vi.spyOn(useAvailabilityModule, 'useProfessionalAvailability').mockReturnValue(
        defaultHookMock,
      );

      renderComponent();

      expect(
        screen.getByRole('heading', { level: 1, name: 'Mi disponibilidad' }),
      ).toBeInTheDocument();
      expect(
        screen.getByText('Configurá si querés recibir solicitudes urgentes.'),
      ).toBeInTheDocument();
    });

    it('renderiza el callout azul sobre visibilidad en el sistema con el texto exacto', () => {
      vi.spyOn(useAvailabilityModule, 'useProfessionalAvailability').mockReturnValue(
        defaultHookMock,
      );

      renderComponent();

      expect(screen.getByText(/Visible para el sistema:/i)).toBeInTheDocument();
      expect(
        screen.getByText(
          /cuando un Cliente publica una solicitud urgente, solo se consideran los profesionales que tienen esta opción activada\./i,
        ),
      ).toBeInTheDocument();
    });

    it('renderiza el callout ámbar sobre cotización voluntaria con el texto exacto', () => {
      vi.spyOn(useAvailabilityModule, 'useProfessionalAvailability').mockReturnValue(
        defaultHookMock,
      );

      renderComponent();

      expect(screen.getByText(/no te asigna/i)).toBeInTheDocument();
      expect(
        screen.getByText(
          /trabajos automáticamente\. Siempre decidís vos si cotizar\./i,
        ),
      ).toBeInTheDocument();
    });

    it('renderiza la sección "Cómo funciona" con sus 3 reglas operativas', () => {
      vi.spyOn(useAvailabilityModule, 'useProfessionalAvailability').mockReturnValue(
        defaultHookMock,
      );

      renderComponent();

      expect(
        screen.getByRole('heading', { level: 2, name: 'Cómo funciona' }),
      ).toBeInTheDocument();
      expect(
        screen.getByText('Podés activar o desactivar esta opción cuando quieras.'),
      ).toBeInTheDocument();
      expect(
        screen.getByText('Tu estado se actualiza de inmediato en el sistema.'),
      ).toBeInTheDocument();
      expect(
        screen.getByText('Desactivarlo no afecta las cotizaciones que ya enviaste.'),
      ).toBeInTheDocument();
    });
  });
});
