import { useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';

export function RoleSelectorModal() {
  const { pendingRoleSelection, selectRole } = useAuth();

  useEffect(() => {
    if (!pendingRoleSelection) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [pendingRoleSelection]);

  if (!pendingRoleSelection) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-[2px]"
      onClick={(event) => event.stopPropagation()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="role-selector-title"
        className="relative z-60 w-full max-w-sm rounded-[20px] bg-white p-8 shadow-[0_24px_60px_rgba(0,0,0,0.3)] text-center"
        onClick={(event) => event.stopPropagation()}
      >
        <h2
          id="role-selector-title"
          className="font-heading text-2xl font-bold text-gray-900 mb-2"
        >
          Elegí con qué perfil ingresar
        </h2>

        <p className="text-sm text-gray-600 mb-6">
          Tu cuenta tiene acceso a ambos perfiles. Podés cambiarlo después desde el menú.
        </p>

        <div className="flex flex-col gap-3">
          <button
            type="button"
            onClick={() => selectRole('CLIENT')}
            className="w-full rounded-full bg-brand-green px-5 py-3.5 text-base font-bold text-white shadow-sm transition-colors hover:bg-brand-green-dark focus:outline-none focus:ring-2 focus:ring-brand-green focus:ring-offset-2"
          >
            Continuar como Cliente
          </button>

          <button
            type="button"
            onClick={() => selectRole('PROFESSIONAL')}
            className="w-full rounded-full bg-[#035C97] px-5 py-3.5 text-base font-bold text-white shadow-sm transition-colors hover:bg-[#024a7a] focus:outline-none focus:ring-2 focus:ring-[#035C97] focus:ring-offset-2"
          >
            Continuar como Profesional
          </button>
        </div>
      </div>
    </div>
  );
}
