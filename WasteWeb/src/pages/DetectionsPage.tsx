import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  ScanLine,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { PageHeader } from '../components/ui/PageHeader';
import { Button } from '../components/ui/Button';
import { InlineError } from '../components/ui/InlineError';
import { TableSkeleton } from '../components/ui/Skeleton';
import { EmptyState } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';
import { DetectionsFilterBar } from '../components/DetectionsFilterBar';
import { DetectionTable } from '../components/DetectionTable';
import { DetectionDrawer } from '../components/DetectionDrawer';
import { useDetections } from '../hooks/useDetections';
import { useDetection } from '../hooks/useDetection';
import {
  useDeleteDetectionMutation,
  useReviewDetectionMutation,
} from '../hooks/useDetectionMutations';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { usePageTitle } from '../hooks/usePageTitle';
import { useToast } from '../context/ToastContext';
import type { Detection, ReviewStatus, WasteClass } from '../types/detection';
import type { SortOption } from '../utils/constants';
import { formatDateTime, formatNumber, relativeTime } from '../utils/format';
import { getApiErrorMessage } from '../utils/errors';

const PAGE_SIZE = 9;

export function DetectionsPage() {
  usePageTitle('Detections');

  const { pushToast } = useToast();
  const [searchParams] = useSearchParams();
  const requestedDetectionId = useMemo(() => {
    const rawValue = searchParams.get('detection');
    const parsedValue = Number(rawValue);
    return rawValue && Number.isInteger(parsedValue) && parsedValue > 0 ? parsedValue : null;
  }, [searchParams]);
  const [classFilter, setClassFilter] = useState<WasteClass | ''>('');
  const [statusFilter, setStatusFilter] = useState<ReviewStatus | ''>('');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<SortOption>('newest');
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<number | null>(requestedDetectionId);
  const [reviewingId, setReviewingId] = useState<number | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Detection | null>(null);
  const [deleting, setDeleting] = useState(false);
  const debouncedSearch = useDebouncedValue(search, 220);

  const filters = useMemo(
    () => ({
      classPredicted: classFilter || null,
      reviewStatus: statusFilter || null,
    }),
    [classFilter, statusFilter],
  );

  const { data, loading, refreshing, error, lastUpdated, refresh } = useDetections(filters);
  const reviewMutation = useReviewDetectionMutation();
  const deleteMutation = useDeleteDetectionMutation();
  const selectedFromList = data.find((detection) => detection.id === selectedId) ?? null;
  const { data: selectedDetail } = useDetection(selectedId, selectedFromList);
  const selectedDetection = selectedDetail ?? selectedFromList;

  const processed = useMemo(() => {
    const query = debouncedSearch.trim().toLowerCase();
    const filtered = query
      ? data.filter((detection) => detection.trackingId.toLowerCase().includes(query))
      : [...data];

    filtered.sort((left, right) => {
      switch (sort) {
        case 'oldest':
          return new Date(left.timestamp).getTime() - new Date(right.timestamp).getTime();
        case 'confidence-desc':
          return right.confidence - left.confidence;
        case 'confidence-asc':
          return left.confidence - right.confidence;
        case 'tracking':
          return left.trackingId.localeCompare(right.trackingId);
        case 'newest':
        default:
          return new Date(right.timestamp).getTime() - new Date(left.timestamp).getTime();
      }
    });

    return filtered;
  }, [data, debouncedSearch, sort]);

  const totalPages = Math.max(1, Math.ceil(processed.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visibleDetections = processed.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const pendingInView = data.filter((detection) => detection.reviewStatus === 'PENDING').length;
  const hasActiveFilters = Boolean(search || classFilter || statusFilter || sort !== 'newest');

  useEffect(() => {
    setPage(1);
  }, [classFilter, debouncedSearch, sort, statusFilter]);

  const handleClearFilters = () => {
    setSearch('');
    setClassFilter('');
    setStatusFilter('');
    setSort('newest');
  };

  const handleReview = async (
    detection: Detection,
    status: ReviewStatus,
    classConfirmed: WasteClass | null,
  ) => {
    setReviewingId(detection.id);

    try {
      await reviewMutation.mutateAsync({
        id: detection.id,
        payload: { reviewStatus: status, classConfirmed },
      });
      setSelectedId(null);
      pushToast({
        tone: 'success',
        title: status === 'VALIDATED' ? 'Detection validated' : 'Detection rejected',
        message: `${detection.trackingId} has been ${
          status === 'VALIDATED' ? 'confirmed for the material stream' : 'excluded from the confirmed stream'
        }.`,
      });
    } catch (reviewError) {
      pushToast({
        tone: 'error',
        title: 'Review could not be saved',
        message: getApiErrorMessage(reviewError),
      });
    } finally {
      setReviewingId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) {
      return;
    }

    setDeleting(true);

    try {
      await deleteMutation.mutateAsync(deleteTarget.id);
      if (selectedId === deleteTarget.id) {
        setSelectedId(null);
      }
      pushToast({
        tone: 'success',
        title: 'Detection deleted',
        message: `${deleteTarget.trackingId} has been removed from the operations record.`,
      });
      setDeleteTarget(null);
    } catch (deleteError) {
      pushToast({
        tone: 'error',
        title: 'Deletion failed',
        message: getApiErrorMessage(deleteError),
      });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Detection ledger"
        title="Every item, accounted for."
        description="Inspect model output, verify confidence and keep review decisions attached to the material stream."
        actions={
          <>
            <Button
              variant="secondary"
              icon={<RefreshCw className={refreshing ? 'h-4 w-4 animate-spin' : 'h-4 w-4'} aria-hidden="true" />}
              onClick={() => void refresh()}
              disabled={refreshing}
            >
              Refresh
            </Button>
            <Link
              to="/review"
              className="inline-flex h-10 items-center gap-2 rounded-md border border-forest bg-forest px-3.5 text-[13px] font-semibold text-white transition hover:bg-navy-800"
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              Review queue
              {pendingInView > 0 && (
                <span className="rounded-sm bg-white/15 px-1.5 py-0.5 font-mono text-[9px] tabular-nums text-white">
                  {pendingInView}
                </span>
              )}
            </Link>
          </>
        }
      />

      <DetectionsFilterBar
        search={search}
        onSearchChange={setSearch}
        classFilter={classFilter}
        onClassChange={setClassFilter}
        statusFilter={statusFilter}
        onStatusChange={setStatusFilter}
        sort={sort}
        onSortChange={setSort}
        onClear={handleClearFilters}
        hasActiveFilters={hasActiveFilters}
      />

      {error && <InlineError message={error} onRetry={() => void refresh()} />}

      <section className="panel overflow-hidden" aria-label="Detection ledger">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
          <div className="flex items-baseline gap-2">
            <h2 className="text-[15px] font-semibold text-forest">
              {formatNumber(processed.length)}
            </h2>
            <span className="text-[11px] text-muted">
              {processed.length === 1 ? 'detection' : 'detections'} in view
            </span>
          </div>
          <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted">
            {lastUpdated ? `Synced ${relativeTime(lastUpdated)}` : 'Awaiting sync'}
          </p>
        </div>

        {loading ? (
          <TableSkeleton rows={7} />
        ) : processed.length === 0 ? (
          <EmptyState
            icon={<ScanLine className="h-5 w-5" aria-hidden="true" />}
            title={data.length === 0 ? 'No detections recorded' : 'No detections match this view'}
            description={
              data.length === 0
                ? 'The operations API has not received any detections yet. New records will appear here as they arrive.'
                : 'Adjust the material, status or search filters to widen the ledger.'
            }
            action={
              data.length > 0 ? (
                <Button variant="secondary" onClick={handleClearFilters}>
                  Clear filters
                </Button>
              ) : undefined
            }
          />
        ) : (
          <>
            <DetectionTable detections={visibleDetections} onSelect={(detection) => setSelectedId(detection.id)} />
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-5 py-3.5">
              <p className="text-[11px] text-muted">
                Showing{' '}
                <span className="font-mono text-graphite">
                  {(safePage - 1) * PAGE_SIZE + 1}-{Math.min(safePage * PAGE_SIZE, processed.length)}
                </span>{' '}
                of <span className="font-mono text-graphite">{processed.length}</span>
              </p>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                  disabled={safePage <= 1}
                  className="icon-button h-8 w-8 disabled:opacity-40"
                  aria-label="Previous page"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                <span className="min-w-[72px] text-center font-mono text-[10px] text-muted">
                  {safePage} / {totalPages}
                </span>
                <button
                  type="button"
                  onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
                  disabled={safePage >= totalPages}
                  className="icon-button h-8 w-8 disabled:opacity-40"
                  aria-label="Next page"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </>
        )}
      </section>

      <DetectionDrawer
        detection={selectedDetection}
        onClose={() => setSelectedId(null)}
        onReview={handleReview}
        onRequestDelete={(detection) => {
          setSelectedId(null);
          setDeleteTarget(detection);
        }}
        busy={reviewingId === selectedDetection?.id}
      />

      <Modal
        open={deleteTarget !== null}
        onClose={() => {
          if (!deleting) {
            setDeleteTarget(null);
          }
        }}
        title="Delete detection?"
        description="This removes the record from the operations API. The action cannot be undone."
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setDeleteTarget(null)} disabled={deleting}>
              Keep record
            </Button>
            <Button
              variant="danger"
              loading={deleting}
              onClick={() => void handleDelete()}
              icon={<Trash2 className="h-4 w-4" aria-hidden="true" />}
            >
              Delete detection
            </Button>
          </div>
        }
      >
        {deleteTarget && (
          <div className="rounded-md border border-line bg-paper/60 p-4">
            <p className="font-mono text-[12px] font-medium text-graphite">{deleteTarget.trackingId}</p>
            <p className="mt-1 text-xs text-muted">
              Captured {relativeTime(deleteTarget.timestamp)}  /  {formatDateTime(deleteTarget.timestamp)}
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
}

