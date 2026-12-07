import type { ReviewStatus, WasteClass } from '../types/detection';

export const DEFAULT_REVIEW_CONFIDENCE_THRESHOLD = 0.6;

export interface MaterialMeta {
  value: WasteClass;
  label: string;
  shortLabel: string;
  description: string;
  color: string;
  softColor: string;
}

export const MATERIALS: MaterialMeta[] = [
  {
    value: 'PLASTIC',
    label: 'Plastic',
    shortLabel: 'PET',
    description: 'Lightweight packaging and polymer streams.',
    color: '#2F7E8C',
    softColor: 'rgba(47, 126, 140, 0.12)',
  },
  {
    value: 'METAL',
    label: 'Metal',
    shortLabel: 'MTL',
    description: 'Ferrous and non-ferrous recoverables.',
    color: '#4C6175',
    softColor: 'rgba(76, 97, 117, 0.12)',
  },
  {
    value: 'GLASS',
    label: 'Glass',
    shortLabel: 'GLS',
    description: 'Container glass and recyclable cullet.',
    color: '#B7791F',
    softColor: 'rgba(183, 121, 31, 0.12)',
  },
  {
    value: 'UNKNOWN',
    label: 'Unknown',
    shortLabel: 'UNK',
    description: 'Unclassified material awaiting a human decision.',
    color: '#7C8B9A',
    softColor: 'rgba(124, 139, 154, 0.14)',
  },
];

export const MATERIAL_MAP: Record<WasteClass, MaterialMeta> = MATERIALS.reduce(
  (accumulator, material) => {
    accumulator[material.value] = material;
    return accumulator;
  },
  {} as Record<WasteClass, MaterialMeta>,
);

export const REVIEW_STATUSES: Array<{
  value: ReviewStatus;
  label: string;
  description: string;
}> = [
  { value: 'PENDING', label: 'Pending', description: 'Needs an operator decision.' },
  { value: 'VALIDATED', label: 'Validated', description: 'Confirmed by the review flow.' },
  { value: 'REJECTED', label: 'Rejected', description: 'Excluded from the confirmed stream.' },
];

export const REVIEW_STATUS_MAP: Record<
  ReviewStatus,
  { label: string; description: string; color: string; softColor: string; dot: string }
> = {
  PENDING: {
    label: 'Pending',
    description: 'Needs an operator decision.',
    color: '#9A6413',
    softColor: 'rgba(183, 121, 31, 0.12)',
    dot: '#B7791F',
  },
  VALIDATED: {
    label: 'Validated',
    description: 'Confirmed by the review flow.',
    color: '#1B5B3F',
    softColor: 'rgba(47, 138, 99, 0.12)',
    dot: '#2F8A63',
  },
  REJECTED: {
    label: 'Rejected',
    description: 'Excluded from the confirmed stream.',
    color: '#9A2A20',
    softColor: 'rgba(180, 35, 24, 0.1)',
    dot: '#B42318',
  },
};

export const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'confidence-desc', label: 'Highest confidence' },
  { value: 'confidence-asc', label: 'Lowest confidence' },
  { value: 'tracking', label: 'Tracking ID A-Z' },
] as const;

export type SortOption = (typeof SORT_OPTIONS)[number]['value'];
