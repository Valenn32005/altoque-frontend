export interface WorkHistoryErrorStateProps {
  readonly onRetry: () => void;
}

export function WorkHistoryErrorState({ onRetry }: WorkHistoryErrorStateProps) {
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
          className="rounded-xl bg-brand-blue px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
        >
          Reintentar
        </button>
      </div>
    </div>
  );
}
