import { useCallback, useEffect, useRef, useState } from 'react';
import axios from 'axios';
import type {
  LiveDetectionSession,
  LiveInferenceFrame,
  LivePrediction,
} from '../types/vision';
import { inferFrame } from '../services/vision';
import { getApiErrorMessage } from '../utils/errors';

export const DEFAULT_CAPTURE_INTERVAL = 3000;
export const MIN_CAPTURE_INTERVAL = 1000;

export const CAPTURE_INTERVAL_OPTIONS = [
  { value: 2000, label: 'Every 2 seconds' },
  { value: 3000, label: 'Every 3 seconds' },
  { value: 5000, label: 'Every 5 seconds' },
  { value: 8000, label: 'Every 8 seconds' },
] as const;

const FEED_LIMIT = 30;

function createFrameId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

const EMPTY_SESSION: LiveDetectionSession = {
  frames: 0,
  detections: 0,
  errors: 0,
  lastLatencyMs: null,
};

interface UseLiveDetectionOptions {
  captureFrame: () => Promise<Blob | null>;
  isCameraActive: boolean;
}

export function useLiveDetection({
  captureFrame,
  isCameraActive,
}: UseLiveDetectionOptions) {
  const [feed, setFeed] = useState<LivePrediction[]>([]);
  const [latestFrame, setLatestFrame] = useState<LiveInferenceFrame | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [intervalMs, setIntervalMsState] = useState(DEFAULT_CAPTURE_INTERVAL);
  const [session, setSession] = useState<LiveDetectionSession>(EMPTY_SESSION);

  const captureFrameRef = useRef(captureFrame);
  const cameraActiveRef = useRef(isCameraActive);
  const inFlightRef = useRef(false);
  const abortRef = useRef<AbortController | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    captureFrameRef.current = captureFrame;
  }, [captureFrame]);

  const runInference = useCallback(async () => {
    if (inFlightRef.current || !cameraActiveRef.current) {
      return;
    }

    inFlightRef.current = true;
    setIsProcessing(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const frame = await captureFrameRef.current();
      if (!frame) {
        if (mountedRef.current) {
          setError('The camera frame could not be captured. Confirm the camera is active.');
          setSession((current) => ({ ...current, errors: current.errors + 1 }));
        }
        return;
      }

      const timestamp = new Date().toISOString();
      const response = await inferFrame(frame, controller.signal);
      if (!mountedRef.current) {
        return;
      }

      const frameId = createFrameId();
      const livePredictions: LivePrediction[] = response.detections.map((detection, index) => ({
        ...detection,
        key: `${frameId}-${index}`,
        frameId,
        timestamp,
        processingTime: response.processingTime,
      }));

      setFeed((current) => [...livePredictions, ...current].slice(0, FEED_LIMIT));
      setLatestFrame({
        frameId,
        predictions: response.detections,
        processingTime: response.processingTime,
        imageWidth: response.imageWidth,
        imageHeight: response.imageHeight,
        timestamp,
      });
      setSession((current) => ({
        frames: current.frames + 1,
        detections: current.detections + response.detections.length,
        errors: current.errors,
        lastLatencyMs: Math.round(response.processingTime * 1000),
      }));
      setError(null);
    } catch (inferenceError) {
      if (axios.isCancel(inferenceError)) {
        return;
      }

      if (mountedRef.current) {
        setError(getApiErrorMessage(inferenceError));
        setSession((current) => ({ ...current, errors: current.errors + 1 }));
      }
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
      }
      inFlightRef.current = false;
      if (mountedRef.current) {
        setIsProcessing(false);
      }
    }
  }, []);

  const start = useCallback(() => {
    setError(null);
    setIsRunning(true);
  }, []);

  const stop = useCallback(() => {
    setIsRunning(false);
    setIsProcessing(false);
    setError(null);
    abortRef.current?.abort();
    abortRef.current = null;
  }, []);

  const captureNow = useCallback(() => {
    void runInference();
  }, [runInference]);

  const setIntervalMs = useCallback((value: number) => {
    setIntervalMsState(Math.max(MIN_CAPTURE_INTERVAL, Math.round(value)));
  }, []);

  const clearFeed = useCallback(() => {
    setFeed([]);
    setLatestFrame(null);
    setError(null);
  }, []);

  const removePredictions = useCallback((keys: string[]) => {
    const keySet = new Set(keys);
    setFeed((current) => current.filter((prediction) => !keySet.has(prediction.key)));
  }, []);

  useEffect(() => {
    cameraActiveRef.current = isCameraActive;

    if (!isCameraActive) {
      setIsRunning(false);
      setIsProcessing(false);
      abortRef.current?.abort();
      abortRef.current = null;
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
    feed,
    latestFrame,
    isRunning,
    isProcessing,
    error,
    intervalMs,
    setIntervalMs,
    session,
    start,
    stop,
    captureNow,
    clearFeed,
    removePredictions,
  };
}
