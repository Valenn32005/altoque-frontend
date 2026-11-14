import { useEffect, useRef } from 'react';
import { ExternalLink, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useClientProfile } from '../../hooks/useClientProfile';
import { ClientProfileCard } from './ClientProfileCard';
import { ClientProfileLoadingSkeleton } from './ClientProfileLoadingSkeleton';
import { ClientProfileErrorState } from './ClientProfileErrorState';

export interface ClientProfileModalProps {
  readonly clientId: number | string | null;
  readonly isOpen: boolean;
  readonly onClose: () => void;
}

export function ClientProfileModal({
  clientId,
  isOpen,
  onClose,
}: ClientProfileModalProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  const effectiveClientId = clientId !== null && clientId !== undefined ? String(clientId).trim() : '';

  const { isLoading, data, errorType, errorMessage, statusCode, retry } =
    useClientProfile(effectiveClientId || undefined, {
      useOwnProfile: false,
      autoFetch: isOpen && Boolean(effectiveClientId),
    });

  // Manejo de tecla Escape y bloqueo de scroll
  useEffect(() => {
    if (!isOpen) {
      return;
    }

    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseRef.current();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  if (!isOpen) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="client-profile-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6"
    >
      {/* Backdrop */}
      <div
        data-testid="client-profile-modal-backdrop"
        onClick={onClose}
        className="fixed inset-0 bg-brand-night/60 backdrop-blur-sm transition-opacity"
        aria-hidden="true"
      />

      {/* Modal Dialog Content */}
      <div className="relative z-10 flex max-h-[92vh] w-full max-w-4xl flex-col rounded-card bg-white shadow-2xl overflow-hidden border border-brand-line">
        {/* Modal Header */}
        <header className="flex items-center justify-between border-b border-brand-line bg-brand-soft/50 px-6 py-4">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
              Información del solicitante
            </span>
            <h2
              id="client-profile-modal-title"
              className="font-heading text-lg font-bold text-brand-ink"
            >
              {data?.fullName ? `Perfil de ${data.fullName}` : 'Perfil del solicitante'}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {effectiveClientId && (
              <Link
                to={`/clientes/${effectiveClientId}`}
                target="_blank"
                rel="noopener noreferrer"
                title="Abrir perfil en pestaña nueva"
                aria-label="Abrir perfil en pestaña nueva"
                className="rounded-full p-2 text-brand-muted hover:bg-brand-soft hover:text-brand-ink transition"
              >
                <ExternalLink size={18} aria-hidden="true" />
              </Link>
            )}
            <button
              ref={closeButtonRef}
              type="button"
              aria-label="Cerrar perfil"
              onClick={onClose}
              className="rounded-full p-2 text-brand-muted hover:bg-brand-soft hover:text-brand-ink transition focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
            >
              <X size={20} aria-hidden="true" />
            </button>
          </div>
        </header>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {isLoading && <ClientProfileLoadingSkeleton />}

          {!isLoading && (errorType || !data) && (
            <ClientProfileErrorState
              errorType={errorType}
              errorMessage={errorMessage}
              statusCode={statusCode}
              isOwnProfile={false}
              onRetry={retry}
              onBack={onClose}
            />
          )}

          {!isLoading && data && (
            <ClientProfileCard
              profile={data}
              isOwnProfile={false}
              viewerRole="PROFESSIONAL"
            />
          )}
        </div>
      </div>
    </div>
  );
}
