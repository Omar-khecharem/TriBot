import type {
  Detection,
  DetectionFilters,
  DetectionStatistics,
  DetectionUpdateRequest,
} from '../types/detection';
import { api } from './api';

export async function getDetections(filters: DetectionFilters = {}): Promise<Detection[]> {
  const params: Record<string, string> = {};

  if (filters.classPredicted) {
    params.classPredicted = filters.classPredicted;
  }
  if (filters.reviewStatus) {
    params.reviewStatus = filters.reviewStatus;
  }

  const { data } = await api.get<Detection[]>('/api/detections', { params });
  return data;
}

export async function getDetection(id: number): Promise<Detection> {
  const { data } = await api.get<Detection>(`/api/detections/${id}`);
  return data;
}

export async function getStatistics(): Promise<DetectionStatistics> {
  const { data } = await api.get<DetectionStatistics>('/api/detections/stats');
  return data;
}

export async function getReviewHistory(limit = 8): Promise<Detection[]> {
  const { data } = await api.get<Detection[]>('/api/detections/history', {
    params: { limit },
  });
  return data;
}

export async function updateDetectionReview(
  id: number,
  payload: DetectionUpdateRequest,
): Promise<Detection> {
  const { data } = await api.put<Detection>(`/api/detections/${id}`, payload);
  return data;
}

export async function deleteDetection(id: number): Promise<void> {
  await api.delete(`/api/detections/${id}`);
}

export async function deleteAllDetections(): Promise<void> {
  await api.delete('/api/detections');
}
