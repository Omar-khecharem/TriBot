import { useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getSystemHealth } from '../services/system';
import { getApiErrorMessage } from '../utils/errors';
import type { SystemHealthResponse } from '../types/system';

const REFETCH_INTERVAL = 15000;

export function useSystemHealth() {
  const query = useQuery<SystemHealthResponse>({
    queryKey: ['system', 'health'],
    queryFn: getSystemHealth,
    staleTime: 10000,
    refetchInterval: REFETCH_INTERVAL,
    retry: 0,
  });

  const refresh = useCallback(async () => {
    await query.refetch();
  }, [query.refetch]);

  return {
    data: query.data ?? null,
    loading: query.isPending,
    refreshing: query.isFetching && !query.isPending,
    error: query.error ? getApiErrorMessage(query.error) : null,
    lastUpdated: query.dataUpdatedAt > 0 ? new Date(query.dataUpdatedAt) : null,
    refresh,
  };
}
