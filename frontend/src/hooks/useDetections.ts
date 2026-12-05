import { useCallback, useEffect, useRef, useState } from 'react';
import type { Detection, DetectionFilters } from '../types/detection';
import { getDetections } from '../services/detections';
import { DATA_CHANGED_EVENT } from '../services/api';
import { getApiErrorMessage } from '../utils/errors';

const POLL_INTERVAL = 15000;

type LoadMode = 'initial' | 'refresh' | 'poll';

export function useDetections(filters: DetectionFilters = {}) {
  const { classPredicted, reviewStatus } = filters;
  const [data, setData] = useState<Detection[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const requestIdRef = useRef(0);

  const run = useCallback(
    async (mode: LoadMode) => {
      const requestId = ++requestIdRef.current;

      if (mode === 'initial') {
        setLoading(true);
      }
      if (mode === 'refresh') {
        setRefreshing(true);
      }

      try {
        const items = await getDetections({ classPredicted, reviewStatus });
        if (requestId !== requestIdRef.current) {
          return;
        }
        setData(items);
        setError(null);
        setLastUpdated(new Date());
      } catch (requestError) {
        if (requestId === requestIdRef.current) {
          setError(getApiErrorMessage(requestError));
        }
      } finally {
        if (requestId === requestIdRef.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [classPredicted, reviewStatus],
  );

  useEffect(() => {
    setData([]);
    void run('initial');

    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void run('poll');
      }
    }, POLL_INTERVAL);

    const handleDataChanged = () => {
      void run('poll');
    };

    window.addEventListener(DATA_CHANGED_EVENT, handleDataChanged);

    return () => {
      requestIdRef.current += 1;
      window.clearInterval(interval);
      window.removeEventListener(DATA_CHANGED_EVENT, handleDataChanged);
    };
  }, [run]);

  const refresh = useCallback(() => run('refresh'), [run]);

  return { data, loading, refreshing, error, lastUpdated, refresh };
}
