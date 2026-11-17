import { useId, useState } from 'react';
import type { ClipboardEvent, FormEvent } from 'react';
import type {
  GoogleAuthState,
  GoogleIdentity,
  GoogleNotice,
  GoogleStatus,
  ProfessionalAccountValues,
  ProfessionalFieldErrors,
  TradesCatalogState,
} from '../../../types/professionalRegistration';
import { sanitizeDni, validateDni } from '../../../utils/dni';
import {
  normalizeEmail,
  normalizeName,
  validateEmail,
  validateName,
  validatePassword,
  validateTrades,
} from '../../../utils/professionalRegistration';
import { PasswordRequirementList } from '../PasswordRequirementList';
import { GoogleRegisterButton } from './GoogleRegisterButton';
import { TradeMultiSelect } from './TradeMultiSelect';
import { TradeLimitNotice } from '../../plans/TradeLimitNotice';

type AccountField = 'full_name' | 'email' | 'password' | 'dni';

export interface ProfessionalAccountStepProps {
  values: ProfessionalAccountValues;
  errors: ProfessionalFieldErrors;
  catalog: TradesCatalogState;
  selectedCodes: string[];
  method: 'email' | 'google';
  google: GoogleAuthState;
  onChange: (field: AccountField, value: string) => void;
  onBlur: (field: AccountField) => void;
  onToggleTrade: (code: string) => void;
  onRetryCatalog: () => void;
  onContinue: () => void;
  onGoogleIdentity: (idToken: string, identity: GoogleIdentity) => void;
  onGoogleStatusChange: (status: GoogleStatus, notice?: GoogleNotice | null) => void;
  googleNotice?: GoogleNotice | null;
  /** US 30: tope fijo del Plan Estándar en el registro. */
  maxTrades?: number | null;
}

export function ProfessionalAccountStep({
  values,
  errors,
  catalog,
  selectedCodes,
  method,
  google,
  onChange,
  onBlur,
  onToggleTrade,
  onRetryCatalog,
  onContinue,
  onGoogleIdentity,
  onGoogleStatusChange,
  googleNotice = null,
  maxTrades = null,
}: ProfessionalAccountStepProps) {
  const idPrefix = useId();
  const [showPassword, setShowPassword] = useState(false);
  const [localErrors, setLocalErrors] = useState<ProfessionalFieldErrors>({});

  const identityLocked = method === 'google' && google.identityLocked;
  const mergedErrors: ProfessionalFieldErrors = { ...localErrors, ...errors };

  const updateField = (field: AccountField, value: string) => {
    setLocalErrors((current) => ({ ...current, [field]: undefined }));
    onChange(field, value);
  };

  const handleDniChange = (value: string) => {
    updateField('dni', sanitizeDni(value));
  };

  const handleDniPaste = (event: ClipboardEvent<HTMLInputElement>) => {
    const pasted = event.clipboardData?.getData('text') ?? '';
    if (!pasted) {
      return;
    }

    event.preventDefault();
    const input = event.currentTarget;
    const start = input.selectionStart ?? values.dni.length;
    const end = input.selectionEnd ?? start;
    const next = sanitizeDni(
      `${values.dni.slice(0, start)}${pasted}${values.dni.slice(end)}`,
    );
    updateField('dni', next);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const nextErrors: ProfessionalFieldErrors = {
      full_name: validateName(values.full_name),
      email: identityLocked ? '' : validateEmail(values.email),
      password: validatePassword(values.password),
      dni: validateDni(values.dni),
      trades: validateTrades(selectedCodes),
    };

    setLocalErrors(nextErrors);

    if (Object.values(nextErrors).some(Boolean)) {
      return;
    }

    onContinue();
  };

  const nameErrorId = `${idPrefix}-name-error`;
  const emailErrorId = `${idPrefix}-email-error`;
  const passwordErrorId = `${idPrefix}-password-error`;
  const dniErrorId = `${idPrefix}-dni-error`;
  const dniHintId = `${idPrefix}-dni-hint`;

  return (
    <form className="card" onSubmit={handleSubmit} noValidate>
      <h2>Datos de cuenta</h2>
      <p className="sub">
        Elegí los oficios que realizás. Después vas a completar una declaración jurada.
      </p>

      <GoogleRegisterButton
        status={google.status}
        notice={googleNotice}
        onIdentity={onGoogleIdentity}
        onStatusChange={onGoogleStatusChange}
      />

      <div className="or">
        <span>o completá tus datos</span>
      </div>

      <label className="fl" htmlFor={`${idPrefix}-full-name`}>
        {identityLocked ? 'Nombre de tu cuenta de Google' : 'Nombre completo'}
        <input
          id={`${idPrefix}-full-name`}
          type="text"
          name="full_name"
          value={values.full_name}
          onChange={(event) => updateField('full_name', event.target.value)}
          onBlur={() => onBlur('full_name')}
          placeholder="Ej: Ana Pérez"
          autoComplete="name"
          readOnly={identityLocked}
          aria-readonly={identityLocked ? 'true' : undefined}
          aria-label="Nombre completo"
          aria-invalid={Boolean(mergedErrors.full_name)}
          aria-describedby={mergedErrors.full_name ? nameErrorId : undefined}
        />
      </label>
      {mergedErrors.full_name && (
        <p className="err" id={nameErrorId} role="alert">
          {mergedErrors.full_name}
        </p>
      )}

      <label className="fl" htmlFor={`${idPrefix}-email`}>
        {identityLocked ? 'Email de tu cuenta de Google' : 'Email'}
        <input
          id={`${idPrefix}-email`}
          type="email"
          name="email"
          value={values.email}
          onChange={(event) => updateField('email', event.target.value)}
          onBlur={() => onBlur('email')}
          placeholder="nombre@email.com"
          autoComplete="email"
          readOnly={identityLocked}
          aria-readonly={identityLocked ? 'true' : undefined}
          aria-label="Email"
          aria-invalid={Boolean(mergedErrors.email)}
          aria-describedby={mergedErrors.email ? emailErrorId : undefined}
        />
      </label>
      {mergedErrors.email && (
        <p className="err" id={emailErrorId} role="alert">
          {mergedErrors.email}
        </p>
      )}

      <label className="fl" htmlFor={`${idPrefix}-password`}>
        Contraseña
        <input
          id={`${idPrefix}-password`}
          type={showPassword ? 'text' : 'password'}
          name="password"
          value={values.password}
          onChange={(event) => updateField('password', event.target.value)}
          onBlur={() => onBlur('password')}
          placeholder="••••••••"
          autoComplete="new-password"
          aria-label="Contraseña"
          aria-invalid={Boolean(mergedErrors.password)}
          aria-describedby={mergedErrors.password ? passwordErrorId : undefined}
        />
      </label>

      <p className="hint">
        De 8 a 20 caracteres, con al menos una mayúscula, una minúscula y un carácter especial
        (/ # $ %).
      </p>

      <PasswordRequirementList password={values.password} />

      <label className="showpw">
        <input
          type="checkbox"
          checked={showPassword}
          onChange={(event) => setShowPassword(event.target.checked)}
        />
        Mostrar contraseña
      </label>

      {mergedErrors.password && (
        <p className="err" id={passwordErrorId} role="alert">
          {mergedErrors.password}
        </p>
      )}

      <label className="fl" htmlFor={`${idPrefix}-dni`}>
        DNI
        <input
          id={`${idPrefix}-dni`}
          type="text"
          name="dni"
          value={values.dni}
          onChange={(event) => handleDniChange(event.target.value)}
          onPaste={handleDniPaste}
          onBlur={() => onBlur('dni')}
          placeholder="12345678"
          inputMode="numeric"
          autoComplete="off"
          maxLength={20}
          aria-label="DNI"
          aria-invalid={Boolean(mergedErrors.dni)}
          aria-describedby={
            mergedErrors.dni ? `${dniErrorId} ${dniHintId}` : dniHintId
          }
        />
      </label>
      <p className="hint" id={dniHintId}>
        Ingresá 7 u 8 números, sin puntos ni espacios.
      </p>
      {mergedErrors.dni && (
        <p className="err" id={dniErrorId} role="alert">
          {mergedErrors.dni}
        </p>
      )}

      <TradeMultiSelect
        trades={catalog.trades}
        selectedCodes={selectedCodes}
        status={catalog.status}
        error={catalog.error}
        maxTrades={maxTrades}
        onToggle={onToggleTrade}
        onRetry={onRetryCatalog}
      />
      <TradeLimitNotice
        notice={
          maxTrades !== null && selectedCodes.length >= maxTrades
            ? 'El Plan Estándar incluye hasta 2 oficios activos; podés sumar más con Plan Pro o Max'
            : null
        }
      />
      {mergedErrors.trades && (
        <p className="err" role="alert">
          {mergedErrors.trades}
        </p>
      )}

      <button className="go mt-6" type="submit">
        Continuar
      </button>
    </form>
  );
}

export function normalizeAccountValues(values: ProfessionalAccountValues): ProfessionalAccountValues {
  return {
    full_name: normalizeName(values.full_name),
    email: normalizeEmail(values.email),
    password: values.password,
    dni: sanitizeDni(values.dni),
  };
}
