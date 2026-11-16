export interface DisputeProtectedPaymentCardProps {
  className?: string;
}

export function DisputeProtectedPaymentCard({ className = '' }: DisputeProtectedPaymentCardProps) {
  return (
    <div
      data-testid="protected-payment-card"
      className={`rounded-card bg-brand-green-tint/50 border border-brand-green/30 p-5 ${className}`}
    >
      <h3 className="text-sm font-bold text-brand-green-dark">Tu pago está protegido</h3>
      <p className="mt-1.5 text-xs leading-relaxed text-brand-muted">
        Si iniciás un reclamo, el pago queda <span className="font-semibold text-brand-ink">Pendiente de Liberación</span>: no se acredita ni se reembolsa hasta resolver la disputa.
      </p>
    </div>
  );
}
