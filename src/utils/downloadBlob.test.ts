import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { triggerBrowserDownload } from './downloadBlob';

describe('triggerBrowserDownload', () => {
  const createObjectURL = vi.fn(() => 'blob:mock-url');
  const revokeObjectURL = vi.fn();

  beforeEach(() => {
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL, revokeObjectURL }));
  });

  afterEach(() => {
    vi.restoreAllMocks();
    createObjectURL.mockClear();
    revokeObjectURL.mockClear();
  });

  it('crea el enlace con el nombre indicado, lo acciona y libera la URL temporal', () => {
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
    const blob = new Blob(['%PDF-1.4'], { type: 'application/pdf' });

    triggerBrowserDownload(blob, 'comprobante-AT-2026-000001.pdf');

    expect(createObjectURL).toHaveBeenCalledWith(blob);
    expect(clickSpy).toHaveBeenCalledTimes(1);
    const anchor = clickSpy.mock.contexts[0] as HTMLAnchorElement;
    expect(anchor.download).toBe('comprobante-AT-2026-000001.pdf');
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:mock-url');
    expect(document.querySelector('a[download]')).toBeNull();
  });

  it('libera la URL incluso si el navegador falla al accionar el enlace', () => {
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {
      throw new Error('bloqueado');
    });

    expect(() => triggerBrowserDownload(new Blob(['x']), 'a.pdf')).toThrow('bloqueado');
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:mock-url');
  });
});
