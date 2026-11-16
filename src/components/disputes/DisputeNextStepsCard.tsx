export function DisputeNextStepsCard() {
  return (
    <div className="rounded-card border border-brand-line bg-white p-6 shadow-sm">
      <h3 className="font-heading text-base font-bold text-brand-ink">Qué sigue</h3>
      <ol className="mt-4 space-y-3.5 text-xs text-brand-muted">
        <li className="flex items-start gap-3">
          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-ice font-bold text-brand-ink">
            1
          </span>
          <p className="mt-0.5">El profesional tiene hasta 72 h para responder.</p>
        </li>
        <li className="flex items-start gap-3">
          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-ice font-bold text-brand-ink">
            2
          </span>
          <p className="mt-0.5">El mediador revisa las evidencias de ambas partes.</p>
        </li>
        <li className="flex items-start gap-3">
          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-ice font-bold text-brand-ink">
            3
          </span>
          <p className="mt-0.5">Recibís una notificación con la resolución.</p>
        </li>
      </ol>
    </div>
  );
}
