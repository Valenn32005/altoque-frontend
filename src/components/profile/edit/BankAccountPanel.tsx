/**
 * Panel de cuenta bancaria vinculada del profesional (US 13): alta y edición de CBU o alias con titular y
 * CUIT. El CUIT se muestra SIEMPRE enmascarado. Al guardar informa cuántas liquidaciones
 * pendientes se transfirieron. Pantalla de profesional: azul, sin verde de marca.
 */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { RefreshCw } from 'lucide-react';
import {
  BankAccountForm,
  type BankAccountFieldName,
} from '../../bankAccount/BankAccountForm';
import { Alert } from '../../ui/Alert';
import { Button } from '../../ui/Button';
import {
  EDIT_PROFILE_PATH,
  PROFESSIONAL_SETTLEMENTS_PATH,
} from '../../../constants/routes';
import { useProfessionalBankAccount } from '../../../hooks/useProfessionalBankAccount';
import type { SaveBankAccountRequest } from '../../../types/bankAccount';
import { ensureMaskedCuit } from '../../../utils/bankAccountValidation';

const FIELD_NAMES: readonly string[] = [
  'accountType',
  'accountIdentifier',
  'holderName',
  'holderCuit',
];

function pendingTransfersMessage(count: number): string {
  return count === 1
    ? 'Se transfirió automáticamente 1 liquidación que estaba pendiente de cobro.'
    : `Se transfirieron automáticamente ${count} liquidaciones que estaban pendientes de cobro.`;
}

export function BankAccountPanel() {
  const {
    loadStatus,
    account,
    loadError,
    saveStatus,
    saveError,
    transferredPendingCount,
    reload,
    save,
    resetSave,
  } = useProfessionalBankAccount();
  const [isEditing, setIsEditing] = useState(false);

  const serverFieldErrors: Partial<Record<BankAccountFieldName, string>> = {};
  for (const fieldError of saveError?.fields ?? []) {
    if (
      FIELD_NAMES.includes(fieldError.field) &&
      serverFieldErrors[fieldError.field as BankAccountFieldName] === undefined
    ) {
      serverFieldErrors[fieldError.field as BankAccountFieldName] =
        fieldError.message;
    }
  }
  const hasFieldErrors = Object.keys(serverFieldErrors).length > 0;

  async function handleSubmit(request: SaveBankAccountRequest) {
    const saved = await save(request);
    if (saved !== null) {
      setIsEditing(false);
    }
  }

  function handleStartEditing() {
    resetSave();
    setIsEditing(true);
  }

  function handleCancelEditing() {
    resetSave();
    setIsEditing(false);
  }

  const showForm = loadStatus === 'ready' && (account === null || isEditing);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-heading text-xl font-bold text-brand-ink">
          Mi cuenta bancaria
        </h2>
        <p className="mt-1 text-sm text-brand-muted">
          Es la cuenta donde vas a recibir tus liquidaciones cuando se acrediten
          los pagos de tus servicios.
        </p>
      </div>

      {loadStatus === 'loading' && (
        <div
          role="status"
          aria-label="Cargando tu cuenta bancaria"
          className="h-48 animate-pulse rounded-card border border-brand-line bg-white"
        />
      )}

      {loadStatus === 'error' &&
        loadError !== null &&
        loadError.code === 'PROFESSIONAL_PROFILE_NOT_FOUND' && (
          <div data-testid="bank-account-profile-missing">
            <Alert variant="warning" title="Completá tu perfil profesional">
              Necesitás completar tu perfil profesional antes de vincular una
              cuenta bancaria.{' '}
              <Link to={EDIT_PROFILE_PATH} className="font-semibold underline">
                Ir a completar mi perfil
              </Link>
            </Alert>
          </div>
        )}

      {loadStatus === 'error' &&
        loadError !== null &&
        loadError.code !== 'PROFESSIONAL_PROFILE_NOT_FOUND' && (
          <div role="alert" data-testid="bank-account-load-error">
            <Alert
              variant="error"
              title="No pudimos cargar tu cuenta bancaria"
              action={
                <Button variant="outline" size="sm" onClick={reload}>
                  <RefreshCw className="mr-2 h-4 w-4" aria-hidden="true" />
                  Reintentar
                </Button>
              }
            >
              {loadError.message}
            </Alert>
          </div>
        )}

      {saveStatus === 'success' && (
        <div
          role="status"
          data-testid="bank-account-saved"
          className="rounded-card border border-brand-blue/30 bg-brand-blue-tint p-4 text-sm text-brand-blue-dark"
        >
          <p className="font-semibold">Guardamos tu cuenta bancaria.</p>
          {transferredPendingCount !== null && transferredPendingCount > 0 && (
            <p className="mt-1" data-testid="bank-account-transferred">
              {pendingTransfersMessage(transferredPendingCount)}{' '}
              <Link
                to={PROFESSIONAL_SETTLEMENTS_PATH}
                className="font-semibold underline"
              >
                Ver mis liquidaciones
              </Link>
            </p>
          )}
        </div>
      )}

      {loadStatus === 'ready' && account === null && !isEditing && (
        <p data-testid="bank-account-empty" className="text-sm text-brand-muted">
          Todavía no vinculaste una cuenta bancaria. Cargala para poder cobrar
          tus servicios.
        </p>
      )}

      {loadStatus === 'ready' && account !== null && !isEditing && (
        <section
          aria-label="Cuenta bancaria vinculada"
          data-testid="bank-account-card"
          className="rounded-card border border-brand-line bg-white p-6 shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-heading text-lg font-bold text-brand-ink">
              Cuenta vinculada
            </h2>
            <span
              data-testid="bank-account-verified"
              className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${
                account.isVerified
                  ? 'bg-brand-blue-tint text-brand-blue-dark'
                  : 'bg-brand-warning-tint text-brand-warning-ink'
              }`}
            >
              {account.isVerified ? 'Verificada' : 'Sin verificar'}
            </span>
          </div>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="font-medium text-brand-muted">Tipo</dt>
              <dd
                data-testid="bank-account-type"
                className="font-semibold text-brand-ink"
              >
                {account.accountType === 'CBU' ? 'CBU' : 'Alias'}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="font-medium text-brand-muted">
                {account.accountType === 'CBU' ? 'CBU' : 'Alias'}
              </dt>
              <dd
                data-testid="bank-account-identifier"
                className="break-all font-semibold text-brand-ink"
              >
                {account.accountIdentifier}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="font-medium text-brand-muted">Titular</dt>
              <dd
                data-testid="bank-account-holder"
                className="font-semibold text-brand-ink"
              >
                {account.holderName}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="font-medium text-brand-muted">CUIT</dt>
              <dd
                data-testid="bank-account-cuit"
                className="font-semibold text-brand-ink"
              >
                {ensureMaskedCuit(account.holderCuit)}
              </dd>
            </div>
          </dl>
          <div className="mt-5">
            <Button variant="outline" onClick={handleStartEditing}>
              Modificar datos bancarios
            </Button>
          </div>
        </section>
      )}

      {showForm && (
        <section
          aria-label={
            account === null
              ? 'Vincular cuenta bancaria'
              : 'Modificar cuenta bancaria'
          }
          className="rounded-card border border-brand-line bg-white p-6 shadow-sm"
        >
          <h2 className="font-heading text-lg font-bold text-brand-ink">
            {account === null
              ? 'Vincular cuenta bancaria'
              : 'Modificar datos bancarios'}
          </h2>
          {account !== null && (
            <p className="mt-1 text-sm text-brand-muted">
              Por seguridad, volvé a ingresar el CUIT completo del titular.
            </p>
          )}

          {saveStatus === 'error' && saveError !== null && (
            <div
              role="alert"
              data-testid="bank-account-save-error"
              className="mt-4"
            >
              <Alert
                variant="error"
                title={
                  hasFieldErrors
                    ? 'Revisá los datos'
                    : 'No pudimos guardar la cuenta'
                }
              >
                {saveError.message}
              </Alert>
            </div>
          )}

          <div className="mt-4">
            <BankAccountForm
              key={account === null ? 'new' : `edit-${account.updatedAt}`}
              initialValues={
                account !== null
                  ? {
                      accountType: account.accountType,
                      accountIdentifier: account.accountIdentifier,
                      holderName: account.holderName,
                    }
                  : undefined
              }
              isSubmitting={saveStatus === 'saving'}
              serverFieldErrors={serverFieldErrors}
              onSubmit={(request) => void handleSubmit(request)}
              onCancel={account !== null ? handleCancelEditing : undefined}
            />
          </div>
        </section>
      )}
    </div>
  );
}
