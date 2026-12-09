import { useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getStatistics } from '../services/detections';
import { detectionKeys } from '../lib/queryClient';
import { getApiErrorMessage } from '../utils/errors';

const REFETCH_INTERVAL = 15000;

export function useStatistics() {
  const query = useQuery({
    queryKey: detectionKeys.stats(),
    queryFn: getStatistics,
    staleTime: 10000,
    refetchInterval: REFETCH_INTERVAL,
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
