import { describe, expect, it } from 'vitest';
import { notificationTheme } from './notificationTheme';

describe('notificationTheme', () => {
  it('el profesional usa azul de marca y ningún verde', () => {
    const theme = notificationTheme('PROFESSIONAL');

    expect(Object.values(theme).join(' ')).toMatch(/brand-blue/);
    expect(Object.values(theme).join(' ')).not.toMatch(/emerald|brand-green|green-/);
  });

  it('el cliente conserva su verde y ningún azul de marca', () => {
    const theme = notificationTheme('CLIENT');

    expect(Object.values(theme).join(' ')).toMatch(/emerald|brand-green/);
    expect(Object.values(theme).join(' ')).not.toMatch(/brand-blue/);
  });

  it('sin rol informado se comporta como cliente (el comportamiento de siempre)', () => {
    expect(notificationTheme(undefined)).toEqual(notificationTheme('CLIENT'));
    expect(notificationTheme('ADMIN')).toEqual(notificationTheme('CLIENT'));
  });
});
