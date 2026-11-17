import React from 'react';

interface DisputeRetainedPaymentCardProps {
  disputeId: number;
  serviceTitle: string;
  clientName: string;
  reasonLabel: string;
  retainedAmount: number;
}

export const DisputeRetainedPaymentCard: React.FC<DisputeRetainedPaymentCardProps> = ({
  disputeId,
  serviceTitle,
  clientName,
  reasonLabel,
  retainedAmount,
}) => {
  const formattedAmount = new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  }).format(retainedAmount);

  const formattedDisputeId = `#REC-${disputeId.toString().padStart(4, '0')}`;

  return (
    <div className="bg-white border border-brand-line rounded-card p-5 shadow-sm text-left">
      <div className="flex items-center gap-1.5 text-xs font-semibold text-brand-blue mb-1">
        <span>En disputa</span>
        <span>•</span>
        <span>{formattedDisputeId}</span>
      </div>

      <h3 className="text-base font-bold text-brand-ink leading-snug mb-3">
        {serviceTitle}
      </h3>

      <div className="text-xs text-brand-muted space-y-1 mb-4">
        <div>
          <span className="text-brand-muted">Cliente:</span>{' '}
          <span className="font-medium text-brand-ink">{clientName}</span>
        </div>
        <div>
          <span className="text-brand-muted">Motivo:</span>{' '}
          <span className="font-medium text-brand-ink">{reasonLabel}</span>
        </div>
      </div>

      <div className="pt-3 border-t border-brand-line">
        <div className="text-xs font-semibold text-brand-ink">
          Pago: <span className="text-brand-warning-ink">Pendiente de Liberación</span>
        </div>
        <div className="text-xs text-brand-muted mt-0.5">
          <strong className="text-brand-ink">{formattedAmount}</strong> retenidos hasta resolver
        </div>
      </div>
    </div>
  );
};
