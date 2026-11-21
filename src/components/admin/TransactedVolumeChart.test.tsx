import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TransactedVolumeChart } from './TransactedVolumeChart';
import { adminService } from '../../services/adminService';

vi.mock('../../services/adminService', () => ({
  adminService: { getTransactedVolume: vi.fn() },
  AdminApiError: class extends Error {},
}));

const getTransactedVolume = vi.mocked(adminService.getTransactedVolume);

describe('TransactedVolumeChart', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getTransactedVolume.mockResolvedValue({
      from: '2026-11-01',
      to: '2026-11-30',
      granularity: 'DAY',
      total: 1500000,
      points: [
        { period: '2026-11-01', amount: 500000 },
        { period: '2026-11-02', amount: 1000000 },
      ],
    });
  });

  it('arranca en el mes actual, por día, y muestra el total y las barras', async () => {
    render(<TransactedVolumeChart />);

    expect(await screen.findByTestId('volume-total')).toHaveTextContent(/1\.500\.000/);
    expect(screen.getByRole('img', { name: /Gráfico de volumen transaccionado/ })).toBeInTheDocument();
    expect(screen.getByTestId('volume-bar-2026-11-01')).toBeInTheDocument();
    expect(getTransactedVolume).toHaveBeenCalledWith(
      expect.objectContaining({ granularity: 'DAY' })
    );
    expect(screen.getByRole('button', { name: 'Mes' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('al elegir Año pide el año completo agrupado por mes', async () => {
    const user = userEvent.setup();
    render(<TransactedVolumeChart />);
    await screen.findByTestId('volume-total');

    await user.click(screen.getByRole('button', { name: 'Año' }));

    const year = new Date().getFullYear();
    await waitFor(() =>
      expect(getTransactedVolume).toHaveBeenLastCalledWith({
        from: `${year}-01-01`,
        to: `${year}-12-31`,
        granularity: 'MONTH',
      })
    );
  });

  it('en Período espera las dos fechas y consulta el rango libre', async () => {
    const user = userEvent.setup();
    render(<TransactedVolumeChart />);
    await screen.findByTestId('volume-total');
    getTransactedVolume.mockClear();

    await user.click(screen.getByRole('button', { name: 'Período' }));
    expect(screen.getByText(/Elegí las fechas/)).toBeInTheDocument();
    expect(getTransactedVolume).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText('Desde'), '2026-01-10');
    await user.type(screen.getByLabelText('Hasta'), '2026-03-20');

    await waitFor(() =>
      expect(getTransactedVolume).toHaveBeenLastCalledWith({ from: '2026-01-10', to: '2026-03-20' })
    );
  });

  it('avisa si "desde" es posterior a "hasta" y no consulta', async () => {
    const user = userEvent.setup();
    render(<TransactedVolumeChart />);
    await screen.findByTestId('volume-total');
    getTransactedVolume.mockClear();

    await user.click(screen.getByRole('button', { name: 'Período' }));
    await user.type(screen.getByLabelText('Desde'), '2026-03-20');
    await user.type(screen.getByLabelText('Hasta'), '2026-01-10');

    expect(screen.getByRole('alert')).toHaveTextContent(/no puede ser posterior/);
    expect(getTransactedVolume).not.toHaveBeenCalled();
  });

  it('si falla muestra el error y permite reintentar', async () => {
    const user = userEvent.setup();
    getTransactedVolume.mockRejectedValueOnce(new Error('boom'));
    render(<TransactedVolumeChart />);

    expect(await screen.findByRole('alert')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Reintentar' }));

    expect(await screen.findByTestId('volume-total')).toHaveTextContent(/1\.500\.000/);
  });
});
