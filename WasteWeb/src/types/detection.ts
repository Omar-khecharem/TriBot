export type WasteClass = 'PLASTIC' | 'METAL' | 'GLASS' | 'UNKNOWN';

export type ReviewStatus = 'PENDING' | 'VALIDATED' | 'REJECTED';

export interface Detection {
  id: number;
  timestamp: string;
  trackingId: string;
  classPredicted: WasteClass;
  confidence: number;
  bbox: string | null;
  imageCropUrl: string | null;
  reviewStatus: ReviewStatus;
  classConfirmed: WasteClass | null;
  reviewedAt: string | null;
}

export interface DetectionStatistics {
  totalDetections: number;
  plasticCount: number;
  metalCount: number;
  glassCount: number;
  pendingCount: number;
  reviewConfidenceThreshold: number;
}

export interface DetectionUpdateRequest {
  reviewStatus: ReviewStatus;
  classConfirmed?: WasteClass | null;
}

export interface ApiError {
  timestamp?: string;
  status?: number;
  error?: string;
  message?: string;
  path?: string;
}

export interface DetectionFilters {
  classPredicted?: WasteClass | null;
  reviewStatus?: ReviewStatus | null;
}
