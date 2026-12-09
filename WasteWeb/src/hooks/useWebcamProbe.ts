import { useCallback, useEffect, useRef, useState } from 'react';
import type { WebcamProbe } from '../types/system';

const INITIAL_STATE: WebcamProbe = {
  status: 'idle',
  checkedAt: null,
  latencyMs: null,
  deviceLabel: null,
  error: null,
};

function cameraErrorMessage(error: unknown): string {
  if (error instanceof DOMException) {
    switch (error.name) {
      case 'NotAllowedError':
      case 'SecurityError':
        return 'Camera permission was denied. Allow camera access in the browser and try again.';
      case 'NotFoundError':
      case 'OverconstrainedError':
        return 'No usable camera was detected on this device.';
      case 'NotReadableError':
      case 'AbortError':
        return 'The camera is busy or cannot be read by the browser.';
      default:
        return error.message || 'The camera probe failed.';
    }
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return 'The camera probe failed.';
}

export function useWebcamProbe() {
  const [probe, setProbe] = useState<WebcamProbe>(INITIAL_STATE);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const runProbe = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setProbe({
        status: 'down',
        checkedAt: new Date(),
        latencyMs: null,
        deviceLabel: null,
        error: 'Camera access is not available in this browser context. Use HTTPS or localhost.',
      });
      return;
    }

    setProbe((current) => ({ ...current, status: 'checking', error: null }));
    const startedAt = performance.now();

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: false,
      });
      const track = stream.getVideoTracks()[0];
      const label = track?.label?.trim() || 'Default camera';
      stream.getTracks().forEach((activeTrack) => activeTrack.stop());

      if (!mounted.current) {
        return;
      }

      setProbe({
        status: 'up',
        checkedAt: new Date(),
        latencyMs: Math.round(performance.now() - startedAt),
        deviceLabel: label,
        error: null,
      });
    } catch (error) {
      if (!mounted.current) {
        return;
      }
      setProbe({
        status: 'down',
        checkedAt: new Date(),
        latencyMs: Math.round(performance.now() - startedAt),
        deviceLabel: null,
        error: cameraErrorMessage(error),
      });
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function inspectPermission() {
      if (!navigator.permissions?.query) {
        return;
      }
      try {
        const permission = await navigator.permissions.query({
          name: 'camera' as PermissionName,
        });
        if (cancelled) {
          return;
        }
        if (permission.state === 'granted') {
          void runProbe();
        } else if (permission.state === 'denied') {
          setProbe({
            status: 'down',
            checkedAt: new Date(),
            latencyMs: null,
            deviceLabel: null,
            error: 'Camera permission is denied for this site.',
          });
        }
      } catch {
        // Some browsers do not expose camera in the Permissions API.
      }
    }

    void inspectPermission();
    return () => {
      cancelled = true;
    };
  }, [runProbe]);

  return { probe, runProbe };
}
