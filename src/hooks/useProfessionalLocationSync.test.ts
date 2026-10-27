import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  PROFESSIONAL_LOCATION_LAST_SYNC_KEY,
  PROFESSIONAL_LOCATION_SYNC_INTERVAL_MS,
  useProfessionalLocationSync,
} from './useProfessionalLocationSync';
import { professionalService } from '../services/professionalService';

const mockUseAuth = vi.fn();
const mockRequestLocation = vi.fn();

vi.mock('./useAuth', () => ({
  useAuth: () => mockUseAuth(),
}));

vi.mock('./useCurrentLocation', () => ({
  useCurrentLocation: () => ({
    status: 'idle',
    latitude: null,
    longitude: null,
    errorMessage: null,
    isSupported: true,
    requestLocation: mockRequestLocation,
  }),
}));

vi.mock('../services/professionalService', () => ({
  professionalService: {
    updateMyLocation: vi.fn(),
  },
}));

const mockedUpdateMyLocation = vi.mocked(professionalService.updateMyLocation);

describe('useProfessionalLocationSync (US 19B)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.sessionStorage.clear();
    mockRequestLocation.mockResolvedValue({ latitude: -34.6037, longitude: -58.3816 });
    mockUseAuth.mockReturnValue({ user: { role: 'PROFESSIONAL' } });
    mockedUpdateMyLocation.mockResolvedValue(undefined);
  });

  it('envía la ubicación actual al backend cuando el rol es PROFESSIONAL', async () => {
    const { result } = renderHook(() => useProfessionalLocationSync());

    await waitFor(() => {
      expect(result.current.status).toBe('success');
    });

    expect(mockedUpdateMyLocation).toHaveBeenCalledWith({
      latitude: -34.6037,
      longitude: -58.3816,
    });
    expect(result.current.lastSyncedAt).not.toBeNull();
    expect(window.sessionStorage.getItem(PROFESSIONAL_LOCATION_LAST_SYNC_KEY)).not.toBeNull();
  });

  it('no envía nada cuando el rol no es PROFESSIONAL', async () => {
    mockUseAuth.mockReturnValue({ user: { role: 'CLIENT' } });

    const { result } = renderHook(() => useProfessionalLocationSync());

    await act(async () => {
      await Promise.resolve();
    });

    expect(mockRequestLocation).not.toHaveBeenCalled();
    expect(mockedUpdateMyLocation).not.toHaveBeenCalled();
    expect(result.current.status).toBe('idle');
  });

  it('respeta el throttle de 5 minutos entre envíos', async () => {
    window.sessionStorage.setItem(
      PROFESSIONAL_LOCATION_LAST_SYNC_KEY,
      String(Date.now() - 60_000),
    );

    const { result } = renderHook(() => useProfessionalLocationSync());

    await waitFor(() => {
      expect(result.current.status).toBe('skipped');
    });

    expect(mockRequestLocation).not.toHaveBeenCalled();
    expect(mockedUpdateMyLocation).not.toHaveBeenCalled();
  });

  it('permite forzar la sincronización ignorando el throttle', async () => {
    window.sessionStorage.setItem(
      PROFESSIONAL_LOCATION_LAST_SYNC_KEY,
      String(Date.now() - 60_000),
    );

    const { result } = renderHook(() => useProfessionalLocationSync());

    await waitFor(() => {
      expect(result.current.status).toBe('skipped');
    });

    let synced = false;
    await act(async () => {
      synced = await result.current.sync(true);
    });

    expect(synced).toBe(true);
    expect(mockedUpdateMyLocation).toHaveBeenCalledTimes(1);
  });

  it('no registra el timestamp cuando el backend falla', async () => {
    mockedUpdateMyLocation.mockRejectedValueOnce(new Error('fallo de red'));

    const { result } = renderHook(() => useProfessionalLocationSync());

    await waitFor(() => {
      expect(result.current.status).toBe('error');
    });

    expect(result.current.lastSyncedAt).toBeNull();
    expect(window.sessionStorage.getItem(PROFESSIONAL_LOCATION_LAST_SYNC_KEY)).toBeNull();
  });

  it('no llama al backend si la geolocalización no está disponible', async () => {
    mockRequestLocation.mockResolvedValueOnce(null);

    const { result } = renderHook(() => useProfessionalLocationSync());

    await waitFor(() => {
      expect(result.current.status).toBe('error');
    });

    expect(mockedUpdateMyLocation).not.toHaveBeenCalled();
  });

  it('expone la ventana de throttle de 5 minutos', () => {
    expect(PROFESSIONAL_LOCATION_SYNC_INTERVAL_MS).toBe(300000);
  });
});

describe('useProfessionalLocationSync - opciones de tracking', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.sessionStorage.clear();
    mockRequestLocation.mockResolvedValue({ latitude: -34.6037, longitude: -58.3816 });
    mockUseAuth.mockReturnValue({ user: { role: 'PROFESSIONAL' } });
    mockedUpdateMyLocation.mockResolvedValue(undefined);
  });

  it('con enabled: false no envía nada al montar (tracking pausado)', async () => {
    const { result } = renderHook(() => useProfessionalLocationSync({ enabled: false }));

    await act(async () => {
      await Promise.resolve();
    });

    expect(mockRequestLocation).not.toHaveBeenCalled();
    expect(mockedUpdateMyLocation).not.toHaveBeenCalled();
    expect(result.current.status).toBe('idle');
  });

  it('con enabled: false no envía nada incluso con intervalEnabled: true', async () => {
    vi.useFakeTimers();
    try {
      renderHook(() =>
        useProfessionalLocationSync({ enabled: false, intervalEnabled: true }),
      );

      await act(async () => {
        await vi.advanceTimersByTimeAsync(PROFESSIONAL_LOCATION_SYNC_INTERVAL_MS * 3);
      });

      expect(mockRequestLocation).not.toHaveBeenCalled();
      expect(mockedUpdateMyLocation).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });

  it('con intervalEnabled: true repite el envío pasivo cada 5 minutos', async () => {
    vi.useFakeTimers();
    try {
      renderHook(() =>
        useProfessionalLocationSync({ intervalEnabled: true }),
      );

      await act(async () => {
        await Promise.resolve();
      });
      expect(mockedUpdateMyLocation).toHaveBeenCalledTimes(1);

      await act(async () => {
        await vi.advanceTimersByTimeAsync(PROFESSIONAL_LOCATION_SYNC_INTERVAL_MS + 1);
      });
      expect(mockedUpdateMyLocation).toHaveBeenCalledTimes(2);

      await act(async () => {
        await vi.advanceTimersByTimeAsync(PROFESSIONAL_LOCATION_SYNC_INTERVAL_MS + 1);
      });
      expect(mockedUpdateMyLocation).toHaveBeenCalledTimes(3);
    } finally {
      vi.useRealTimers();
    }
  });

  it('sin intervalEnabled (default) no repite envíos tras 5 minutos', async () => {
    vi.useFakeTimers();
    try {
      renderHook(() => useProfessionalLocationSync());

      await act(async () => {
        await Promise.resolve();
      });
      expect(mockedUpdateMyLocation).toHaveBeenCalledTimes(1);

      await act(async () => {
        await vi.advanceTimersByTimeAsync(PROFESSIONAL_LOCATION_SYNC_INTERVAL_MS * 4);
      });
      expect(mockedUpdateMyLocation).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });
});
