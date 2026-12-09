import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  type ReactNode,
  type RefObject,
} from 'react';
import type { Detection } from '../types/detection';
import type {
  CameraDimensions,
  CameraStatus,
  LiveDetectionSession,
  LiveInferenceFrame,
  LiveTrack,
} from '../types/vision';
import { useCamera } from '../hooks/useCamera';
import { useLiveDetection } from '../hooks/useLiveDetection';
import { useReviewThreshold } from '../hooks/useReviewThreshold';

interface LiveOperationsContextValue {
  videoRef: RefObject<HTMLVideoElement>;
  stream: MediaStream | null;
  cameraStatus: CameraStatus;
  cameraError: string | null;
  dimensions: CameraDimensions | null;
  tracks: LiveTrack[];
  latestFrame: LiveInferenceFrame | null;
  isRunning: boolean;
  isProcessing: boolean;
  inferenceError: string | null;
  intervalMs: number;
  setIntervalMs: (value: number) => void;
  session: LiveDetectionSession;
  startSession: () => Promise<void>;
  stopSession: () => void;
  start: () => void;
  pause: () => void;
  endSession: () => void;
  resetSession: () => void;
  captureNow: () => void;
  markSaved: (trackingIds: string[], detections: Detection[]) => void;
}

const LiveOperationsContext = createContext<LiveOperationsContextValue | null>(null);

export function LiveOperationsProvider({ children }: { children: ReactNode }) {
  const reviewThreshold = useReviewThreshold();
  const {
    videoRef,
    stream,
    status: cameraStatus,
    error: cameraError,
    dimensions,
    startCamera,
    stopCamera,
    captureFrame,
  } = useCamera();

  const {
    tracks,
    latestFrame,
    isRunning,
    isProcessing,
    error: inferenceError,
    intervalMs,
    setIntervalMs,
    session,
    start,
    pause,
    endSession,
    resetSession,
    captureNow,
    markSaved,
  } = useLiveDetection({
    captureFrame,
    isCameraActive: cameraStatus === 'active',
    uncertaintyThreshold: reviewThreshold,
  });

  const startSession = useCallback(async () => {
    const started = await startCamera();
    if (started) {
      start();
    }
  }, [startCamera, start]);

  const stopSession = useCallback(() => {
    endSession();
    stopCamera();
  }, [endSession, stopCamera]);

  useEffect(() => {
    void startSession();
  }, [startSession]);

  const value = useMemo<LiveOperationsContextValue>(
    () => ({
      videoRef,
      stream,
      cameraStatus,
      cameraError,
      dimensions,
      tracks,
      latestFrame,
      isRunning,
      isProcessing,
      inferenceError,
      intervalMs,
      setIntervalMs,
      session,
      startSession,
      stopSession,
      start,
      pause,
      endSession,
      resetSession,
      captureNow,
      markSaved,
    }),
    [
      videoRef,
      stream,
      cameraStatus,
      cameraError,
      dimensions,
      tracks,
      latestFrame,
      isRunning,
      isProcessing,
      inferenceError,
      intervalMs,
      setIntervalMs,
      session,
      startSession,
      stopSession,
      start,
      pause,
      endSession,
      resetSession,
      captureNow,
      markSaved,
    ],
  );

  return (
    <LiveOperationsContext.Provider value={value}>
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        aria-hidden="true"
        tabIndex={-1}
        className="pointer-events-none fixed left-[-10000px] top-0 h-[180px] w-[320px] opacity-0"
      />
      {children}
    </LiveOperationsContext.Provider>
  );
}

export function useLiveOperations(): LiveOperationsContextValue {
  const context = useContext(LiveOperationsContext);
  if (!context) {
    throw new Error('useLiveOperations must be used inside LiveOperationsProvider');
  }
  return context;
}
