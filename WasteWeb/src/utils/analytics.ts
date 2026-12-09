import type { Detection, WasteClass } from '../types/detection';
import { MATERIALS, type MaterialMeta } from './constants';

export type AnalyticsRange = '24h' | '7d' | '30d' | 'all';

export const ANALYTICS_RANGE_OPTIONS: Array<{
  value: AnalyticsRange;
  label: string;
  shortLabel: string;
}> = [
  { value: '24h', label: 'Last 24 hours', shortLabel: '24h' },
  { value: '7d', label: 'Last 7 days', shortLabel: '7d' },
  { value: '30d', label: 'Last 30 days', shortLabel: '30d' },
  { value: 'all', label: 'All time', shortLabel: 'All' },
];

export interface TimeWindow {
  range: AnalyticsRange;
  start: Date | null;
  end: Date;
  previousStart: Date | null;
  previousEnd: Date | null;
  label: string;
}

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

export function getTimeWindow(
  range: AnalyticsRange,
  now: Date = new Date(),
): TimeWindow {
  const option = ANALYTICS_RANGE_OPTIONS.find((item) => item.value === range);
  let start: Date | null = null;
  let previousStart: Date | null = null;
  let previousEnd: Date | null = null;

  if (range === '24h') {
    start = new Date(now.getTime() - DAY_MS);
    previousEnd = new Date(start.getTime() - 1);
    previousStart = new Date(previousEnd.getTime() - DAY_MS);
  } else if (range === '7d' || range === '30d') {
    const days = range === '7d' ? 7 : 30;
    start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (days - 1));
    previousEnd = new Date(start.getTime() - 1);
    previousStart = new Date(
      start.getFullYear(),
      start.getMonth(),
      start.getDate() - days,
    );
  }

  return {
    range,
    start,
    end: now,
    previousStart,
    previousEnd,
    label: option?.label ?? 'All time',
  };
}

function parseTimestamp(value: string): number | null {
  const timestamp = Date.parse(value);
  return Number.isNaN(timestamp) ? null : timestamp;
}

export function filterDetectionsByWindow(
  detections: Detection[],
  window: TimeWindow,
): Detection[] {
  const start = window.start?.getTime() ?? Number.NEGATIVE_INFINITY;
  const end = window.end.getTime();

  return detections.filter((detection) => {
    const timestamp = parseTimestamp(detection.timestamp);
    return timestamp !== null && timestamp >= start && timestamp <= end;
  });
}

export function filterDetectionsByPreviousWindow(
  detections: Detection[],
  window: TimeWindow,
): Detection[] {
  if (window.previousStart === null || window.previousEnd === null) {
    return [];
  }

  const start = window.previousStart.getTime();
  const end = window.previousEnd.getTime();

  return detections.filter((detection) => {
    const timestamp = parseTimestamp(detection.timestamp);
    return timestamp !== null && timestamp >= start && timestamp <= end;
  });
}

export interface MaterialMixItem extends MaterialMeta {
  count: number;
  share: number;
}

export function buildMaterialMix(detections: Detection[]): MaterialMixItem[] {
  const counts: Record<WasteClass, number> = {
    PLASTIC: 0,
    METAL: 0,
    GLASS: 0,
    UNKNOWN: 0,
  };

  detections.forEach((detection) => {
    counts[detection.classPredicted] += 1;
  });

  const total = detections.length;

  return MATERIALS.map((material) => ({
    ...material,
    count: counts[material.value],
    share: total > 0 ? counts[material.value] / total : 0,
  }));
}

export function findDominantMaterial(
  mix: MaterialMixItem[],
): MaterialMixItem | null {
  const total = mix.reduce((sum, item) => sum + item.count, 0);
  if (total === 0) {
    return null;
  }

  return mix.reduce((dominant, item) =>
    item.count > dominant.count ? item : dominant,
  );
}

export interface MaterialComparisonItem {
  value: WasteClass;
  label: string;
  color: string;
  current: number;
  previous: number;
  delta: number;
  deltaRatio: number | null;
}

export function buildMaterialComparison(
  current: MaterialMixItem[],
  previous: MaterialMixItem[],
): MaterialComparisonItem[] {
  return current.map((item) => {
    const previousItem = previous.find((candidate) => candidate.value === item.value);
    const previousCount = previousItem?.count ?? 0;
    const delta = item.count - previousCount;

    return {
      value: item.value,
      label: item.label,
      color: item.color,
      current: item.count,
      previous: previousCount,
      delta,
      deltaRatio:
        previousCount > 0
          ? delta / previousCount
          : item.count > 0
            ? null
            : 0,
    };
  });
}

export type TimelineBucket = 'hour' | 'day' | 'week';

export interface TimelinePoint {
  key: number;
  label: string;
  fullLabel: string;
  total: number;
  PLASTIC: number;
  METAL: number;
  GLASS: number;
  UNKNOWN: number;
}

export interface TimelineResult {
  bucket: TimelineBucket;
  points: TimelinePoint[];
}

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function startOfWeek(date: Date): Date {
  const start = startOfDay(date);
  const offset = (start.getDay() + 6) % 7;
  start.setDate(start.getDate() - offset);
  return start;
}

function addHours(date: Date, hours: number): Date {
  const next = new Date(date);
  next.setHours(next.getHours() + hours);
  return next;
}

function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function floorToBucket(date: Date, bucket: TimelineBucket): Date {
  if (bucket === 'hour') {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate(), date.getHours());
  }
  if (bucket === 'week') {
    return startOfWeek(date);
  }
  return startOfDay(date);
}

function formatDayLabel(date: Date): string {
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
}

function formatDayFullLabel(date: Date): string {
  return date.toLocaleDateString('en-GB', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function buildBucketStarts(
  detections: Detection[],
  window: TimeWindow,
): { bucket: TimelineBucket; starts: Date[] } {
  let bucket: TimelineBucket = 'day';

  if (window.range === '24h') {
    bucket = 'hour';
  } else if (window.range === 'all') {
    const timestamps = detections
      .map((detection) => parseTimestamp(detection.timestamp))
      .filter((timestamp): timestamp is number => timestamp !== null);
    const earliest = timestamps.length > 0 ? new Date(Math.min(...timestamps)) : window.end;
    const spanDays = Math.max(1, (window.end.getTime() - earliest.getTime()) / DAY_MS);
    if (spanDays > 60) {
      bucket = 'week';
    }
  }

  const starts: Date[] = [];

  if (bucket === 'hour') {
    const firstHour = floorToBucket(
      window.start ?? addHours(window.end, -23),
      'hour',
    );
    const endHour = floorToBucket(window.end, 'hour');
    let cursor = firstHour;
    while (cursor.getTime() <= endHour.getTime()) {
      starts.push(cursor);
      cursor = addHours(cursor, 1);
    }
    return { bucket, starts };
  }

  if (bucket === 'week') {
    const timestamps = detections
      .map((detection) => parseTimestamp(detection.timestamp))
      .filter((timestamp): timestamp is number => timestamp !== null);
    const earliest = timestamps.length > 0 ? new Date(Math.min(...timestamps)) : window.end;
    let cursor = startOfWeek(window.start ?? earliest);
    const last = startOfDay(window.end);
    while (cursor.getTime() <= last.getTime()) {
      starts.push(cursor);
      cursor = addDays(cursor, 7);
    }
    return { bucket, starts };
  }

  const timestamps = detections
    .map((detection) => parseTimestamp(detection.timestamp))
    .filter((timestamp): timestamp is number => timestamp !== null);
  const earliest = timestamps.length > 0 ? new Date(Math.min(...timestamps)) : window.end;
  let cursor = startOfDay(window.start ?? earliest);
  const last = startOfDay(window.end);
  while (cursor.getTime() <= last.getTime()) {
    starts.push(cursor);
    cursor = addDays(cursor, 1);
  }

  return { bucket, starts };
}

export function buildMaterialTimeline(
  detections: Detection[],
  window: TimeWindow,
): TimelineResult {
  const { bucket, starts } = buildBucketStarts(detections, window);
  const points = new Map<number, TimelinePoint>();

  starts.forEach((start) => {
    const key = start.getTime();
    const label =
      bucket === 'hour'
        ? `${String(start.getHours()).padStart(2, '0')}:00`
        : bucket === 'week'
          ? `W/C ${formatDayLabel(start)}`
          : formatDayLabel(start);
    const fullLabel =
      bucket === 'hour'
        ? `${formatDayFullLabel(start)}, ${String(start.getHours()).padStart(2, '0')}:00-${String(
            start.getHours(),
          ).padStart(2, '0')}:59`
        : bucket === 'week'
          ? `Week of ${formatDayFullLabel(start)}`
          : formatDayFullLabel(start);

    points.set(key, {
      key,
      label,
      fullLabel,
      total: 0,
      PLASTIC: 0,
      METAL: 0,
      GLASS: 0,
      UNKNOWN: 0,
    });
  });

  detections.forEach((detection) => {
    const timestamp = parseTimestamp(detection.timestamp);
    if (timestamp === null) {
      return;
    }

    const point = points.get(floorToBucket(new Date(timestamp), bucket).getTime());
    if (!point) {
      return;
    }

    point.total += 1;
    point[detection.classPredicted] += 1;
  });

  return { bucket, points: Array.from(points.values()) };
}

export interface HourRhythmPoint {
  hour: number;
  label: string;
  fullLabel: string;
  count: number;
}

export function buildHourlyRhythm(detections: Detection[]): HourRhythmPoint[] {
  const hours = Array.from({ length: 24 }, (_, hour) => ({
    hour,
    label: String(hour).padStart(2, '0'),
    fullLabel: `${String(hour).padStart(2, '0')}:00-${String(hour).padStart(2, '0')}:59`,
    count: 0,
  }));

  detections.forEach((detection) => {
    const timestamp = parseTimestamp(detection.timestamp);
    if (timestamp === null) {
      return;
    }
    const hour = new Date(timestamp).getHours();
    hours[hour].count += 1;
  });

  return hours;
}

export interface ConfidenceBin {
  label: string;
  min: number;
  max: number;
  count: number;
  share: number;
}

export interface MaterialConfidenceItem extends MaterialMeta {
  count: number;
  average: number | null;
  median: number | null;
  underThreshold: number;
  pending: number;
  pendingRate: number;
}

export interface ReviewDemandItem {
  value: WasteClass;
  label: string;
  color: string;
  count: number;
  pending: number;
  pendingRate: number;
}

export interface ConfidenceStatistics {
  sampleSize: number;
  average: number | null;
  median: number | null;
  minimum: number | null;
  maximum: number | null;
  underThreshold: number;
  underThresholdShare: number;
  unknownCount: number;
  reviewRequested: number;
  bins: ConfidenceBin[];
  byMaterial: MaterialConfidenceItem[];
  reviewDemand: ReviewDemandItem[];
}

function calculateMedian(values: number[]): number | null {
  if (values.length === 0) {
    return null;
  }
  const sorted = [...values].sort((left, right) => left - right);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[middle - 1] + sorted[middle]) / 2
    : sorted[middle];
}

function buildConfidenceBins(scores: number[]): ConfidenceBin[] {
  const definitions = [
    { label: '0-20%', min: 0, max: 0.2 },
    { label: '20-40%', min: 0.2, max: 0.4 },
    { label: '40-60%', min: 0.4, max: 0.6 },
    { label: '60-80%', min: 0.6, max: 0.8 },
    { label: '80-100%', min: 0.8, max: 1.00001 },
  ];

  return definitions.map((definition) => {
    const count = scores.filter(
      (score) => score >= definition.min && score < definition.max,
    ).length;
    return {
      ...definition,
      count,
      share: scores.length > 0 ? count / scores.length : 0,
    };
  });
}

export function buildConfidenceStatistics(
  detections: Detection[],
  reviewThreshold: number,
): ConfidenceStatistics {
  const scores = detections
    .map((detection) => detection.confidence)
    .filter((score) => Number.isFinite(score));
  const sampleSize = scores.length;
  const average =
    sampleSize > 0 ? scores.reduce((sum, score) => sum + score, 0) / sampleSize : null;
  const median = calculateMedian(scores);
  const underThreshold = scores.filter((score) => score < reviewThreshold).length;

  const byMaterial = MATERIALS.map((material) => {
    const items = detections.filter(
      (detection) => detection.classPredicted === material.value,
    );
    const materialScores = items
      .map((detection) => detection.confidence)
      .filter((score) => Number.isFinite(score));
    const pending = items.filter((detection) => detection.reviewStatus === 'PENDING').length;

    return {
      ...material,
      count: items.length,
      average:
        materialScores.length > 0
          ? materialScores.reduce((sum, score) => sum + score, 0) / materialScores.length
          : null,
      median: calculateMedian(materialScores),
      underThreshold: materialScores.filter((score) => score < reviewThreshold).length,
      pending,
      pendingRate: items.length > 0 ? pending / items.length : 0,
    };
  });

  const reviewDemand = byMaterial
    .filter((material) => material.count > 0)
    .map((material) => ({
      value: material.value,
      label: material.label,
      color: material.color,
      count: material.count,
      pending: material.pending,
      pendingRate: material.pendingRate,
    }))
    .sort(
      (left, right) =>
        right.pending - left.pending || right.pendingRate - left.pendingRate,
    );

  return {
    sampleSize,
    average,
    median,
    minimum: sampleSize > 0 ? Math.min(...scores) : null,
    maximum: sampleSize > 0 ? Math.max(...scores) : null,
    underThreshold,
    underThresholdShare: sampleSize > 0 ? underThreshold / sampleSize : 0,
    unknownCount: detections.filter((detection) => detection.classPredicted === 'UNKNOWN').length,
    reviewRequested: detections.filter((detection) => detection.reviewStatus === 'PENDING').length,
    bins: buildConfidenceBins(scores),
    byMaterial,
    reviewDemand,
  };
}

export interface CorrectionPair {
  key: string;
  from: WasteClass;
  to: WasteClass;
  count: number;
}

export interface ReviewInsights {
  total: number;
  validated: number;
  rejected: number;
  pending: number;
  decided: number;
  coverage: number;
  rejectionShare: number;
  correctionTotal: number;
  correctionShare: number;
  corrections: CorrectionPair[];
  pendingMedianAgeMs: number | null;
  pendingOldestAgeMs: number | null;
}

export function buildReviewInsights(
  detections: Detection[],
  now: Date = new Date(),
): ReviewInsights {
  const total = detections.length;
  const validated = detections.filter(
    (detection) => detection.reviewStatus === 'VALIDATED',
  ).length;
  const rejected = detections.filter(
    (detection) => detection.reviewStatus === 'REJECTED',
  ).length;
  const pendingItems = detections.filter(
    (detection) => detection.reviewStatus === 'PENDING',
  );
  const pending = pendingItems.length;
  const decided = validated + rejected;

  const correctionMap = new Map<string, CorrectionPair>();
  detections.forEach((detection) => {
    if (
      detection.classConfirmed !== null &&
      detection.classConfirmed !== detection.classPredicted
    ) {
      const key = `${detection.classPredicted}->${detection.classConfirmed}`;
      const existing = correctionMap.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        correctionMap.set(key, {
          key,
          from: detection.classPredicted,
          to: detection.classConfirmed,
          count: 1,
        });
      }
    }
  });

  const corrections = Array.from(correctionMap.values()).sort(
    (left, right) => right.count - left.count,
  );
  const correctionTotal = corrections.reduce((sum, item) => sum + item.count, 0);

  const pendingAges = pendingItems
    .map((detection) => {
      const timestamp = parseTimestamp(detection.timestamp);
      return timestamp === null ? null : Math.max(0, now.getTime() - timestamp);
    })
    .filter((age): age is number => age !== null);

  return {
    total,
    validated,
    rejected,
    pending,
    decided,
    coverage: total > 0 ? decided / total : 0,
    rejectionShare: decided > 0 ? rejected / decided : 0,
    correctionTotal,
    correctionShare: decided > 0 ? correctionTotal / decided : 0,
    corrections,
    pendingMedianAgeMs: calculateMedian(pendingAges),
    pendingOldestAgeMs: pendingAges.length > 0 ? Math.max(...pendingAges) : null,
  };
}

export interface DerivedSession {
  key: string;
  index: number;
  start: Date;
  end: Date;
  durationMs: number;
  detections: Detection[];
  total: number;
  counts: Record<WasteClass, number>;
  averageConfidence: number | null;
  uncertainCount: number;
  pendingCount: number;
  validatedCount: number;
  rejectedCount: number;
}

export function buildSessions(
  detections: Detection[],
  reviewThreshold: number,
  gapMinutes = 30,
): DerivedSession[] {
  const gapMs = gapMinutes * 60 * 1000;
  const timed = detections
    .map((detection) => ({
      detection,
      timestamp: parseTimestamp(detection.timestamp),
    }))
    .filter(
      (item): item is { detection: Detection; timestamp: number } =>
        item.timestamp !== null,
    )
    .sort((left, right) => left.timestamp - right.timestamp);

  const groups: Array<{ detection: Detection; timestamp: number }[]> = [];
  let current: Array<{ detection: Detection; timestamp: number }> = [];

  timed.forEach((item) => {
    const previous = current[current.length - 1];
    if (previous && item.timestamp - previous.timestamp > gapMs) {
      groups.push(current);
      current = [];
    }
    current.push(item);
  });

  if (current.length > 0) {
    groups.push(current);
  }

  return groups.map((group, index) => {
    const items = group.map((item) => item.detection);
    const start = new Date(group[0].timestamp);
    const end = new Date(group[group.length - 1].timestamp);
    const counts: Record<WasteClass, number> = {
      PLASTIC: 0,
      METAL: 0,
      GLASS: 0,
      UNKNOWN: 0,
    };

    items.forEach((detection) => {
      counts[detection.classPredicted] += 1;
    });

    const scores = items
      .map((detection) => detection.confidence)
      .filter((score) => Number.isFinite(score));

    return {
      key: `${start.getTime()}-${end.getTime()}-${index}`,
      index: index + 1,
      start,
      end,
      durationMs: end.getTime() - start.getTime(),
      detections: items,
      total: items.length,
      counts,
      averageConfidence:
        scores.length > 0 ? scores.reduce((sum, score) => sum + score, 0) / scores.length : null,
      uncertainCount: items.filter(
        (detection) =>
          detection.classPredicted === 'UNKNOWN' ||
          detection.confidence < reviewThreshold,
      ).length,
      pendingCount: items.filter((detection) => detection.reviewStatus === 'PENDING').length,
      validatedCount: items.filter(
        (detection) => detection.reviewStatus === 'VALIDATED',
      ).length,
      rejectedCount: items.filter(
        (detection) => detection.reviewStatus === 'REJECTED',
      ).length,
    };
  });
}

export function buildSessionDetectionMap(
  sessions: DerivedSession[],
): Map<number, string> {
  const map = new Map<number, string>();
  sessions.forEach((session) => {
    session.detections.forEach((detection) => {
      map.set(detection.id, `S${session.index}`);
    });
  });
  return map;
}
