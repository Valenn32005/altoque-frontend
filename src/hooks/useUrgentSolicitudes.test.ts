import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { professionalSolicitudService } from '../services/professionalSolicitudService';
import {
  resetUrgentSolicitudesForTests,
  useUrgentSolicitudes,
} from './useUrgentSolicitudes';

vi.mock('../services/professionalSolicitudService', () => ({
  professionalSolicitudService: { list: vi.fn() },
}));

const mockedList = vi.mocked(professionalSolicitudService.list);

describe('useUrgentSolicitudes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetUrgentSolicitudesForTests();
  });

  it('usa una sola llamada para el resumen y la sección de urgentes', async () => {
    mockedList.mockResolvedValue({
      content: [
        {
          id: 1,
          isUrgent: true,
          createdAt: '2026-11-07T10:00:00Z',
        },
      ],
      totalElements: 1,
    } as never);

    const overview = renderHook(() => useUrgentSolicitudes());
    const section = renderHook(() => useUrgentSolicitudes());

    await waitFor(() => expect(section.result.current.isLoading).toBe(false));

    expect(mockedList).toHaveBeenCalledTimes(1);
    expect(overview.result.current.requests).toHaveLength(1);
    expect(section.result.current.totalElements).toBe(1);
  });
});
