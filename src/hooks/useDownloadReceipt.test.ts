import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { paymentService } from '../services/paymentService';
import { PaymentApiError } from '../types/payment';
import { triggerBrowserDownload } from '../utils/downloadBlob';
import { useDownloadReceipt } from './useDownloadReceipt';

vi.mock('../services/paymentService', () => ({
  paymentService: { downloadReceiptPdf: vi.fn() },
}));
vi.mock('../utils/downloadBlob', () => ({
  triggerBrowserDownload: vi.fn(),
}));

const mockedDownload = vi.mocked(paymentService.downloadReceiptPdf);
const mockedTrigger = vi.mocked(triggerBrowserDownload);

const file = { blob: new Blob(['%PDF-1.4'], { type: 'application/pdf' }), filename: 'comprobante-AT-2026-000001.pdf' };

beforeEach(() => {
  vi.clearAllMocks();
});

describe('useDownloadReceipt', () => {
  it('descarga el PDF autenticado, dispara la descarga en el navegador y pasa por isDownloading', async () => {
    let resolveDownload: (value: typeof file) => void = () => undefined;
    mockedDownload.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveDownload = resolve;
      }),
    );
    const { result } = renderHook(() => useDownloadReceipt());

    let promise: Promise<boolean> = Promise.resolve(false);
    act(() => {
      promise = result.current.download(101, 'AT-2026-000001');
    });
    expect(result.current.isDownloading).toBe(true);
    expect(result.current.downloadingPaymentId).toBe(101);

    await act(async () => {
      resolveDownload(file);
      await promise;
    });

    expect(await promise).toBe(true);
    expect(result.current.isDownloading).toBe(false);
    expect(mockedDownload).toHaveBeenCalledWith(101, 'comprobante-AT-2026-000001.pdf');
    expect(mockedTrigger).toHaveBeenCalledWith(file.blob, file.filename);
  });

  it('ignora una segunda descarga mientras hay una en curso', async () => {
    mockedDownload.mockReturnValueOnce(new Promise(() => undefined));
    const { result } = renderHook(() => useDownloadReceipt());

    act(() => {
      void result.current.download(101);
    });
    let second = true;
    await act(async () => {
      second = await result.current.download(102);
    });

    expect(second).toBe(false);
    expect(mockedDownload).toHaveBeenCalledTimes(1);
  });

  it('ante un error expone el mensaje, no descarga nada y libera el botón', async () => {
    mockedDownload.mockRejectedValueOnce(new PaymentApiError('No pudimos conectar', 'NETWORK_ERROR', undefined, true));
    const { result } = renderHook(() => useDownloadReceipt());

    let ok = true;
    await act(async () => {
      ok = await result.current.download(101);
    });

    expect(ok).toBe(false);
    expect(result.current.error?.code).toBe('NETWORK_ERROR');
    expect(result.current.isDownloading).toBe(false);
    expect(mockedTrigger).not.toHaveBeenCalled();

    act(() => result.current.clearError());
    expect(result.current.error).toBeNull();
  });

  it('un nuevo intento limpia el error anterior', async () => {
    mockedDownload.mockRejectedValueOnce(new PaymentApiError('x', 'SERVER_ERROR', 500)).mockResolvedValueOnce(file);
    const { result } = renderHook(() => useDownloadReceipt());

    await act(async () => {
      await result.current.download(101);
    });
    expect(result.current.error).not.toBeNull();

    await act(async () => {
      await result.current.download(101);
    });
    expect(result.current.error).toBeNull();
  });
});
