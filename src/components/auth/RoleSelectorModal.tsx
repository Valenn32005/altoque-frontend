import { useEffect, useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import type { UserRole } from '../../types/auth';

export function RoleSelectorModal() {
  const { pendingRoleSelection, selectRole } = useAuth();
  const [isSelectingRole, setIsSelectingRole] = useState<UserRole | null>(null);
  const [selectionError, setSelectionError] = useState<string | null>(null);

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

  const handleSelectRole = async (role: UserRole) => {
    if (isSelectingRole) {
      return;
    }
    setIsSelectingRole(role);
    setSelectionError(null);
    try {
      await selectRole(role);
    } catch {
      // El cambio de rol contra el backend falló: el modal permanece abierto
      // para que el usuario reintente o elija el otro perfil.
      setSelectionError(
        'No se pudo activar el perfil elegido. Verificá tu conexión e intentá de nuevo.',
      );
    } finally {
      setIsSelectingRole(null);
    }
  };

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
          className="font-heading text-2xl font-bold text-brand-ink mb-2"
        >
          Elegí con qué perfil ingresar
        </h2>

        <p className="text-sm text-brand-muted mb-6">
          Tu cuenta tiene acceso a ambos perfiles. Podés cambiarlo después desde el menú.
        </p>

        <div className="flex flex-col gap-3">
          {selectionError && (
            <p role="alert" className="text-sm font-medium text-brand-red">
              {selectionError}
            </p>
          )}
          <button
            type="button"
            onClick={() => void handleSelectRole('CLIENT')}
            disabled={isSelectingRole !== null}
            className="w-full rounded-full bg-brand-green px-5 py-3.5 text-base font-bold text-white shadow-sm transition-colors hover:bg-brand-green-dark focus:outline-none focus:ring-2 focus:ring-brand-green focus:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isSelectingRole === 'CLIENT' ? 'Activando...' : 'Continuar como Cliente'}
          </button>

          <button
            type="button"
            onClick={() => void handleSelectRole('PROFESSIONAL')}
            disabled={isSelectingRole !== null}
            className="w-full rounded-full bg-brand-blue px-5 py-3.5 text-base font-bold text-white shadow-sm transition-colors hover:bg-[#024a7a] focus:outline-none focus:ring-2 focus:ring-[#035C97] focus:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isSelectingRole === 'PROFESSIONAL' ? 'Activando...' : 'Continuar como Profesional'}
          </button>
        </div>
      </div>
    </div>
  );
}
