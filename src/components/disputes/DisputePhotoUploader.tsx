import { useState, useRef } from 'react';
import { Camera, Trash2, AlertCircle } from 'lucide-react';
import type { LocalDisputeEvidenceFile } from '../../types/dispute';

export interface DisputePhotoUploaderProps {
  files: LocalDisputeEvidenceFile[];
  onFilesChange: (files: LocalDisputeEvidenceFile[]) => void;
  error?: string | null;
  disabled?: boolean;
}

const MAX_PHOTOS = 10;
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/jpg'];

export function DisputePhotoUploader({
  files,
  onFilesChange,
  error,
  disabled = false,
}: DisputePhotoUploaderProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const validFiles = files.filter((f) => f.isValid);
  const isFull = validFiles.length >= MAX_PHOTOS;

  const validateAndAddFiles = (incomingFiles: FileList | File[]) => {
    const newItems: LocalDisputeEvidenceFile[] = [];
    let currentValidCount = validFiles.length;

    Array.from(incomingFiles).forEach((file) => {
      let isFileValid = true;
      let fileError: string | undefined = undefined;

      const extension = file.name.split('.').pop()?.toLowerCase();
      const isTypeAllowed =
        ALLOWED_TYPES.includes(file.type) ||
        extension === 'jpg' ||
        extension === 'jpeg' ||
        extension === 'png';

      if (!isTypeAllowed) {
        isFileValid = false;
        fileError = 'Formato no permitido. Usá .jpg, .png o .jpeg.';
      } else if (file.size > MAX_FILE_SIZE) {
        isFileValid = false;
        fileError = 'Supera el máximo de 5 MB.';
      } else if (currentValidCount >= MAX_PHOTOS) {
        isFileValid = false;
        fileError = 'Se alcanzó el máximo de 10 fotos.';
      }

      if (isFileValid) {
        currentValidCount++;
      }

      newItems.push({
        file,
        id: `${file.name}-${file.size}-${Date.now()}-${Math.random()}`,
        name: file.name,
        size: file.size,
        isValid: isFileValid,
        error: fileError,
      });
    });

    onFilesChange([...files, ...newItems]);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      validateAndAddFiles(e.target.files);
      e.target.value = '';
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (disabled || isFull) return;
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      validateAndAddFiles(e.dataTransfer.files);
    }
  };

  const handleRemove = (id: string) => {
    onFilesChange(files.filter((f) => f.id !== id));
  };

  return (
    <div className="rounded-card border border-brand-line bg-white p-6 shadow-sm">
      <h2 className="font-heading text-base font-bold text-brand-ink">
        2. Fotos del problema <span className="text-brand-ink">*</span>
      </h2>
      <p className="mt-1 text-xs text-brand-muted">
        De 1 a 10 fotos · .jpg, .png o .jpeg · Hasta 5 MB por archivo
      </p>

      {/* Lista de archivos adjuntos */}
      {files.length > 0 && (
        <div className="mt-4 space-y-2.5">
          {files.map((item) => {
            const sizeInMb = (item.size / (1024 * 1024)).toFixed(1);
            return (
              <div
                key={item.id}
                data-testid={`dispute-evidence-item-${item.isValid ? 'valid' : 'invalid'}`}
                className={`flex items-center justify-between rounded-card p-3.5 border text-xs ${
                  item.isValid
                    ? 'border-brand-line/60 bg-brand-ice/40 text-brand-ink'
                    : 'border-brand-red/30 bg-brand-red-tint text-brand-red'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {item.isValid ? (
                    <Camera className="h-4 w-4 text-brand-muted shrink-0" />
                  ) : (
                    <AlertCircle className="h-4 w-4 text-brand-red shrink-0" />
                  )}
                  <div className="truncate">
                    <p className="font-semibold truncate">{item.name}</p>
                    <p className="text-[11px] opacity-80">
                      {item.isValid
                        ? `${sizeInMb} MB · Adjunta`
                        : `${sizeInMb} MB · ${item.error}`}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleRemove(item.id)}
                  aria-label={`Eliminar foto ${item.name}`}
                  className="rounded p-1 text-brand-muted hover:text-brand-red hover:bg-white/80 transition-colors"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Mensaje de contador de fotos */}
      <div className="mt-4 flex items-center justify-between text-xs">
        {validFiles.length === 0 ? (
          <p className="text-brand-muted">Todavía no adjuntaste fotos</p>
        ) : (
          <p className="font-medium text-brand-green-dark">
            {validFiles.length} de {MAX_PHOTOS} fotos adjuntas
            {validFiles.length < MAX_PHOTOS && (
              <span className="text-brand-muted">
                {' '}
                · Podés agregar {MAX_PHOTOS - validFiles.length} más.
              </span>
            )}
          </p>
        )}
      </div>

      {/* Dropzone / Botón de agregar fotos */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (!isFull && !disabled) setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`mt-3 rounded-card border border-dashed p-6 text-center transition-colors ${
          isDragging
            ? 'border-brand-green bg-brand-green-tint/30'
            : 'border-brand-line/80 bg-brand-ice/20'
        } ${isFull || disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".jpg,.jpeg,.png,image/jpeg,image/png"
          disabled={disabled || isFull}
          onChange={handleFileSelect}
          className="hidden"
          id="dispute-file-input"
        />

        <p className="text-xs text-brand-muted mb-3">
          Arrastrá los archivos acá o elegilos desde tu computadora.
        </p>

        <button
          type="button"
          disabled={disabled || isFull}
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center justify-center rounded-card border border-brand-line bg-white px-5 py-2 text-xs font-bold text-brand-ink hover:bg-brand-ice transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {validFiles.length > 0 ? 'Agregar fotos' : 'Seleccionar fotos'}
        </button>
      </div>

      <p className="mt-2 text-[11px] text-brand-muted text-center">
        Al llegar a 10 fotos, se inhabilita la carga de nuevos archivos.
      </p>

      {error && (
        <p role="alert" className="mt-3 text-xs font-semibold text-brand-red">
          {error}
        </p>
      )}
    </div>
  );
}
