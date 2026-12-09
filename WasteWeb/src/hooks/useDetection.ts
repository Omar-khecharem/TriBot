import { useQuery } from '@tanstack/react-query';
import type { Detection } from '../types/detection';
import { getDetection } from '../services/detections';
import { detectionKeys } from '../lib/queryClient';

export function useDetection(id: number | null, fallback?: Detection | null) {
  const query = useQuery({
    queryKey: detectionKeys.detail(id ?? 0),
    queryFn: () => getDetection(id as number),
    enabled: id !== null,
    initialData: fallback ?? undefined,
    staleTime: 30000,
  });

  return {
    data: query.data ?? fallback ?? null,
    loading: id !== null && query.isPending,
    error: query.error,
  };
}
