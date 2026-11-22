/**
 * Visor ampliado de una imagen del chat (US 16).
 * Cierra con botón, click en el fondo o tecla Escape y devuelve el foco.
 */
import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import type { ChatAttachment } from '../../types/chat';
import { toMediaSrc } from '../../utils/mediaUrl';
import { chatTheme } from '../../utils/chatTheme';

export interface ChatImageLightboxProps {
  readonly attachment: ChatAttachment;
  readonly onClose: () => void;
  /** Rol activo: define el anillo de foco (verde cliente, azul profesional). */
  readonly role?: string;
}

export function ChatImageLightbox({
  attachment,
  onClose,
  role,
}: ChatImageLightboxProps) {
  const theme = chatTheme(role);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    previouslyFocusedRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseRef.current();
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
  }, []);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Imagen del chat"
      data-testid="chat-image-dialog"
      className="fixed inset-0 z-50 flex items-center justify-center bg-brand-night/80 p-4"
      onClick={onClose}
    >
      <div
        className="relative max-h-full max-w-3xl"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          ref={closeButtonRef}
          type="button"
          onClick={onClose}
          aria-label="Cerrar imagen"
          className={`absolute -right-2 -top-2 flex h-9 w-9 items-center justify-center rounded-full bg-white text-brand-ink shadow-md transition hover:bg-brand-ice focus:outline-none focus-visible:ring-2 ${theme.focusRing}`}
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
        <img
          src={toMediaSrc(attachment.imageUrl)}
          alt={attachment.originalFilename ?? 'Imagen del chat'}
          className="max-h-[80vh] w-auto rounded-card object-contain"
        />
        {attachment.originalFilename !== null && (
          <p className="mt-2 truncate text-center text-xs text-white/80">
            {attachment.originalFilename}
          </p>
        )}
      </div>
    </div>
  );
}
