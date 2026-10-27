import { describe, expect, it } from 'vitest';
import { toMediaSrc } from './mediaUrl';

describe('toMediaSrc', () => {
  it('reescribe URLs de /media solo cuando apuntan a localhost/127.0.0.1 (backend local)', () => {
    expect(toMediaSrc('http://localhost:8080/media/abc-123.png')).toBe('/media/abc-123.png');
    expect(toMediaSrc('http://127.0.0.1:8080/media/abc-123.png')).toBe('/media/abc-123.png');
  });

  it('conserva URLs absolutas de /media en hosts públicos (el deploy puede no tener proxy de /media)', () => {
    // En el deploy el /media relativo responde 404 porque el static site de
    // Render no proxyea al backend: el navegador debe ir directo al backend.
    expect(toMediaSrc('https://backend-altoque.onrender.com/media/abc-123.jpg')).toBe(
      'https://backend-altoque.onrender.com/media/abc-123.jpg',
    );
    expect(toMediaSrc('https://backend.altoque.com/media/foto.jpg')).toBe(
      'https://backend.altoque.com/media/foto.jpg',
    );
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
