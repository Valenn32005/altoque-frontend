/**
 * Método tarjeta del checkout (US 13): tarjeta visual, formulario validado y chips
 * "Simulá el resultado" (APRO, OTHE, FUND).
 *
 * SEGURIDAD: este componente es el ÚNICO dueño de los datos de tarjeta (número,
 * titular, vencimiento y CVV) y son decorativos. Viven solo en su estado local: hacia
 * afuera únicamente sale el `paymentMethodCode` elegido en el chip. Nunca se guardan
 * (ni `localStorage` ni `sessionStorage`), ni se registran en logs, ni van en la URL, y
 * se descartan al desmontar el componente.
 */
import { useId, useState } from 'react';
import type { PaymentMethodCode } from '../../types/payment';
import {
  formatCardNumber,
  formatExpiryInput,
  validateCardName,
  validateCardNumber,
  validateCvv,
  validateExpiry,
} from '../../utils/cardValidation';
import { Button } from '../ui/Button';
import { CardVisual } from './CardVisual';

/** Códigos que simula la tarjeta de prueba. */
export type CardResultCode = Extract<PaymentMethodCode, 'APRO' | 'OTHE' | 'FUND'>;

const RESULT_CHIPS: readonly { code: CardResultCode; label: string }[] = [
  { code: 'APRO', label: 'Aprobado' },
  { code: 'OTHE', label: 'Rechazado' },
  { code: 'FUND', label: 'Sin fondos' },
];

type CardField = 'number' | 'expiry' | 'name' | 'cvv';
const ALL_FIELDS: readonly CardField[] = ['number', 'expiry', 'name', 'cvv'];

export interface CardPaymentFormProps {
  readonly isSubmitting: boolean;
  /** Etiqueta del botón principal según método y estado. */
  readonly submitLabel: string;
  /** Deshabilita el botón principal (por ejemplo, ante un conflicto de cotización). */
  readonly submitDisabled?: boolean;
  /** Color de acento: verde (cliente) o azul (profesional). */
  readonly accent?: 'green' | 'blue';
  /** Recibe SOLO el código del método: ningún dato de tarjeta sale de este componente. */
  readonly onSubmit: (paymentMethodCode: CardResultCode) => void;
}

const FIELD_BASE =
  'w-full rounded-lg border px-3 py-2 text-sm text-brand-ink shadow-sm transition-colors placeholder:text-brand-muted focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-brand-ice';
const FIELD_OK_GREEN = 'border-brand-line focus:border-brand-green focus:ring-brand-green/30';
const FIELD_OK_BLUE = 'border-brand-line focus:border-brand-blue focus:ring-brand-blue/30';
const FIELD_ERROR = 'border-brand-red focus:border-brand-red focus:ring-brand-red/30';

export function CardPaymentForm({
  isSubmitting,
  submitLabel,
  submitDisabled = false,
  accent = 'green',
  onSubmit,
}: CardPaymentFormProps) {
  const FIELD_OK = accent === 'blue' ? FIELD_OK_BLUE : FIELD_OK_GREEN;
  const [number, setNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [name, setName] = useState('');
  const [cvv, setCvv] = useState('');
  const [result, setResult] = useState<CardResultCode>('APRO');
  const [touched, setTouched] = useState<Partial<Record<CardField, boolean>>>({});
  const baseId = useId();

  const errors: Record<CardField, string | null> = {
    number: validateCardNumber(number),
    expiry: validateExpiry(expiry),
    name: validateCardName(name),
    cvv: validateCvv(cvv),
  };

  const markTouched = (field: CardField) => setTouched((current) => ({ ...current, [field]: true }));

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;
    if (ALL_FIELDS.some((field) => errors[field] !== null)) {
      setTouched({ number: true, expiry: true, name: true, cvv: true });
      return;
    }
    onSubmit(result);
  };

  const fieldProps = (field: CardField, label: string) => {
    const id = `${baseId}-${field}`;
    const error = touched[field] ? errors[field] : null;
    return {
      id,
      error,
      label,
      inputProps: {
        id,
        autoComplete: 'off',
        disabled: isSubmitting,
        'aria-invalid': error ? true : undefined,
        'aria-describedby': error ? `${id}-error` : undefined,
        className: `${FIELD_BASE} ${error ? FIELD_ERROR : FIELD_OK}`,
        onBlur: () => markTouched(field),
      } as const,
    };
  };

  const numberField = fieldProps('number', 'Número de tarjeta');
  const expiryField = fieldProps('expiry', 'Vencimiento');
  const nameField = fieldProps('name', 'Titular');
  const cvvField = fieldProps('cvv', 'CVV');

  const renderField = (
    field: ReturnType<typeof fieldProps>,
    input: React.ReactNode,
  ) => (
    <div className="flex flex-col gap-1">
      <label htmlFor={field.id} className="text-sm font-medium text-brand-ink">
        {field.label}
      </label>
      {input}
      {field.error ? (
        <p id={`${field.id}-error`} className="text-xs font-medium text-brand-red">
          {field.error}
        </p>
      ) : null}
    </div>
  );

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4" data-testid="card-payment-form">
      <CardVisual number={number} name={name} expiry={expiry} accent={accent} />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="sm:col-span-2">
          {renderField(
            numberField,
            <input
              {...numberField.inputProps}
              type="text"
              inputMode="numeric"
              placeholder="1234 5678 9012 3456"
              value={formatCardNumber(number)}
              onChange={(event) => setNumber(event.target.value.replace(/\D/g, '').slice(0, 16))}
              className={`${numberField.inputProps.className} font-mono`}
            />,
          )}
        </div>
        {renderField(
          expiryField,
          <input
            {...expiryField.inputProps}
            type="text"
            inputMode="numeric"
            placeholder="MM/AA"
            maxLength={5}
            value={expiry}
            onChange={(event) => setExpiry(formatExpiryInput(event.target.value))}
            className={`${expiryField.inputProps.className} font-mono`}
          />,
        )}
        <div className="sm:col-span-2">
          {renderField(
            nameField,
            <input
              {...nameField.inputProps}
              type="text"
              placeholder="Como figura en la tarjeta"
              value={name}
              onChange={(event) => setName(event.target.value.toUpperCase())}
            />,
          )}
        </div>
        {renderField(
          cvvField,
          <input
            {...cvvField.inputProps}
            type="text"
            inputMode="numeric"
            placeholder="123"
            maxLength={3}
            value={cvv}
            onChange={(event) => setCvv(event.target.value.replace(/\D/g, '').slice(0, 3))}
            className={`${cvvField.inputProps.className} font-mono`}
          />,
        )}
      </div>

      <fieldset disabled={isSubmitting}>
        <legend className="text-sm font-semibold text-brand-ink">Simulá el resultado</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {RESULT_CHIPS.map((chip) => {
            const selected = result === chip.code;
            return (
              <label
                key={chip.code}
                className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-sm transition focus-within:ring-2 ${accent === 'blue' ? 'focus-within:ring-brand-blue/40' : 'focus-within:ring-brand-green/40'} ${
                  selected
                    ? accent === 'blue'
                      ? 'border-brand-blue bg-brand-blue-tint text-brand-blue-dark'
                      : 'border-brand-green bg-brand-green-tint text-brand-green-dark'
                    : 'border-brand-line bg-white text-brand-ink hover:bg-brand-ice'
                }`}
              >
                <input
                  type="radio"
                  name={`${baseId}-result`}
                  value={chip.code}
                  checked={selected}
                  onChange={() => setResult(chip.code)}
                  className="sr-only"
                />
                <span className="font-mono font-semibold">{chip.code}</span>
                <span className="text-xs">{chip.label}</span>
              </label>
            );
          })}
        </div>
        <p data-testid="card-simulation-notice" className="mt-2 text-xs text-brand-muted">
          Entorno de pruebas: el resultado lo define el chip elegido y los datos de la tarjeta
          no se envían.
        </p>
      </fieldset>

      <Button
        type="submit"
        variant={accent === 'blue' ? 'brand-blue' : 'brand'}
        size="lg"
        className="w-full"
        isLoading={isSubmitting}
        disabled={submitDisabled}
      >
        {submitLabel}
      </Button>
    </form>
  );
}
