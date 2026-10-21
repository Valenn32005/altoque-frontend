import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useCredentialDocument } from './useCredentialDocument';
import { professionalService } from '../services/professionalService';
import { PROFILE_ERROR_MESSAGES } from '../utils/profileErrorMessages';

const mockLogout = vi.fn();

vi.mock('./useAuth', () => ({
  useAuth: () => ({
    logout: mockLogout,
  }),
}));

vi.mock('../services/professionalService', () => ({
  professionalService: {
    getCredentialDocument: vi.fn(),
  },
}));

const mockedGetCredentialDocument = vi.mocked(
  professionalService.getCredentialDocument,
);

describe('useCredentialDocument', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('inicia en estado inactivo sin URL ni errores', () => {
    const { result } = renderHook(() => useCredentialDocument());

    expect(result.current.isLoading).toBe(false);
    expect(result.current.blobUrl).toBeNull();
    expect(result.current.errorMessage).toBeNull();
  });

  it('descarga el documento exitosamente y genera un Blob URL', async () => {
    const mockBlob = new Blob(['contenido'], { type: 'application/pdf' });
    mockedGetCredentialDocument.mockResolvedValueOnce(mockBlob);

    const { result } = renderHook(() => useCredentialDocument());

    let fetchPromise: Promise<void>;
    act(() => {
      fetchPromise = result.current.fetchDocument('pro-1', 'cred-1');
    });

    expect(result.current.isLoading).toBe(true);

    await act(async () => {
      await fetchPromise;
    });

    expect(result.current.isLoading).toBe(false);
    expect(result.current.blobUrl).toMatch(/^blob:/);
    expect(result.current.errorMessage).toBeNull();
    expect(URL.createObjectURL).toHaveBeenCalledWith(mockBlob);
  });

  it('revoca el Blob URL al cerrar con closeDocument()', async () => {
    const mockBlob = new Blob(['contenido'], { type: 'application/pdf' });
    mockedGetCredentialDocument.mockResolvedValueOnce(mockBlob);

    const { result } = renderHook(() => useCredentialDocument());

    await act(async () => {
      await result.current.fetchDocument('pro-1', 'cred-1');
    });

    const currentUrl = result.current.blobUrl;
    expect(currentUrl).not.toBeNull();

    act(() => {
      result.current.closeDocument();
    });

    expect(URL.revokeObjectURL).toHaveBeenCalledWith(currentUrl);
    expect(result.current.blobUrl).toBeNull();
    expect(result.current.errorMessage).toBeNull();
  });

  it('revoca el Blob URL activo al desmontar el componente', async () => {
    const mockBlob = new Blob(['contenido'], { type: 'application/pdf' });
    mockedGetCredentialDocument.mockResolvedValueOnce(mockBlob);

    const { result, unmount } = renderHook(() => useCredentialDocument());

    await act(async () => {
      await result.current.fetchDocument('pro-1', 'cred-1');
    });

    const activeUrl = result.current.blobUrl;
    expect(activeUrl).not.toBeNull();

    unmount();

    expect(URL.revokeObjectURL).toHaveBeenCalledWith(activeUrl);
  });

  it('libera la URL previa si se solicita un segundo documento', async () => {
    const mockBlob1 = new Blob(['doc1'], { type: 'application/pdf' });
    const mockBlob2 = new Blob(['doc2'], { type: 'application/pdf' });

    mockedGetCredentialDocument.mockResolvedValueOnce(mockBlob1);
    mockedGetCredentialDocument.mockResolvedValueOnce(mockBlob2);

    const { result } = renderHook(() => useCredentialDocument());

    await act(async () => {
      await result.current.fetchDocument('pro-1', 'cred-1');
    });

    const firstUrl = result.current.blobUrl;

    await act(async () => {
      await result.current.fetchDocument('pro-1', 'cred-2');
    });

    expect(URL.revokeObjectURL).toHaveBeenCalledWith(firstUrl);
    expect(result.current.blobUrl).not.toBe(firstUrl);
  });

  it('captura error 404 y fija mensaje amigable ("El documento no está disponible")', async () => {
    mockedGetCredentialDocument.mockRejectedValueOnce({ statusCode: 404 });

    const { result } = renderHook(() => useCredentialDocument());

    await act(async () => {
      await result.current.fetchDocument('pro-1', 'cred-inexistente');
    });

    expect(result.current.isLoading).toBe(false);
    expect(result.current.blobUrl).toBeNull();
    expect(result.current.errorMessage).toBe(PROFILE_ERROR_MESSAGES.documentNotFound);
  });

  it('ejecuta logout y fija mensaje de sesión expirada ante error 401', async () => {
    mockedGetCredentialDocument.mockRejectedValueOnce({ statusCode: 401 });

    const { result } = renderHook(() => useCredentialDocument());

    await act(async () => {
      await result.current.fetchDocument('pro-1', 'cred-1');
    });

    expect(mockLogout).toHaveBeenCalledTimes(1);
    expect(result.current.errorMessage).toBe(PROFILE_ERROR_MESSAGES.sessionExpired);
    expect(result.current.blobUrl).toBeNull();
  });

  it('es resiliente ante el desmontaje del componente mientras la descarga está en vuelo', async () => {
    let resolveDownload: ((b: Blob) => void) | undefined;
    mockedGetCredentialDocument.mockReturnValueOnce(
      new Promise<Blob>((resolve) => {
        resolveDownload = resolve;
      }),
    );

    const { result, unmount } = renderHook(() => useCredentialDocument());

    act(() => {
      void result.current.fetchDocument('pro-1', 'cred-1');
    });

    expect(result.current.isLoading).toBe(true);

    unmount();

    expect(() => {
      resolveDownload?.(new Blob(['blob tardio']));
    }).not.toThrow();
  });

  it('gestiona carreras entre dos descargas: la descarga previa más lenta no sobrescribe a la más reciente', async () => {
    let resolveFirst!: (b: Blob) => void;
    let resolveSecond!: (b: Blob) => void;

    mockedGetCredentialDocument.mockReturnValueOnce(
      new Promise<Blob>((resolve) => {
        resolveFirst = resolve;
      }),
    );
    mockedGetCredentialDocument.mockReturnValueOnce(
      new Promise<Blob>((resolve) => {
        resolveSecond = resolve;
      }),
    );

    const { result } = renderHook(() => useCredentialDocument());

    // Inicia primera descarga
    act(() => {
      void result.current.fetchDocument('pro-1', 'cred-1');
    });

    // Inicia segunda descarga mientras la primera sigue pendiente
    act(() => {
      void result.current.fetchDocument('pro-1', 'cred-2');
    });

    const blob1 = new Blob(['documento previo mas lento'], { type: 'application/pdf' });
    const blob2 = new Blob(['documento nuevo mas rapido'], { type: 'image/png' });

    // Resuelve la segunda descarga primero
    await act(async () => {
      resolveSecond(blob2);
    });

    const activeUrl = result.current.blobUrl;
    expect(activeUrl).toBeTruthy();
    expect(URL.createObjectURL).toHaveBeenCalledWith(blob2);

    // Resuelve la primera descarga tardíamente
    await act(async () => {
      resolveFirst(blob1);
    });

    // La URL activa sigue siendo la de la segunda descarga y la primera no la sobrescribe
    expect(result.current.blobUrl).toBe(activeUrl);
    expect(URL.createObjectURL).toHaveBeenCalledTimes(1);
    expect(vi.mocked(URL.createObjectURL).mock.calls[0][0]).toBe(blob2);
    expect(vi.mocked(URL.createObjectURL).mock.calls[0][0]).not.toBe(blob1);
    expect(URL.revokeObjectURL).not.toHaveBeenCalledWith(activeUrl);
  });

  it('no reabre el documento ni crea URLs huérfanas si se llama a closeDocument durante una descarga pendiente', async () => {
    let resolvePending!: (b: Blob) => void;
    mockedGetCredentialDocument.mockReturnValueOnce(
      new Promise<Blob>((resolve) => {
        resolvePending = resolve;
      }),
    );

    const { result } = renderHook(() => useCredentialDocument());

    act(() => {
      void result.current.fetchDocument('pro-1', 'cred-1');
    });
    expect(result.current.isLoading).toBe(true);

    act(() => {
      result.current.closeDocument();
    });

    expect(result.current.isLoading).toBe(false);
    expect(result.current.blobUrl).toBeNull();

    const mockBlob = new Blob(['contenido tardio']);
    await act(async () => {
      resolvePending(mockBlob);
    });

    expect(result.current.blobUrl).toBeNull();
    expect(result.current.isLoading).toBe(false);
    expect(URL.createObjectURL).not.toHaveBeenCalledWith(mockBlob);
  });
});
