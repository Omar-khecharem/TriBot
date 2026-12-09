import type { SystemHealthResponse } from '../types/system';
import { api } from './api';

export async function getSystemHealth(): Promise<SystemHealthResponse> {
  const { data } = await api.get<SystemHealthResponse>('/api/system/health');
  return data;
}
