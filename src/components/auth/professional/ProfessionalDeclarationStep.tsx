import type { Trade } from '../../../types/auth';
import type {
  ProfessionalFieldErrors,
  ResendFeedback,
} from '../../../types/professionalRegistration';
import { TermsCheckbox } from '../TermsCheckbox';

export interface ProfessionalDeclarationStepProps {
  fullName: string;
  email: string;
  selectedTrades: Trade[];
  declarationText: string;
  accepted: boolean;
  termsAccepted?: boolean;
  errors: ProfessionalFieldErrors;
  formError: string | null;
  isDuplicateEmail: boolean;
  isDuplicateDni: boolean;
  isSubmitting: boolean;
  requiresGoogleReauth: boolean;
  onAcceptedChange: (accepted: boolean) => void;
  onTermsAcceptedChange?: (termsAccepted: boolean) => void;
  onBack: () => void;
  onCorrectEmail: () => void;
  onSubmit: () => void;
  onResendVerification?: (email: string) => Promise<void>;
  resendFeedback?: ResendFeedback;
  isResending?: boolean;
  /** Con Google el correo es de solo lectura: no se ofrece corregirlo. */
  canCorrectEmail?: boolean;
}

const DECLARATION_ERROR = 'Debés aceptar la declaración jurada para crear tu cuenta.';
const DUPLICATE_EMAIL = 'Ya existe una cuenta de AlToque con ese correo.';

function Spinner() {
  return (
    <svg className="spin" width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function ProfessionalDeclarationStep({
  fullName,
  email,
  selectedTrades,
  declarationText,
  accepted,
  termsAccepted = false,
  errors,
  formError,
  isDuplicateEmail,
  isDuplicateDni,
  isSubmitting,
  requiresGoogleReauth,
  onAcceptedChange,
  onTermsAcceptedChange,
  onBack,
  onCorrectEmail,
  onSubmit,
  onResendVerification,
  resendFeedback = null,
  isResending = false,
  canCorrectEmail = true,
}: ProfessionalDeclarationStepProps) {
  const declarationError = errors.declaration_accepted || (!accepted ? DECLARATION_ERROR : '');
  const isSubmitDisabled = !accepted || !termsAccepted || isSubmitting || requiresGoogleReauth;

  return (
    <div className="card declaration-step">
      <h2>Un paso más</h2>
      <p className="sub">
        Para activar tu perfil, revisá y aceptá la declaración jurada sobre los oficios que
        elegiste.
      </p>

      <div className="summary">
        <span className="summary-label">Cuenta</span>
        <b>{fullName}</b>
        <span>{email}</span>
      </div>

      <div className="chips">
        {selectedTrades.map((trade) => (
          <span key={trade.code} className="chip">
            {trade.name}
          </span>
        ))}
      </div>

      <p className="note">{declarationText}</p>

      {errors.trades && (
        <p className="err" role="alert">
          {errors.trades}
        </p>
      )}

      {errors.dni && (
        <p className="err" role="alert">
          {errors.dni}
        </p>
      )}

      <label className="showpw">
        <input
          type="checkbox"
          checked={accepted}
          onChange={(event) => onAcceptedChange(event.target.checked)}
        />
        Acepto la declaración jurada
      </label>

      <TermsCheckbox
        checked={termsAccepted}
        onChange={onTermsAcceptedChange ?? (() => {})}
      />

      {declarationError && (
        <p className="err" role="alert">
          {declarationError}
        </p>
      )}

      {formError && !isDuplicateEmail && (
        <p className="err" role="alert">
          {formError}
        </p>
      )}

      {isDuplicateEmail && (
        <div className="note" role="alert">
          <p>{formError ?? DUPLICATE_EMAIL}</p>
          {canCorrectEmail && (
            <p>Corregí el correo o ingresá con otro método para continuar.</p>
          )}
          {onResendVerification && (
            <p>Si la cuenta es tuya, podés reenviar la verificación.</p>
          )}
          {resendFeedback && (
            <p
              className={resendFeedback.type === 'error' ? 'err' : 'ok'}
              role={resendFeedback.type === 'error' ? 'alert' : 'status'}
            >
              {resendFeedback.message}
            </p>
          )}
          <div className="actions">
            {canCorrectEmail && (
              <button type="button" className="btn out c sm" onClick={onCorrectEmail}>
                Corregir correo
              </button>
            )}
            {onResendVerification && (
              <button
                type="button"
                className="btn out c sm"
                onClick={() => void onResendVerification(email)}
                disabled={isResending}
              >
                {isResending ? 'Reenviando...' : 'Reenviar verificación'}
              </button>
            )}
          </div>
        </div>
      )}

      {isDuplicateDni && (
        <div className="actions">
          <button type="button" className="btn out c sm" onClick={onBack}>
            Corregir datos
          </button>
        </div>
      )}

      <div className="actions actions--main">
        <button
          type="button"
          className="btn out c sm"
          onClick={onBack}
          disabled={isSubmitting}
        >
          Volver
        </button>
        <button
          type="button"
          className="go"
          onClick={onSubmit}
          disabled={isSubmitDisabled}
        >
          {isSubmitting ? (
            <>
              <Spinner /> Creando cuenta...
            </>
          ) : (
            'Crear cuenta'
          )}
        </button>
      </div>

      {requiresGoogleReauth && (
        <p className="note" role="status">
          Volvé al paso anterior y tocá «Registrarme con Google» para renovar el acceso.
        </p>
      )}
    </div>
  );
}
