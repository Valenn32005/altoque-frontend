import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../context/AuthContext';
import { SESSION_STORAGE_KEY } from '../services/apiClient';
import { bankAccountService } from '../services/bankAccountService';
import { settlementService } from '../services/settlementService';
import type { ProfessionalBankAccount } from '../types/bankAccount';
import {
  SettlementApiError,
  type PagedProfessionalSettlementsResponse,
  type ProfessionalSettlementItem,
} from '../types/settlement';
import { ProfessionalSettlementsPage } from './ProfessionalSettlementsPage';

vi.mock('../services/settlementService', () => ({
  settlementService: { listSettlements: vi.fn() },
}));
vi.mock('../services/bankAccountService', () => ({
  bankAccountService: { getBankAccount: vi.fn() },
}));

const mockedList = vi.mocked(settlementService.listSettlements);
const mockedAccount = vi.mocked(bankAccountService.getBankAccount);

const account: ProfessionalBankAccount = {
  accountType: 'CBU',
  accountIdentifier: '0170099220000067894512',
  holderName: 'Carlos',
  holderCuit: '20-******45-3',
  isVerified: true,
  updatedAt: '2026-11-08T16:00:00Z',
};

const transferred: ProfessionalSettlementItem = {
  id: 1,
  paymentId: 101,
  serviceRequestId: 45,
  serviceRequestTitle: 'Instalación de luminarias LED',
  grossAmount: 15000,
  commissionRate: 0.1,
  commissionAmount: 1500,
  netAmount: 13500,
  directChargeAmount: null,
  totalCollectedAmount: 13500,
  status: 'TRANSFERRED',
  destinationAccountType: 'CBU',
  destinationAccountIdentifier: '0170099220000067894512',
  transferReference: 'SIM-TRF-000001',
  transferredAt: '2026-11-10T15:00:00Z',
  createdAt: '2026-11-10T15:00:00Z',
};

const pending: ProfessionalSettlementItem = {
  ...transferred,
  id: 2,
  serviceRequestTitle: 'Pintura de living',
  grossAmount: 20000,
  commissionAmount: 2000,
  netAmount: 18000,
  status: 'PENDING_TRANSFER',
  destinationAccountType: null,
  destinationAccountIdentifier: null,
  transferReference: null,
  transferredAt: null,
};

function pageOf(content: readonly ProfessionalSettlementItem[], page = 0, totalPages = 1): PagedProfessionalSettlementsResponse {
  return { content, page, size: 10, totalElements: content.length, totalPages };
}

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/mis-liquidaciones']}>
      <AuthProvider>
        <ProfessionalSettlementsPage />
      </AuthProvider>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedAccount.mockResolvedValue(account);
  localStorage.clear();
  localStorage.setItem(
    SESSION_STORAGE_KEY,
    JSON.stringify({
      id: 404,
      fullName: 'Carlos Profesional',
      email: 'pro@altoque.com',
      role: 'PROFESSIONAL',
      token: 'jwt-token-pro',
      authenticatedAt: Date.now(),
    }),
  );
});

describe('ProfessionalSettlementsPage (US 13)', () => {
  it('muestra el estado de carga', () => {
    mockedList.mockReturnValue(new Promise(() => undefined));
    renderPage();

    expect(screen.getByRole('heading', { name: 'Mis liquidaciones' })).toBeInTheDocument();
    expect(screen.getByRole('status', { name: 'Cargando tus liquidaciones' })).toBeInTheDocument();
  });

  it('muestra bruto, comisión (tasa y monto), neto y estado de una liquidación transferida', async () => {
    mockedList.mockResolvedValueOnce(pageOf([transferred]));
    renderPage();

    const item = await screen.findByTestId('settlement-item-1');

    expect(item).toHaveTextContent('Instalación de luminarias LED');
    expect(within(item).getByTestId('settlement-gross')).toHaveTextContent('$ 15.000,00');
    expect(within(item).getByTestId('settlement-rate')).toHaveTextContent('(10 %)');
    expect(within(item).getByTestId('settlement-commission')).toHaveTextContent('− $ 1.500,00');
    expect(within(item).getByTestId('settlement-net')).toHaveTextContent('$ 13.500,00');
    expect(within(item).getByTestId('settlement-status-badge')).toHaveTextContent('Transferida');
    const info = within(item).getByTestId('settlement-transfer-info');
    expect(info).toHaveTextContent('10/11/2026 12:00');
    expect(info).toHaveTextContent('0170099220000067894512');
    expect(info).toHaveTextContent('Referencia: SIM-TRF-000001');
  });

  it('muestra un pago del cliente aún sin liquidar como Pendiente, con la referencia al trabajo', async () => {
    const awaitingRelease: ProfessionalSettlementItem = {
      ...transferred,
      id: null,
      paymentId: 777,
      serviceRequestId: 90,
      serviceRequestTitle: 'Cambio de cañería',
      grossAmount: 30000,
      commissionAmount: 3000,
      netAmount: 27000,
      status: 'PENDING',
      destinationAccountType: null,
      destinationAccountIdentifier: null,
      transferReference: null,
      transferredAt: null,
      createdAt: '2026-11-10T15:00:00Z',
    };
    mockedList.mockResolvedValueOnce(pageOf([awaitingRelease]));
    renderPage();

    const item = await screen.findByTestId('settlement-item-payment-777');

    expect(item).toHaveTextContent('Cambio de cañería');
    expect(within(item).getByTestId('settlement-status-badge')).toHaveTextContent('Pendiente');
    expect(item).toHaveTextContent('Pagado por el cliente el 10/11/2026 12:00');
    expect(within(item).getByTestId('settlement-gross')).toHaveTextContent('$ 30.000,00');
    expect(within(item).getByTestId('settlement-net')).toHaveTextContent('$ 27.000,00');
    expect(within(item).getByTestId('settlement-awaiting-release-info')).toHaveTextContent(
      'El cliente ya pagó este trabajo',
    );
    // No es una liquidación sin transferir: no pide vincular la cuenta ni muestra el aviso global.
    expect(within(item).queryByTestId('settlement-pending-info')).not.toBeInTheDocument();
    expect(within(item).queryByTestId('settlement-transfer-info')).not.toBeInTheDocument();
    expect(screen.queryByTestId('pending-transfer-banner')).not.toBeInTheDocument();
  });

  it('el título ocupa todo el ancho y las liquidaciones van en el ancho de lectura, centradas', async () => {
    mockedList.mockResolvedValueOnce(pageOf([transferred]));
    renderPage();

    const item = await screen.findByTestId('settlement-item-1');
    const title = screen.getByRole('heading', { name: 'Mis liquidaciones' });

    expect(title.closest('.max-w-4xl')).toBeNull();
    expect(item.closest('.max-w-4xl')).not.toBeNull();
    expect(item.closest('.max-w-4xl')).toHaveClass('mx-auto');
  });

  it('cada trabajo muestra lo cobrado por la plataforma, por fuera y la suma total, con el botón para registrarlo', async () => {
    mockedList.mockResolvedValueOnce(
      pageOf([{ ...transferred, directChargeAmount: 4500, totalCollectedAmount: 18000 }]),
    );
    renderPage();

    const item = await screen.findByTestId('settlement-item-1');
    const section = within(item).getByTestId('direct-charge-section');

    expect(within(section).getByTestId('direct-charge-platform')).toHaveTextContent('$ 13.500,00');
    expect(within(section).getByTestId('direct-charge-amount')).toHaveTextContent('$ 4.500,00');
    expect(within(section).getByTestId('direct-charge-total')).toHaveTextContent('$ 18.000,00');
    expect(within(section).getByRole('button', { name: 'Editar monto cobrado' })).toBeInTheDocument();
  });

  it('con un listado sin los campos de cobro por fuera muestra "Sin registrar" y el neto como total, sin "undefined"', async () => {
    const { directChargeAmount, totalCollectedAmount, ...legacy } = transferred;
    expect(directChargeAmount).toBeNull();
    expect(totalCollectedAmount).toBe(13500);
    mockedList.mockResolvedValueOnce(pageOf([legacy as unknown as ProfessionalSettlementItem]));
    renderPage();

    const item = await screen.findByTestId('settlement-item-1');

    expect(within(item).getByTestId('direct-charge-amount')).toHaveTextContent('Sin registrar');
    expect(within(item).getByTestId('direct-charge-total')).toHaveTextContent('$ 13.500,00');
    expect(item.textContent).not.toMatch(/undefined|NaN/);
  });

  it('muestra lo que informa el backend: no recalcula la comisión', async () => {
    mockedList.mockResolvedValueOnce(
      pageOf([{ ...transferred, commissionRate: 0.125, commissionAmount: 1999.99, netAmount: 13000.01 }]),
    );
    renderPage();

    const item = await screen.findByTestId('settlement-item-1');

    expect(within(item).getByTestId('settlement-rate')).toHaveTextContent('(12,5 %)');
    expect(within(item).getByTestId('settlement-commission')).toHaveTextContent('− $ 1.999,99');
    expect(within(item).getByTestId('settlement-net')).toHaveTextContent('$ 13.000,01');
  });

  it('una liquidación sin transferir muestra el aviso con el enlace a la cuenta bancaria', async () => {
    mockedList.mockResolvedValueOnce(pageOf([pending]));
    renderPage();

    const item = await screen.findByTestId('settlement-item-2');

    expect(within(item).getByTestId('settlement-status-badge')).toHaveTextContent('Sin transferir');
    const info = within(item).getByTestId('settlement-pending-info');
    expect(info).toHaveTextContent('Todavía no se transfirió');
    expect(within(info).getByRole('link', { name: 'Vincular mi cuenta' })).toHaveAttribute('href', '/mi-perfil/editar?tab=cuenta-bancaria');
    expect(within(item).queryByTestId('settlement-transfer-info')).not.toBeInTheDocument();
  });

  it('con liquidaciones sin transferir muestra el banner persistente con enlace a la cuenta', async () => {
    mockedList.mockResolvedValueOnce(pageOf([transferred, pending]));
    renderPage();

    const banner = await screen.findByTestId('pending-transfer-banner');

    expect(banner).toHaveTextContent('Tenés fondos pendientes de transferencia');
    expect(banner).toHaveTextContent('Vinculá tu cuenta bancaria para recibir tus cobros acumulados');
    expect(within(banner).getByTestId('pending-transfer-link')).toHaveAttribute('href', '/mi-perfil/editar?tab=cuenta-bancaria');
  });

  it('sin cuenta vinculada y con liquidaciones muestra el banner aunque la página no traiga pendientes', async () => {
    mockedAccount.mockResolvedValue(null);
    mockedList.mockResolvedValueOnce(pageOf([transferred]));
    renderPage();

    expect(await screen.findByTestId('pending-transfer-banner')).toBeInTheDocument();
  });

  it('con todo transferido y cuenta vinculada no muestra el banner', async () => {
    mockedList.mockResolvedValueOnce(pageOf([transferred]));
    renderPage();
    await screen.findByTestId('settlement-item-1');

    expect(screen.queryByTestId('pending-transfer-banner')).not.toBeInTheDocument();
  });

  it('siempre ofrece el enlace a la cuenta bancaria en la cabecera', async () => {
    mockedList.mockResolvedValueOnce(pageOf([transferred]));
    renderPage();
    await screen.findByTestId('settlement-item-1');

    expect(screen.getByTestId('settlements-bank-account-link')).toHaveAttribute('href', '/mi-perfil/editar?tab=cuenta-bancaria');
  });

  it('el estado vacío explica cuándo se generan las liquidaciones', async () => {
    mockedList.mockResolvedValueOnce(pageOf([]));
    renderPage();

    const empty = await screen.findByTestId('settlements-empty');

    expect(empty).toHaveTextContent('Todavía no tenés liquidaciones');
    expect(empty).toHaveTextContent('48 horas');
    expect(screen.queryByRole('navigation', { name: 'Paginación de liquidaciones' })).not.toBeInTheDocument();
  });

  it('el error muestra el mensaje con "Reintentar", que vuelve a cargar', async () => {
    mockedList
      .mockRejectedValueOnce(new SettlementApiError('No pudimos conectar con el servidor.', 'NETWORK_ERROR', undefined, true))
      .mockResolvedValueOnce(pageOf([transferred]));
    renderPage();

    expect(await screen.findByTestId('settlements-error')).toHaveTextContent('No pudimos conectar con el servidor.');
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));

    expect(await screen.findByTestId('settlement-item-1')).toBeInTheDocument();
    expect(screen.queryByTestId('settlements-error')).not.toBeInTheDocument();
  });

  it('pagina con anterior y siguiente', async () => {
    mockedList
      .mockResolvedValueOnce(pageOf([transferred], 0, 2))
      .mockResolvedValueOnce(pageOf([{ ...transferred, id: 77, serviceRequestTitle: 'Otro servicio' }], 1, 2));
    renderPage();
    await screen.findByTestId('settlement-item-1');

    expect(screen.getByRole('button', { name: 'Página anterior' })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'Página siguiente' }));

    expect(await screen.findByTestId('settlement-item-77')).toBeInTheDocument();
    expect(mockedList).toHaveBeenLastCalledWith({ page: 1, size: 10 });
    expect(screen.getByText('Página 2 de 2')).toBeInTheDocument();
  });

  it('usa el azul de marca del profesional y nunca el verde de marca', async () => {
    mockedList.mockResolvedValueOnce(pageOf([transferred, pending]));
    renderPage();
    await screen.findByTestId('settlement-item-1');

    const list = screen.getByRole('list', { name: 'Listado de liquidaciones' });
    expect(list.outerHTML).toMatch(/brand-blue/);
    expect(list.outerHTML).not.toMatch(/brand-green/);
  });
});
