import { useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { Detection } from '../types/detection';
import { getReviewHistory } from '../services/detections';
import { detectionKeys } from '../lib/queryClient';
import { getApiErrorMessage } from '../utils/errors';

const EMPTY_HISTORY: Detection[] = [];
const REFETCH_INTERVAL = 30000;

export function useReviewHistory(limit = 8) {
  const query = useQuery({
    queryKey: detectionKeys.historyList(limit),
    queryFn: () => getReviewHistory(limit),
    staleTime: 10000,
    refetchInterval: REFETCH_INTERVAL,
  });

  const refresh = useCallback(async () => {
    await query.refetch();
  }, [query.refetch]);

  return {
    data: query.data ?? EMPTY_HISTORY,
    loading: query.isPending,
    error: query.error ? getApiErrorMessage(query.error) : null,
    refresh,
  };
}
