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
    <div className="bg-white border border-gray-200/80 rounded-2xl p-5 shadow-sm text-left">
      <div className="flex items-center gap-1.5 text-xs font-semibold text-blue-700 mb-1">
        <span>En disputa</span>
        <span>•</span>
        <span>{formattedDisputeId}</span>
      </div>

      <h3 className="text-base font-bold text-gray-900 leading-snug mb-3">
        {serviceTitle}
      </h3>

      <div className="text-xs text-gray-600 space-y-1 mb-4">
        <div>
          <span className="text-gray-500">Cliente:</span>{' '}
          <span className="font-medium text-gray-800">{clientName}</span>
        </div>
        <div>
          <span className="text-gray-500">Motivo:</span>{' '}
          <span className="font-medium text-gray-800">{reasonLabel}</span>
        </div>
      </div>

      <div className="pt-3 border-t border-gray-100">
        <div className="text-xs font-semibold text-gray-900">
          Pago: <span className="text-amber-700">Pendiente de Liberación</span>
        </div>
        <div className="text-xs text-gray-500 mt-0.5">
          <strong className="text-gray-800">{formattedAmount}</strong> retenidos hasta resolver
        </div>
      </div>
    </div>
  );
};
