import { describe, expect, it } from 'vitest';
import { normalizeAssistantText } from './assistantText';

describe('normalizeAssistantText', () => {
  it('returns an empty string for empty input', () => {
    expect(normalizeAssistantText('')).toBe('');
  });

  it('removes headings, bold, italics and inline code', () => {
    const input = '### Recomendación\n**Juan Pérez** es la opción *más económica* y usa `materiales` de calidad.';

    expect(normalizeAssistantText(input)).toBe(
      'Recomendación\nJuan Pérez es la opción más económica y usa materiales de calidad.'
    );
  });

  it('converts markdown bullets to plain bullets', () => {
    const input = '- Precio: bajo\n* Plazo: 2 días\n+ Documentación: verificada';

    expect(normalizeAssistantText(input)).toBe(
      '• Precio: bajo\n• Plazo: 2 días\n• Documentación: verificada'
    );
  });

  it('removes code fences and blockquote markers', () => {
    const input = '> Texto citado\n```json\n{"a": 1}\n```';

    expect(normalizeAssistantText(input)).toBe('Texto citado\n{"a": 1}');
  });

  it('collapses three or more newlines into a single blank line', () => {
    expect(normalizeAssistantText('Uno\n\n\n\nDos')).toBe('Uno\n\nDos');
  });
});
