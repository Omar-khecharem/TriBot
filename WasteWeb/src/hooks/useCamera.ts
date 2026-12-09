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
        return error.message || 'Camera access is blocked by the browser security policy.';
      case 'NotSupportedError':
        return error.message || 'Camera access is not supported in this browser.';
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
  const startTokenRef = useRef(0);
  const startPromiseRef = useRef<Promise<boolean> | null>(null);
  const trackCleanupRef = useRef<(() => void) | null>(null);
  const mountedRef = useRef(true);
  const [status, setStatus] = useState<CameraStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const [dimensions, setDimensions] = useState<CameraDimensions | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);

  const clearTrackListeners = useCallback(() => {
    trackCleanupRef.current?.();
    trackCleanupRef.current = null;
  }, []);

  const stopTracks = useCallback(() => {
    clearTrackListeners();

    const current = streamRef.current;
    if (current) {
      current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }

    if (mountedRef.current) {
      setStream(null);
    }
  }, [clearTrackListeners]);

  const invalidateStart = useCallback(() => {
    requestIdRef.current += 1;
    startTokenRef.current += 1;
    startPromiseRef.current = null;
  }, []);

  const stopCamera = useCallback(() => {
    invalidateStart();
    stopTracks();
    if (mountedRef.current) {
      setStatus('idle');
      setError(null);
      setDimensions(null);
    }
  }, [invalidateStart, stopTracks]);

  const startCamera = useCallback((): Promise<boolean> => {
    if (startPromiseRef.current) {
      return startPromiseRef.current;
    }

    const startToken = startTokenRef.current + 1;
    startTokenRef.current = startToken;
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;

    stopTracks();
    setStatus('requesting');
    setError(null);
    setDimensions(null);

    let pendingStream: MediaStream | null = null;

    const promise = (async (): Promise<boolean> => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new DOMException(
            'Camera access is unavailable in this browser. Use a modern browser over HTTPS or localhost.',
            'NotSupportedError',
          );
        }

        if (!window.isSecureContext) {
          throw new DOMException(
            'Camera access requires a secure context. Open the app over HTTPS or localhost.',
            'SecurityError',
          );
        }

        pendingStream = await navigator.mediaDevices.getUserMedia({
          video: VIDEO_CONSTRAINTS,
          audio: false,
        });

        if (!mountedRef.current || requestId !== requestIdRef.current) {
          pendingStream.getTracks().forEach((track) => track.stop());
          return false;
        }

        const video = videoRef.current;
        if (!video) {
          pendingStream.getTracks().forEach((track) => track.stop());
          throw new Error('The camera preview is not ready. Try again.');
        }

        streamRef.current = pendingStream;
        setStream(pendingStream);
        video.srcObject = pendingStream;
        await video.play();

        if (!mountedRef.current || requestId !== requestIdRef.current) {
          pendingStream.getTracks().forEach((track) => track.stop());
          if (streamRef.current === pendingStream) {
            streamRef.current = null;
            video.srcObject = null;
          }
          return false;
        }

        const videoTrack = pendingStream.getVideoTracks()[0];
        if (videoTrack) {
          const handleEnded = () => {
            if (streamRef.current !== pendingStream) {
              return;
            }

            invalidateStart();
            stopTracks();

            if (mountedRef.current) {
              setStatus('error');
              setError('The camera connection was lost. Reconnect the device and start the camera again.');
              setDimensions(null);
            }
          };

          videoTrack.addEventListener('ended', handleEnded);
          trackCleanupRef.current = () => videoTrack.removeEventListener('ended', handleEnded);
        }

        const trackSettings = videoTrack?.getSettings();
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
        } else {
          pendingStream?.getTracks().forEach((track) => track.stop());
        }

        return false;
      }
    })();

    startPromiseRef.current = promise;

    void promise.finally(() => {
      if (startTokenRef.current === startToken) {
        startPromiseRef.current = null;
      }
    });

    return promise;
  }, [stopTracks, invalidateStart]);

  const captureFrame = useCallback(async (): Promise<Blob | null> => {
    const video = videoRef.current;
    if (
      !video ||
      status !== 'active' ||
      video.readyState < 2 ||
      video.videoWidth === 0 ||
      video.videoHeight === 0
    ) {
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
      invalidateStart();
      stopTracks();
      setStatus('idle');
      setDimensions(null);
    };

    window.addEventListener('pagehide', handlePageHide);

    return () => {
      mountedRef.current = false;
      invalidateStart();
      window.removeEventListener('pagehide', handlePageHide);
      stopTracks();
    };
  }, [invalidateStart, stopTracks]);

  return {
    videoRef,
    stream,
    status,
    error,
    dimensions,
    isActive: status === 'active',
    startCamera,
    stopCamera,
    captureFrame,
  };
}
