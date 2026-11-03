import { useEffect, useRef, useState } from 'react';
import { AlertOctagon, Calendar, Clock, ShieldAlert, X } from 'lucide-react';
import { adminService } from '../../services/adminService';
import type { ApplySanctionRequest, SanctionResponse, SanctionType } from '../../types/admin';
import { useAuth } from '../../hooks/useAuth';
import { getAdminErrorMessage } from '../../constants/reports';
import { Button } from '../ui/Button';

export interface ApplySanctionModalProps {
  isOpen: boolean;
  onClose: () => void;
  userId: number;
  userName: string;
  originReportId?: number;
  onSuccess: (response: SanctionResponse) => void;
}

function computeApproximateDate(years: number, months: number, days: number): string {
  const date = new Date();
  date.setFullYear(date.getFullYear() + years);
  date.setMonth(date.getMonth() + months);
  date.setDate(date.getDate() + days);

  return new Intl.DateTimeFormat('es-AR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function ApplySanctionModal({
  isOpen,
  onClose,
  userId,
  userName,
  originReportId,
  onSuccess,
}: ApplySanctionModalProps) {
  const { logout } = useAuth();

  const [sanctionType, setSanctionType] = useState<SanctionType>('RESTRICCION');
  const [reason, setReason] = useState('');
  const [durationYears, setDurationYears] = useState(0);
  const [durationMonths, setDurationMonths] = useState(1);
  const [durationDays, setDurationDays] = useState(0);
  const [banConfirmed, setBanConfirmed] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  // Manejo de foco y Escape
  useEffect(() => {
    if (!isOpen) {
      return;
    }

    closeBtnRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  // Limpiar estado al abrir/cerrar
  useEffect(() => {
    if (isOpen) {
      setSanctionType('RESTRICCION');
      setReason('');
      setDurationYears(0);
      setDurationMonths(1);
      setDurationDays(0);
      setBanConfirmed(false);
      setIsSubmitting(false);
      setError(null);
    }
  }, [isOpen]);

  if (!isOpen) {
    return null;
  }

  const isReasonValid = reason.trim().length >= 5 && reason.length <= 1000;
  const isRestrictionValid =
    sanctionType === 'RESTRICCION' &&
    isReasonValid &&
    (durationYears > 0 || durationMonths > 0 || durationDays > 0) &&
    durationYears >= 0 &&
    durationYears <= 10 &&
    durationMonths >= 0 &&
    durationMonths <= 11 &&
    durationDays >= 0 &&
    durationDays <= 30;

  const isBanValid = sanctionType === 'BAN' && isReasonValid && banConfirmed;
  const isFormValid = isRestrictionValid || isBanValid;

  const approximateDateString =
    sanctionType === 'RESTRICCION' && (durationYears > 0 || durationMonths > 0 || durationDays > 0)
      ? computeApproximateDate(durationYears, durationMonths, durationDays)
      : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFormValid || isSubmitting) {
      return;
    }

    setIsSubmitting(true);
    setError(null);

    const payload: ApplySanctionRequest = {
      sanctionType,
      reason: reason.trim(),
      originReportId,
      ...(sanctionType === 'RESTRICCION'
        ? {
            durationYears,
            durationMonths,
            durationDays,
          }
        : {}),
    };

    try {
      const response = await adminService.applySanction(userId, payload);
      onSuccess(response);
      onClose();
    } catch (err: unknown) {
      const errorInfo = getAdminErrorMessage(err);
      if (errorInfo.isUnauthorized) {
        logout();
      }
      setError(errorInfo.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="apply-sanction-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm overflow-y-auto"
    >
      <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl border border-slate-200">
        {/* Cabecera del modal */}
        <div className="flex items-start justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                sanctionType === 'BAN'
                  ? 'bg-red-100 text-red-600'
                  : 'bg-amber-100 text-amber-700'
              }`}
            >
              {sanctionType === 'BAN' ? (
                <ShieldAlert className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Clock className="h-5 w-5" aria-hidden="true" />
              )}
            </div>
            <div>
              <h3 id="apply-sanction-title" className="font-heading text-lg font-bold text-slate-900">
                Aplicar sanción a {userName}
              </h3>
              <p className="text-xs text-slate-500">
                Identificador de usuario: #{userId}
              </p>
            </div>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Cerrar modal de sanción"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors focus:outline-none focus:ring-2 focus:ring-slate-400"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800"
            >
              {error}
            </div>
          )}

          {/* Selector de Tipo de Sanción */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Tipo de medida disciplinaria
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setSanctionType('RESTRICCION')}
                aria-pressed={sanctionType === 'RESTRICCION'}
                className={`flex flex-col items-start p-3 rounded-xl border text-left transition-all ${
                  sanctionType === 'RESTRICCION'
                    ? 'border-amber-400 bg-amber-50/50 ring-1 ring-amber-400'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <span className="text-xs font-bold text-slate-900">
                  Restricción temporal
                </span>
                <span className="text-[11px] text-slate-500 mt-0.5">
                  Inhabilita la cuenta por un período determinado
                </span>
              </button>

              <button
                type="button"
                onClick={() => setSanctionType('BAN')}
                aria-pressed={sanctionType === 'BAN'}
                className={`flex flex-col items-start p-3 rounded-xl border text-left transition-all ${
                  sanctionType === 'BAN'
                    ? 'border-red-500 bg-red-50/50 ring-1 ring-red-500'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <span className="text-xs font-bold text-red-950">
                  Baneo permanente
                </span>
                <span className="text-[11px] text-slate-500 mt-0.5">
                  Cierra el acceso definitivo a la plataforma
                </span>
              </button>
            </div>
          </div>

          {/* Duración (solo para RESTRICCION) */}
          {sanctionType === 'RESTRICCION' && (
            <div className="space-y-3 rounded-xl border border-slate-100 bg-slate-50 p-3.5">
              <label className="block text-xs font-semibold text-slate-800">
                Duración de la restricción
              </label>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label htmlFor="duration-years" className="block text-[11px] text-slate-500 mb-1">
                    Años (0-10)
                  </label>
                  <input
                    id="duration-years"
                    type="number"
                    min="0"
                    max="10"
                    step="1"
                    value={durationYears}
                    onChange={(e) => setDurationYears(Math.max(0, parseInt(e.target.value, 10) || 0))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900 focus:border-slate-500 focus:outline-none focus:ring-1 focus:ring-slate-500"
                  />
                </div>
                <div>
                  <label htmlFor="duration-months" className="block text-[11px] text-slate-500 mb-1">
                    Meses (0-11)
                  </label>
                  <input
                    id="duration-months"
                    type="number"
                    min="0"
                    max="11"
                    step="1"
                    value={durationMonths}
                    onChange={(e) => setDurationMonths(Math.max(0, parseInt(e.target.value, 10) || 0))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900 focus:border-slate-500 focus:outline-none focus:ring-1 focus:ring-slate-500"
                  />
                </div>
                <div>
                  <label htmlFor="duration-days" className="block text-[11px] text-slate-500 mb-1">
                    Días (0-30)
                  </label>
                  <input
                    id="duration-days"
                    type="number"
                    min="0"
                    max="30"
                    step="1"
                    value={durationDays}
                    onChange={(e) => setDurationDays(Math.max(0, parseInt(e.target.value, 10) || 0))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900 focus:border-slate-500 focus:outline-none focus:ring-1 focus:ring-slate-500"
                  />
                </div>
              </div>

              {approximateDateString ? (
                <div className="flex items-center gap-1.5 text-xs text-slate-600 bg-white p-2 rounded-lg border border-slate-200">
                  <Calendar className="h-3.5 w-3.5 text-slate-400 flex-shrink-0" aria-hidden="true" />
                  <span>
                    Restringida hasta aproximadamente {approximateDateString}{' '}
                    <span className="text-[10px] text-slate-400 block sm:inline">
                      (estimativo; la fecha exacta la determina el servidor)
                    </span>
                  </span>
                </div>
              ) : (
                <p className="text-[11px] text-amber-700">
                  Debés indicar al menos 1 día, mes o año de duración.
                </p>
              )}
            </div>
          )}

          {/* Confirmación explícita (solo para BAN) */}
          {sanctionType === 'BAN' && (
            <div className="rounded-xl border border-red-200 bg-red-50/70 p-4 space-y-3">
              <div className="flex items-start gap-2">
                <AlertOctagon className="h-4 w-4 text-red-600 flex-shrink-0 mt-0.5" aria-hidden="true" />
                <p className="text-xs text-red-900">
                  El baneo permanente cancela las solicitudes activas e impide futuros inicios de
                  sesión a esta cuenta.
                </p>
              </div>
              <label className="flex items-start gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={banConfirmed}
                  onChange={(e) => setBanConfirmed(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-red-600 focus:ring-red-500"
                />
                <span className="text-xs font-semibold text-red-950">
                  Confirmo que quiero suspender esta cuenta de forma permanente
                </span>
              </label>
            </div>
          )}

          {/* Motivo de la sanción */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="sanction-reason" className="block text-xs font-semibold text-slate-700">
                Motivo de la sanción (obligatorio)
              </label>
              <span
                className={`text-[11px] ${
                  reason.length > 1000 ? 'text-red-600 font-bold' : 'text-slate-400'
                }`}
              >
                {reason.length}/1000
              </span>
            </div>
            <textarea
              id="sanction-reason"
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Describí los motivos fundados de la medida..."
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-500 focus:outline-none focus:ring-1 focus:ring-slate-500 resize-none"
            />
            {reason.trim().length > 0 && reason.trim().length < 5 && (
              <p className="mt-1 text-[11px] text-amber-700">
                El motivo debe tener al menos 5 caracteres.
              </p>
            )}
          </div>

          {/* Acciones */}
          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isSubmitting}
              onClick={onClose}
              className="text-xs border-slate-300 text-slate-700 hover:bg-slate-100"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              variant={sanctionType === 'BAN' ? 'danger' : 'primary'}
              size="sm"
              disabled={!isFormValid || isSubmitting}
              isLoading={isSubmitting}
              className="text-xs"
            >
              {sanctionType === 'BAN' ? 'Aplicar baneo permanente' : 'Aplicar restricción'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
