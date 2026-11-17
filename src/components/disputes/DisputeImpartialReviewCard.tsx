import React from 'react';

export const DisputeImpartialReviewCard: React.FC = () => {
  return (
    <div className="bg-brand-blue-tint border border-brand-blue/20 rounded-card p-5 shadow-sm text-left">
      <h4 className="text-sm font-bold text-brand-ink mb-1.5">
        La revisión es imparcial
      </h4>
      <p className="text-xs text-brand-muted leading-relaxed">
        Un mediador evaluará lo enviado por ambas partes. El pago no se acredita ni se reembolsa hasta la resolución.
      </p>
    </div>
  );
};
