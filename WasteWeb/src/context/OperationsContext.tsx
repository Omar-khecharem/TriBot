import { createContext, useContext, type ReactNode } from 'react';
import { useStatistics } from '../hooks/useStatistics';
import type { DetectionStatistics } from '../types/detection';

interface OperationsContextValue {
  statistics: DetectionStatistics | null;
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  lastUpdated: Date | null;
  refresh: () => Promise<void>;
}

const OperationsContext = createContext<OperationsContextValue | null>(null);

export function OperationsProvider({ children }: { children: ReactNode }) {
  const statistics = useStatistics();

  return (
    <OperationsContext.Provider
      value={{
        statistics: statistics.data,
        loading: statistics.loading,
        refreshing: statistics.refreshing,
        error: statistics.error,
        lastUpdated: statistics.lastUpdated,
        refresh: statistics.refresh,
      }}
    >
      {children}
    </OperationsContext.Provider>
  );
}

export function useOperations(): OperationsContextValue {
  const context = useContext(OperationsContext);
  if (!context) {
    throw new Error('useOperations must be used inside OperationsProvider');
  }
  return context;
}
