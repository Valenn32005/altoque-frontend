import React from 'react';
import { AlertCircle } from 'lucide-react';

interface DisputeExpiredNoticeCardProps {
  onBackToJobs?: () => void;
}

export const DisputeExpiredNoticeCard: React.FC<DisputeExpiredNoticeCardProps> = ({
  onBackToJobs,
}) => {
  return (
    <div className="space-y-6 text-left">
      {/* Banner de alerta */}
      <div className="bg-brand-red-tint border border-brand-red/30 rounded-card p-5 flex items-start gap-3">
        <AlertCircle className="w-5 h-5 text-brand-red shrink-0 mt-0.5" />
        <div>
          <h4 className="text-sm font-bold text-brand-red">
            El envío está inhabilitado
          </h4>
          <p className="text-xs text-brand-red mt-0.5">
            No recibimos tu respuesta dentro de las 72 h. Ya no podés presentar evidencias para este reclamo.
          </p>
        </div>
      </div>

      {/* Bloque explicativo */}
      <div className="bg-white border border-brand-line rounded-card p-6 sm:p-7 shadow-sm space-y-4">
        <h3 className="text-base font-bold text-brand-ink">
          En revisión automática / administrador
        </h3>
        <p className="text-xs text-brand-muted leading-relaxed">
          El equipo revisará el reclamo con la información disponible. Te notificaremos la resolución.
        </p>
        <div className="text-xs text-brand-ink font-medium pt-2">
          El pago continúa <strong>Pendiente de Liberación</strong>.
        </div>

        <div className="pt-4 border-t border-brand-line flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            disabled
            className="w-full py-3 px-5 rounded-card font-semibold text-xs text-brand-muted bg-brand-ice cursor-not-allowed"
          >
            Enviar evidencias
          </button>
          {onBackToJobs && (
            <button
              type="button"
              onClick={onBackToJobs}
              className="w-full py-3 px-5 rounded-card font-semibold text-xs text-brand-ink border border-brand-line hover:bg-brand-ice transition"
            >
              Ir a mis trabajos
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
