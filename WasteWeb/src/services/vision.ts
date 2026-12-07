import type { Detection } from '../types/detection';
import type {
  BoundingBox,
  VisionInferenceResponse,
  VisionSaveItem,
} from '../types/vision';
import { api } from './api';

const VISION_TIMEOUT_MS = 35000;
const BBOX_PATTERN =
  /^\[\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\]$/;

export async function inferFrame(
  image: Blob,
  signal?: AbortSignal,
): Promise<VisionInferenceResponse> {
  const formData = new FormData();
  formData.append('file', image, 'frame.jpg');

  const { data } = await api.post<VisionInferenceResponse>('/api/vision/infer', formData, {
    timeout: VISION_TIMEOUT_MS,
    signal,
  });

  return data;
}

export async function saveVisionDetections(
  detections: VisionSaveItem[],
): Promise<Detection[]> {
  const { data } = await api.post<Detection[]>('/api/vision/detections', {
    detections,
  });

  return data;
}

export function parseBoundingBox(value: string | null): BoundingBox | null {
  if (!value) {
    return null;
  }

  const match = BBOX_PATTERN.exec(value);
  if (!match) {
    return null;
  }

  const x1 = Number(match[1]);
  const y1 = Number(match[2]);
  const x2 = Number(match[3]);
  const y2 = Number(match[4]);

  if (![x1, y1, x2, y2].every(Number.isFinite)) {
    return null;
  }

  return {
    x1: Math.min(x1, x2),
    y1: Math.min(y1, y2),
    x2: Math.max(x1, x2),
    y2: Math.max(y1, y2),
  };
}
