import type { WasteClass } from './detection';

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

export interface LivePrediction extends VisionPrediction {
  key: string;
  frameId: string;
  timestamp: string;
  processingTime: number;
}

export interface LiveInferenceFrame {
  frameId: string;
  predictions: VisionPrediction[];
  processingTime: number;
  imageWidth: number;
  imageHeight: number;
  timestamp: string;
}

export interface LiveDetectionSession {
  frames: number;
  detections: number;
  errors: number;
  lastLatencyMs: number | null;
}
