import React, { useEffect, useRef } from 'react';
import { Button } from '../ui/Button';
import { Alert } from '../ui/Alert';

export interface DocumentViewerModalProps {
  isOpen: boolean;
  title: string;
  blobUrl: string | null;
  isLoading: boolean;
  errorMessage: string | null;
  onClose: () => void;
  contentType?: string | null;
  isPdf?: boolean;
}

export function DocumentViewerModal({
  isOpen,
  title,
  blobUrl,
  isLoading,
  errorMessage,
  onClose,
  contentType,
  isPdf,
}: DocumentViewerModalProps) {
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (isOpen) {
      previouslyFocusedRef.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
      document.getElementById('document-viewer-close-btn')?.focus();

      const handleKeyDown = (event: KeyboardEvent) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          onCloseRef.current();
        }
      };

      document.addEventListener('keydown', handleKeyDown);

      return () => {
        document.removeEventListener('keydown', handleKeyDown);
        const prev = previouslyFocusedRef.current;
        if (prev?.isConnected) {
          prev.focus();
        }
      };
    }
  }, [isOpen]);

  if (!isOpen) {
    return null;
  }

  const isPdfDocument =
    isPdf ??
    (contentType
      ? contentType.toLowerCase().includes('pdf')
      : Boolean(
          blobUrl?.toLowerCase().includes('pdf') ||
            title.toLowerCase().endsWith('.pdf') ||
            blobUrl?.startsWith('blob:pdf') ||
            blobUrl?.includes('application/pdf'),
        ));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="document-viewer-title"
        className="w-full max-w-3xl rounded-card bg-white p-6 shadow-2xl max-h-[90vh] flex flex-col"
      >
        <div className="flex items-start justify-between border-b border-brand-line pb-3">
          <div>
            <h2
              id="document-viewer-title"
              className="font-heading text-xl font-bold text-brand-ink"
            >
              Comprobante respaldatorio
            </h2>
            <p className="mt-0.5 text-xs text-brand-muted">{title}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar visor"
            className="rounded-md p-1.5 text-brand-muted hover:text-brand-muted focus:outline-none focus:ring-2 focus:ring-brand-blue"
          >
            <span className="text-xl leading-none" aria-hidden="true">
              &times;
            </span>
          </button>
        </div>

        <div className="my-4 flex-1 overflow-y-auto">
          {isLoading && (
            <div
              role="status"
              aria-label="Cargando documento..."
              className="flex flex-col items-center justify-center py-12 gap-3"
            >
              <div
                className="h-8 w-8 animate-spin rounded-full border-4 border-brand-blue border-t-transparent"
                aria-hidden="true"
              />
              <p className="text-sm text-brand-muted">Cargando documento respaldatorio...</p>
            </div>
          )}

          {!isLoading && errorMessage && (
            <div className="py-6">
              <Alert variant="error" title="No disponible">
                {errorMessage}
              </Alert>
            </div>
          )}

          {!isLoading && !errorMessage && blobUrl && (
            <>
              {isPdfDocument ? (
                <div className="flex flex-col gap-4">
                  <iframe
                    src={blobUrl}
                    title="Documento respaldatorio"
                    className="h-[55vh] w-full rounded border border-brand-line shadow-inner"
                  />
                  <div className="flex justify-end">
                    <a
                      href={blobUrl}
                      download={`${title || 'comprobante'}.pdf`}
                      className="inline-flex items-center justify-center rounded-md bg-brand-blue px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-brand-blue-dark focus:outline-none focus:ring-2 focus:ring-brand-blue"
                    >
                      Descargar documento
                    </a>
                  </div>
                </div>
              ) : (
                <div className="flex justify-center items-center py-4">
                  <img
                    src={blobUrl}
                    alt="Comprobante de credencial"
                    className="max-h-[55vh] max-w-full rounded object-contain shadow-sm border border-brand-line"
                  />
                </div>
              )}
            </>
          )}
        </div>

        <div className="flex justify-end pt-3 border-t border-brand-line">
          <Button
            id="document-viewer-close-btn"
            type="button"
            variant="outline"
            onClick={onClose}
          >
            Cerrar
          </Button>
        </div>
      </div>
    </div>
  );
}
