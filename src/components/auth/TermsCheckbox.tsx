import { Link, useInRouterContext } from 'react-router-dom';
import { TERMS_AND_CONDITIONS_PATH } from '../../constants/routes';

export interface TermsCheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  id?: string;
  error?: string;
}

export function TermsCheckbox({
  checked,
  onChange,
  disabled = false,
  id = 'terms-and-conditions-checkbox',
  error,
}: TermsCheckboxProps) {
  const errorId = `${id}-error`;
  const inRouter = useInRouterContext();

  const linkElement = inRouter ? (
    <Link
      to={TERMS_AND_CONDITIONS_PATH}
      target="_blank"
      rel="noopener noreferrer"
      className="text-brand-blue underline hover:text-brand-blue-dark transition-colors"
      onClick={(event) => event.stopPropagation()}
    >
      Términos y Condiciones
    </Link>
  ) : (
    <a
      href={TERMS_AND_CONDITIONS_PATH}
      target="_blank"
      rel="noopener noreferrer"
      className="text-brand-blue underline hover:text-brand-blue-dark transition-colors"
      onClick={(event) => event.stopPropagation()}
    >
      Términos y Condiciones
    </a>
  );

  return (
    <div className="terms-checkbox-container my-3">
      <label className="showpw">
        <input
          id={id}
          type="checkbox"
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
        />
        <span>
          Acepto los {linkElement} de AlToque
        </span>
      </label>
      {error && (
        <p id={errorId} className="err" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
