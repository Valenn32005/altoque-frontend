import { useState } from 'react';
import { AlertTriangle, Check, ShieldAlert, ShieldCheck, X } from 'lucide-react';
import { adminService } from '../../services/adminService';
import type { ActiveSanction, RevokeSanctionResponse } from '../../types/admin';
import { formatReportDate, getAdminErrorMessage } from '../../constants/reports';
import { Button } from '../ui/Button';

export interface ActiveSanctionCardProps {
  sanction: ActiveSanction | null;
  onRevokeSuccess: (response: RevokeSanctionResponse) => void;
  userName?: string;
}

export function ActiveSanctionCard({
  sanction,
  onRevokeSuccess,
  userName = 'este usuario',
}: ActiveSanctionCardProps) {
  const [isConfirming, setIsConfirming] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!sanction) {
    return null;
  }

  const isBan = sanction.sanctionType === 'BAN';
  const endsAtFormatted = sanction.endsAt ? formatReportDate(sanction.endsAt) : null;

  const handleRevoke = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await adminService.revokeSanction(sanction.id);
      setIsConfirming(false);
      onRevokeSuccess(response);
    } catch (err: unknown) {
      const errorInfo = getAdminErrorMessage(err);
      setError(errorInfo.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      role="region"
      aria-label="Sanción activa vigente"
      className={`rounded-2xl border p-5 shadow-sm transition-all ${
        isBan
          ? 'border-red-300 bg-red-50/70'
          : 'border-amber-300 bg-amber-50/70'
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-start gap-3">
          <div
            className={`flex h-10 w-10 items-center justify-center rounded-xl flex-shrink-0 ${
              isBan ? 'bg-red-100 text-red-600' : 'bg-amber-100 text-amber-700'
            }`}
          >
            {isBan ? (
              <ShieldAlert className="h-5 w-5" aria-hidden="true" />
            ) : (
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            )}
          </div>

          <div>
            <div className="flex items-center gap-2">
              <span className="font-heading text-sm font-bold text-slate-900">
                Sanción activa:
              </span>
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold ${
                  isBan
                    ? 'bg-red-600 text-white'
                    : 'bg-amber-200 text-amber-900'
                }`}
              >
                {isBan ? 'Baneo permanente' : 'Restricción temporal'}
              </span>
            </div>

            <p className="mt-1 text-xs text-slate-600">
              {isBan
                ? 'La cuenta se encuentra inhabilitada de forma definitiva para operar en AlToque.'
                : endsAtFormatted
                ? `Restricción vigente hasta el ${endsAtFormatted}.`
                : 'Restricción activa sobre la cuenta.'}
            </p>
          </div>
        </div>

        {/* Acciones de revocación */}
        <div className="flex flex-col sm:items-end gap-2">
          {!isConfirming ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsConfirming(true)}
              className="text-xs border-slate-300 text-slate-800 hover:bg-white shadow-sm"
            >
              <ShieldCheck className="mr-1.5 h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
              Levantar sanción
            </Button>
          ) : (
            <div className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-white p-3 shadow-md">
              <span className="text-xs font-semibold text-slate-800">
                ¿Confirmás que querés levantar la sanción a {userName}?
              </span>
              <div className="flex items-center gap-2 justify-end">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isLoading}
                  onClick={() => {
                    setIsConfirming(false);
                    setError(null);
                  }}
                  className="text-xs"
                >
                  <X className="mr-1 h-3 w-3" aria-hidden="true" />
                  Cancelar
                </Button>
                <Button
                  type="button"
                  variant="danger"
                  size="sm"
                  disabled={isLoading}
                  isLoading={isLoading}
                  onClick={() => void handleRevoke()}
                  className="text-xs bg-red-700 hover:bg-red-800"
                >
                  <Check className="mr-1 h-3 w-3" aria-hidden="true" />
                  Confirmar
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-3 rounded-lg border border-red-200 bg-red-100/70 p-2.5 text-xs text-red-900"
        >
          {error}
        </div>
      )}
    </div>
  );
}
