import React from 'react';
import { useDisputeCountdown } from '../../hooks/useDisputeCountdown';

interface DisputeCountdownTimerCardProps {
  deadlineAt: string | null | undefined;
  createdAt?: string;
  isExpired?: boolean;
}

export const DisputeCountdownTimerCard: React.FC<DisputeCountdownTimerCardProps> = ({
  deadlineAt,
  createdAt,
  isExpired: initialIsExpired,
}) => {
  const { hours, minutes, seconds, isExpired } = useDisputeCountdown(deadlineAt);
  const expired = initialIsExpired || isExpired;

  const formatDate = (isoString?: string) => {
    if (!isoString) return '';
    try {
      const d = new Date(isoString);
      return d.toLocaleDateString('es-AR', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return isoString;
    }
  };

  if (expired) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-2xl p-5 shadow-sm text-left">
        <div className="text-xs font-bold uppercase tracking-wider text-red-600 mb-1">
          Plazo vencido
        </div>
        <div className="text-3xl sm:text-4xl font-extrabold text-red-700 font-mono tracking-wider my-2">
          00 : 00 : 00
        </div>
        <p className="text-xs text-red-700 font-medium">
          Ya pasaron las 72 h desde la apertura.
        </p>
        <div className="mt-3 pt-3 border-t border-red-100 text-[11px] text-gray-500 space-y-0.5">
          {createdAt && <div>Apertura: {formatDate(createdAt)} h</div>}
          {deadlineAt && <div>Vencimiento: {formatDate(deadlineAt)} h</div>}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-blue-50/70 border border-blue-100 rounded-2xl p-5 shadow-sm text-left">
      <div className="text-xs font-bold uppercase tracking-wider text-blue-700 mb-1">
        Tiempo para responder
      </div>
      <div className="text-3xl sm:text-4xl font-extrabold text-blue-900 font-mono tracking-wider my-2">
        {hours} : {minutes} : {seconds}
      </div>
      <p className="text-xs text-gray-600 font-medium">
        Máximo: 72 h desde la apertura.
      </p>
      <div className="mt-3 pt-3 border-t border-blue-100/60 text-[11px] text-gray-500 space-y-0.5">
        {createdAt && <div>Apertura: {formatDate(createdAt)} h</div>}
        {deadlineAt && <div>Vencimiento: {formatDate(deadlineAt)} h</div>}
      </div>
    </div>
  );
};
