import React from 'react';

export const DisputeImpartialReviewCard: React.FC = () => {
  return (
    <div className="bg-blue-50/50 border border-blue-100 rounded-2xl p-5 shadow-sm text-left">
      <h4 className="text-sm font-bold text-gray-900 mb-1.5">
        La revisión es imparcial
      </h4>
      <p className="text-xs text-gray-600 leading-relaxed">
        Un mediador evaluará lo enviado por ambas partes. El pago no se acredita ni se reembolsa hasta la resolución.
      </p>
    </div>
  );
};
