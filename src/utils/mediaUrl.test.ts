import { describe, expect, it } from 'vitest';
import { toMediaSrc } from './mediaUrl';

describe('toMediaSrc', () => {
  it('normaliza URLs absolutas de /media del backend a rutas relativas al origen del front', () => {
    expect(toMediaSrc('http://localhost:8080/media/abc-123.png')).toBe('/media/abc-123.png');
    expect(toMediaSrc('https://backend.altoque.com/media/foto.jpg')).toBe('/media/foto.jpg');
  });

  it("devuelve '' para URLs vacías, nulas o indefinidas", () => {
    expect(toMediaSrc('')).toBe('');
    expect(toMediaSrc(null)).toBe('');
    expect(toMediaSrc(undefined)).toBe('');
  });

  it('conserva URLs relativas de /media sin duplicar rutas', () => {
    expect(toMediaSrc('/media/abc.png')).toBe('/media/abc.png');
  });

  it('conserva URLs externas sin segmento /media/ (CDN, Google, fixtures)', () => {
    expect(toMediaSrc('https://cdn.altoque.com/avatars/mariana.jpg')).toBe(
      'https://cdn.altoque.com/avatars/mariana.jpg',
    );
    expect(toMediaSrc('https://lh3.googleusercontent.com/a/photo')).toBe(
      'https://lh3.googleusercontent.com/a/photo',
    );
    expect(toMediaSrc('blob:http://localhost/object-1')).toBe('blob:http://localhost/object-1');
  });
});
