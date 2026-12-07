import { useOperations } from '../context/OperationsContext';
import { DEFAULT_REVIEW_CONFIDENCE_THRESHOLD } from '../utils/constants';

export function useReviewThreshold(): number {
  const { statistics } = useOperations();
  return statistics?.reviewConfidenceThreshold ?? DEFAULT_REVIEW_CONFIDENCE_THRESHOLD;
}
