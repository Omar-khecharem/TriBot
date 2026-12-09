import { QueryClient } from '@tanstack/react-query';
import type {
  Detection,
  DetectionFilters,
  ReviewStatus,
  WasteClass,
} from '../types/detection';

export interface NormalizedDetectionFilters {
  classPredicted: WasteClass | null;
  reviewStatus: ReviewStatus | null;
}

export function normalizeDetectionFilters(
  filters: DetectionFilters = {},
): NormalizedDetectionFilters {
  return {
    classPredicted: filters.classPredicted ?? null,
    reviewStatus: filters.reviewStatus ?? null,
  };
}

export const detectionKeys = {
  all: ['detections'] as const,
  lists: () => [...detectionKeys.all, 'lists'] as const,
  list: (filters: DetectionFilters = {}) =>
    [...detectionKeys.lists(), normalizeDetectionFilters(filters)] as const,
  details: () => [...detectionKeys.all, 'details'] as const,
  detail: (id: number) => [...detectionKeys.details(), id] as const,
  stats: () => [...detectionKeys.all, 'stats'] as const,
  history: () => [...detectionKeys.all, 'history'] as const,
  historyList: (limit: number) => [...detectionKeys.history(), limit] as const,
};

function matchesFilters(detection: Detection, filters: NormalizedDetectionFilters) {
  return (
    (!filters.classPredicted || detection.classPredicted === filters.classPredicted) &&
    (!filters.reviewStatus || detection.reviewStatus === filters.reviewStatus)
  );
}

function updateCachedLists(
  client: QueryClient,
  detection: Detection,
  remove = false,
) {
  const listQueries = client.getQueryCache().findAll({
    queryKey: detectionKeys.lists(),
  });

  for (const query of listQueries) {
    const filters = query.queryKey[2] as NormalizedDetectionFilters | undefined;
    if (!filters) {
      continue;
    }

    const current = client.getQueryData<Detection[]>(query.queryKey);
    if (!current) {
      continue;
    }

    const exists = current.some((item) => item.id === detection.id);
    const shouldInclude = !remove && matchesFilters(detection, filters);

    if (!exists && !shouldInclude) {
      continue;
    }

    const next = !shouldInclude
      ? current.filter((item) => item.id !== detection.id)
      : exists
        ? current.map((item) => (item.id === detection.id ? detection : item))
        : [detection, ...current];

    client.setQueryData(query.queryKey, next);
  }
}

export function syncCachedDetection(client: QueryClient, detection: Detection) {
  client.setQueryData(detectionKeys.detail(detection.id), detection);
  updateCachedLists(client, detection);
}

export function syncCachedDetections(client: QueryClient, detections: Detection[]) {
  detections.forEach((detection) => syncCachedDetection(client, detection));
}

export function removeCachedDetection(client: QueryClient, detectionId: number) {
  client.removeQueries({ queryKey: detectionKeys.detail(detectionId), exact: true });

  const listQueries = client.getQueryCache().findAll({
    queryKey: detectionKeys.lists(),
  });

  for (const query of listQueries) {
    const current = client.getQueryData<Detection[]>(query.queryKey);
    if (!current) {
      continue;
    }

    client.setQueryData(
      query.queryKey,
      current.filter((detection) => detection.id !== detectionId),
    );
  }
}

export function invalidateDetectionStats(client: QueryClient) {
  return client.invalidateQueries({ queryKey: detectionKeys.stats() });
}

export function invalidateReviewHistory(client: QueryClient) {
  return client.invalidateQueries({ queryKey: detectionKeys.history() });
}

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 15_000,
      gcTime: 30 * 60_000,
      retry: 1,
      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
    },
    mutations: {
      retry: 0,
    },
  },
});
