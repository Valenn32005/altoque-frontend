import { describe, expect, it } from 'vitest';
import { chatTheme } from './chatTheme';

describe('chatTheme', () => {
  it('el cliente (y cualquier rol sin definir) usa el verde de marca, sin azul', () => {
    for (const role of ['CLIENT', undefined, 'ADMIN']) {
      const values = Object.values(chatTheme(role)).join(' ');
      expect(values).toMatch(/brand-green/);
      expect(values).not.toMatch(/brand-blue/);
    }
  });

  it('el profesional usa el azul de marca, sin verde', () => {
    const values = Object.values(chatTheme('PROFESSIONAL')).join(' ');
    expect(values).toMatch(/brand-blue/);
    expect(values).not.toMatch(/brand-green/);
  });

  it('ambos temas definen las mismas claves', () => {
    expect(Object.keys(chatTheme('PROFESSIONAL')).sort()).toEqual(Object.keys(chatTheme('CLIENT')).sort());
  });
});
