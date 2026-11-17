import React, { useRef, useState } from 'react';
import { X, AlertCircle, ImageIcon } from 'lucide-react';
import type { LocalDisputeEvidenceFile } from '../../types/dispute';

interface DisputeEvidencePhotoUploaderProps {
  files: LocalDisputeEvidenceFile[];
  onFilesChange: (files: LocalDisputeEvidenceFile[]) => void;
  maxFiles?: number;
  maxSizeMB?: number;
  disabled?: boolean;
}

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/jpg'];
const DEFAULT_MAX_FILES = 10;
const DEFAULT_MAX_SIZE_MB = 5;

export const DisputeEvidencePhotoUploader: React.FC<DisputeEvidencePhotoUploaderProps> = ({
  files,
  onFilesChange,
  maxFiles = DEFAULT_MAX_FILES,
  maxSizeMB = DEFAULT_MAX_SIZE_MB,
  disabled = false,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const formatFileSize = (bytes: number): string => {
    const mb = bytes / (1024 * 1024);
    return `${mb.toFixed(1).replace('.', ',')} MB`;
  };

  const handleFileSelection = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (!event.target.files) return;

    const selectedFileList = Array.from(event.target.files);
    const newFiles: LocalDisputeEvidenceFile[] = [];

    const availableSlots = maxFiles - files.filter((f) => f.isValid).length;
    const filesToProcess = selectedFileList.slice(0, Math.max(availableSlots, 0));
    const discarded = selectedFileList.length - filesToProcess.length;
    setNotice(
      discarded > 0
        ? `Se agregaron solo ${filesToProcess.length} de ${selectedFileList.length} fotos: el máximo es ${maxFiles}.`
        : null,
    );

    filesToProcess.forEach((file, index) => {
      const isFormatValid = ALLOWED_TYPES.includes(file.type);
      const isEmpty = file.size === 0;
      const isSizeValid = !isEmpty && file.size <= maxSizeMB * 1024 * 1024;
      const isDuplicate = [...files, ...newFiles].some(
        (f) => f.isValid && f.name === file.name && f.size === file.size,
      );

      let error: string | undefined;
      if (!isFormatValid) {
        error = 'Formato no permitido. Usá .jpg, .png o .jpeg';
      } else if (isEmpty) {
        error = 'El archivo está vacío';
      } else if (isDuplicate) {
        error = 'Esta foto ya está adjunta';
      } else if (!isSizeValid) {
        error = `El archivo supera los ${maxSizeMB} MB`;
      }

      const currentValidCount = files.filter((f) => f.isValid).length + newFiles.filter((f) => f.isValid).length;
      const label = currentValidCount === 0 && isFormatValid && isSizeValid && !isDuplicate ? 'Foto previa' : 'Foto posterior';

      newFiles.push({
        file,
        id: `${file.name}-${Date.now()}-${index}`,
        name: file.name,
        size: file.size,
        isValid: isFormatValid && isSizeValid && !isDuplicate,
        error,
        label,
      });
    });

    onFilesChange([...files, ...newFiles]);

    // Reset input value to allow selecting the same file again if deleted
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleRemoveFile = (id: string) => {
    if (disabled) return;
    onFilesChange(files.filter((f) => f.id !== id));
  };

  const validFiles = files.filter((f) => f.isValid);
  const remainingSlots = maxFiles - validFiles.length;
  const isLimitReached = remainingSlots <= 0;

  return (
    <div className="space-y-4 text-left">
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept=".jpg,.jpeg,.png"
        onChange={handleFileSelection}
        className="hidden"
        disabled={disabled || isLimitReached}
      />

      {/* Empty State */}
      {files.length === 0 && (
        <div className="rounded-card border border-brand-line bg-white p-6 text-center space-y-3">
          <div className="text-sm font-semibold text-brand-ink">
            Todavía no adjuntaste evidencias
          </div>
          <p className="text-xs text-brand-muted">
            Mostrá el trabajo antes y después de la intervención.
          </p>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={disabled}
            className="w-full py-2.5 px-4 border border-brand-blue text-brand-blue rounded-card text-xs font-semibold hover:bg-brand-blue-tint transition active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Seleccionar fotos
          </button>
        </div>
      )}

      {/* List of Files */}
      {files.length > 0 && (
        <div className="space-y-2">
          {files.map((file) => (
            <div
              key={file.id}
              className={`flex items-center justify-between p-3 rounded-card border text-xs transition ${
                file.isValid
                  ? 'bg-brand-ice border-brand-line'
                  : 'bg-brand-red-tint border-brand-red/30 text-brand-red'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {file.isValid ? (
                  <ImageIcon className="w-4 h-4 text-brand-muted shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
                )}
                <div className="min-w-0">
                  <div className="font-semibold text-brand-ink truncate">
                    {file.name}
                  </div>
                  <div className="text-[11px] text-brand-muted">
                    {file.isValid ? (
                      <span>
                        {formatFileSize(file.size)} • {file.label || 'Adjunta'}
                      </span>
                    ) : (
                      <span className="text-brand-red font-medium">
                        {formatFileSize(file.size)} • {file.error}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {!disabled && (
                <button
                  type="button"
                  onClick={() => handleRemoveFile(file.id)}
                  className="p-1 rounded-lg text-brand-muted hover:text-brand-muted hover:bg-brand-ice/50 transition ml-2 shrink-0"
                  title="Eliminar archivo"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}

          {/* Counter and Add button */}
          <div className="pt-2">
            <div className="text-xs text-brand-blue font-medium mb-3">
              {validFiles.length} de {maxFiles} fotos adjuntas
              {!isLimitReached && (
                <span> • Podés agregar {remainingSlots} más.</span>
              )}
            </div>

            {!isLimitReached && (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={disabled}
                className="w-full py-2.5 px-4 border border-brand-blue text-brand-blue rounded-card text-xs font-semibold hover:bg-brand-blue-tint transition active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Seleccionar fotos
              </button>
            )}
          </div>
        </div>
      )}

      {notice && (
        <div role="status" className="text-xs font-medium text-brand-warning-ink">
          {notice}
        </div>
      )}

      <div className="text-[11px] text-brand-muted">
        Máximo {maxFiles} archivos. Al alcanzar el límite no se pueden agregar más.
      </div>
    </div>
  );
};
