export function TypingIndicator() {
  return (
    <div
      role="status"
      aria-label="El asistente está escribiendo"
      className="inline-flex items-center gap-1.5 rounded-2xl rounded-bl-sm bg-slate-100 px-3.5 py-2.5 text-brand-muted"
    >
      <span className="h-2 w-2 rounded-full bg-slate-400 animate-bounce [animation-delay:-0.3s]" />
      <span className="h-2 w-2 rounded-full bg-slate-400 animate-bounce [animation-delay:-0.15s]" />
      <span className="h-2 w-2 rounded-full bg-slate-400 animate-bounce" />
      <span className="sr-only">El asistente está escribiendo...</span>
    </div>
  );
}
