import { describe, it, expect, vi, beforeEach } from 'vitest';
import apiClient from './apiClient';
import { healthService } from './health';
import type { HealthResponse } from '../types/health';

vi.mock('./apiClient', () => ({
  default: {
    get: vi.fn(),
  },
}));

const mockGet = apiClient.get as unknown as ReturnType<typeof vi.fn>;

const mockHealthResponse: HealthResponse = {
  status: 'UP',
  timestamp: '2026-10-15T22:30:00Z',
  version: '1.0.0',
  components: {
    database: {
      status: 'UP',
      details: {
        database: 'PostgreSQL',
        validationQuery: 'SELECT 1',
      },
    },
  },
};

describe('healthService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('debe llamar GET a /api/v1/health', async () => {
    mockGet.mockResolvedValueOnce({ data: mockHealthResponse });

    await healthService.getHealthStatus();

    expect(mockGet).toHaveBeenCalledWith('/api/v1/health');
  });

  it('debe retornar la data del HealthResponse', async () => {
    mockGet.mockResolvedValueOnce({ data: mockHealthResponse });

    const result = await healthService.getHealthStatus();

    expect(result).toEqual(mockHealthResponse);
    expect(result.status).toBe('UP');
    expect(result.components.database?.status).toBe('UP');
  });

  it('debe propagar el error si el backend responde 503', async () => {
    mockGet.mockRejectedValueOnce(new Error('Request failed with status code 503'));

    await expect(healthService.getHealthStatus()).rejects.toThrow('503');
  });

  it('debe propagar el error si hay falla de red', async () => {
    mockGet.mockRejectedValueOnce(new Error('Network Error'));

    await expect(healthService.getHealthStatus()).rejects.toThrow('Network Error');
  });
});
