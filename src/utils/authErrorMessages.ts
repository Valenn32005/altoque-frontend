import type { AuthErrorCode } from '../types/auth';
import type { ProfessionalFieldErrors } from '../types/professionalRegistration';

export interface ClientRegistrationFieldErrors {
  full_name?: string;
  email?: string;
  password?: string;
  dni?: string;
}

export interface ProfessionalRegistrationErrorMapping {
  fieldErrors: ProfessionalFieldErrors;
  formError: string | null;
  code: AuthErrorCode | string | null;
  status: number | null;
  isDuplicateEmail: boolean;
  isDuplicateDni: boolean;
  isGoogleTokenInvalid: boolean;
  requiresGoogleReauth: boolean;
  isGoogleNotConfigured: boolean;
}

export interface ClientRegistrationErrorMapping
  extends Omit<ProfessionalRegistrationErrorMapping, 'fieldErrors'> {
  fieldErrors: ClientRegistrationFieldErrors;
}

interface ReadError {
  code: string | null;
  status: number | null;
  fields: Array<{ field: string; message: string }>;
  message: string | null;
  hasError: boolean;
}

const NETWORK_ERROR =
  'No pudimos conectarnos con el servidor. Revisá tu conexión e intentá nuevamente.';
const INTERNAL_ERROR = 'Ocurrió un error en el servidor. Intentá nuevamente en unos instantes.';
const GENERIC_ERROR = 'No pudimos completar el registro. Intentá nuevamente.';
const GOOGLE_INVALID_TOKEN_MESSAGE =
  'El acceso con Google venció o no es válido. Volvé a tocar «Registrarme con Google» para renovarlo; no se perdió nada de lo que completaste.';
const GOOGLE_NOT_CONFIGURED_MESSAGE =
  'El registro con Google no está disponible en este entorno. Podés crear tu cuenta con email.';
const EMAIL_DUPLICATED_PROFESSIONAL = 'Ya existe una cuenta de AlToque con ese correo.';
const EMAIL_DUPLICATED_CLIENT = 'El email ya está registrado.';
const EMAIL_UNVERIFIED_EXISTING =
  'Ya existe una cuenta con ese correo pero todavía no está verificada. Reenviá la verificación o usá otro correo.';
const ACCOUNT_INACTIVE_MESSAGE =
  'La cuenta asociada a ese correo está inactiva. Contactá al soporte de AlToque.';
const INVALID_EMAIL_MESSAGE =
  'La casilla de correo no es válida o no existe. Verificá el email ingresado.';

const FIELD_MESSAGES: Record<string, string> = {
  full_name: 'Ingresá tu nombre completo.',
  email: 'Ingresá un correo electrónico válido.',
  password: 'La contraseña no cumple con la política de seguridad.',
  dni: 'Ingresá tu DNI.',
  trades: 'Elegí al menos un oficio válido.',
  declaration_accepted: 'Debés aceptar la declaración jurada para crear tu cuenta.',
};

function readError(error: unknown): ReadError {
  if (typeof error !== 'object' || error === null) {
    return { code: null, status: null, fields: [], message: null, hasError: false };
  }

  const candidate = error as {
    code?: unknown;
    error?: unknown;
    message?: unknown;
    status?: unknown;
    fields?: unknown;
  };
  const rawCode = candidate.code ?? candidate.error;
  const code = typeof rawCode === 'string' ? rawCode : null;
  const status = typeof candidate.status === 'number' ? candidate.status : null;
  const message =
    typeof candidate.message === 'string' && candidate.message.trim().length > 0
      ? candidate.message
      : null;
  const fields = Array.isArray(candidate.fields)
    ? candidate.fields
        .filter(
          (field): field is { field: string; message: string } =>
            typeof field === 'object' &&
            field !== null &&
            typeof (field as { field?: unknown }).field === 'string' &&
            typeof (field as { message?: unknown }).message === 'string',
        )
        .map((field) => ({ field: field.field, message: field.message }))
    : [];

  return { code, status, fields, message, hasError: true };
}

function applyFieldErrors(
  fields: Array<{ field: string; message: string }>,
  target: ProfessionalFieldErrors,
): boolean {
  let applied = false;

  fields.forEach(({ field }) => {
    if (field.startsWith('trades')) {
      target.trades = 'Uno de los oficios seleccionados ya no está disponible. Elegí otro.';
      applied = true;
      return;
    }
    if (field in FIELD_MESSAGES) {
      target[field as keyof ProfessionalFieldErrors] = FIELD_MESSAGES[field];
      applied = true;
    }
  });

  return applied;
}

function emptyMapping(): ProfessionalRegistrationErrorMapping {
  return {
    fieldErrors: {},
    formError: null,
    code: null,
    status: null,
    isDuplicateEmail: false,
    isDuplicateDni: false,
    isGoogleTokenInvalid: false,
    requiresGoogleReauth: false,
    isGoogleNotConfigured: false,
  };
}

export function mapProfessionalRegistrationError(
  error: unknown,
): ProfessionalRegistrationErrorMapping {
  const mapping = emptyMapping();
  const { code, status, fields, message, hasError } = readError(error);

  mapping.code = code;
  mapping.status = status;

  if (!hasError && !(error instanceof Error)) {
    mapping.formError = GENERIC_ERROR;
    return mapping;
  }

  switch (code) {
    case 'SUBSCRIPTION_LIMIT_EXCEEDED':
      // US 30: el `message` del backend se conserva tal cual, sin reescribirlo.
      mapping.fieldErrors.trades =
        message ??
        'El Plan Estándar permite un máximo de 2 oficios activos. Actualizá a Plan Pro o Max para oficios ilimitados.';
      break;
    case 'VALIDATION_ERROR': {
      const applied = applyFieldErrors(fields, mapping.fieldErrors);
      if (!applied) {
        mapping.formError = 'Revisá los datos ingresados e intentá nuevamente.';
      }
      break;
    }
    case 'INVALID_DNI':
      mapping.fieldErrors.dni =
        'El DNI debe tener 7 u 8 dígitos, sin puntos ni espacios.';
      break;
    case 'INVALID_EMAIL':
      mapping.fieldErrors.email = INVALID_EMAIL_MESSAGE;
      mapping.formError = INVALID_EMAIL_MESSAGE;
      break;
    case 'DNI_ALREADY_REGISTERED':
      mapping.fieldErrors.dni = 'Ya existe una cuenta con ese DNI.';
      mapping.isDuplicateDni = true;
      break;
    case 'DNI_MISMATCH_EXISTING_ACCOUNT':
      // FR-002: el correo ya tiene la cuenta verificada y el DNI no coincide
      // con el de archivo (el DNI ingresado no está tomado). Se explica la
      // causa real para que el usuario ingrese el DNI de su cuenta en lugar
      // de inventarse otro.
      mapping.fieldErrors.dni = 'El DNI no coincide con tu cuenta existente.';
      mapping.formError =
        'Ese correo ya pertenece a una cuenta verificada de AlToque. Ingresá el DNI que registraste en esa cuenta para agregarle el nuevo rol.';
      break;
    case 'INVALID_DECLARATION': {
      const applied = applyFieldErrors(fields, mapping.fieldErrors);
      if (!applied) {
        mapping.fieldErrors.declaration_accepted =
          'Debés aceptar la declaración jurada para crear tu cuenta.';
      }
      break;
    }
    case 'EMAIL_ALREADY_REGISTERED':
      mapping.isDuplicateEmail = true;
      mapping.fieldErrors.email = EMAIL_DUPLICATED_PROFESSIONAL;
      mapping.formError = EMAIL_DUPLICATED_PROFESSIONAL;
      break;
    case 'ACCOUNT_NOT_VERIFIED':
      // El email pertenece a una cuenta existente que aún no fue activada.
      // Se ofrece el bloque de email duplicado para poder reenviar la verificación.
      mapping.isDuplicateEmail = true;
      mapping.fieldErrors.email = EMAIL_UNVERIFIED_EXISTING;
      mapping.formError = EMAIL_UNVERIFIED_EXISTING;
      break;
    case 'ACCOUNT_INACTIVE':
      mapping.formError = ACCOUNT_INACTIVE_MESSAGE;
      break;
    case 'GOOGLE_INVALID_TOKEN':
      mapping.isGoogleTokenInvalid = true;
      mapping.requiresGoogleReauth = true;
      mapping.formError = GOOGLE_INVALID_TOKEN_MESSAGE;
      break;
    case 'GOOGLE_NOT_CONFIGURED':
      mapping.isGoogleNotConfigured = true;
      mapping.formError = GOOGLE_NOT_CONFIGURED_MESSAGE;
      break;
    case 'ACCOUNT_ALREADY_VERIFIED':
      mapping.formError =
        'La cuenta ya está activa. No es necesario reenviar la verificación.';
      break;
    case 'TOO_MANY_RESENDS':
      mapping.formError =
        'Alcanzaste el límite de reenvíos. Esperá unos minutos antes de solicitar otro correo.';
      break;
    case 'TOKEN_EXPIRED':
      mapping.formError =
        'El enlace venció o ya fue utilizado. Podés solicitar un nuevo correo de verificación.';
      break;
    case 'INVALID_TOKEN':
      mapping.formError = 'El enlace de verificación no es válido.';
      break;
    case 'INTERNAL_ERROR':
      mapping.formError = INTERNAL_ERROR;
      break;
    default:
      mapping.formError =
        error instanceof Error && !code ? NETWORK_ERROR : GENERIC_ERROR;
      break;
  }

  return mapping;
}

const CLIENT_FIELDS = ['full_name', 'email', 'password', 'dni'] as const;

export function mapClientRegistrationError(error: unknown): ClientRegistrationErrorMapping {
  const professional = mapProfessionalRegistrationError(error);
  const fieldErrors: ClientRegistrationFieldErrors = {};

  CLIENT_FIELDS.forEach((field) => {
    if (professional.fieldErrors[field]) {
      fieldErrors[field] = professional.fieldErrors[field];
    }
  });

  let formError = professional.formError;

  if (professional.isDuplicateEmail) {
    fieldErrors.email = EMAIL_DUPLICATED_CLIENT;
    formError = EMAIL_DUPLICATED_CLIENT;
  } else if (
    !formError &&
    (professional.fieldErrors.trades || professional.fieldErrors.declaration_accepted)
  ) {
    formError = 'Revisá los datos ingresados e intentá nuevamente.';
  }

  return {
    ...professional,
    fieldErrors,
    formError,
  };
}
