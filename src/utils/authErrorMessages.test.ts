import { describe, expect, it } from 'vitest';
import {
  mapClientRegistrationError,
  mapProfessionalRegistrationError,
} from './authErrorMessages';

describe('mapProfessionalRegistrationError', () => {
  it('mapea VALIDATION_ERROR por campo', () => {
    const mapping = mapProfessionalRegistrationError({
      code: 'VALIDATION_ERROR',
      status: 400,
      message: 'Validation failed',
      fields: [
        { field: 'dni', message: 'must not be blank' },
        { field: 'email', message: 'must be a well-formed email address' },
      ],
    });

    expect(mapping.fieldErrors.dni).toBe('Ingresá tu DNI.');
    expect(mapping.fieldErrors.email).toBe('Ingresá un correo electrónico válido.');
    expect(mapping.formError).toBeNull();
    expect(mapping.code).toBe('VALIDATION_ERROR');
    expect(mapping.status).toBe(400);
  });

  it('mapea INVALID_DNI bajo el campo DNI', () => {
    const mapping = mapProfessionalRegistrationError({
      code: 'INVALID_DNI',
      status: 400,
      message: 'El DNI debe tener exactamente 7 u 8 dígitos',
      fields: [{ field: 'dni', message: 'El DNI debe tener exactamente 7 u 8 dígitos' }],
    });

    expect(mapping.fieldErrors.dni).toBe(
      'El DNI debe tener 7 u 8 dígitos, sin puntos ni espacios.',
    );
    expect(mapping.isDuplicateDni).toBe(false);
  });

  it('mapea DNI_ALREADY_REGISTERED con isDuplicateDni', () => {
    const mapping = mapProfessionalRegistrationError({
      code: 'DNI_ALREADY_REGISTERED',
      status: 409,
      message: 'El DNI ya está registrado',
      fields: [{ field: 'dni', message: 'El DNI ya está registrado' }],
    });

    expect(mapping.isDuplicateDni).toBe(true);
    expect(mapping.fieldErrors.dni).toBe('Ya existe una cuenta con ese DNI.');
  });

  it('mapea DNI_MISMATCH_EXISTING_ACCOUNT explicando que el email ya tiene cuenta verificada y el DNI ingresado está libre', () => {
    const mapping = mapProfessionalRegistrationError({
      code: 'DNI_MISMATCH_EXISTING_ACCOUNT',
      status: 409,
      message: 'Ese correo ya pertenece a una cuenta Profesional verificada.',
      fields: [{ field: 'dni', message: 'Ese correo ya pertenece a una cuenta Profesional verificada.' }],
    });

    // El DNI ingresado no está tomado: la causa es la cuenta existente del correo.
    expect(mapping.isDuplicateDni).toBe(false);
    expect(mapping.fieldErrors.dni).toBe('El DNI no coincide con tu cuenta existente.');
    expect(mapping.formError).toBe(
      'Ese correo ya pertenece a una cuenta verificada de AlToque. Ingresá el DNI que registraste en esa cuenta para agregarle el nuevo rol.',
    );
  });

  it('mapea INVALID_DECLARATION a aceptación y oficios', () => {
    const mapping = mapProfessionalRegistrationError({
      code: 'INVALID_DECLARATION',
      status: 400,
      message: 'La declaración jurada debe ser aceptada.',
      fields: [
        { field: 'declaration_accepted', message: 'Debe aceptar la declaración jurada' },
        { field: 'trades[0]', message: 'Oficio inválido' },
      ],
    });

    expect(mapping.fieldErrors.declaration_accepted).toBe(
      'Debés aceptar la declaración jurada para crear tu cuenta.',
    );
    expect(mapping.fieldErrors.trades).toBe(
      'Uno de los oficios seleccionados ya no está disponible. Elegí otro.',
    );
  });

  it('mapea EMAIL_ALREADY_REGISTERED con fields vacío', () => {
    const mapping = mapProfessionalRegistrationError({
      code: 'EMAIL_ALREADY_REGISTERED',
      status: 409,
      message: 'Email already registered',
      fields: [],
    });

    expect(mapping.isDuplicateEmail).toBe(true);
    expect(mapping.formError).toBe('Ya existe una cuenta de AlToque con ese correo.');
    expect(mapping.fieldErrors.email).toBe('Ya existe una cuenta de AlToque con ese correo.');
  });

  it('mapea ACCOUNT_NOT_VERIFIED con opción de reenviar la verificación', () => {
    const mapping = mapProfessionalRegistrationError({
      code: 'ACCOUNT_NOT_VERIFIED',
      status: 403,
      message: 'Debes verificar tu cuenta antes de agregar un nuevo rol.',
      fields: [],
    });

    expect(mapping.isDuplicateEmail).toBe(true);
    expect(mapping.fieldErrors.email).toBe(
      'Ya existe una cuenta con ese correo pero todavía no está verificada. Reenviá la verificación o usá otro correo.',
    );
    expect(mapping.formError).toBe(
      'Ya existe una cuenta con ese correo pero todavía no está verificada. Reenviá la verificación o usá otro correo.',
    );
  });

  it('mapea ACCOUNT_INACTIVE', () => {
    const mapping = mapProfessionalRegistrationError({
      code: 'ACCOUNT_INACTIVE',
      status: 403,
      message: 'Tu cuenta está inactiva. Contactá al soporte.',
      fields: [],
    });

    expect(mapping.formError).toBe(
      'La cuenta asociada a ese correo está inactiva. Contactá al soporte de AlToque.',
    );
    expect(mapping.isDuplicateEmail).toBe(false);
  });

  it('tolera fields null o ausente', () => {
    const withNull = mapProfessionalRegistrationError({
      code: 'EMAIL_ALREADY_REGISTERED',
      status: 409,
      message: 'Email already registered',
      fields: null,
    });
    const withoutFields = mapProfessionalRegistrationError({
      code: 'EMAIL_ALREADY_REGISTERED',
      status: 409,
      message: 'Email already registered',
    });

    expect(withNull.isDuplicateEmail).toBe(true);
    expect(withoutFields.isDuplicateEmail).toBe(true);
  });

  it('mapea GOOGLE_INVALID_TOKEN y requiere reautorización', () => {
    const mapping = mapProfessionalRegistrationError({
      code: 'GOOGLE_INVALID_TOKEN',
      status: 403,
      message: 'Token de Google inválido',
      fields: [],
    });

    expect(mapping.isGoogleTokenInvalid).toBe(true);
    expect(mapping.requiresGoogleReauth).toBe(true);
    expect(mapping.formError).toBe(
      'El acceso con Google venció o no es válido. Volvé a tocar «Registrarme con Google» para renovarlo; no se perdió nada de lo que completaste.',
    );
  });

  it('mapea GOOGLE_NOT_CONFIGURED', () => {
    const mapping = mapProfessionalRegistrationError({
      code: 'GOOGLE_NOT_CONFIGURED',
      status: 503,
      message: 'Google no configurado',
      fields: [],
    });

    expect(mapping.isGoogleNotConfigured).toBe(true);
    expect(mapping.formError).toBe(
      'El registro con Google no está disponible en este entorno. Podés crear tu cuenta con email.',
    );
  });

  it('mapea ACCOUNT_ALREADY_VERIFIED y TOO_MANY_RESENDS', () => {
    expect(
      mapProfessionalRegistrationError({
        code: 'ACCOUNT_ALREADY_VERIFIED',
        status: 409,
        message: 'Account already verified',
        fields: [],
      }).formError,
    ).toBe('La cuenta ya está activa. No es necesario reenviar la verificación.');

    expect(
      mapProfessionalRegistrationError({
        code: 'TOO_MANY_RESENDS',
        status: 429,
        message: 'Too many resends',
        fields: null,
      }).formError,
    ).toBe(
      'Alcanzaste el límite de reenvíos. Esperá unos minutos antes de solicitar otro correo.',
    );
  });

  it('mapea errores de red e INTERNAL_ERROR', () => {
    expect(mapProfessionalRegistrationError(new Error('Network Error')).formError).toBe(
      'No pudimos conectarnos con el servidor. Revisá tu conexión e intentá nuevamente.',
    );
    expect(
      mapProfessionalRegistrationError({
        code: 'INTERNAL_ERROR',
        status: 500,
        message: 'Internal server error',
        fields: null,
      }).formError,
    ).toBe('Ocurrió un error en el servidor. Intentá nuevamente en unos instantes.');
  });

  it('nunca renderiza el message crudo del backend', () => {
    const mapping = mapProfessionalRegistrationError({
      code: 'SOMETHING_ELSE',
      status: 418,
      message: 'Raw English backend message',
      fields: null,
    });

    expect(mapping.formError).not.toBe('Raw English backend message');
    expect(mapping.formError).toBe('No pudimos completar el registro. Intentá nuevamente.');
  });
});

describe('mapClientRegistrationError', () => {
  it('mapea EMAIL_ALREADY_REGISTERED con resend_verification', () => {
    const mapping = mapClientRegistrationError({
      code: 'EMAIL_ALREADY_REGISTERED',
      status: 409,
      message: 'El email ya está registrado',
      fields: [{ field: 'resend_verification', message: 'true' }],
    });

    expect(mapping.isDuplicateEmail).toBe(true);
    expect(mapping.fieldErrors.email).toBe('El email ya está registrado.');
    expect(mapping.formError).toBe('El email ya está registrado.');
  });

  it('mapea INVALID_EMAIL como error del campo email', () => {
    const mapping = mapClientRegistrationError({
      code: 'INVALID_EMAIL',
      status: 400,
      message: 'La casilla de correo no es válida o no existe.',
      fields: [{ field: 'email', message: 'La casilla de correo no es válida o no existe.' }],
    });

    expect(mapping.fieldErrors.email).toBe(
      'La casilla de correo no es válida o no existe. Verificá el email ingresado.',
    );
    expect(mapping.formError).toBe(
      'La casilla de correo no es válida o no existe. Verificá el email ingresado.',
    );
  });

  it('mapea INVALID_DNI y DNI_ALREADY_REGISTERED', () => {
    const invalid = mapClientRegistrationError({
      code: 'INVALID_DNI',
      status: 400,
      message: 'invalid dni',
      fields: [{ field: 'dni', message: 'invalid dni' }],
    });
    const duplicate = mapClientRegistrationError({
      code: 'DNI_ALREADY_REGISTERED',
      status: 409,
      message: 'duplicated dni',
      fields: [{ field: 'dni', message: 'duplicated dni' }],
    });

    expect(invalid.fieldErrors.dni).toBe(
      'El DNI debe tener 7 u 8 dígitos, sin puntos ni espacios.',
    );
    expect(duplicate.fieldErrors.dni).toBe('Ya existe una cuenta con ese DNI.');
    expect(duplicate.isDuplicateDni).toBe(true);
  });

  it('mapea GOOGLE_INVALID_TOKEN y GOOGLE_NOT_CONFIGURED', () => {
    const expired = mapClientRegistrationError({
      code: 'GOOGLE_INVALID_TOKEN',
      status: 403,
      message: 'invalid token',
      fields: [],
    });
    const unavailable = mapClientRegistrationError({
      code: 'GOOGLE_NOT_CONFIGURED',
      status: 503,
      message: 'not configured',
      fields: [],
    });

    expect(expired.requiresGoogleReauth).toBe(true);
    expect(unavailable.isGoogleNotConfigured).toBe(true);
    expect(unavailable.formError).toBe(
      'El registro con Google no está disponible en este entorno. Podés crear tu cuenta con email.',
    );
  });
});

describe('mapProfessionalRegistrationError — límite de oficios (US 30)', () => {
  it('lee el código desde error y conserva el message del backend', () => {
    const message =
      'El Plan Estándar permite un máximo de 2 oficios activos. Actualizá a Plan Pro o Max para oficios ilimitados.';
    const mapping = mapProfessionalRegistrationError({
      error: 'SUBSCRIPTION_LIMIT_EXCEEDED',
      status: 409,
      message,
      fields: [],
    });

    expect(mapping.code).toBe('SUBSCRIPTION_LIMIT_EXCEEDED');
    expect(mapping.status).toBe(409);
    expect(mapping.fieldErrors.trades).toBe(message);
    expect(mapping.formError).toBeNull();
  });
});
