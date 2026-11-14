import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, Trash2, X } from 'lucide-react';
import { authService, getAuthErrorMessage } from '../../../services/authService';
import { useAuth } from '../../../hooks/useAuth';
import { Button } from '../../ui/Button';

const CONFIRMATION_WORD = 'eliminar';

/**
 * Sección de baja de cuenta para la pantalla de edición de perfil.
 *
 * El botón abre una tarjeta modal con el fondo difuminado. La eliminación se
 * confirma escribiendo la palabra «eliminar», de modo que la acción crítica no
 * pueda ejecutarse con un clic accidental.
 */
export function DeleteAccountSection() {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [confirmation, setConfirmation] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);

  const isConfirmationValid =
    confirmation.trim().toLowerCase() === CONFIRMATION_WORD;

  const openDialog = () => {
    setConfirmation('');
    setErrorMessage(null);
    setIsDialogOpen(true);
  };

  const closeDialog = () => {
    if (isDeleting) {
      return;
    }
    setIsDialogOpen(false);
    setConfirmation('');
    setErrorMessage(null);
  };

  useEffect(() => {
    if (!isDialogOpen) {
      return;
    }

    previouslyFocusedRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    inputRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isDeleting) {
        event.preventDefault();
        setIsDialogOpen(false);
        setConfirmation('');
        setErrorMessage(null);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      const previous = previouslyFocusedRef.current;
      if (previous?.isConnected) {
        previous.focus();
      }
    };
  }, [isDialogOpen, isDeleting]);

  const handleDeleteAccount = async () => {
    if (!isConfirmationValid || isDeleting) {
      return;
    }

    setIsDeleting(true);
    setErrorMessage(null);

    try {
      await authService.deleteAccount();
      logout();
      navigate('/login', { replace: true });
    } catch (error) {
      setErrorMessage(getAuthErrorMessage(error));
      setIsDeleting(false);
    }
  };

  return (
    <section
      aria-labelledby="delete-account-section-title"
      className="w-full rounded-card border border-brand-red/30 bg-white p-6 shadow-sm sm:p-8"
    >
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-brand-red-tint text-brand-red"
        >
          <Trash2 className="h-5 w-5" />
        </span>
        <div>
          <h2
            id="delete-account-section-title"
            className="font-heading text-lg font-bold text-brand-ink"
          >
            Eliminar cuenta
          </h2>
          <p className="mt-1 text-sm text-brand-muted">
            Esta acción es permanente. Se eliminarán tu perfil, tus datos y todo el
            contenido asociado a tu cuenta.
          </p>
        </div>
      </div>

      <div className="mt-5 flex justify-end border-t border-brand-line pt-5">
        <Button type="button" variant="danger" onClick={openDialog}>
          <Trash2 className="mr-2 h-4 w-4" aria-hidden="true" />
          Eliminar cuenta
        </Button>
      </div>

      {isDialogOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-account-title"
            aria-describedby="delete-account-description"
            className="w-full max-w-md rounded-card bg-white p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <span
                  aria-hidden="true"
                  className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-brand-red-tint text-brand-red"
                >
                  <AlertTriangle className="h-5 w-5" />
                </span>
                <div>
                  <h2
                    id="delete-account-title"
                    className="font-heading text-xl font-bold text-brand-ink"
                  >
                    Eliminar cuenta definitivamente
                  </h2>
                  <p
                    id="delete-account-description"
                    className="mt-2 text-sm text-brand-muted"
                  >
                    ¿Seguro que querés eliminar tu cuenta? Esta acción no se puede
                    deshacer y perderás el acceso a todos tus datos.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeDialog}
                disabled={isDeleting}
                aria-label="Cerrar"
                className="rounded-lg p-1 text-brand-muted transition-colors hover:bg-brand-ice hover:text-brand-muted focus:outline-none focus:ring-2 focus:ring-brand-line disabled:cursor-not-allowed disabled:opacity-50"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-5">
              <label
                htmlFor="delete-account-confirmation"
                className="block text-sm font-medium text-brand-ink"
              >
                Escribe{' '}
                <span className="rounded bg-brand-red-tint px-1.5 py-0.5 font-mono font-bold text-brand-red">
                  eliminar
                </span>{' '}
                para confirmar
              </label>
              <input
                ref={inputRef}
                id="delete-account-confirmation"
                type="text"
                value={confirmation}
                onChange={(event) => {
                  setConfirmation(event.target.value);
                  if (errorMessage) {
                    setErrorMessage(null);
                  }
                }}
                disabled={isDeleting}
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                className="mt-2 w-full rounded-lg border border-brand-line px-3 py-2 text-sm text-brand-ink shadow-sm transition-colors placeholder:text-brand-muted focus:border-brand-red focus:outline-none focus:ring-2 focus:ring-brand-red/30 disabled:cursor-not-allowed disabled:bg-brand-ice"
                placeholder="eliminar"
              />
            </div>

            {errorMessage && (
              <p role="alert" className="mt-3 text-sm font-medium text-brand-red">
                {errorMessage}
              </p>
            )}

            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button
                id="delete-account-cancel"
                type="button"
                variant="outline"
                onClick={closeDialog}
                disabled={isDeleting}
              >
                Cancelar
              </Button>
              <Button
                type="button"
                variant="danger"
                onClick={handleDeleteAccount}
                isLoading={isDeleting}
                disabled={isDeleting || !isConfirmationValid}
              >
                {isDeleting ? 'Eliminando cuenta...' : 'Eliminar cuenta'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
