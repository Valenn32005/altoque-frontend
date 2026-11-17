import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { ProfessionalRegisterRequest } from '../../../types/auth';
import type {
  GoogleAuthState,
  GoogleIdentity,
  GoogleNotice,
  GoogleStatus,
  ProfessionalAccountValues,
  ProfessionalFieldErrors,
  ProfessionalRegistrationMethod,
  ProfessionalRegistrationStep,
  ResendFeedback,
} from '../../../types/professionalRegistration';
import { authService } from '../../../services/authService';
import {
  savePendingRegistrationUser,
} from '../../../services/pendingRegistration';
import { useAuth } from '../../../hooks/useAuth';
import { DASHBOARD_PATH } from '../../../constants/routes';
import { mapProfessionalRegistrationError } from '../../../utils/authErrorMessages';
import {
  buildDeclarationText,
  getSelectedTrades,
  normalizeEmail,
  normalizeName,
} from '../../../utils/professionalRegistration';
import { STANDARD_MAX_TRADES_FALLBACK } from '../../../utils/planBenefits';
import { sanitizeDni } from '../../../utils/dni';
import { useTradesCatalog } from '../../../hooks/useTradesCatalog';
import { ProfessionalAccountStep } from './ProfessionalAccountStep';
import { ProfessionalDeclarationStep } from './ProfessionalDeclarationStep';
import { ProfessionalVerificationNotice } from './ProfessionalVerificationNotice';

const INITIAL_VALUES: ProfessionalAccountValues = {
  full_name: '',
  email: '',
  password: '',
  dni: '',
};

const INITIAL_GOOGLE: GoogleAuthState = {
  status: 'idle',
  idToken: null,
  identity: null,
  identityLocked: false,
  error: null,
};

const GOOGLE_AUTOCOMPLETE_NOTICE =
  'Completá contraseña y DNI para terminar tu registro. El nombre y el email de Google no se pueden editar.';

const ACCOUNT_FIELDS: Array<keyof ProfessionalFieldErrors> = [
  'full_name',
  'email',
  'password',
  'dni',
];

type AccountField = 'full_name' | 'email' | 'password' | 'dni';

/**
 * Flujo de alta profesional. No renderiza el layout de registro: la vista
 * unificada (`RegisterPage`) aporta el fondo, el panel de rol y la tarjeta.
 */
export function ProfessionalRegistrationFlow() {
  const navigate = useNavigate();
  const { establishSession } = useAuth();
  const catalog = useTradesCatalog();

  const [step, setStep] = useState<ProfessionalRegistrationStep>(1);
  const [method, setMethod] = useState<ProfessionalRegistrationMethod>('email');
  const [values, setValues] = useState<ProfessionalAccountValues>(INITIAL_VALUES);
  const [selectedCodes, setSelectedCodes] = useState<string[]>([]);
  const [declarationAccepted, setDeclarationAccepted] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [google, setGoogle] = useState<GoogleAuthState>(INITIAL_GOOGLE);
  const [googleNotice, setGoogleNotice] = useState<GoogleNotice | null>(null);
  const [fieldErrors, setFieldErrors] = useState<ProfessionalFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isDuplicateEmail, setIsDuplicateEmail] = useState(false);
  const [isDuplicateDni, setIsDuplicateDni] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [resendFeedback, setResendFeedback] = useState<ResendFeedback>(null);
  const [isResending, setIsResending] = useState(false);
  const [registeredEmail, setRegisteredEmail] = useState<string | null>(null);
  const [noticeVariant, setNoticeVariant] = useState<
    'email-pending' | 'google-active' | 'existing-account'
  >('email-pending');
  const submittingRef = useRef(false);

  const selectedTrades = getSelectedTrades(catalog.trades, selectedCodes);
  const declarationText = buildDeclarationText(values.full_name, selectedTrades);

  // Si el catálogo se recarga y ya no existe un oficio elegido, se quita y se avisa.
  useEffect(() => {
    if (catalog.status !== 'success') {
      return;
    }

    const available = new Set(catalog.trades.map((trade) => trade.code));
    const next = selectedCodes.filter((code) => available.has(code));
    if (next.length === selectedCodes.length) {
      return;
    }

    setSelectedCodes(next);
    setFieldErrors((current) => ({
      ...current,
      trades: 'Uno de los oficios seleccionados ya no está disponible. Elegí otro.',
    }));
  }, [catalog.status, catalog.trades, selectedCodes]);

  const updateField = useCallback((field: AccountField, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => ({ ...current, [field]: undefined }));
    setFormError(null);
    setIsDuplicateEmail(false);
    if (field === 'dni') {
      setIsDuplicateDni(false);
    }
  }, []);

  const handleBlur = useCallback(() => {
    // La validación por campo se muestra al continuar; el paso 1 la resuelve.
  }, []);

  const handleToggleTrade = useCallback((code: string) => {
    setSelectedCodes((current) =>
      current.includes(code)
        ? current.filter((item) => item !== code)
        : current.length >= STANDARD_MAX_TRADES_FALLBACK
          ? current
          : [...current, code],
    );
    setFieldErrors((current) => ({ ...current, trades: undefined, declaration_accepted: undefined }));
  }, []);

  const handleGoogleIdentity = useCallback(
    (idToken: string, identity: GoogleIdentity) => {
      setMethod('google');
      setGoogle({
        status: 'ready',
        idToken,
        identity,
        identityLocked: true,
        error: null,
      });
      setValues((current) => ({
        ...current,
        full_name: identity.full_name,
        email: identity.email,
      }));
      setFieldErrors((current) => ({
        ...current,
        full_name: undefined,
        email: undefined,
      }));
      setFormError(null);
      setIsDuplicateEmail(false);
      setGoogleNotice({ type: 'info', message: GOOGLE_AUTOCOMPLETE_NOTICE });
    },
    [],
  );

  const handleGoogleStatusChange = useCallback(
    (status: GoogleStatus, notice?: GoogleNotice | null) => {
      setGoogle((current) => ({
        ...current,
        status,
        error: notice?.type === 'error' ? notice.message : null,
      }));

      if (status === 'authorizing') {
        setGoogleNotice(null);
        return;
      }

      if (status === 'ready') {
        setGoogleNotice({ type: 'info', message: GOOGLE_AUTOCOMPLETE_NOTICE });
        return;
      }

      if (notice) {
        setGoogleNotice(notice);
      }
    },
    [],
  );

  const handleContinue = useCallback(() => {
    setFormError(null);
    setResendFeedback(null);
    setStep(2);
  }, []);

  const handleBack = useCallback(() => {
    setStep(1);
  }, []);

  const handleAcceptedChange = useCallback((accepted: boolean) => {
    setDeclarationAccepted(accepted);
    setFieldErrors((current) => ({ ...current, declaration_accepted: undefined }));
  }, []);

  const handleCorrectEmail = useCallback(() => {
    setStep(1);
    setMethod('email');
    setGoogle(INITIAL_GOOGLE);
    setGoogleNotice(null);
    setIsDuplicateEmail(false);
    setFormError(null);
    setFieldErrors((current) => ({ ...current, email: undefined }));
  }, []);

  const applyError = useCallback((error: unknown) => {
    const mapping = mapProfessionalRegistrationError(error);

    setFieldErrors(mapping.fieldErrors);
    setFormError(mapping.formError);
    setIsDuplicateEmail(mapping.isDuplicateEmail);
    setIsDuplicateDni(mapping.isDuplicateDni);

    if (mapping.requiresGoogleReauth) {
      setGoogle((current) => ({
        ...current,
        status: 'expired',
        idToken: null,
        error: mapping.formError,
      }));
      setGoogleNotice(
        mapping.formError ? { type: 'error', message: mapping.formError } : null,
      );
      return;
    }

    if (mapping.isGoogleNotConfigured) {
      setMethod('email');
      setGoogle(INITIAL_GOOGLE);
      setGoogleNotice(null);
      return;
    }

    if (mapping.isDuplicateEmail || mapping.isDuplicateDni) {
      return;
    }

    const hasAccountFieldError = ACCOUNT_FIELDS.some((field) => mapping.fieldErrors[field]);
    if (mapping.code === 'INVALID_DNI' || hasAccountFieldError) {
      setStep(1);
    }
  }, []);

  const handleSubmit = useCallback(async () => {
    if (submittingRef.current) {
      return;
    }

    if (!declarationAccepted || !termsAccepted) {
      if (!declarationAccepted) {
        setFieldErrors((current) => ({
          ...current,
          declaration_accepted: 'Debés aceptar la declaración jurada para crear tu cuenta.',
        }));
      }
      return;
    }

    if (method === 'google' && !google.idToken) {
      setFormError(
        'El acceso con Google venció o no es válido. Volvé a tocar «Registrarme con Google» para renovarlo; no se perdió nada de lo que completaste.',
      );
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);
    setFormError(null);
    setResendFeedback(null);

    const dni = sanitizeDni(values.dni);
    const trades = selectedCodes;

    try {
      if (method === 'google' && google.idToken) {
        const response = await authService.registerProfessionalWithGoogle({
          id_token: google.idToken,
          dni,
          password: values.password,
          trades,
          declaration_accepted: true,
        });

        // La cuenta de Google ya está activa: la sesión se establece al
        // instante y queda reflejada en el `AuthContext` (Header).
        establishSession({
          id: response.user_id,
          fullName: response.full_name,
          email: response.email,
          profilePhotoUrl: response.profile_photo_url ?? null,
          professionalProfileImageUrl: response.profile_photo_url ?? null,
          role: 'PROFESSIONAL',
          token: response.access_token,
        });
        setRegisteredEmail(response.email);
        setNoticeVariant('google-active');
        navigate(DASHBOARD_PATH, { replace: true });
      } else {
        const payload: ProfessionalRegisterRequest = {
          full_name: normalizeName(values.full_name),
          email: normalizeEmail(values.email),
          password: values.password,
          dni,
          trades,
          declaration_accepted: true,
        };
        const response = await authService.registerProfessional(payload);

        if (response.verification_required) {
          // Cuenta nueva: la verificación por email devuelve solo un token.
          // Guardamos los datos para poder establecer la sesión al activar.
          savePendingRegistrationUser({
            id: response.user_id,
            fullName: payload.full_name,
            email: payload.email,
            role: 'PROFESSIONAL',
          });
          setNoticeVariant('email-pending');
        } else {
          // El email pertenecía a una cuenta ya verificada: el perfil
          // profesional se vinculó y la sesión se inicia con la contraseña
          // existente.
          setNoticeVariant('existing-account');
        }
        setRegisteredEmail(response.email);
      }
    } catch (error) {
      applyError(error);
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  }, [
    applyError,
    declarationAccepted,
    establishSession,
    google.idToken,
    method,
    navigate,
    selectedCodes,
    termsAccepted,
    values,
  ]);

  const handleDeclarationResend = useCallback(async (email: string) => {
    setIsResending(true);
    setResendFeedback(null);

    try {
      await authService.resendVerification({ email });
      setResendFeedback({
        type: 'ok',
        message: 'Te enviamos un nuevo correo de verificación. Revisá tu bandeja de entrada.',
      });
    } catch (error) {
      const mapping = mapProfessionalRegistrationError(error);
      setResendFeedback({
        type: 'error',
        message:
          mapping.code === 'ACCOUNT_ALREADY_VERIFIED'
            ? 'La cuenta ya está activa. No es necesario reenviar la verificación.'
            : mapping.code === 'TOO_MANY_RESENDS'
              ? 'Alcanzaste el límite de reenvíos. Esperá unos minutos antes de solicitar otro correo.'
              : mapping.formError ??
                'No pudimos reenviar la verificación. Intentá nuevamente.',
      });
    } finally {
      setIsResending(false);
    }
  }, []);

  const handleVerificationResend = useCallback(async (email: string) => {
    await authService.resendVerification({ email });
  }, []);

  const requiresGoogleReauth = method === 'google' && google.status === 'expired';

  if (registeredEmail) {
    return (
      <ProfessionalVerificationNotice
        variant={noticeVariant}
        email={registeredEmail}
        onResend={noticeVariant === 'email-pending' ? handleVerificationResend : undefined}
        onContinue={() =>
          navigate(noticeVariant === 'existing-account' ? '/login' : DASHBOARD_PATH)
        }
        onBackHome={() => navigate('/')}
      />
    );
  }

  if (step === 1) {
    return (
      <ProfessionalAccountStep
        values={values}
        errors={fieldErrors}
        catalog={{
          status: catalog.status,
          trades: catalog.trades,
          error: catalog.error,
        }}
        selectedCodes={selectedCodes}
        method={method}
        google={google}
        onChange={updateField}
        onBlur={handleBlur}
        onToggleTrade={handleToggleTrade}
        onRetryCatalog={catalog.reload}
        maxTrades={STANDARD_MAX_TRADES_FALLBACK}
        onContinue={handleContinue}
        onGoogleIdentity={handleGoogleIdentity}
        onGoogleStatusChange={handleGoogleStatusChange}
        googleNotice={googleNotice}
      />
    );
  }

  return (
    <ProfessionalDeclarationStep
      fullName={values.full_name}
      email={values.email}
      selectedTrades={selectedTrades}
      declarationText={declarationText}
      accepted={declarationAccepted}
      termsAccepted={termsAccepted}
      errors={fieldErrors}
      formError={formError}
      isDuplicateEmail={isDuplicateEmail}
      isDuplicateDni={isDuplicateDni}
      isSubmitting={isSubmitting}
      requiresGoogleReauth={requiresGoogleReauth}
      onAcceptedChange={handleAcceptedChange}
      onTermsAcceptedChange={setTermsAccepted}
      onBack={handleBack}
      onCorrectEmail={handleCorrectEmail}
      onSubmit={() => void handleSubmit()}
      onResendVerification={isDuplicateEmail ? handleDeclarationResend : undefined}
      resendFeedback={resendFeedback}
      isResending={isResending}
      canCorrectEmail={method !== 'google'}
    />
  );
}
