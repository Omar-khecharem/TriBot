export type HealthStatus = 'UP' | 'DEGRADED' | 'DOWN';

export interface SystemComponentHealth {
  id: string;
  name: string;
  status: HealthStatus;
  checkedAt: string;
  responseTimeMs: number | null;
  error: string | null;
  details: Record<string, unknown>;
}

export interface SystemHealthResponse {
  status: HealthStatus;
  checkedAt: string;
  components: SystemComponentHealth[];
}

export type WebcamStatus = 'idle' | 'checking' | 'up' | 'down';

export interface WebcamProbe {
  status: WebcamStatus;
  checkedAt: Date | null;
  latencyMs: number | null;
  deviceLabel: string | null;
  error: string | null;
}
