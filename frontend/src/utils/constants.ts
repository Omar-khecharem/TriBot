import type { ReviewStatus, WasteClass } from '../types/detection';

export const CONFIDENCE_THRESHOLD = 0.6;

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
    color: '#8FB43A',
    softColor: 'rgba(143, 180, 58, 0.14)',
  },
  {
    value: 'METAL',
    label: 'Metal',
    shortLabel: 'MTL',
    description: 'Ferrous and non-ferrous recoverables.',
    color: '#5C6B64',
    softColor: 'rgba(92, 107, 100, 0.14)',
  },
  {
    value: 'GLASS',
    label: 'Glass',
    shortLabel: 'GLS',
    description: 'Container glass and recyclable cullet.',
    color: '#D99A43',
    softColor: 'rgba(217, 154, 67, 0.14)',
  },
  {
    value: 'UNKNOWN',
    label: 'Unknown',
    shortLabel: 'UNK',
    description: 'Unclassified material awaiting a human decision.',
    color: '#A9B2A9',
    softColor: 'rgba(169, 178, 169, 0.16)',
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
    color: '#9B6B22',
    softColor: 'rgba(217, 154, 67, 0.16)',
    dot: '#D99A43',
  },
  VALIDATED: {
    label: 'Validated',
    description: 'Confirmed by the review flow.',
    color: '#2F5B46',
    softColor: 'rgba(143, 180, 58, 0.16)',
    dot: '#8FB43A',
  },
  REJECTED: {
    label: 'Rejected',
    description: 'Excluded from the confirmed stream.',
    color: '#8D3B31',
    softColor: 'rgba(166, 66, 53, 0.14)',
    dot: '#A64235',
  },
};

export const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'confidence-desc', label: 'Highest confidence' },
  { value: 'confidence-asc', label: 'Lowest confidence' },
  { value: 'tracking', label: 'Tracking ID A–Z' },
] as const;

export type SortOption = (typeof SORT_OPTIONS)[number]['value'];
