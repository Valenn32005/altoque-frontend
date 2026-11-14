interface NotificationDemoBarProps {
  onSimulate: (type: 'quote' | 'completed' | 'chat' | 'payment') => void;
  onReset: () => void;
}

export function NotificationDemoBar({ onSimulate, onReset }: NotificationDemoBarProps) {
  return (
    <div
      data-testid="notification-demo-bar"
      className="mt-6 rounded-card border border-dashed border-brand-line bg-brand-ice/70 p-4 shadow-sm"
    >
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="text-xs font-semibold text-brand-ink">
            Demo (solo prototipo)
          </span>
          <span className="text-xs text-brand-muted">
            {' · '}simulá eventos y mirá cómo llegan:
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-testid="demo-new-quote"
            onClick={() => onSimulate('quote')}
            className="rounded-full border border-brand-green bg-white px-3 py-1 text-xs font-medium text-brand-green-dark transition hover:bg-brand-green-tint active:scale-95"
          >
            Nueva cotización
          </button>

          <button
            type="button"
            data-testid="demo-job-completed"
            onClick={() => onSimulate('completed')}
            className="rounded-full border border-brand-green bg-white px-3 py-1 text-xs font-medium text-brand-green-dark transition hover:bg-brand-green-tint active:scale-95"
          >
            Trabajo finalizado
          </button>

          <button
            type="button"
            data-testid="demo-chat-message"
            onClick={() => onSimulate('chat')}
            className="rounded-full border border-brand-green bg-white px-3 py-1 text-xs font-medium text-brand-green-dark transition hover:bg-brand-green-tint active:scale-95"
          >
            Mensaje de chat
          </button>

          <button
            type="button"
            data-testid="demo-payment-released"
            onClick={() => onSimulate('payment')}
            className="rounded-full border border-brand-green bg-white px-3 py-1 text-xs font-medium text-brand-green-dark transition hover:bg-brand-green-tint active:scale-95"
          >
            Pago liberado
          </button>

          <button
            type="button"
            data-testid="demo-reset"
            onClick={onReset}
            className="rounded-full border border-brand-line bg-brand-ice px-3 py-1 text-xs font-medium text-brand-muted transition hover:bg-brand-ice active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
          >
            Reiniciar
          </button>
        </div>
      </div>
    </div>
  );
}
