import type { GoogleIdentity } from '../types/professionalRegistration';

interface GoogleClaims {
  name?: string;
  email?: string;
  given_name?: string;
  family_name?: string;
  picture?: string;
}

function decodeBase64Url(value: string): string {
  const normalized = value.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized.padEnd(normalized.length + ((4 - (normalized.length % 4)) % 4), '=');
  const binary = atob(padded);
  return decodeURIComponent(
    Array.from(binary)
      .map((char) => `%${char.charCodeAt(0).toString(16).padStart(2, '0')}`)
      .join(''),
  );
}

/**
 * Decodifica el payload del `id_token` **sin validar la firma**, solo para
 * mostrar nombre y email. No es un dato de confianza: el backend verifica el
 * token y deriva la identidad real.
 *
 * La foto (`picture`) se ignora y nunca forma parte del resultado.
 */
export function decodeGoogleIdToken(idToken: string): GoogleIdentity | null {
  if (!idToken || typeof idToken !== 'string') {
    return null;
  }

  const payload = idToken.split('.')[1];
  if (!payload) {
    return null;
  }

  try {
    const claims = JSON.parse(decodeBase64Url(payload)) as GoogleClaims;
    const fullName =
      claims.name?.trim() ||
      [claims.given_name, claims.family_name].filter(Boolean).join(' ').trim();
    const email = claims.email?.trim().toLowerCase();

    if (!fullName || !email) {
      return null;
    }

    return { full_name: fullName, email };
  } catch {
    return null;
  }
}
