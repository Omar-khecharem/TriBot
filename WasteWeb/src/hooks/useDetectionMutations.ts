import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  detectionKeys,
  invalidateDetectionStats,
  invalidateReviewHistory,
  removeCachedDetection,
  syncCachedDetection,
  syncCachedDetections,
} from '../lib/queryClient';
import {
  deleteAllDetections,
  deleteDetection,
  updateDetectionReview,
} from '../services/detections';
import { saveVisionDetections } from '../services/vision';
import type { DetectionUpdateRequest } from '../types/detection';
import type { VisionSaveItem } from '../types/vision';

interface ReviewDetectionVariables {
  id: number;
  payload: DetectionUpdateRequest;
}

export function useReviewDetectionMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: ReviewDetectionVariables) =>
      updateDetectionReview(id, payload),
    onSuccess: (updated) => {
      syncCachedDetection(queryClient, updated);
      void invalidateDetectionStats(queryClient);
      void invalidateReviewHistory(queryClient);
    },
  });
}

export function useDeleteDetectionMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => deleteDetection(id),
    onSuccess: (_result, id) => {
      removeCachedDetection(queryClient, id);
      void invalidateDetectionStats(queryClient);
      void invalidateReviewHistory(queryClient);
    },
  });
}

export function useClearHistoryMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => deleteAllDetections(),
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: detectionKeys.details() });
      void queryClient.invalidateQueries({ queryKey: detectionKeys.lists() });
      void invalidateDetectionStats(queryClient);
      void invalidateReviewHistory(queryClient);
    },
  });
}

export function useSaveVisionDetectionsMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (detections: VisionSaveItem[]) => saveVisionDetections(detections),
    onSuccess: (saved) => {
      syncCachedDetections(queryClient, saved);
      void invalidateDetectionStats(queryClient);
    },
  });
}
