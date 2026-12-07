import { useCallback, useEffect, useRef, useState } from 'react';
import type { CameraDimensions, CameraStatus } from '../types/vision';

const VIDEO_CONSTRAINTS: MediaTrackConstraints = {
  facingMode: { ideal: 'environment' },
  width: { ideal: 1280 },
  height: { ideal: 720 },
};

function describeCameraError(error: unknown): string {
  if (error instanceof DOMException) {
    switch (error.name) {
      case 'NotAllowedError':
      case 'PermissionDeniedError':
        return 'Camera permission was denied. Allow access in your browser settings and try again.';
      case 'NotFoundError':
      case 'DevicesNotFoundError':
        return 'No camera was found. Connect a camera and try again.';
      case 'NotReadableError':
      case 'TrackStartError':
        return 'The camera is already in use by another application.';
      case 'OverconstrainedError':
        return 'The available camera does not support the requested video settings.';
      case 'SecurityError':
        return 'Camera access is blocked by the browser security policy.';
      case 'AbortError':
        return 'Camera startup was interrupted. Try again.';
      default:
        return error.message || 'The camera could not be started.';
    }
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return 'The camera could not be started.';
}

export function useCamera() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const requestIdRef = useRef(0);
  const mountedRef = useRef(true);
  const [status, setStatus] = useState<CameraStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const [dimensions, setDimensions] = useState<CameraDimensions | null>(null);

  const stopTracks = useCallback(() => {
    const stream = streamRef.current;
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const stopCamera = useCallback(() => {
    requestIdRef.current += 1;
    stopTracks();
    if (mountedRef.current) {
      setStatus('idle');
      setError(null);
      setDimensions(null);
    }
  }, [stopTracks]);

  const startCamera = useCallback(async (): Promise<boolean> => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setError(
        'Camera access is unavailable in this browser. Use a modern browser over HTTPS or localhost.',
      );
      setStatus('error');
      return false;
    }

    if (!window.isSecureContext) {
      setError('Camera access requires a secure context. Open the app over HTTPS or localhost.');
      setStatus('error');
      return false;
    }

    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;
    stopTracks();
    setStatus('requesting');
    setError(null);
    setDimensions(null);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: VIDEO_CONSTRAINTS,
        audio: false,
      });

      if (!mountedRef.current || requestId !== requestIdRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return false;
      }

      const video = videoRef.current;
      if (!video) {
        stream.getTracks().forEach((track) => track.stop());
        throw new Error('The camera preview is not ready. Try again.');
      }

      streamRef.current = stream;
      video.srcObject = stream;
      await video.play();

      if (!mountedRef.current || requestId !== requestIdRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        video.srcObject = null;
        return false;
      }

      const trackSettings = stream.getVideoTracks()[0]?.getSettings();
      const width = video.videoWidth || trackSettings?.width || 0;
      const height = video.videoHeight || trackSettings?.height || 0;

      setDimensions(width > 0 && height > 0 ? { width, height } : null);
      setStatus('active');
      return true;
    } catch (cameraError) {
      if (requestId === requestIdRef.current) {
        stopTracks();
        if (mountedRef.current) {
          setError(describeCameraError(cameraError));
          setStatus('error');
          setDimensions(null);
        }
      }
      return false;
    }
  }, [stopTracks]);

  const captureFrame = useCallback(async (): Promise<Blob | null> => {
    const video = videoRef.current;
    if (!video || status !== 'active' || video.videoWidth === 0 || video.videoHeight === 0) {
      return null;
    }

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const context = canvas.getContext('2d');
    if (!context) {
      return null;
    }

    context.drawImage(video, 0, 0, canvas.width, canvas.height);

    return new Promise<Blob | null>((resolve) => {
      canvas.toBlob((blob) => resolve(blob), 'image/jpeg', 0.85);
    });
  }, [status]);

  useEffect(() => {
    mountedRef.current = true;

    const handlePageHide = () => {
      requestIdRef.current += 1;
      stopTracks();
      setStatus('idle');
      setDimensions(null);
    };

    window.addEventListener('pagehide', handlePageHide);

    return () => {
      mountedRef.current = false;
      requestIdRef.current += 1;
      window.removeEventListener('pagehide', handlePageHide);
      stopTracks();
    };
  }, [stopTracks]);

  return {
    videoRef,
    status,
    error,
    dimensions,
    isActive: status === 'active',
    startCamera,
    stopCamera,
    captureFrame,
  };
}
