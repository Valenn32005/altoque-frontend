export interface DisputeInReviewBannerProps {
  disputeId: number;
  onViewDispute?: () => void;
}

export function DisputeInReviewBanner({
  disputeId,
  onViewDispute,
}: DisputeInReviewBannerProps) {
  return (
    <div
      data-testid="dispute-in-review-banner"
      className="rounded-card bg-brand-green-tint/50 border border-brand-green/40 p-4 text-xs"
    >
      <p className="font-bold text-brand-green-dark">Hay un reclamo en curso</p>
      <p className="mt-1 text-brand-muted">
        Tu reclamo #REC-{String(disputeId).padStart(4, '0')} está en revisión. Consultá su seguimiento para conocer los próximos pasos.
      </p>
      {onViewDispute && (
        <div className="mt-3">
          <button
            type="button"
            onClick={onViewDispute}
            className="rounded-card bg-brand-green px-4 py-2 font-bold text-white hover:bg-brand-green-dark transition-colors shadow-sm"
          >
            Ver reclamo
          </button>
        </div>
      )}
    </div>
  );
}
