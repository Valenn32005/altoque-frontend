export type SystemStatus = 'UP' | 'DOWN';

export interface ComponentHealth {
  status: SystemStatus;
  details?: {
    database?: string;
    validationQuery?: string;
    error?: string;
    [key: string]: unknown;
  };
}

export interface HealthResponse {
  status: SystemStatus;
  timestamp: string;
  version: string;
  components: {
    database?: ComponentHealth;
    [subsystem: string]: ComponentHealth | undefined;
  };
}

export interface HealthCheckUIState {
  isLoading: boolean;
  data: HealthResponse | null;
  errorMessage: string | null;
  lastCheckedAt: Date | null;
}
