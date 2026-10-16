import { useCallback, useEffect, useState } from 'react';
import { healthService } from '../services/health';
import type { HealthCheckUIState, HealthResponse } from '../types/health';

export function useHealthCheck(): HealthCheckUIState & { retry: () => void } {
  const [state, setState] = useState<HealthCheckUIState>({
    isLoading: true,
    data: null,
    errorMessage: null,
    lastCheckedAt: null,
  });

  const fetchHealth = useCallback(async () => {
    setState((prev) => ({ ...prev, isLoading: true, errorMessage: null }));
    try {
      const data: HealthResponse = await healthService.getHealthStatus();
      setState({
        isLoading: false,
        data,
        errorMessage: null,
        lastCheckedAt: new Date(),
      });
    } catch {
      setState({
        isLoading: false,
        data: null,
        errorMessage: 'No se pudo conectar con el servidor. Verificá que el backend esté activo.',
        lastCheckedAt: new Date(),
      });
    }
  }, []);

  useEffect(() => {
    fetchHealth();
  }, [fetchHealth]);

  return { ...state, retry: fetchHealth };
}
