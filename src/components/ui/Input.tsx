import React from 'react';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  /** Texto visible del campo. Se asocia al input mediante `htmlFor`/`id`. */
  label: string;
  /** Mensaje de error accesible; cuando existe se marca `aria-invalid`. */
  error?: string;
  /** Texto de ayuda mostrado bajo el campo cuando no hay error. */
  helperText?: string;
  /** Identificador del input (obligatorio para vincular label, error y ayuda). */
  id: string;
  /** Color de foco según la identidad del rol: azul (profesional, por defecto) o verde (cliente). */
  tone?: 'blue' | 'green';
}

const FOCUS_TONES = {
  blue: 'border-brand-line focus:border-brand-blue focus:ring-brand-blue',
  green: 'border-brand-line focus:border-brand-green focus:ring-brand-green',
} as const;

export function Input({
  label,
  error,
  helperText,
  id,
  tone = 'blue',
  className = '',
  ...rest
}: InputProps) {
  const errorId = `${id}-error`;
  const helperId = `${id}-helper`;
  const describedBy = error ? errorId : helperText ? helperId : undefined;

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium text-brand-ink">
        {label}
        {rest.required && (
          <span className="ml-0.5 text-brand-red" aria-hidden="true">
            *
          </span>
        )}
      </label>

      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={`w-full rounded-md border px-3 py-2 text-sm text-brand-ink shadow-sm transition-colors placeholder:text-brand-muted focus:outline-none focus:ring-2 focus:ring-offset-0 disabled:cursor-not-allowed disabled:bg-brand-ice ${
          error
            ? 'border-brand-red focus:border-brand-red focus:ring-brand-red/30'
            : FOCUS_TONES[tone]
        } ${className}`}
        {...rest}
      />

      {error && (
        <p id={errorId} role="alert" className="text-xs font-medium text-brand-red">
          {error}
        </p>
      )}

      {!error && helperText && (
        <p id={helperId} className="text-xs text-brand-muted">
          {helperText}
        </p>
      )}
    </div>
  );
}
