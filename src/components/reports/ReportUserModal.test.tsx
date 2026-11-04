import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ReportUserModal } from './ReportUserModal';
import { reportService, ReportApiError } from '../../services/reportService';
import { useAuth } from '../../hooks/useAuth';
import type { ReportTarget } from '../../types/reports';

vi.mock('../../hooks/useAuth', () => ({
  useAuth: vi.fn(),
}));

vi.mock('../../services/reportService', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../services/reportService')>();
  return {
    ...actual,
    reportService: {
      createReport: vi.fn(),
    },
  };
});

describe('ReportUserModal', () => {
  const targetClient: ReportTarget = { type: 'client', clientId: 123 };
  const mockLogout = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useAuth).mockReturnValue({
      user: {
        id: 1,
        fullName: 'Usuario Actual',
        email: 'user@example.com',
        role: 'CLIENT',
        roles: ['CLIENT'],
        profilePhotoUrl: null,
        token: 'jwt-token',
        authenticatedAt: Date.now(),
      },
      isAuthenticated: true,
      isInitializing: false,
      isAuthenticating: false,
      pendingRoleSelection: null,
      login: vi.fn(),
      loginWithGoogle: vi.fn(),
      logout: mockLogout,
      selectRole: vi.fn(),
      switchRole: vi.fn(),
      establishSession: vi.fn(),
      updateSessionUser: vi.fn(),
    });
    URL.createObjectURL = vi.fn((file: File) => `blob:mock/${file.name}`);
    URL.revokeObjectURL = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('no renderiza nada cuando isOpen es false', () => {
    render(
      <ReportUserModal
        isOpen={false}
        onClose={vi.fn()}
        target={targetClient}
        targetFullName="Juan Pérez"
      />,
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('renderiza con atributos de accesibilidad y datos del reportado', () => {
    render(
      <ReportUserModal
        isOpen={true}
        onClose={vi.fn()}
        target={targetClient}
        targetFullName="Juan Pérez"
      />,
    );

    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeInTheDocument();
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog).toHaveAttribute('aria-labelledby', 'report-modal-title');
    expect(screen.getByRole('heading', { name: 'Reportar usuario' })).toBeInTheDocument();
    expect(screen.getByText('Juan Pérez')).toBeInTheDocument();
  });

  it('deshabilita el botón de enviar mientras no haya motivos seleccionados', () => {
    render(
      <ReportUserModal
        isOpen={true}
        onClose={vi.fn()}
        target={targetClient}
      />,
    );

    const submitBtn = screen.getByRole('button', { name: 'Enviar reporte' });
    expect(submitBtn).toBeDisabled();

    // Seleccionamos un motivo estándar (ej. FRAUDE)
    const fraudeCheckbox = screen.getByRole('checkbox', { name: 'Fraude' });
    fireEvent.click(fraudeCheckbox);

    expect(fraudeCheckbox).toBeChecked();
    expect(submitBtn).not.toBeDisabled();
  });

  it('muestra el campo de texto cuando se marca "Otro" y valida obligatoriedad', () => {
    render(
      <ReportUserModal
        isOpen={true}
        onClose={vi.fn()}
        target={targetClient}
      />,
    );

    expect(screen.queryByLabelText(/Detalle del motivo/i)).not.toBeInTheDocument();

    const otroCheckbox = screen.getByRole('checkbox', { name: /Otro \(escribir detalle\)/i });
    fireEvent.click(otroCheckbox);

    const textarea = screen.getByLabelText(/Detalle del motivo/i);
    expect(textarea).toBeInTheDocument();

    // Sin descripción, submit sigue deshabilitado y muestra mensaje de advertencia
    const submitBtn = screen.getByRole('button', { name: 'Enviar reporte' });
    expect(submitBtn).toBeDisabled();
    expect(
      screen.getByText('La descripción es obligatoria cuando se selecciona "Otro motivo".'),
    ).toBeInTheDocument();

    // Con espacios en blanco únicamente, sigue deshabilitado
    fireEvent.change(textarea, { target: { value: '    ' } });
    expect(submitBtn).toBeDisabled();

    // Escribimos contenido válido
    fireEvent.change(textarea, { target: { value: 'Explicación detallada del caso.' } });
    expect(submitBtn).not.toBeDisabled();
    expect(screen.getByText(/31 \/ 1000/)).toBeInTheDocument();
  });

  it('permite adjuntar fotos y eliminarlas revocando la URL del objeto', () => {
    const { container } = render(
      <ReportUserModal
        isOpen={true}
        onClose={vi.fn()}
        target={targetClient}
      />,
    );

    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
    expect(fileInput).toBeInTheDocument();

    const file1 = new File(['image-bytes-1'], 'foto1.png', { type: 'image/png' });
    const file2 = new File(['image-bytes-2'], 'foto2.jpg', { type: 'image/jpeg' });

    fireEvent.change(fileInput, { target: { files: [file1, file2] } });

    expect(screen.getByText('foto1.png')).toBeInTheDocument();
    expect(screen.getByText('foto2.jpg')).toBeInTheDocument();
    expect(URL.createObjectURL).toHaveBeenCalledTimes(2);

    // Eliminamos la primera foto
    const removeBtn = screen.getByRole('button', { name: 'Quitar foto foto1.png' });
    fireEvent.click(removeBtn);

    expect(screen.queryByText('foto1.png')).not.toBeInTheDocument();
    expect(screen.getByText('foto2.jpg')).toBeInTheDocument();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:mock/foto1.png');
  });

  it('envía el reporte y muestra la pantalla de éxito con autocierre', async () => {
    vi.useFakeTimers();
    vi.mocked(reportService.createReport).mockResolvedValueOnce({
      id: 999,
      reporterId: 1,
      reportedUserId: 123,
      status: 'PENDIENTE',
      reasons: ['FRAUDE'],
      description: null,
      evidenceCount: 0,
      createdAt: '2026-03-30T10:00:00Z',
    });

    const onClose = vi.fn();

    render(
      <ReportUserModal
        isOpen={true}
        onClose={onClose}
        target={targetClient}
      />,
    );

    fireEvent.click(screen.getByRole('checkbox', { name: 'Fraude' }));
    const submitBtn = screen.getByRole('button', { name: 'Enviar reporte' });

    await act(async () => {
      fireEvent.click(submitBtn);
    });

    expect(reportService.createReport).toHaveBeenCalledWith(
      expect.objectContaining({
        reportedClientId: 123,
        reasons: ['FRAUDE'],
      }),
    );

    // Pantalla de éxito
    expect(screen.getByRole('heading', { name: 'Reporte enviado' })).toBeInTheDocument();
    expect(screen.getByText(/El equipo de moderación revisará la denuncia/i)).toBeInTheDocument();

    // Autocierre a los 2.5s
    expect(onClose).not.toHaveBeenCalled();
    act(() => {
      vi.advanceTimersByTime(2500);
    });
    expect(onClose).toHaveBeenCalledTimes(1);

    vi.useRealTimers();
  });

  it('permite cerrar la pantalla de éxito manualmente con el botón Cerrar', async () => {
    vi.mocked(reportService.createReport).mockResolvedValueOnce({
      id: 999,
      reporterId: 1,
      reportedUserId: 123,
      status: 'PENDIENTE',
      reasons: ['FRAUDE'],
      description: null,
      evidenceCount: 0,
      createdAt: '2026-03-30T10:00:00Z',
    });

    const onClose = vi.fn();

    render(
      <ReportUserModal
        isOpen={true}
        onClose={onClose}
        target={targetClient}
      />,
    );

    fireEvent.click(screen.getByRole('checkbox', { name: 'Fraude' }));
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Enviar reporte' }));
    });

    expect(screen.getByRole('heading', { name: 'Reporte enviado' })).toBeInTheDocument();

    const closeBtn = screen.getByRole('button', { name: 'Cerrar' });
    fireEvent.click(closeBtn);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('muestra mensaje de error cuando la API falla con 409', async () => {
    vi.mocked(reportService.createReport).mockRejectedValueOnce(
      new ReportApiError('Ya has reportado a este usuario previamente.', 'REPORT_ALREADY_EXISTS', 409),
    );

    render(
      <ReportUserModal
        isOpen={true}
        onClose={vi.fn()}
        target={targetClient}
      />,
    );

    fireEvent.click(screen.getByRole('checkbox', { name: 'Fraude' }));
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Enviar reporte' }));
    });

    await waitFor(() => {
      expect(
        screen.getByText('Ya has reportado a este usuario previamente.'),
      ).toBeInTheDocument();
    });
  });

  it('se cierra al hacer clic en Cancelar o presionar Escape', () => {
    const onClose = vi.fn();
    const { rerender } = render(
      <ReportUserModal
        isOpen={true}
        onClose={onClose}
        target={targetClient}
      />,
    );

    const cancelBtn = screen.getByRole('button', { name: 'Cancelar' });
    fireEvent.click(cancelBtn);
    expect(onClose).toHaveBeenCalledTimes(1);

    // Escape
    rerender(
      <ReportUserModal
        isOpen={true}
        onClose={onClose}
        target={targetClient}
      />,
    );
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
