import { useEffect, useRef, useState } from 'react';
import {
  Download,
  Image as ImageIcon,
  Maximize2,
  RefreshCw,
  X,
  AlertTriangle,
} from 'lucide-react';
import type { AdminEvidence } from '../../types/admin';
import {
  useAdminEvidence,
  type AdminEvidenceItemState,
} from '../../hooks/useAdminEvidence';
import { Button } from '../ui/Button';

export interface AdminEvidenceGalleryProps {
  reportId: number;
  evidences: AdminEvidence[];
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function AdminEvidenceGallery({
  reportId,
  evidences,
}: AdminEvidenceGalleryProps) {
  const { items, retryEvidence } = useAdminEvidence(reportId, evidences);
  const [selectedItem, setSelectedItem] = useState<AdminEvidenceItemState | null>(null);

  const triggerButtonRef = useRef<HTMLButtonElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  // Manejo de foco y Escape en el modal ampliado
  useEffect(() => {
    if (!selectedItem) {
      return;
    }

    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeModal();
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [selectedItem]);

  const openModal = (
    item: AdminEvidenceItemState,
    buttonEl: HTMLButtonElement,
  ) => {
    triggerButtonRef.current = buttonEl;
    setSelectedItem(item);
  };

  const closeModal = () => {
    setSelectedItem(null);
    if (triggerButtonRef.current?.isConnected) {
      triggerButtonRef.current.focus();
    }
  };

  if (evidences.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-6 text-center shadow-sm">
        <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-400">
          <ImageIcon className="h-5 w-5" aria-hidden="true" />
        </div>
        <p className="mt-2 text-sm text-slate-500">
          El reporte no incluye evidencias.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="font-heading text-sm font-bold text-slate-900">
          Evidencias adjuntas ({evidences.length})
        </h3>
        <span className="text-xs text-slate-500">
          Hacé clic en una imagen para ampliarla
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => {
          const { evidence, status, blobUrl, errorMessage } = item;

          if (status === 'loading') {
            return (
              <div
                key={evidence.id}
                role="status"
                aria-busy="true"
                aria-label={`Cargando evidencia ${evidence.originalFilename}`}
                className="flex flex-col rounded-xl border border-slate-200 bg-white p-3 shadow-sm animate-pulse"
              >
                <div className="h-36 w-full rounded-lg bg-slate-200" />
                <div className="mt-2.5 h-3.5 w-3/4 rounded bg-slate-200" />
                <div className="mt-1 h-3 w-1/4 rounded bg-slate-200" />
              </div>
            );
          }

          if (status === 'error') {
            return (
              <div
                key={evidence.id}
                role="alert"
                className="flex flex-col justify-between rounded-xl border border-red-200 bg-red-50/60 p-4 shadow-sm text-center min-h-[160px]"
              >
                <div className="flex flex-col items-center gap-1.5">
                  <AlertTriangle className="h-6 w-6 text-red-500" aria-hidden="true" />
                  <span className="text-xs font-semibold text-red-900">
                    {errorMessage || 'No se pudo cargar la imagen'}
                  </span>
                  <span className="text-[11px] text-slate-500 truncate max-w-[200px]">
                    {evidence.originalFilename}
                  </span>
                </div>
                <div className="mt-3">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => void retryEvidence(evidence.id)}
                    className="border-red-300 text-red-800 hover:bg-red-100 text-xs w-full"
                  >
                    <RefreshCw className="mr-1.5 h-3 w-3" aria-hidden="true" />
                    Reintentar
                  </Button>
                </div>
              </div>
            );
          }

          return (
            <div
              key={evidence.id}
              className="group flex flex-col rounded-xl border border-slate-200 bg-white p-3 shadow-sm transition-all hover:border-slate-300 hover:shadow-md"
            >
              <button
                type="button"
                onClick={(e) => openModal(item, e.currentTarget)}
                aria-label={`Ampliar imagen ${evidence.originalFilename}`}
                className="relative h-40 w-full overflow-hidden rounded-lg bg-slate-100 focus:outline-none focus:ring-2 focus:ring-slate-500"
              >
                {blobUrl && (
                  <img
                    src={blobUrl}
                    alt={evidence.originalFilename}
                    className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                  />
                )}
                <div className="absolute inset-0 flex items-center justify-center bg-black/30 opacity-0 transition-opacity group-hover:opacity-100">
                  <span className="inline-flex items-center gap-1 rounded-md bg-white/90 px-2.5 py-1 text-xs font-semibold text-slate-900 shadow">
                    <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Ampliar
                  </span>
                </div>
              </button>

              <div className="mt-2.5 flex items-baseline justify-between gap-2 px-0.5">
                <span
                  title={evidence.originalFilename}
                  className="text-xs font-medium text-slate-800 truncate"
                >
                  {evidence.originalFilename}
                </span>
                <span className="flex-shrink-0 text-[11px] text-slate-500">
                  {formatFileSize(evidence.fileSize)}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal accesible de Visor Ampliado (Lightbox) */}
      {selectedItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="evidence-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <div className="flex max-h-[92vh] w-full max-w-4xl flex-col rounded-2xl bg-white shadow-2xl overflow-hidden border border-slate-700">
            {/* Cabecera del visor */}
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-900 px-6 py-4 text-white">
              <div className="min-w-0 pr-4">
                <h4
                  id="evidence-modal-title"
                  className="font-heading text-sm sm:text-base font-bold truncate"
                >
                  {selectedItem.evidence.originalFilename}
                </h4>
                <p className="text-xs text-slate-400 mt-0.5">
                  Tamaño: {formatFileSize(selectedItem.evidence.fileSize)} · Tipo:{' '}
                  {selectedItem.evidence.mimeType}
                </p>
              </div>

              <div className="flex items-center gap-2">
                {selectedItem.blobUrl && (
                  <a
                    href={selectedItem.blobUrl}
                    download={selectedItem.evidence.originalFilename}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700 transition-colors focus:outline-none focus:ring-2 focus:ring-slate-400"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Descargar</span>
                  </a>
                )}
                <button
                  ref={closeButtonRef}
                  type="button"
                  onClick={closeModal}
                  aria-label="Cerrar visor ampliado"
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition-colors focus:outline-none focus:ring-2 focus:ring-slate-400"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Contenedor de la imagen */}
            <div className="flex flex-1 items-center justify-center bg-slate-950 p-4 sm:p-8 overflow-auto max-h-[75vh]">
              {selectedItem.blobUrl && (
                <img
                  src={selectedItem.blobUrl}
                  alt={selectedItem.evidence.originalFilename}
                  className="max-h-[70vh] w-auto max-w-full rounded object-contain shadow-lg"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
