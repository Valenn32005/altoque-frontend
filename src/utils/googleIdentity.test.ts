import { describe, expect, it } from 'vitest';
import { decodeGoogleIdToken } from './googleIdentity';

function toBase64Url(value: string): string {
  const bytes = new TextEncoder().encode(value);
  const binary = Array.from(bytes)
    .map((byte) => String.fromCharCode(byte))
    .join('');
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function buildToken(payload: Record<string, unknown>): string {
  return `${toBase64Url('{"alg":"none"}')}.${toBase64Url(JSON.stringify(payload))}.signature`;
}

describe('googleIdentity', () => {
  it('decodifica nombre y email del payload base64url', () => {
    const token = buildToken({
      name: 'Martín Gómez',
      email: 'Martin.Gomez@Example.com',
      picture: 'https://example.com/photo.png',
    });

    expect(decodeGoogleIdToken(token)).toEqual({
      full_name: 'Martín Gómez',
      email: 'martin.gomez@example.com',
    });
  });

  it('compone el nombre con given_name y family_name', () => {
    const token = buildToken({
      given_name: 'Ana',
      family_name: 'Pérez',
      email: 'ana@example.com',
    });

    expect(decodeGoogleIdToken(token)).toEqual({
      full_name: 'Ana Pérez',
      email: 'ana@example.com',
    });
  });

  it('devuelve null con un token malformado o sin identidad', () => {
    expect(decodeGoogleIdToken('no-es-un-jwt')).toBeNull();
    expect(decodeGoogleIdToken('a.%%%.c')).toBeNull();
    expect(decodeGoogleIdToken(buildToken({ email: 'ana@example.com' }))).toBeNull();
    expect(decodeGoogleIdToken(buildToken({ name: 'Ana' }))).toBeNull();
  });

  it('no expone la foto en el resultado', () => {
    const token = buildToken({
      name: 'Ana Pérez',
      email: 'ana@example.com',
      picture: 'https://example.com/photo.png',
    });

    expect(decodeGoogleIdToken(token)).not.toHaveProperty('picture');
  });
});
