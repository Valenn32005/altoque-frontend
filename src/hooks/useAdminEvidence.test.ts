import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useAdminEvidence } from './useAdminEvidence';
import { adminService } from '../services/adminService';
import type { AdminEvidence } from '../types/admin';

vi.mock('../services/adminService', () => ({
  adminService: {
    getEvidenceBlob: vi.fn(),
  },
}));

describe('useAdminEvidence', () => {
  const mockEvidences: AdminEvidence[] = [
    {
      id: 1,
      originalFilename: 'foto1.png',
      mimeType: 'image/png',
      fileSize: 1024,
      downloadUrl: '/api/v1/admin/reports/10/evidences/1',
    },
    {
      id: 2,
      originalFilename: 'foto2.jpg',
      mimeType: 'image/jpeg',
      fileSize: 2048,
      downloadUrl: '/api/v1/admin/reports/10/evidences/2',
    },
  ];

  let createObjectURLSpy: ReturnType<typeof vi.spyOn>;
  let revokeObjectURLSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    vi.clearAllMocks();
    createObjectURLSpy = vi
      .spyOn(URL, 'createObjectURL')
      .mockImplementation((blob) => `blob:mock-${(blob as Blob).size || 'url'}`);
    revokeObjectURLSpy = vi
      .spyOn(URL, 'revokeObjectURL')
      .mockImplementation(() => {});
  });

  afterEach(() => {
    createObjectURLSpy.mockRestore();
    revokeObjectURLSpy.mockRestore();
  });

  it('descarga evidencias en paralelo y crea Object URLs para cada una', async () => {
    const mockBlob1 = new Blob(['img1'], { type: 'image/png' });
    const mockBlob2 = new Blob(['img2'], { type: 'image/jpeg' });

    vi.mocked(adminService.getEvidenceBlob)
      .mockResolvedValueOnce(mockBlob1)
      .mockResolvedValueOnce(mockBlob2);

    const { result } = renderHook(() => useAdminEvidence(10, mockEvidences));

    expect(result.current.isLoadingAny).toBe(true);

    await waitFor(() => {
      expect(result.current.isLoadingAny).toBe(false);
    });

    expect(adminService.getEvidenceBlob).toHaveBeenCalledWith(10, 1);
    expect(adminService.getEvidenceBlob).toHaveBeenCalledWith(10, 2);

    expect(result.current.items).toHaveLength(2);
    expect(result.current.items[0].status).toBe('ready');
    expect(result.current.items[0].blobUrl).toBeTruthy();
    expect(result.current.items[1].status).toBe('ready');
    expect(result.current.items[1].blobUrl).toBeTruthy();
  });

  it('maneja errores individuales sin afectar la carga de otras evidencias', async () => {
    const mockBlob2 = new Blob(['img2'], { type: 'image/jpeg' });

    vi.mocked(adminService.getEvidenceBlob)
      .mockRejectedValueOnce(new Error('404 Not Found'))
      .mockResolvedValueOnce(mockBlob2);

    const { result } = renderHook(() => useAdminEvidence(10, mockEvidences));

    await waitFor(() => {
      expect(result.current.isLoadingAny).toBe(false);
    });

    expect(result.current.items[0].status).toBe('error');
    expect(result.current.items[0].errorMessage).toBe('No se pudo cargar la imagen');
    expect(result.current.items[0].blobUrl).toBeNull();

    expect(result.current.items[1].status).toBe('ready');
    expect(result.current.items[1].blobUrl).toBeTruthy();
  });

  it('permite reintentar la descarga de una evidencia fallida', async () => {
    vi.mocked(adminService.getEvidenceBlob)
      .mockRejectedValueOnce(new Error('Fallo de red'))
      .mockResolvedValueOnce(new Blob(['img2']));

    const { result } = renderHook(() => useAdminEvidence(10, mockEvidences));

    await waitFor(() => {
      expect(result.current.items[0].status).toBe('error');
    });

    vi.mocked(adminService.getEvidenceBlob).mockResolvedValueOnce(
      new Blob(['img1-recuperada']),
    );

    await act(async () => {
      await result.current.retryEvidence(1);
    });

    await waitFor(() => {
      expect(result.current.items[0].status).toBe('ready');
      expect(result.current.items[0].errorMessage).toBeNull();
    });
  });

  it('revoca todas las URLs de objeto al desmontar el hook', async () => {
    vi.mocked(adminService.getEvidenceBlob)
      .mockResolvedValueOnce(new Blob(['img1']))
      .mockResolvedValueOnce(new Blob(['img2']));

    const { result, unmount } = renderHook(() => useAdminEvidence(10, mockEvidences));

    await waitFor(() => {
      expect(result.current.isLoadingAny).toBe(false);
    });

    unmount();

    expect(revokeObjectURLSpy).toHaveBeenCalledTimes(2);
  });
});
