import { WORK_HISTORY_PRIMARY_BUTTON, type WorkHistoryTone } from './workHistoryTone';

export interface WorkHistoryErrorStateProps {
  readonly onRetry: () => void;
  /** Color según el rol: azul (profesional, por defecto) o verde (cliente). */
  readonly tone?: WorkHistoryTone;
}

export function WorkHistoryErrorState({ onRetry, tone = 'blue' }: WorkHistoryErrorStateProps) {
  return (
    <div
      data-testid="work-history-error-state"
      className="rounded-2xl border border-brand-line bg-white p-8 text-center shadow-sm"
    >
      <h3 className="font-heading text-xl font-bold text-brand-ink">
        No pudimos cargar tu historial
      </h3>
      <p className="mx-auto mt-2 max-w-md text-sm text-brand-muted">
        Hubo un problema de conexión. Conservamos el estado y el período que elegiste; volvé a intentarlo.
      </p>

      <div className="mt-6 flex justify-center">
        <button
          type="button"
          onClick={onRetry}
          className={`rounded-xl px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition ${WORK_HISTORY_PRIMARY_BUTTON[tone]}`}
        >
          Reintentar
        </button>
      </div>
    </div>
  );
}
