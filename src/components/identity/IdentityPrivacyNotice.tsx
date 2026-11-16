import { ShieldCheck } from 'lucide-react';

/** US 34: aviso visible antes del envío (contrato §3.4). */
export function IdentityPrivacyNotice() {
  return (
    <div className="flex items-start gap-3 rounded-lg border border-brand-line bg-brand-ice/70 p-3 text-sm text-brand-ink">
      <ShieldCheck
        className="mt-0.5 h-4 w-4 flex-none text-brand-blue"
        aria-hidden="true"
      />
      <p>
        Tus fotos son privadas: no se muestran en tu perfil público y se
        eliminan del sistema al finalizar la verificación. Solo se usan para
        validar tu identidad.
      </p>
    </div>
  );
}
