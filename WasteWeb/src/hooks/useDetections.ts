import { useCallback, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { Detection, DetectionFilters } from '../types/detection';
import { getDetections } from '../services/detections';
import { detectionKeys, normalizeDetectionFilters } from '../lib/queryClient';
import { getApiErrorMessage } from '../utils/errors';

const EMPTY_DETECTIONS: Detection[] = [];
const REFETCH_INTERVAL = 20000;

export function useDetections(filters: DetectionFilters = {}) {
  const normalizedFilters = useMemo(
    () => normalizeDetectionFilters(filters),
    [filters.classPredicted, filters.reviewStatus],
  );

  const query = useQuery({
    queryKey: detectionKeys.list(normalizedFilters),
    queryFn: () => getDetections(normalizedFilters),
    staleTime: 10000,
    refetchInterval: REFETCH_INTERVAL,
  });

  const refresh = useCallback(async () => {
    await query.refetch();
  }, [query.refetch]);

  return {
    data: query.data ?? EMPTY_DETECTIONS,
    loading: query.isPending,
    refreshing: query.isFetching && !query.isPending,
    error: query.error ? getApiErrorMessage(query.error) : null,
    lastUpdated: query.dataUpdatedAt > 0 ? new Date(query.dataUpdatedAt) : null,
    refresh,
  };
}
