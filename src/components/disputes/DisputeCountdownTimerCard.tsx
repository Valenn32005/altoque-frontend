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
      <div className="bg-brand-red-tint border border-brand-red/30 rounded-card p-5 shadow-sm text-left">
        <div className="text-xs font-bold uppercase tracking-wider text-brand-red mb-1">
          Plazo vencido
        </div>
        <div className="text-3xl sm:text-4xl font-extrabold text-brand-red font-mono tracking-wider my-2">
          00 : 00 : 00
        </div>
        <p className="text-xs text-brand-red font-medium">
          Ya pasaron las 72 h desde la apertura.
        </p>
        <div className="mt-3 pt-3 border-t border-brand-red/30 text-[11px] text-brand-muted space-y-0.5">
          {createdAt && <div>Apertura: {formatDate(createdAt)} h</div>}
          {deadlineAt && <div>Vencimiento: {formatDate(deadlineAt)} h</div>}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-brand-blue-tint border border-brand-blue/20 rounded-card p-5 shadow-sm text-left">
      <div className="text-xs font-bold uppercase tracking-wider text-brand-blue mb-1">
        Tiempo para responder
      </div>
      <div className="text-3xl sm:text-4xl font-extrabold text-brand-blue font-mono tracking-wider my-2">
        {hours} : {minutes} : {seconds}
      </div>
      <p className="text-xs text-brand-muted font-medium">
        Máximo: 72 h desde la apertura.
      </p>
      <div className="mt-3 pt-3 border-t border-brand-blue/20 text-[11px] text-brand-muted space-y-0.5">
        {createdAt && <div>Apertura: {formatDate(createdAt)} h</div>}
        {deadlineAt && <div>Vencimiento: {formatDate(deadlineAt)} h</div>}
      </div>
    </div>
  );
};
