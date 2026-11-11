import { useCallback, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { activeWorkPath } from '../../utils/quotationWorkState';
import { Button } from '../ui/Button';

export interface ActiveWorkDialogProps {
  readonly isOpen: boolean;
  /** Solicitud de servicio que representa el trabajo activo. */
  readonly serviceRequestId: number;
  /** Título del trabajo, si está disponible, para personalizar el mensaje. */
  readonly workTitle?: string | null;
  readonly onClose: () => void;
  /**
   * Ruta a la que lleva "Ver estado del trabajo". Por defecto reutiliza la
   * misma ruta del botón "Ver trabajo" del Dashboard (`/solicitudes/:id`).
   */
  readonly workPath?: string;
}

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

/**
 * Modal informativo para cotizaciones cuyo trabajo ya está activo. Evita que
 * "Ver cotización" termine en una pantalla de error y ofrece continuar hacia
 * la vista del trabajo activo.
 */
export function ActiveWorkDialog({
  isOpen,
  serviceRequestId,
  workTitle,
  onClose,
  workPath,
}: ActiveWorkDialogProps) {
  const navigate = useNavigate();
  const dialogRef = useRef<HTMLDivElement>(null);
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);

  const handleViewWork = useCallback(() => {
    onClose();
    navigate(workPath ?? activeWorkPath(serviceRequestId));
  }, [navigate, onClose, serviceRequestId, workPath]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    previouslyFocusedRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    dialogRef.current
      ?.querySelector<HTMLElement>('[data-autofocus]')
      ?.focus();

    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key !== 'Tab') {
        return;
      }

      const focusableElements = Array.from(
        dialogRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR) ??
          [],
      ).filter((element) => !element.hasAttribute('hidden'));

      if (focusableElements.length === 0) {
        event.preventDefault();
        return;
      }

      const first = focusableElements[0];
      const last = focusableElements[focusableElements.length - 1];
      const activeElement = document.activeElement;

      if (event.shiftKey && activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      const previousElement = previouslyFocusedRef.current;
      if (previousElement?.isConnected) {
        previousElement.focus();
      }
    };
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  const titleId = 'active-work-dialog-title';
  const descriptionId = 'active-work-dialog-description';

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-brand-night/50 p-4 backdrop-blur-sm"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        className="w-full max-w-lg rounded-card border border-brand-line bg-white p-6 shadow-2xl"
      >
        <div className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className="mt-0.5 inline-flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-brand-green-tint text-brand-green"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-5 w-5"
            >
              <path d="M20 6 9 17l-5-5" />
            </svg>
          </span>
          <div>
            <h2
              id={titleId}
              className="font-heading text-lg font-bold text-brand-ink"
            >
              Este servicio ya está activo
            </h2>
            <p
              id={descriptionId}
              className="mt-2 text-sm leading-relaxed text-brand-muted"
            >
              La cotización{workTitle ? ` de "${workTitle}"` : ''} fue aceptada y
              el trabajo ya se encuentra en curso. Podés consultar su estado
              desde la vista del trabajo activo.
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="min-h-[44px]"
          >
            Cancelar
          </Button>
          <Button
            type="button"
            variant="brand-blue"
            data-autofocus
            onClick={handleViewWork}
            className="min-h-[44px]"
          >
            Ver estado del trabajo
          </Button>
        </div>
      </div>
    </div>
  );
}
