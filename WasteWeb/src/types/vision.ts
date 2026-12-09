import type { ReviewStatus, WasteClass } from './detection';

export interface VisionPrediction {
  classPredicted: WasteClass;
  confidence: number;
  bbox: string | null;
}

export interface VisionInferenceResponse {
  detections: VisionPrediction[];
  processingTime: number;
  imageWidth: number;
  imageHeight: number;
}

export interface VisionSaveItem {
  classPredicted: WasteClass;
  confidence: number;
  bbox: string | null;
  timestamp: string;
  imageCropUrl: string | null;
}

export interface BoundingBox {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export type CameraStatus = 'idle' | 'requesting' | 'active' | 'error';

export interface CameraDimensions {
  width: number;
  height: number;
}

export interface LiveFramePrediction extends VisionPrediction {
  trackingId: string;
  saved: boolean;
}

export interface LiveTrack extends VisionPrediction {
  trackingId: string;
  firstSeen: string;
  lastSeen: string;
  frameCount: number;
  cropUrl: string | null;
  saved: boolean;
  savedDetectionId: number | null;
  savedTrackingId: string | null;
  savedReviewStatus: ReviewStatus | null;
}

export interface LiveInferenceFrame {
  frameId: string;
  predictions: LiveFramePrediction[];
  processingTime: number;
  imageWidth: number;
  imageHeight: number;
  timestamp: string;
}

export type WasteClassCounts = Record<WasteClass, number>;

export interface LiveDetectionSession {
  frames: number;
  uniqueTracks: number;
  savedDetections: number;
  errors: number;
  uncertainTracks: number;
  lastLatencyMs: number | null;
  materialCounts: WasteClassCounts;
  startedAt: number | null;
  endedAt: number | null;
}
