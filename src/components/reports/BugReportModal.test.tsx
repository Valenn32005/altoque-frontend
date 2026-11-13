import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BugReportModal } from './BugReportModal';
import { submitBugReport } from '../../services/bugReportService';

vi.mock('../../services/bugReportService', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../services/bugReportService')>()),
  submitBugReport: vi.fn(),
}));

describe('BugReportModal', () => {
  beforeEach(() => vi.clearAllMocks());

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
