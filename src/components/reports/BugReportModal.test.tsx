import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BugReportModal } from './BugReportModal';
import { submitBugReport } from '../../services/bugReportService';
import { useAuth } from '../../hooks/useAuth';

vi.mock('../../services/bugReportService', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../services/bugReportService')>()),
  submitBugReport: vi.fn(),
}));

vi.mock('../../hooks/useAuth', () => ({ useAuth: vi.fn() }));

function mockRole(role: string | undefined) {
  vi.mocked(useAuth).mockReturnValue({
    user: role === undefined ? null : { role },
  } as unknown as ReturnType<typeof useAuth>);
}

describe('BugReportModal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRole('CLIENT');
  });

  it('para el cliente usa el verde de marca (ícono, foco y botón) y nada de azul', () => {
    render(<BugReportModal isOpen onClose={vi.fn()} />);

    const dialog = screen.getByRole('dialog');
    expect(dialog.innerHTML).toMatch(/brand-green/);
    expect(dialog.innerHTML).not.toMatch(/brand-blue/);
    expect(screen.getByRole('button', { name: 'Enviar reporte' })).toHaveClass('bg-brand-green');
  });

  it('para el profesional conserva el azul de marca', () => {
    mockRole('PROFESSIONAL');
    render(<BugReportModal isOpen onClose={vi.fn()} />);

    const dialog = screen.getByRole('dialog');
    expect(dialog.innerHTML).toMatch(/brand-blue/);
    expect(screen.getByRole('button', { name: 'Enviar reporte' })).toHaveClass('bg-brand-blue');
  });

  it('no renderiza nada si está cerrado', () => {
    render(<BugReportModal isOpen={false} onClose={vi.fn()} />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('deshabilita el envío con descripción corta y envía cuando es válida', async () => {
    const user = userEvent.setup();
    vi.mocked(submitBugReport).mockResolvedValue();
    render(<BugReportModal isOpen onClose={vi.fn()} />);

    const submit = screen.getByRole('button', { name: 'Enviar reporte' });
    expect(submit).toBeDisabled();

    await user.type(screen.getByLabelText('¿Qué pasó?'), 'La pantalla se queda en blanco');
    expect(submit).toBeEnabled();
    await user.click(submit);

    await waitFor(() => expect(submitBugReport).toHaveBeenCalledWith('La pantalla se queda en blanco', null));
    expect(await screen.findByRole('status')).toHaveTextContent(/Gracias/);
  });

  it('muestra el error si falla el envío', async () => {
    const user = userEvent.setup();
    vi.mocked(submitBugReport).mockRejectedValue(new Error('Falló el servidor'));
    render(<BugReportModal isOpen onClose={vi.fn()} />);

    await user.type(screen.getByLabelText('¿Qué pasó?'), 'Un error bastante largo');
    await user.click(screen.getByRole('button', { name: 'Enviar reporte' }));

    expect(await screen.findByText('Falló el servidor')).toBeInTheDocument();
  });

  it('rechaza archivos que no son imagen', async () => {
    const user = userEvent.setup({ applyAccept: false });
    render(<BugReportModal isOpen onClose={vi.fn()} />);

    await user.upload(
      screen.getByTestId('bug-screenshot-input'),
      new File(['x'], 'doc.pdf', { type: 'application/pdf' }),
    );
    expect(screen.getByText(/Formato no válido/)).toBeInTheDocument();
  });
});
