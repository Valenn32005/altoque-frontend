import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useReportUser } from './useReportUser';
import { reportService, ReportApiError } from '../services/reportService';
import type { ReportSummaryResponse, ReportTarget } from '../types/reports';

const mockLogout = vi.fn();
vi.mock('./useAuth', () => ({
  useAuth: () => ({
    logout: mockLogout,
    user: { id: 1, role: 'CLIENT' },
    isAuthenticated: true,
  }),
}));

vi.mock('../services/reportService', () => ({
  reportService: {
    createReport: vi.fn(),
  },
  ReportApiError: class extends Error {
    readonly code: string;
    readonly status?: number;
    constructor(message: string, code: string, status?: number) {
      super(message);
      this.name = 'ReportApiError';
      this.code = code;
      this.status = status;
    }
  },
}));

const mockCreateReport = vi.mocked(reportService.createReport);

function createMockFile(name: string, sizeBytes: number, mimeType: string): File {
  const content = new Uint8Array(sizeBytes);
  return new File([content], name, { type: mimeType });
}

describe('useReportUser', () => {
  const clientTarget: ReportTarget = { type: 'client', clientId: 105 };

  beforeEach(() => {
    vi.clearAllMocks();
    URL.createObjectURL = vi.fn((file: File) => `blob:http://localhost/${file.name}`);
    URL.revokeObjectURL = vi.fn();
  });

  it('inicializa con estado vacío y no válido', () => {
    const { result } = renderHook(() => useReportUser({ target: clientTarget }));

    expect(result.current.reasons).toEqual([]);
    expect(result.current.description).toBe('');
    expect(result.current.files).toEqual([]);
    expect(result.current.validationError).toBeNull();
    expect(result.current.errorMessage).toBeNull();
    expect(result.current.isSubmitting).toBe(false);
    expect(result.current.isSuccess).toBe(false);
    expect(result.current.isValid).toBe(false);
  });

  it('permite alternar motivos y actualiza isValid', () => {
    const { result } = renderHook(() => useReportUser({ target: clientTarget }));

    act(() => {
      result.current.toggleReason('FRAUDE');
    });

    expect(result.current.reasons).toEqual(['FRAUDE']);
    expect(result.current.isValid).toBe(true);

    act(() => {
      result.current.toggleReason('FRAUDE');
    });

    expect(result.current.reasons).toEqual([]);
    expect(result.current.isValid).toBe(false);
  });

  it('requiere descripción no vacía cuando se selecciona OTRO', () => {
    const { result } = renderHook(() => useReportUser({ target: clientTarget }));

    act(() => {
      result.current.toggleReason('OTRO');
    });

    // Sin descripción -> no es válido
    expect(result.current.isValid).toBe(false);

    // Solo espacios -> no es válido
    act(() => {
      result.current.setDescription('   ');
    });
    expect(result.current.isValid).toBe(false);

    // Con texto real -> válido
    act(() => {
      result.current.setDescription('El usuario solicitó transferencias dudosas.');
    });
    expect(result.current.isValid).toBe(true);
  });

  it('invalida si la descripción excede los 1000 caracteres', () => {
    const { result } = renderHook(() => useReportUser({ target: clientTarget }));

    act(() => {
      result.current.toggleReason('COMPORTAMIENTO_INADECUADO');
      result.current.setDescription('a'.repeat(1001));
    });

    expect(result.current.isValid).toBe(false);
  });

  it('valida formatos de imagen permitidos (.jpg, .jpeg, .png)', () => {
    const { result } = renderHook(() => useReportUser({ target: clientTarget }));

    const invalidFile = createMockFile('evidencia.pdf', 1024, 'application/pdf');
    const validFile = createMockFile('captura.png', 2048, 'image/png');

    act(() => {
      result.current.addFiles([invalidFile, validFile]);
    });

    expect(result.current.files).toHaveLength(1);
    expect(result.current.files[0].file.name).toBe('captura.png');
    expect(result.current.validationError).toBe(
      'Formato no válido. Solo se admiten archivos JPG, PNG o WEBP.',
    );
  });

  it('valida tamaño máximo de 5 MB por archivo', () => {
    const { result } = renderHook(() => useReportUser({ target: clientTarget }));

    const hugeFile = createMockFile('pesada.jpg', 6 * 1024 * 1024, 'image/jpeg');

    act(() => {
      result.current.addFiles([hugeFile]);
    });

    expect(result.current.files).toHaveLength(0);
    expect(result.current.validationError).toBe(
      'Una de las imágenes supera el tamaño máximo permitido de 5 MB.',
    );
  });

  it('no permite adjuntar más de 5 archivos en total', () => {
    const { result } = renderHook(() => useReportUser({ target: clientTarget }));

    const fiveFiles = Array.from({ length: 5 }, (_, i) =>
      createMockFile(`foto-${i}.jpg`, 1000, 'image/jpeg'),
    );
    const extraFile = createMockFile('foto-extra.jpg', 1000, 'image/jpeg');

    act(() => {
      result.current.addFiles(fiveFiles);
    });
    expect(result.current.files).toHaveLength(5);

    act(() => {
      result.current.addFiles([extraFile]);
    });
    expect(result.current.files).toHaveLength(5);
    expect(result.current.validationError).toBe(
      'Solo podés adjuntar hasta 5 imágenes como evidencia.',
    );
  });

  it('remueve archivo y revoca su previewUrl', () => {
    const { result } = renderHook(() => useReportUser({ target: clientTarget }));

    const file = createMockFile('foto.jpg', 1000, 'image/jpeg');
    act(() => {
      result.current.addFiles([file]);
    });

    const previewUrl = result.current.files[0].previewUrl;

    act(() => {
      result.current.removeFile(0);
    });

    expect(result.current.files).toHaveLength(0);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith(previewUrl);
  });

  it('resetForm limpia el estado y revoca las URLs de previsualización', () => {
    const { result } = renderHook(() => useReportUser({ target: clientTarget }));

    const file = createMockFile('foto.jpg', 1000, 'image/jpeg');
    act(() => {
      result.current.toggleReason('FRAUDE');
      result.current.setDescription('Texto');
      result.current.addFiles([file]);
    });

    act(() => {
      result.current.resetForm();
    });

    expect(result.current.reasons).toEqual([]);
    expect(result.current.description).toBe('');
    expect(result.current.files).toEqual([]);
    expect(result.current.isValid).toBe(false);
    expect(URL.revokeObjectURL).toHaveBeenCalled();
  });

  it('envía el reporte correctamente armando el payload esperado', async () => {
    mockCreateReport.mockResolvedValueOnce({
      id: 1,
      reporterId: 1,
      reportedUserId: 105,
      status: 'PENDIENTE',
      reasons: ['FRAUDE'],
      description: 'Estafa confirmada',
      evidenceCount: 1,
      createdAt: '2026-11-03T18:00:00Z',
    });

    const onSuccessMock = vi.fn();
    const { result } = renderHook(() =>
      useReportUser({ target: clientTarget, onSuccess: onSuccessMock }),
    );

    const file = createMockFile('prueba.jpg', 1000, 'image/jpeg');

    act(() => {
      result.current.toggleReason('FRAUDE');
      result.current.setDescription('Estafa confirmada');
      result.current.addFiles([file]);
    });

    let success = false;
    await act(async () => {
      success = await result.current.submitReport();
    });

    expect(success).toBe(true);
    expect(result.current.isSuccess).toBe(true);
    expect(onSuccessMock).toHaveBeenCalledTimes(1);
    expect(mockCreateReport).toHaveBeenCalledWith(
      expect.objectContaining({
        reportedClientId: 105,
        reasons: ['FRAUDE'],
        description: 'Estafa confirmada',
        files: [file],
      }),
    );
  });

  it('previene envíos duplicados concurrentes con ref de bloqueo', async () => {
    let resolvePromise!: (val: ReportSummaryResponse) => void;
    mockCreateReport.mockImplementation(
      () =>
        new Promise<ReportSummaryResponse>((resolve) => {
          resolvePromise = resolve;
        }),
    );

    const { result } = renderHook(() => useReportUser({ target: clientTarget }));

    act(() => {
      result.current.toggleReason('INCUMPLIMIENTO');
    });

    // Disparar dos submits simultáneos
    let p1: Promise<boolean>;
    let p2: Promise<boolean>;

    act(() => {
      p1 = result.current.submitReport();
      p2 = result.current.submitReport();
    });

    expect(mockCreateReport).toHaveBeenCalledTimes(1);

    await act(async () => {
      resolvePromise!({
        id: 1,
        reporterId: 1,
        reportedUserId: 105,
        status: 'PENDIENTE',
        reasons: ['FRAUDE'],
        description: null,
        evidenceCount: 0,
        createdAt: '2026-11-03T18:00:00Z',
      });
      await p1;
      await p2;
    });
  });

  it('mapea error 409 REPORT_ALREADY_EXISTS al mensaje en español requerido', async () => {
    mockCreateReport.mockRejectedValueOnce(
      new ReportApiError('Ya reportaste a este usuario.', 'REPORT_ALREADY_EXISTS', 409),
    );

    const { result } = renderHook(() => useReportUser({ target: clientTarget }));

    act(() => {
      result.current.toggleReason('FRAUDE');
    });

    let success = true;
    await act(async () => {
      success = await result.current.submitReport();
    });

    expect(success).toBe(false);
    expect(result.current.errorMessage).toBe('Ya reportaste a este usuario.');
    expect(result.current.isSuccess).toBe(false);
  });

  it('cierra sesión con logout() ante un error 401 de sesión expirada', async () => {
    mockCreateReport.mockRejectedValueOnce({
      response: { status: 401, data: { message: 'Unauthorized' } },
    });

    const { result } = renderHook(() => useReportUser({ target: clientTarget }));

    act(() => {
      result.current.toggleReason('FRAUDE');
    });

    await act(async () => {
      await result.current.submitReport();
    });

    expect(mockLogout).toHaveBeenCalledTimes(1);
    expect(result.current.errorMessage).toBe(
      'Tu sesión ha expirado. Por favor, iniciá sesión nuevamente.',
    );
  });
});
