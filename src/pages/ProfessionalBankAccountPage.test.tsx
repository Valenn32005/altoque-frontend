import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../context/AuthContext';
import { SESSION_STORAGE_KEY } from '../services/apiClient';
import { bankAccountService } from '../services/bankAccountService';
import { BankAccountApiError, type ProfessionalBankAccount } from '../types/bankAccount';
import { ProfessionalBankAccountPage } from './ProfessionalBankAccountPage';

vi.mock('../services/bankAccountService', () => ({
  bankAccountService: { getBankAccount: vi.fn(), updateBankAccount: vi.fn() },
}));

const mockedGet = vi.mocked(bankAccountService.getBankAccount);
const mockedUpdate = vi.mocked(bankAccountService.updateBankAccount);

const CBU = '0170099220000067894512';

const account: ProfessionalBankAccount = {
  accountType: 'CBU',
  accountIdentifier: CBU,
  holderName: 'Carlos Gomez',
  holderCuit: '20-******45-3',
  isVerified: true,
  updatedAt: '2026-11-08T16:00:00Z',
};

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/mi-cuenta-bancaria']}>
      <AuthProvider>
        <ProfessionalBankAccountPage />
      </AuthProvider>
    </MemoryRouter>,
  );
}

async function fillAndSubmit(user: ReturnType<typeof userEvent.setup>, cuit = '20-24567845-3') {
  await user.type(screen.getByRole('textbox', { name: /^CBU/ }), CBU);
  await user.type(screen.getByLabelText(/Titular de la cuenta/), 'Carlos Gomez');
  await user.type(screen.getByLabelText(/CUIT del titular/), cuit);
  await user.click(screen.getByRole('button', { name: 'Guardar cuenta bancaria' }));
}

beforeEach(() => {
  vi.clearAllMocks();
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

describe('ProfessionalBankAccountPage (US 13)', () => {
  it('muestra el estado de carga', () => {
    mockedGet.mockReturnValue(new Promise(() => undefined));
    renderPage();

    expect(screen.getByRole('heading', { name: 'Mi cuenta bancaria' })).toBeInTheDocument();
    expect(screen.getByRole('status', { name: 'Cargando tu cuenta bancaria' })).toBeInTheDocument();
  });

  it('sin cuenta (204) muestra el formulario de alta vacío', async () => {
    mockedGet.mockResolvedValueOnce(null);
    renderPage();

    expect(await screen.findByTestId('bank-account-empty')).toBeInTheDocument();
    expect(screen.getByTestId('bank-account-form')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: /^CBU/ })).toHaveValue('');
    expect(screen.queryByTestId('bank-account-card')).not.toBeInTheDocument();
  });

  it('con cuenta la muestra con el CUIT SIEMPRE enmascarado y el badge Verificada', async () => {
    mockedGet.mockResolvedValueOnce(account);
    renderPage();

    expect(await screen.findByTestId('bank-account-card')).toBeInTheDocument();
    expect(screen.getByTestId('bank-account-cuit')).toHaveTextContent('20-******45-3');
    expect(screen.getByTestId('bank-account-identifier')).toHaveTextContent(CBU);
    expect(screen.getByTestId('bank-account-holder')).toHaveTextContent('Carlos Gomez');
    expect(screen.getByTestId('bank-account-verified')).toHaveTextContent('Verificada');
    expect(screen.queryByTestId('bank-account-form')).not.toBeInTheDocument();
    expect(document.body.textContent).not.toContain('20245678453');
  });

  it('enmascara el CUIT aunque el backend lo devolviera completo', async () => {
    mockedGet.mockResolvedValueOnce({ ...account, holderCuit: '20245678453' });
    renderPage();

    expect(await screen.findByTestId('bank-account-cuit')).toHaveTextContent('20-******45-3');
    expect(document.body.textContent).not.toContain('20245678453');
  });

  it('guarda una cuenta nueva, muestra la confirmación y el aviso de liquidaciones transferidas', async () => {
    const user = userEvent.setup();
    mockedGet.mockResolvedValueOnce(null);
    mockedUpdate.mockResolvedValueOnce({ ...account, transferredPendingCount: 2 });
    renderPage();
    await screen.findByTestId('bank-account-form');

    await fillAndSubmit(user);

    expect(mockedUpdate).toHaveBeenCalledWith({
      accountType: 'CBU',
      accountIdentifier: CBU,
      holderName: 'Carlos Gomez',
      holderCuit: '20245678453',
    });
    expect(await screen.findByTestId('bank-account-saved')).toHaveTextContent('Guardamos tu cuenta bancaria.');
    expect(screen.getByTestId('bank-account-transferred')).toHaveTextContent(
      'Se transfirieron automáticamente 2 liquidaciones que estaban pendientes de cobro.',
    );
    expect(within(screen.getByTestId('bank-account-transferred')).getByRole('link', { name: 'Ver mis liquidaciones' })).toHaveAttribute(
      'href',
      '/mis-liquidaciones',
    );
    expect(screen.getByTestId('bank-account-cuit')).toHaveTextContent('20-******45-3');
    expect(screen.queryByTestId('bank-account-form')).not.toBeInTheDocument();
  });

  it('usa el singular cuando se transfirió una sola liquidación y no avisa si fueron cero', async () => {
    const user = userEvent.setup();
    mockedGet.mockResolvedValueOnce(null);
    mockedUpdate.mockResolvedValueOnce({ ...account, transferredPendingCount: 1 });
    const first = renderPage();
    await screen.findByTestId('bank-account-form');
    await fillAndSubmit(user);
    expect(await screen.findByTestId('bank-account-transferred')).toHaveTextContent(
      'Se transfirió automáticamente 1 liquidación que estaba pendiente de cobro.',
    );
    first.unmount();

    mockedGet.mockResolvedValueOnce(null);
    mockedUpdate.mockResolvedValueOnce({ ...account, transferredPendingCount: 0 });
    renderPage();
    await screen.findByTestId('bank-account-form');
    await fillAndSubmit(user);
    expect(await screen.findByTestId('bank-account-saved')).toBeInTheDocument();
    expect(screen.queryByTestId('bank-account-transferred')).not.toBeInTheDocument();
  });

  it('valida en el cliente: un CUIT con dígito verificador inválido no se envía', async () => {
    const user = userEvent.setup();
    mockedGet.mockResolvedValueOnce(null);
    renderPage();
    await screen.findByTestId('bank-account-form');

    await fillAndSubmit(user, '20345678453');

    expect(mockedUpdate).not.toHaveBeenCalled();
    expect(screen.getByText('El CUIT ingresado no es válido.')).toBeInTheDocument();
  });

  it('muestra los errores por campo que devuelve el backend', async () => {
    const user = userEvent.setup();
    mockedGet.mockResolvedValueOnce(null);
    mockedUpdate.mockRejectedValueOnce(
      new BankAccountApiError('El CUIT ingresado no es válido.', 'INVALID_CUIT_FORMAT', 400, false, [
        { field: 'holderCuit', message: 'El CUIT no cumple el algoritmo de verificación.' },
      ]),
    );
    renderPage();
    await screen.findByTestId('bank-account-form');

    await fillAndSubmit(user);

    expect(await screen.findByText('El CUIT no cumple el algoritmo de verificación.')).toBeInTheDocument();
    expect(screen.getByLabelText(/CUIT del titular/)).toHaveAttribute('aria-invalid', 'true');
    expect(screen.queryByTestId('bank-account-saved')).not.toBeInTheDocument();
  });

  it('marca el campo CUIT con "el CUIT no corresponde al DNI" cuando el backend lo rechaza', async () => {
    const user = userEvent.setup();
    mockedGet.mockResolvedValueOnce(null);
    mockedUpdate.mockRejectedValueOnce(
      new BankAccountApiError('El CUIT ingresado no corresponde al DNI del titular de la cuenta', 'CUIT_DNI_MISMATCH', 400, false, [
        { field: 'holderCuit', message: 'El CUIT ingresado no corresponde al DNI del titular de la cuenta' },
      ]),
    );
    renderPage();
    await screen.findByTestId('bank-account-form');

    await fillAndSubmit(user, '20-12345678-6'); // CUIT válido, pero de otro DNI

    const cuitField = screen.getByLabelText(/CUIT del titular/);
    // El mensaje aparece en la alerta y también bajo el campo CUIT.
    expect(await screen.findAllByText('El CUIT ingresado no corresponde al DNI del titular de la cuenta')).toHaveLength(2);
    expect(cuitField).toHaveAttribute('aria-invalid', 'true');
    expect(cuitField).toHaveAccessibleDescription('El CUIT ingresado no corresponde al DNI del titular de la cuenta');
    expect(screen.queryByTestId('bank-account-saved')).not.toBeInTheDocument();
  });

  it('sin DNI registrado informa que hay que cargarlo en el perfil y conserva el formulario', async () => {
    const user = userEvent.setup();
    mockedGet.mockResolvedValueOnce(null);
    mockedUpdate.mockRejectedValueOnce(
      new BankAccountApiError(
        'Registrá tu DNI en tu perfil antes de vincular una cuenta bancaria.',
        'PROFESSIONAL_DNI_REQUIRED',
        409,
      ),
    );
    renderPage();
    await screen.findByTestId('bank-account-form');

    await fillAndSubmit(user);

    expect(await screen.findByTestId('bank-account-save-error')).toHaveTextContent(
      'Registrá tu DNI en tu perfil antes de vincular una cuenta bancaria.',
    );
    expect(screen.getByTestId('bank-account-form')).toBeInTheDocument();
  });

  it('un error sin campos (red o servidor) se muestra como alerta y conserva el formulario', async () => {
    const user = userEvent.setup();
    mockedGet.mockResolvedValueOnce(null);
    mockedUpdate.mockRejectedValueOnce(new BankAccountApiError('No pudimos conectar con el servidor.', 'NETWORK_ERROR', undefined, true));
    renderPage();
    await screen.findByTestId('bank-account-form');

    await fillAndSubmit(user);

    expect(await screen.findByTestId('bank-account-save-error')).toHaveTextContent('No pudimos conectar con el servidor.');
    expect(screen.getByTestId('bank-account-form')).toBeInTheDocument();
  });

  it('"Modificar datos bancarios" abre el formulario precargado sin el CUIT y permite cancelar', async () => {
    const user = userEvent.setup();
    mockedGet.mockResolvedValueOnce(account);
    renderPage();
    await screen.findByTestId('bank-account-card');

    await user.click(screen.getByRole('button', { name: 'Modificar datos bancarios' }));

    expect(screen.getByRole('textbox', { name: /^CBU/ })).toHaveValue(CBU);
    expect(screen.getByLabelText(/Titular de la cuenta/)).toHaveValue('Carlos Gomez');
    expect(screen.getByLabelText(/CUIT del titular/)).toHaveValue('');
    expect(screen.getByText(/volvé a ingresar el CUIT completo/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(screen.getByTestId('bank-account-card')).toBeInTheDocument();
    expect(mockedUpdate).not.toHaveBeenCalled();
  });

  it('403 PROFESSIONAL_PROFILE_NOT_FOUND invita a completar el perfil', async () => {
    mockedGet.mockRejectedValueOnce(new BankAccountApiError('sin perfil', 'PROFESSIONAL_PROFILE_NOT_FOUND', 403));
    renderPage();

    const notice = await screen.findByTestId('bank-account-profile-missing');

    expect(notice).toHaveTextContent('Completá tu perfil profesional');
    expect(within(notice).getByRole('link', { name: 'Ir a completar mi perfil' })).toHaveAttribute('href', '/mi-perfil/editar');
    expect(screen.queryByTestId('bank-account-form')).not.toBeInTheDocument();
  });

  it('un error de carga muestra el mensaje con "Reintentar"', async () => {
    mockedGet
      .mockRejectedValueOnce(new BankAccountApiError('No pudimos conectar con el servidor.', 'NETWORK_ERROR', undefined, true))
      .mockResolvedValueOnce(account);
    renderPage();

    expect(await screen.findByTestId('bank-account-load-error')).toHaveTextContent('No pudimos conectar con el servidor.');
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));

    expect(await screen.findByTestId('bank-account-card')).toBeInTheDocument();
  });

  it('no usa el verde de marca como identidad (pantalla de profesional)', async () => {
    mockedGet.mockResolvedValueOnce(account);
    renderPage();
    await screen.findByTestId('bank-account-card');

    expect(screen.getByTestId('bank-account-card').outerHTML).not.toMatch(/brand-green/);
    await waitFor(() => expect(mockedGet).toHaveBeenCalledTimes(1));
  });
});
