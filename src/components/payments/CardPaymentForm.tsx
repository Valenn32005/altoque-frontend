/**
 * Método tarjeta del checkout (US 13): tarjeta visual y formulario validado. El resultado
 * de la pasarela (APRO, OTHE, FUND) lo define el número de tarjeta ingresado.
 *
 * SEGURIDAD: este componente es el ÚNICO dueño de los datos de tarjeta (número,
 * titular, vencimiento y CVV) y son decorativos. Viven solo en su estado local: hacia
 * afuera únicamente sale el `paymentMethodCode` resuelto a partir del número. Nunca se guardan
 * (ni `localStorage` ni `sessionStorage`), ni se registran en logs, ni van en la URL, y
 * se descartan al desmontar el componente.
 */
import { useId, useState } from 'react';
import type { CardResultCode } from '../../utils/cardValidation';
import {
  formatCardNumber,
  formatExpiryInput,
  resolveCardResult,
  validateCardName,
  validateCardNumber,
  validateCvv,
  validateExpiry,
} from '../../utils/cardValidation';
import { Button } from '../ui/Button';
import { CardVisual } from './CardVisual';

export type { CardResultCode };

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
    onSubmit(resolveCardResult(number));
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

      <p data-testid="card-simulation-notice" className="text-xs text-brand-muted">
        Tarjetas de prueba: 3333 3333 3333 3333 aprueba el pago, 1111 1111 1111 1111 lo
        rechaza y 2222 2222 2222 2222 simula fondos insuficientes. Los datos no se envían.
      </p>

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
