/**
 * Formulario de la cuenta bancaria del profesional (US 13): tipo CBU/alias, identificador,
 * titular y CUIT. Valida el formato en el cliente (la validación definitiva es la del backend) y
 * muestra los errores por campo que devuelve el backend. El CUIT guardado nunca se muestra
 * completo: al editar hay que volver a ingresarlo. Pantalla de profesional: azul, sin verde.
 */
import { useEffect, useState } from 'react';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import type { BankAccountType, SaveBankAccountRequest } from '../../types/bankAccount';
import {
  sanitizeCuit,
  validateBankAccount,
  type BankAccountFormErrors,
  type BankAccountFormValues,
} from '../../utils/bankAccountValidation';

export type BankAccountFieldName = keyof BankAccountFormValues;

export interface BankAccountFormProps {
  /** Valores iniciales al editar (el CUIT no se precarga: está enmascarado). */
  readonly initialValues?: Partial<Omit<BankAccountFormValues, 'holderCuit'>>;
  readonly isSubmitting: boolean;
  /** Errores por campo devueltos por el backend. */
  readonly serverFieldErrors?: Partial<Record<BankAccountFieldName, string>>;
  readonly submitLabel?: string;
  readonly onSubmit: (request: SaveBankAccountRequest) => void;
  readonly onCancel?: () => void;
}

const FIELD_NAMES: readonly BankAccountFieldName[] = [
  'accountType',
  'accountIdentifier',
  'holderName',
  'holderCuit',
];

const ACCOUNT_TYPE_OPTIONS: readonly { value: BankAccountType; label: string }[] = [
  { value: 'CBU', label: 'CBU' },
  { value: 'ALIAS', label: 'Alias' },
];

export function BankAccountForm({
  initialValues,
  isSubmitting,
  serverFieldErrors,
  submitLabel = 'Guardar cuenta bancaria',
  onSubmit,
  onCancel,
}: BankAccountFormProps) {
  const [values, setValues] = useState<BankAccountFormValues>({
    accountType: initialValues?.accountType ?? 'CBU',
    accountIdentifier: initialValues?.accountIdentifier ?? '',
    holderName: initialValues?.holderName ?? '',
    holderCuit: '',
  });
  const [touched, setTouched] = useState<ReadonlySet<BankAccountFieldName>>(new Set());
  const [editedSinceServerError, setEditedSinceServerError] = useState<ReadonlySet<BankAccountFieldName>>(
    new Set(),
  );

  // Un error nuevo del backend vuelve a mostrarse aunque el campo ya se hubiera editado antes.
  useEffect(() => {
    setEditedSinceServerError(new Set());
  }, [serverFieldErrors]);

  const clientErrors: BankAccountFormErrors = validateBankAccount(values);

  function errorFor(field: BankAccountFieldName): string | undefined {
    if (touched.has(field) && clientErrors[field]) {
      return clientErrors[field];
    }
    if (!editedSinceServerError.has(field)) {
      return serverFieldErrors?.[field];
    }
    return undefined;
  }

  function update(field: BankAccountFieldName, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
    setEditedSinceServerError((current) => new Set(current).add(field));
  }

  function touch(field: BankAccountFieldName) {
    setTouched((current) => new Set(current).add(field));
  }

  function handleTypeChange(type: BankAccountType) {
    setValues((current) => ({ ...current, accountType: type, accountIdentifier: '' }));
    setEditedSinceServerError((current) => new Set(current).add('accountIdentifier'));
    setTouched((current) => {
      const next = new Set(current);
      next.delete('accountIdentifier');
      return next;
    });
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }
    setTouched(new Set(FIELD_NAMES));
    if (Object.keys(clientErrors).length > 0) {
      return;
    }
    onSubmit({
      accountType: values.accountType,
      accountIdentifier: values.accountIdentifier.trim(),
      holderName: values.holderName.trim(),
      holderCuit: sanitizeCuit(values.holderCuit),
    });
  }

  const isCbu = values.accountType === 'CBU';

  return (
    <form onSubmit={handleSubmit} noValidate aria-label="Cuenta bancaria" data-testid="bank-account-form" className="space-y-5">
      <fieldset disabled={isSubmitting}>
        <legend className="text-sm font-medium text-brand-ink">Tipo de cuenta</legend>
        <div className="mt-2 flex gap-3">
          {ACCOUNT_TYPE_OPTIONS.map((option) => {
            const selected = values.accountType === option.value;
            return (
              <label
                key={option.value}
                className={`flex cursor-pointer items-center gap-2 rounded-mark border px-4 py-2 text-sm font-semibold transition ${
                  selected
                    ? 'border-brand-blue bg-brand-blue-tint text-brand-blue-dark'
                    : 'border-brand-line bg-white text-brand-ink hover:bg-brand-ice'
                }`}
              >
                <input
                  type="radio"
                  name="account-type"
                  value={option.value}
                  checked={selected}
                  onChange={() => handleTypeChange(option.value)}
                  className="h-4 w-4 accent-brand-blue"
                />
                {option.label}
              </label>
            );
          })}
        </div>
      </fieldset>

      <Input
        id="bank-account-identifier"
        label={isCbu ? 'CBU' : 'Alias'}
        required
        value={values.accountIdentifier}
        onChange={(event) => update('accountIdentifier', event.target.value)}
        onBlur={() => touch('accountIdentifier')}
        error={errorFor('accountIdentifier')}
        helperText={isCbu ? '22 dígitos, sin espacios.' : 'Entre 6 y 20 caracteres: letras, números, punto o guion.'}
        inputMode={isCbu ? 'numeric' : 'text'}
        maxLength={isCbu ? 22 : 20}
        autoComplete="off"
        disabled={isSubmitting}
      />

      <Input
        id="bank-account-holder-name"
        label="Titular de la cuenta"
        required
        value={values.holderName}
        onChange={(event) => update('holderName', event.target.value)}
        onBlur={() => touch('holderName')}
        error={errorFor('holderName')}
        helperText="Nombre completo o razón social, entre 2 y 150 caracteres."
        maxLength={150}
        autoComplete="off"
        disabled={isSubmitting}
      />

      <Input
        id="bank-account-holder-cuit"
        label="CUIT del titular"
        required
        value={values.holderCuit}
        onChange={(event) => update('holderCuit', event.target.value)}
        onBlur={() => touch('holderCuit')}
        error={errorFor('holderCuit')}
        helperText="11 dígitos, con o sin guiones. Se guarda cifrado y solo vas a ver una versión enmascarada."
        inputMode="numeric"
        maxLength={13}
        autoComplete="off"
        disabled={isSubmitting}
      />

      <div className="flex flex-wrap justify-end gap-3">
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
            Cancelar
          </Button>
        )}
        <Button type="submit" variant="brand-blue" isLoading={isSubmitting}>
          {isSubmitting ? 'Guardando...' : submitLabel}
        </Button>
      </div>
    </form>
  );
}
