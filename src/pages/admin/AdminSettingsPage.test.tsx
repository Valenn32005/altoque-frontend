import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminSettingsPage } from './AdminSettingsPage';
import { platformConfigService } from '../../services/platformConfigService';
import type { SubscriptionPlan } from '../../types/subscription';

vi.mock('../../services/platformConfigService', () => ({
  platformConfigService: {
    getCommissionRate: vi.fn(),
    updateCommissionRate: vi.fn(),
    getPremiumPlans: vi.fn(),
    updatePlanPrices: vi.fn(),
  },
  PLATFORM_CONFIG_ERROR_MESSAGES: {
    LOAD: 'No pudimos obtener la comisión de la plataforma. Intentá nuevamente.',
    SAVE: 'No pudimos guardar la comisión de la plataforma. Intentá nuevamente.',
    INVALID: 'La comisión debe ser mayor a 0 % y no superar el 100 %, con hasta dos decimales.',
    SAME_RATE: 'Ingresá un porcentaje distinto a la comisión vigente.',
    PLANS_LOAD: 'No pudimos obtener los planes premium. Intentá nuevamente.',
    PLANS_SAVE: 'No pudimos guardar los precios de los planes premium. Intentá nuevamente.',
    PLANS_INVALID:
      'Cada plan premium necesita un precio mensual y uno anual mayores a 0, con hasta dos decimales.',
    PLANS_SAME: 'Modificá al menos un precio para guardar los cambios.',
  },
}));

vi.mock('../../hooks/useAuth', () => ({
  useAuth: () => ({
    user: { fullName: 'Admin', email: 'admin@altoque.com', role: 'ADMIN' },
    logout: vi.fn(),
  }),
}));

const getCommissionRate = vi.mocked(platformConfigService.getCommissionRate);
const updateCommissionRate = vi.mocked(platformConfigService.updateCommissionRate);
const getPremiumPlans = vi.mocked(platformConfigService.getPremiumPlans);
const updatePlanPrices = vi.mocked(platformConfigService.updatePlanPrices);

function plan(code: 'PRO' | 'MAX', name: string, monthly: number, annual: number): SubscriptionPlan {
  return {
    code,
    name,
    description: null,
    monthlyPrice: monthly,
    annualPrice: annual,
    maxTrades: null,
    visitCommissionDiscountPct: 0,
    searchPriorityWeight: 1,
    hasEarlyAlerts: false,
    hasUrgentPriority: false,
    hasMetricsDashboard: false,
    badge: code,
  };
}

const PLANS = [plan('PRO', 'Plan Pro', 10000, 100000), plan('MAX', 'Plan Max', 20000, 200000)];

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
    getPremiumPlans.mockResolvedValue(PLANS);
  });

  it('el botón del header se llama "Configuración de precios" y está activo', async () => {
    renderPage();

    expect(await screen.findByTestId('current-commission')).toHaveTextContent('10%');
    expect(screen.getByRole('link', { name: 'Configuración de precios' })).toHaveAttribute(
      'aria-current',
      'page'
    );
    expect(screen.getByRole('heading', { name: 'Configuración de precios' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Panel' })).not.toHaveAttribute('aria-current');
  });

  it('ya no pide un mensaje para los profesionales: el aviso es automático', async () => {
    renderPage();

    await screen.findByLabelText(/Comisión \(%\)/);
    expect(screen.queryByLabelText(/Mensaje para los profesionales/)).not.toBeInTheDocument();
  });

  describe('comisión', () => {
    it('pide doble confirmación y recién después guarda el porcentaje como fracción', async () => {
      const user = userEvent.setup();
      updateCommissionRate.mockResolvedValue(0.125);
      renderPage();

      const field = await screen.findByLabelText(/Comisión \(%\)/);
      await user.clear(field);
      await user.type(field, '12,5');
      await user.click(screen.getByRole('button', { name: 'Guardar comisión' }));

      const dialog = await screen.findByRole('dialog');
      expect(within(dialog).getByText('Paso 1 de 2')).toBeInTheDocument();
      expect(dialog).toHaveTextContent('10%');
      expect(dialog).toHaveTextContent('12,5%');
      expect(updateCommissionRate).not.toHaveBeenCalled();

      await user.click(within(dialog).getByRole('button', { name: 'Continuar' }));
      expect(within(dialog).getByText('Paso 2 de 2')).toBeInTheDocument();
      expect(updateCommissionRate).not.toHaveBeenCalled();

      await user.click(
        within(dialog).getByRole('button', { name: 'Sí, cambiar comisión y notificar' })
      );

      await waitFor(() => expect(updateCommissionRate).toHaveBeenCalledWith(0.125));
      expect(await screen.findByRole('status')).toHaveTextContent(
        'Comisión actualizada al 12,5%. Los profesionales recibieron la notificación.'
      );
      expect(screen.getByTestId('current-commission')).toHaveTextContent('12,5%');
    });

    it('cancelar en cualquier paso no guarda nada', async () => {
      const user = userEvent.setup();
      renderPage();

      const field = await screen.findByLabelText(/Comisión \(%\)/);
      await user.clear(field);
      await user.type(field, '20');
      await user.click(screen.getByRole('button', { name: 'Guardar comisión' }));

      let dialog = await screen.findByRole('dialog');
      await user.click(within(dialog).getByRole('button', { name: 'Continuar' }));
      await user.click(within(dialog).getByRole('button', { name: 'Volver' }));
      expect(within(dialog).getByText('Paso 1 de 2')).toBeInTheDocument();
      await user.click(within(dialog).getByRole('button', { name: 'Cancelar' }));

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(updateCommissionRate).not.toHaveBeenCalled();

      await user.click(screen.getByRole('button', { name: 'Guardar comisión' }));
      dialog = await screen.findByRole('dialog');
      expect(within(dialog).getByText('Paso 1 de 2')).toBeInTheDocument();
    });

    it.each(['', '0', '-5', '100,01', '10,123', 'abc'])(
      'no abre la confirmación si el porcentaje es "%s"',
      async (typed) => {
        const user = userEvent.setup();
        renderPage();

        const field = await screen.findByLabelText(/Comisión \(%\)/);
        await user.clear(field);
        if (typed) await user.type(field, typed);
        await user.click(screen.getByRole('button', { name: 'Guardar comisión' }));

        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
        expect(updateCommissionRate).not.toHaveBeenCalled();
        expect(screen.getByRole('alert')).toHaveTextContent(/mayor a 0 % y no superar el 100 %/);
      }
    );

    it('no abre la confirmación si el porcentaje es igual a la comisión vigente', async () => {
      const user = userEvent.setup();
      renderPage();

      await screen.findByLabelText(/Comisión \(%\)/);
      await user.click(screen.getByRole('button', { name: 'Guardar comisión' }));

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Ingresá un porcentaje distinto a la comisión vigente.'
      );
    });

    it('muestra el error del backend si no se pudo guardar y conserva la comisión', async () => {
      const user = userEvent.setup();
      updateCommissionRate.mockRejectedValue(new Error('No tenés permiso de administrador.'));
      renderPage();

      const field = await screen.findByLabelText(/Comisión \(%\)/);
      await user.clear(field);
      await user.type(field, '20');
      await user.click(screen.getByRole('button', { name: 'Guardar comisión' }));
      const dialog = await screen.findByRole('dialog');
      await user.click(within(dialog).getByRole('button', { name: 'Continuar' }));
      await user.click(
        within(dialog).getByRole('button', { name: 'Sí, cambiar comisión y notificar' })
      );

      expect(await screen.findByText('No tenés permiso de administrador.')).toBeInTheDocument();
      expect(screen.getByTestId('current-commission')).toHaveTextContent('10%');
    });

    it('si falla la carga muestra el error y permite reintentar', async () => {
      const user = userEvent.setup();
      getCommissionRate.mockRejectedValueOnce(new Error('No pudimos obtener la comisión.'));
      renderPage();

      expect(await screen.findByText('No pudimos obtener la comisión.')).toBeInTheDocument();
      expect(screen.queryByLabelText(/Comisión \(%\)/)).not.toBeInTheDocument();

      const retryButtons = screen.getAllByRole('button', { name: 'Reintentar' });
      await user.click(retryButtons[0]);
      expect(await screen.findByTestId('current-commission')).toHaveTextContent('10%');
    });
  });

  describe('planes premium', () => {
    it('muestra todos los planes premium en un solo formulario', async () => {
      renderPage();

      expect(await screen.findByLabelText('Precio mensual ($)', { selector: '#admin-plan-PRO-monthly' }))
        .toHaveValue('10000');
      expect(screen.getByLabelText('Precio anual ($)', { selector: '#admin-plan-PRO-annual' })).toHaveValue(
        '100000'
      );
      expect(screen.getByLabelText('Precio mensual ($)', { selector: '#admin-plan-MAX-monthly' })).toHaveValue(
        '20000'
      );
      expect(screen.getAllByRole('button', { name: 'Guardar precios de los planes' })).toHaveLength(1);
    });

    it('guarda todos los precios juntos recién después de la doble confirmación', async () => {
      const user = userEvent.setup();
      updatePlanPrices.mockResolvedValue([
        plan('PRO', 'Plan Pro', 12500, 100000),
        plan('MAX', 'Plan Max', 20000, 200000),
      ]);
      renderPage();

      const proMonthly = await screen.findByLabelText('Precio mensual ($)', {
        selector: '#admin-plan-PRO-monthly',
      });
      await user.clear(proMonthly);
      await user.type(proMonthly, '12500');
      await user.click(screen.getByRole('button', { name: 'Guardar precios de los planes' }));

      const dialog = await screen.findByRole('dialog');
      expect(within(dialog).getByText('Paso 1 de 2')).toBeInTheDocument();
      expect(dialog).toHaveTextContent('Plan Pro');
      expect(dialog).toHaveTextContent('Plan Max');
      expect(updatePlanPrices).not.toHaveBeenCalled();

      await user.click(within(dialog).getByRole('button', { name: 'Continuar' }));
      expect(updatePlanPrices).not.toHaveBeenCalled();
      await user.click(
        within(dialog).getByRole('button', { name: 'Sí, cambiar precios y notificar' })
      );

      await waitFor(() =>
        expect(updatePlanPrices).toHaveBeenCalledWith([
          { code: 'PRO', monthlyPrice: 12500, annualPrice: 100000 },
          { code: 'MAX', monthlyPrice: 20000, annualPrice: 200000 },
        ])
      );
      expect(
        await screen.findByText('Precios actualizados. Los profesionales recibieron la notificación.')
      ).toBeInTheDocument();
    });

    it('no abre la confirmación si no cambió ningún precio', async () => {
      const user = userEvent.setup();
      renderPage();

      await screen.findByLabelText('Precio mensual ($)', { selector: '#admin-plan-PRO-monthly' });
      await user.click(screen.getByRole('button', { name: 'Guardar precios de los planes' }));

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(screen.getByText('Modificá al menos un precio para guardar los cambios.')).toBeInTheDocument();
      expect(updatePlanPrices).not.toHaveBeenCalled();
    });

    it('no abre la confirmación si falta algún precio', async () => {
      const user = userEvent.setup();
      renderPage();

      const proAnnual = await screen.findByLabelText('Precio anual ($)', {
        selector: '#admin-plan-PRO-annual',
      });
      await user.clear(proAnnual);
      await user.click(screen.getByRole('button', { name: 'Guardar precios de los planes' }));

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(screen.getByText(/necesita un precio mensual y uno anual/)).toBeInTheDocument();
      expect(updatePlanPrices).not.toHaveBeenCalled();
    });
  });
});
