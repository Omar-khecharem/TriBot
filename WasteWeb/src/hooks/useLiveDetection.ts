import { useCallback, useEffect, useRef, useState } from 'react';
import axios from 'axios';
import type {
  BoundingBox,
  LiveDetectionSession,
  LiveFramePrediction,
  LiveInferenceFrame,
  LiveTrack,
  VisionInferenceResponse,
  VisionPrediction,
  WasteClassCounts,
} from '../types/vision';
import type { Detection } from '../types/detection';
import { inferFrame, parseBoundingBox } from '../services/vision';
import { DEFAULT_REVIEW_CONFIDENCE_THRESHOLD } from '../utils/constants';
import { getApiErrorMessage } from '../utils/errors';

export const DEFAULT_CAPTURE_INTERVAL = 3000;
export const MIN_CAPTURE_INTERVAL = 1000;

export const CAPTURE_INTERVAL_OPTIONS = [
  { value: 1000, label: 'Every second' },
  { value: 2000, label: 'Every 2 seconds' },
  { value: 3000, label: 'Every 3 seconds' },
  { value: 5000, label: 'Every 5 seconds' },
  { value: 8000, label: 'Every 8 seconds' },
] as const;

const TRACK_MATCH_WINDOW_MS = 20000;
const TRACK_MATCH_MIN_IOU = 0.3;
const TRACK_TTL_MS = 30000;
const MAX_TRACKS_PER_SESSION = 600;
const CROP_SIZE = 128;

interface UseLiveDetectionOptions {
  captureFrame: () => Promise<Blob | null>;
  isCameraActive: boolean;
  uncertaintyThreshold?: number;
}

interface CropTarget {
  trackingId: string;
  bbox: string | null;
}

function emptyMaterialCounts(): WasteClassCounts {
  return { PLASTIC: 0, METAL: 0, GLASS: 0, UNKNOWN: 0 };
}

function createSession(startedAt: number | null): LiveDetectionSession {
  return {
    frames: 0,
    uniqueTracks: 0,
    savedDetections: 0,
    errors: 0,
    uncertainTracks: 0,
    lastLatencyMs: null,
    materialCounts: emptyMaterialCounts(),
    startedAt,
    endedAt: null,
  };
}

function createFrameId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function computeIoU(left: BoundingBox, right: BoundingBox): number {
  const intersectionWidth = Math.max(0, Math.min(left.x2, right.x2) - Math.max(left.x1, right.x1));
  const intersectionHeight = Math.max(0, Math.min(left.y2, right.y2) - Math.max(left.y1, right.y1));
  const intersection = intersectionWidth * intersectionHeight;

  if (intersection <= 0) {
    return 0;
  }

  const leftArea = Math.max(0, left.x2 - left.x1) * Math.max(0, left.y2 - left.y1);
  const rightArea = Math.max(0, right.x2 - right.x1) * Math.max(0, right.y2 - right.y1);
  const union = leftArea + rightArea - intersection;

  return union > 0 ? intersection / union : 0;
}

function centerDistanceRatio(left: BoundingBox, right: BoundingBox): number {
  const scale = Math.max(
    left.x2 - left.x1,
    left.y2 - left.y1,
    right.x2 - right.x1,
    right.y2 - right.y1,
  );

  if (scale <= 0) {
    return Number.POSITIVE_INFINITY;
  }

  const leftCenterX = (left.x1 + left.x2) / 2;
  const leftCenterY = (left.y1 + left.y2) / 2;
  const rightCenterX = (right.x1 + right.x2) / 2;
  const rightCenterY = (right.y1 + right.y2) / 2;

  return Math.hypot(leftCenterX - rightCenterX, leftCenterY - rightCenterY) / scale;
}

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.max(minimum, Math.min(maximum, value));
}

async function buildCrops(
  image: Blob,
  targets: CropTarget[],
  imageWidth: number,
  imageHeight: number,
): Promise<Map<string, string>> {
  const crops = new Map<string, string>();

  if (targets.length === 0 || imageWidth <= 0 || imageHeight <= 0) {
    return crops;
  }

  if (typeof createImageBitmap !== 'function') {
    return crops;
  }

  let bitmap: ImageBitmap | null = null;

  try {
    bitmap = await createImageBitmap(image);

    const scaleX = bitmap.width / imageWidth;
    const scaleY = bitmap.height / imageHeight;
    const canvas = document.createElement('canvas');
    canvas.width = CROP_SIZE;
    canvas.height = CROP_SIZE;
    const context = canvas.getContext('2d');

    if (!context) {
      return crops;
    }

    for (const target of targets.slice(0, 16)) {
      const bbox = parseBoundingBox(target.bbox);
      if (!bbox) {
        continue;
      }

      const boxWidth = Math.max(1, bbox.x2 - bbox.x1);
      const boxHeight = Math.max(1, bbox.y2 - bbox.y1);
      const centerX = (bbox.x1 + bbox.x2) / 2;
      const centerY = (bbox.y1 + bbox.y2) / 2;
      const cropSize = Math.max(boxWidth, boxHeight) * 1.2;

      const sourceX = clamp((centerX - cropSize / 2) * scaleX, 0, Math.max(0, bitmap.width - 1));
      const sourceY = clamp((centerY - cropSize / 2) * scaleY, 0, Math.max(0, bitmap.height - 1));
      const sourceWidth = Math.max(1, Math.min(cropSize * scaleX, bitmap.width - sourceX));
      const sourceHeight = Math.max(1, Math.min(cropSize * scaleY, bitmap.height - sourceY));

      context.clearRect(0, 0, CROP_SIZE, CROP_SIZE);
      context.drawImage(bitmap, sourceX, sourceY, sourceWidth, sourceHeight, 0, 0, CROP_SIZE, CROP_SIZE);

      crops.set(target.trackingId, canvas.toDataURL('image/jpeg', 0.72));
    }
  } catch {
    return crops;
  } finally {
    bitmap?.close();
  }

  return crops;
}

export function useLiveDetection({
  captureFrame,
  isCameraActive,
  uncertaintyThreshold = DEFAULT_REVIEW_CONFIDENCE_THRESHOLD,
}: UseLiveDetectionOptions) {
  const [tracks, setTracks] = useState<LiveTrack[]>([]);
  const [latestFrame, setLatestFrame] = useState<LiveInferenceFrame | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [intervalMs, setIntervalMsState] = useState(DEFAULT_CAPTURE_INTERVAL);
  const [session, setSession] = useState<LiveDetectionSession>(createSession(null));

  const tracksRef = useRef<Map<string, LiveTrack>>(new Map());
  const lastSeenRef = useRef<Map<string, number>>(new Map());
  const classTotalsRef = useRef<WasteClassCounts>(emptyMaterialCounts());
  const uncertainTrackIdsRef = useRef<Set<string>>(new Set());
  const nextTrackNumberRef = useRef(0);
  const uniqueTrackCountRef = useRef(0);
  const thresholdRef = useRef(uncertaintyThreshold);
  const sessionTokenRef = useRef(0);
  const captureFrameRef = useRef(captureFrame);
  const cameraActiveRef = useRef(isCameraActive);
  const inFlightRef = useRef(false);
  const abortRef = useRef<AbortController | null>(null);
  const captureMissesRef = useRef(0);
  const mountedRef = useRef(true);

  useEffect(() => {
    captureFrameRef.current = captureFrame;
  }, [captureFrame]);

  useEffect(() => {
    thresholdRef.current = uncertaintyThreshold;
  }, [uncertaintyThreshold]);

  const publishTracks = useCallback(() => {
    setTracks([...tracksRef.current.values()]);
  }, []);

  const refreshSession = useCallback((latencyMs: number | null) => {
    const counts = { ...classTotalsRef.current };
    let savedDetections = 0;

    for (const track of tracksRef.current.values()) {
      if (track.saved) {
        savedDetections += 1;
      }
    }

    const uncertainTracks = uncertainTrackIdsRef.current.size;

    setSession((current) => ({
      ...current,
      uniqueTracks: uniqueTrackCountRef.current,
      savedDetections,
      uncertainTracks,
      lastLatencyMs: latencyMs,
      materialCounts: counts,
      startedAt: current.startedAt ?? Date.now(),
    }));
  }, []);

  const mapPredictions = useCallback(
    (predictions: VisionPrediction[], timestamp: string, now: number) => {
      const usedTracks = new Set<string>();
      const framePredictions: LiveFramePrediction[] = [];
      const cropTargets: CropTarget[] = [];

      const candidates = [...tracksRef.current.values()].map((track) => ({
        track,
        bbox: parseBoundingBox(track.bbox),
        lastSeen: lastSeenRef.current.get(track.trackingId) ?? 0,
      }));

      for (const prediction of predictions) {
        const bbox = parseBoundingBox(prediction.bbox);
        let matched: LiveTrack | null = null;
        let matchedScore = 0;

        if (bbox) {
          for (const candidate of candidates) {
            if (usedTracks.has(candidate.track.trackingId)) {
              continue;
            }
            if (!candidate.bbox || now - candidate.lastSeen > TRACK_MATCH_WINDOW_MS) {
              continue;
            }

            const iou = computeIoU(bbox, candidate.bbox);
            const sameClass = candidate.track.classPredicted === prediction.classPredicted;
            const proximity = centerDistanceRatio(bbox, candidate.bbox);
            const isMatch = iou >= TRACK_MATCH_MIN_IOU || (sameClass && proximity <= 0.45);

            if (!isMatch) {
              continue;
            }

            const score = iou + (sameClass ? 0.02 : 0) + Math.max(0, 0.45 - proximity) * 0.2;
            if (score > matchedScore) {
              matched = candidate.track;
              matchedScore = score;
            }
          }
        }

        let track: LiveTrack;

        if (matched) {
          track = matched;
          if (track.classPredicted !== prediction.classPredicted) {
            classTotalsRef.current[track.classPredicted] = Math.max(
              0,
              classTotalsRef.current[track.classPredicted] - 1,
            );
            classTotalsRef.current[prediction.classPredicted] += 1;
          }
          track.classPredicted = prediction.classPredicted;
          track.confidence = prediction.confidence;
          track.bbox = prediction.bbox;
          track.lastSeen = timestamp;
          track.frameCount += 1;
        } else {
          nextTrackNumberRef.current += 1;
          uniqueTrackCountRef.current += 1;
          classTotalsRef.current[prediction.classPredicted] += 1;
          track = {
            ...prediction,
            trackingId: `TRK-${String(nextTrackNumberRef.current).padStart(3, '0')}`,
            firstSeen: timestamp,
            lastSeen: timestamp,
            frameCount: 1,
            cropUrl: null,
            saved: false,
            savedDetectionId: null,
            savedTrackingId: null,
            savedReviewStatus: null,
          };
          tracksRef.current.set(track.trackingId, track);
        }

        usedTracks.add(track.trackingId);
        lastSeenRef.current.set(track.trackingId, now);

        if (track.classPredicted === 'UNKNOWN' || track.confidence < thresholdRef.current) {
          uncertainTrackIdsRef.current.add(track.trackingId);
        } else {
          uncertainTrackIdsRef.current.delete(track.trackingId);
        }

        framePredictions.push({
          trackingId: track.trackingId,
          classPredicted: prediction.classPredicted,
          confidence: prediction.confidence,
          bbox: prediction.bbox,
          saved: track.saved,
        });
        cropTargets.push({ trackingId: track.trackingId, bbox: prediction.bbox });
      }

      const cutoff = now - TRACK_TTL_MS;
      for (const [trackingId, track] of tracksRef.current) {
        if (!track.saved && (lastSeenRef.current.get(trackingId) ?? 0) < cutoff) {
          tracksRef.current.delete(trackingId);
          lastSeenRef.current.delete(trackingId);
        }
      }

      if (tracksRef.current.size > MAX_TRACKS_PER_SESSION) {
        const removable = [...tracksRef.current.values()]
          .filter((track) => !track.saved)
          .sort((left, right) => new Date(left.lastSeen).getTime() - new Date(right.lastSeen).getTime());

        for (const track of removable.slice(0, tracksRef.current.size - MAX_TRACKS_PER_SESSION)) {
          tracksRef.current.delete(track.trackingId);
          lastSeenRef.current.delete(track.trackingId);
        }
      }

      return { framePredictions, cropTargets };
    },
    [],
  );

  const runInference = useCallback(async () => {
    if (inFlightRef.current || !cameraActiveRef.current) {
      return;
    }

    const runToken = sessionTokenRef.current;
    inFlightRef.current = true;
    setIsProcessing(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const frame = await captureFrameRef.current();
      if (!frame) {
        captureMissesRef.current += 1;
        if (captureMissesRef.current >= 2 && mountedRef.current && runToken === sessionTokenRef.current) {
          setError('The camera frame could not be captured. Confirm the camera is active.');
          setSession((current) => ({ ...current, errors: current.errors + 1 }));
        }
        return;
      }

      captureMissesRef.current = 0;

      const timestamp = new Date().toISOString();
      const now = Date.now();
      const response: VisionInferenceResponse = await inferFrame(frame, controller.signal);

      if (!mountedRef.current || runToken !== sessionTokenRef.current) {
        return;
      }

      const frameId = createFrameId();
      const { framePredictions, cropTargets } = mapPredictions(
        response.detections,
        timestamp,
        now,
      );
      const latencyMs = Math.round(response.processingTime * 1000);

      publishTracks();
      setLatestFrame({
        frameId,
        predictions: framePredictions,
        processingTime: response.processingTime,
        imageWidth: response.imageWidth,
        imageHeight: response.imageHeight,
        timestamp,
      });
      setSession((current) => ({ ...current, frames: current.frames + 1 }));
      refreshSession(latencyMs);
      setError(null);

      if (cropTargets.length > 0) {
        void buildCrops(
          frame,
          cropTargets,
          response.imageWidth,
          response.imageHeight,
        ).then((crops) => {
          if (!mountedRef.current || runToken !== sessionTokenRef.current || crops.size === 0) {
            return;
          }

          let changed = false;
          for (const [trackingId, cropUrl] of crops) {
            const track = tracksRef.current.get(trackingId);
            if (track && !track.saved && track.cropUrl !== cropUrl) {
              track.cropUrl = cropUrl;
              changed = true;
            }
          }

          if (changed) {
            publishTracks();
          }
        });
      }
    } catch (inferenceError) {
      if (axios.isCancel(inferenceError)) {
        return;
      }

      if (mountedRef.current && runToken === sessionTokenRef.current) {
        setError(getApiErrorMessage(inferenceError));
        setSession((current) => ({ ...current, errors: current.errors + 1 }));
      }
    } finally {
      if (runToken === sessionTokenRef.current) {
        if (abortRef.current === controller) {
          abortRef.current = null;
        }
        inFlightRef.current = false;
        if (mountedRef.current) {
          setIsProcessing(false);
        }
      }
    }
  }, [mapPredictions, publishTracks, refreshSession]);

  const start = useCallback(() => {
    setError(null);
    setIsRunning(true);
    setSession((current) =>
      current.startedAt
        ? { ...current, endedAt: null }
        : { ...current, startedAt: Date.now(), endedAt: null },
    );
  }, []);

  const pause = useCallback(() => {
    sessionTokenRef.current += 1;
    captureMissesRef.current = 0;
    setIsRunning(false);
    setIsProcessing(false);
    setError(null);
    abortRef.current?.abort();
    abortRef.current = null;
    inFlightRef.current = false;
  }, []);

  const endSession = useCallback(() => {
    pause();
    setSession((current) =>
      current.startedAt && !current.endedAt ? { ...current, endedAt: Date.now() } : current,
    );
  }, [pause]);

  const resetSession = useCallback(() => {
    sessionTokenRef.current += 1;
    abortRef.current?.abort();
    abortRef.current = null;
    inFlightRef.current = false;
    tracksRef.current.clear();
    lastSeenRef.current.clear();
    classTotalsRef.current = emptyMaterialCounts();
    uncertainTrackIdsRef.current.clear();
    nextTrackNumberRef.current = 0;
    uniqueTrackCountRef.current = 0;
    captureMissesRef.current = 0;
    setTracks([]);
    setLatestFrame(null);
    setError(null);
    setIsProcessing(false);
    setIsRunning(false);
    setSession(createSession(Date.now()));
  }, []);

  const captureNow = useCallback(() => {
    void runInference();
  }, [runInference]);

  const setIntervalMs = useCallback((value: number) => {
    setIntervalMsState(Math.max(MIN_CAPTURE_INTERVAL, Math.round(value)));
  }, []);

  const markSaved = useCallback(
    (trackingIds: string[], detections: Detection[]) => {
      let changed = false;

      trackingIds.forEach((trackingId, index) => {
        const track = tracksRef.current.get(trackingId);
        if (!track || track.saved) {
          return;
        }

        const savedDetection = detections[index];
        track.saved = true;
        track.savedDetectionId = savedDetection?.id ?? null;
        track.savedTrackingId = savedDetection?.trackingId ?? null;
        track.savedReviewStatus = savedDetection?.reviewStatus ?? null;
        changed = true;
      });

      if (changed) {
        publishTracks();
        refreshSession(session.lastLatencyMs);
      }
    },
    [publishTracks, refreshSession, session.lastLatencyMs],
  );

  useEffect(() => {
    cameraActiveRef.current = isCameraActive;

    if (!isCameraActive) {
      sessionTokenRef.current += 1;
      captureMissesRef.current = 0;
      setIsRunning(false);
      setIsProcessing(false);
      abortRef.current?.abort();
      abortRef.current = null;
      inFlightRef.current = false;
      setSession((current) =>
        current.startedAt && !current.endedAt ? { ...current, endedAt: Date.now() } : current,
      );
    }
  }, [isCameraActive]);

  useEffect(() => {
    if (!isRunning || !isCameraActive) {
      return;
    }

    const tick = () => {
      if (document.visibilityState === 'visible') {
        void runInference();
      }
    };

    void runInference();
    const timer = window.setInterval(tick, intervalMs);

    return () => {
      window.clearInterval(timer);
    };
  }, [intervalMs, isCameraActive, isRunning, runInference]);

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
      abortRef.current?.abort();
      abortRef.current = null;
    };
  }, []);

  return {
    tracks,
    latestFrame,
    isRunning,
    isProcessing,
    error,
    intervalMs,
    setIntervalMs,
    session,
    start,
    pause,
    endSession,
    resetSession,
    captureNow,
    markSaved,
  };
}
