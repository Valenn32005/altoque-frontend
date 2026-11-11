import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminSettingsPage } from './AdminSettingsPage';
import { platformConfigService } from '../../services/platformConfigService';

vi.mock('../../services/platformConfigService', () => ({
  platformConfigService: {
    getCommissionRate: vi.fn(),
    updateCommissionRate: vi.fn(),
  },
  PLATFORM_CONFIG_ERROR_MESSAGES: {
    LOAD: 'No pudimos obtener la comisión de la plataforma. Intentá nuevamente.',
    SAVE: 'No pudimos guardar la comisión de la plataforma. Intentá nuevamente.',
    INVALID: 'La comisión debe ser mayor a 0 % y no superar el 100 %, con hasta dos decimales.',
    SAME_RATE: 'Ingresá un porcentaje distinto a la comisión vigente.',
    MESSAGE_REQUIRED: 'El mensaje para los profesionales es obligatorio.',
  },
  PROFESSIONAL_MESSAGE_MAX_LENGTH: 1000,
}));

vi.mock('../../hooks/useAuth', () => ({
  useAuth: () => ({
    user: { fullName: 'Admin', email: 'admin@altoque.com', role: 'ADMIN' },
    logout: vi.fn(),
  }),
}));

const getCommissionRate = vi.mocked(platformConfigService.getCommissionRate);
const updateCommissionRate = vi.mocked(platformConfigService.updateCommissionRate);

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/admin/configuracion']}>
      <AdminSettingsPage />
    </MemoryRouter>
  );
}

describe('AdminSettingsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getCommissionRate.mockResolvedValue(0.1);
  });

  it('muestra la comisión vigente y marca la pestaña Configuración como activa', async () => {
    renderPage();

    expect(await screen.findByTestId('current-commission')).toHaveTextContent('10%');
    expect(screen.getByLabelText(/Comisión \(%\)/)).toHaveValue('10');
    expect(screen.getByRole('link', { name: 'Configuración' })).toHaveAttribute(
      'aria-current',
      'page'
    );
    expect(screen.getByRole('link', { name: 'Panel' })).not.toHaveAttribute('aria-current');
  });

  it('guarda el porcentaje como fracción junto con el mensaje para los profesionales', async () => {
    const user = userEvent.setup();
    updateCommissionRate.mockResolvedValue(0.125);
    renderPage();

    const field = await screen.findByLabelText(/Comisión \(%\)/);
    await user.clear(field);
    await user.type(field, '12,5');
    const messageField = screen.getByLabelText(/Mensaje para los profesionales/);
    expect(messageField).toBeRequired();
    await user.type(messageField, '  Ajuste por mejoras en la plataforma.  ');
    await user.click(screen.getByRole('button', { name: 'Guardar comisión' }));

    await waitFor(() =>
      expect(updateCommissionRate).toHaveBeenCalledWith(
        0.125,
        'Ajuste por mejoras en la plataforma.'
      )
    );
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Comisión actualizada al 12,5%. Los profesionales recibieron la notificación con tu mensaje.'
    );
    expect(screen.getByTestId('current-commission')).toHaveTextContent('12,5%');
    expect(messageField).toHaveValue('');
  });

  it.each(['', '0', '-5', '100,01', '10,123', 'abc'])(
    'no guarda si el porcentaje es "%s"',
    async (typed) => {
      const user = userEvent.setup();
      renderPage();

      const field = await screen.findByLabelText(/Comisión \(%\)/);
      await user.clear(field);
      if (typed) await user.type(field, typed);
      await user.type(screen.getByLabelText(/Mensaje para los profesionales/), 'Aviso.');
      await user.click(screen.getByRole('button', { name: 'Guardar comisión' }));

      expect(updateCommissionRate).not.toHaveBeenCalled();
      expect(screen.getByRole('alert')).toHaveTextContent(/mayor a 0 % y no superar el 100 %/);
    }
  );

  it.each(['', '   '])('no guarda si el mensaje para los profesionales es "%s"', async (typed) => {
    const user = userEvent.setup();
    renderPage();

    const field = await screen.findByLabelText(/Comisión \(%\)/);
    await user.clear(field);
    await user.type(field, '20');
    if (typed) await user.type(screen.getByLabelText(/Mensaje para los profesionales/), typed);
    await user.click(screen.getByRole('button', { name: 'Guardar comisión' }));

    expect(updateCommissionRate).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent(
      'El mensaje para los profesionales es obligatorio.'
    );
  });

  it('no guarda si el porcentaje es igual a la comisión vigente', async () => {
    const user = userEvent.setup();
    renderPage();

    await screen.findByLabelText(/Comisión \(%\)/);
    await user.type(screen.getByLabelText(/Mensaje para los profesionales/), 'Aviso.');
    await user.click(screen.getByRole('button', { name: 'Guardar comisión' }));

    expect(updateCommissionRate).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Ingresá un porcentaje distinto a la comisión vigente.'
    );
  });

  it('muestra el error del backend si no se pudo guardar y conserva la comisión y el mensaje', async () => {
    const user = userEvent.setup();
    updateCommissionRate.mockRejectedValue(new Error('No tenés permiso de administrador.'));
    renderPage();

    const field = await screen.findByLabelText(/Comisión \(%\)/);
    await user.clear(field);
    await user.type(field, '20');
    const messageField = screen.getByLabelText(/Mensaje para los profesionales/);
    await user.type(messageField, 'Aviso.');
    await user.click(screen.getByRole('button', { name: 'Guardar comisión' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('No tenés permiso de administrador.');
    expect(screen.getByTestId('current-commission')).toHaveTextContent('10%');
    expect(messageField).toHaveValue('Aviso.');
  });

  it('si falla la carga muestra el error y permite reintentar', async () => {
    const user = userEvent.setup();
    getCommissionRate.mockRejectedValueOnce(new Error('No pudimos obtener la comisión.'));
    renderPage();

    expect(await screen.findByRole('alert')).toHaveTextContent('No pudimos obtener la comisión.');
    expect(screen.queryByLabelText(/Comisión \(%\)/)).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByTestId('current-commission')).toHaveTextContent('10%');
  });
});
