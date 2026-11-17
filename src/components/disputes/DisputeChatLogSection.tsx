import React, { useRef, useState } from 'react';
import { FileText, Upload, X } from 'lucide-react';

interface DisputeChatLogSectionProps {
  value: string;
  onChange: (value: string) => void;
  maxChars?: number;
  /** Archivo .txt adjunto: se envía completo, sin límite de caracteres. */
  file?: File | null;
  onFileChange?: (file: File | null) => void;
  disabled?: boolean;
}

const DEFAULT_MAX_CHARS = 1000;
const MAX_FILE_BYTES = 2 * 1024 * 1024;

export const DisputeChatLogSection: React.FC<DisputeChatLogSectionProps> = ({
  value,
  onChange,
  maxChars = DEFAULT_MAX_CHARS,
  file = null,
  onFileChange,
  disabled = false,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const isOverLimit = value.length > maxChars;

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selected = event.target.files?.[0];
    if (!selected) return;
    if (!selected.name.toLowerCase().endsWith('.txt')) {
      setFileError('El archivo debe tener formato .txt');
    } else if (selected.size === 0) {
      setFileError('El archivo está vacío');
    } else if (selected.size > MAX_FILE_BYTES) {
      setFileError('El archivo no puede superar los 2 MB');
    } else {
      setFileError(null);
      onFileChange?.(selected);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-3 text-left">
      <input
        ref={fileInputRef}
        type="file"
        accept=".txt"
        onChange={handleFileUpload}
        className="hidden"
        disabled={disabled}
      />

      <p className="text-xs text-brand-muted">
        Pegá hasta {maxChars} caracteres o adjuntá el archivo .txt exportado del chat (sin límite de caracteres).
      </p>

      {file && (
        <div
          data-testid="chat-file-attached"
          className="flex items-center gap-2 rounded-card border border-brand-line bg-brand-ice px-3 py-2 text-xs text-brand-ink"
        >
          <FileText className="h-4 w-4 shrink-0 text-brand-blue" aria-hidden="true" />
          <span className="min-w-0 flex-1 truncate font-medium">{file.name}</span>
          <button
            type="button"
            onClick={() => {
              setFileError(null);
              onFileChange?.(null);
            }}
            aria-label="Quitar archivo de chat"
            disabled={disabled}
            className="rounded-full p-1 text-brand-muted hover:bg-brand-line focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      <div className={file ? 'hidden' : 'relative'}>
        <textarea
          rows={4}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
          placeholder="Pegá los mensajes relevantes..."
          className={`w-full p-3.5 text-xs rounded-card border bg-brand-ice text-brand-ink placeholder-brand-muted focus:outline-none focus:ring-2 transition ${
            isOverLimit
              ? 'border-brand-red/30 focus:ring-red-200 bg-brand-red-tint'
              : 'border-brand-line focus:ring-blue-100 focus:border-blue-400'
          } disabled:opacity-50 disabled:cursor-not-allowed`}
        />
        <div
          className={`text-[11px] font-medium text-right mt-1 ${
            isOverLimit ? 'text-brand-red' : 'text-brand-muted'
          }`}
        >
          {value.length} / {maxChars} caracteres
        </div>
      </div>

      {isOverLimit && (
        <div className="p-3 bg-brand-red-tint border border-brand-red/30 rounded-card text-xs text-brand-red font-medium">
          El registro ingresado supera el límite permitido. Reducí el registro a un máximo de {maxChars} caracteres.
        </div>
      )}

      {fileError && (
        <div role="alert" className="text-xs font-semibold text-brand-red">
          {fileError}
        </div>
      )}

      <button
        type="button"
        onClick={() => fileInputRef.current?.click()}
        disabled={disabled}
        className="w-full py-2.5 px-4 border border-brand-blue text-brand-blue rounded-card text-xs font-semibold hover:bg-brand-blue-tint transition active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
      >
        <Upload className="w-4 h-4" />
        {file ? 'Cambiar archivo (.txt)' : 'Adjuntar archivo exportado (.txt)'}
      </button>
    </div>
  );
};
