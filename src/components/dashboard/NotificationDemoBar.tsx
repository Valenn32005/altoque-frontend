interface NotificationDemoBarProps {
  onSimulate: (type: 'quote' | 'completed' | 'chat' | 'payment') => void;
  onReset: () => void;
}

export function NotificationDemoBar({ onSimulate, onReset }: NotificationDemoBarProps) {
  return (
    <div
      data-testid="notification-demo-bar"
      className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-white/70 p-4 shadow-sm"
    >
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="text-xs font-semibold text-slate-700">
            Demo (solo prototipo)
          </span>
          <span className="text-xs text-slate-500">
            {' · '}simulá eventos y mirá cómo llegan:
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-testid="demo-new-quote"
            onClick={() => onSimulate('quote')}
            className="rounded-full border border-emerald-600 bg-white px-3 py-1 text-xs font-medium text-emerald-800 transition hover:bg-emerald-50 active:scale-95"
          >
            Nueva cotización
          </button>

          <button
            type="button"
            data-testid="demo-job-completed"
            onClick={() => onSimulate('completed')}
            className="rounded-full border border-emerald-600 bg-white px-3 py-1 text-xs font-medium text-emerald-800 transition hover:bg-emerald-50 active:scale-95"
          >
            Trabajo finalizado
          </button>

          <button
            type="button"
            data-testid="demo-chat-message"
            onClick={() => onSimulate('chat')}
            className="rounded-full border border-emerald-600 bg-white px-3 py-1 text-xs font-medium text-emerald-800 transition hover:bg-emerald-50 active:scale-95"
          >
            Mensaje de chat
          </button>

          <button
            type="button"
            data-testid="demo-payment-released"
            onClick={() => onSimulate('payment')}
            className="rounded-full border border-emerald-600 bg-white px-3 py-1 text-xs font-medium text-emerald-800 transition hover:bg-emerald-50 active:scale-95"
          >
            Pago liberado
          </button>

          <button
            type="button"
            data-testid="demo-reset"
            onClick={onReset}
            className="rounded-full border border-slate-300 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-100 active:scale-95"
          >
            Reiniciar
          </button>
        </div>
      </div>
    </div>
  );
}
