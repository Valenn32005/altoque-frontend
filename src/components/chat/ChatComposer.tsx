/**
 * Composer del chat (US 16): envío de texto, adjunto múltiple de imágenes con
 * validación local (jpg/jpeg/png/webp, máximo 5 MB por archivo) y panel para
 * compartir ubicación como texto. Respeta el modo solo lectura.
 */
import { useEffect, useRef, useState } from 'react';
import {
  FileText,
  Image as ImageIcon,
  MapPin,
  Paperclip,
  Send,
  X,
} from 'lucide-react';
import { formatFileSize, validateChatImage } from '../../utils/chatValidation';
import { chatTheme } from '../../utils/chatTheme';

export interface ChatComposerProps {
  readonly isSending: boolean;
  readonly isUploading: boolean;
  readonly readOnly: boolean;
  readonly onSendText: (content: string) => Promise<boolean>;
  readonly onSendImage: (file: File) => Promise<boolean>;
  /** Rol activo: define los colores de acento (verde cliente, azul profesional). */
  readonly role?: string;
}

type AttachmentStatus = 'pending' | 'sending' | 'sent' | 'error';

interface AttachmentRow {
  readonly id: string;
  readonly name: string;
  readonly sizeLabel: string;
  readonly isImage: boolean;
  readonly status: AttachmentStatus;
  readonly message?: string;
}

let attachmentSequence = 0;

function nextAttachmentId(): string {
  attachmentSequence += 1;
  return `attachment-${attachmentSequence}`;
}

export function ChatComposer({
  isSending,
  isUploading,
  readOnly,
  onSendText,
  onSendImage,
  role,
}: ChatComposerProps) {
  const theme = chatTheme(role);
  const [draft, setDraft] = useState('');
  const [panel, setPanel] = useState<'attach' | 'location' | null>(null);
  const [rows, setRows] = useState<readonly AttachmentRow[]>([]);
  const [isSendingFiles, setIsSendingFiles] = useState(false);
  const [locationText, setLocationText] = useState('');
  const [locationError, setLocationError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const isBusy = isSending || isUploading || isSendingFiles;
  const isTextDisabled = readOnly || isBusy;

  useEffect(() => {
    if (panel === null) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setPanel(null);
      }
    };
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current !== null &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setPanel(null);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [panel]);

  const updateRow = (id: string, patch: Partial<AttachmentRow>) => {
    setRows((current) =>
      current.map((row) => (row.id === id ? { ...row, ...patch } : row)),
    );
  };

  const handleFiles = async (fileList: FileList | null) => {
    const files = fileList !== null ? Array.from(fileList) : [];
    if (files.length === 0 || readOnly) {
      return;
    }

    const entries = files.map((file) => {
      const validation = validateChatImage(file);
      const row: AttachmentRow = {
        id: nextAttachmentId(),
        name: file.name || 'imagen',
        sizeLabel: formatFileSize(file.size),
        isImage: validation.valid,
        status: validation.valid ? 'pending' : 'error',
        message: validation.valid ? undefined : validation.message,
      };
      return { file, row };
    });

    setRows(entries.map((entry) => entry.row));
    setIsSendingFiles(true);

    for (const entry of entries) {
      if (entry.row.status === 'error') {
        continue;
      }
      updateRow(entry.row.id, { status: 'sending' });
      const ok = await onSendImage(entry.file);
      updateRow(entry.row.id, {
        status: ok ? 'sent' : 'error',
        message: ok ? undefined : 'No se pudo enviar la imagen.',
      });
    }

    setIsSendingFiles(false);
    if (fileInputRef.current !== null) {
      fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const content = draft.trim();
    if (readOnly || isBusy || content.length === 0) {
      return;
    }
    const ok = await onSendText(content);
    if (ok) {
      setDraft('');
    }
  };

  const handleSendLocation = async () => {
    const content = locationText.trim();
    if (content.length === 0) {
      setLocationError('Escribí una ubicación o un enlace a un mapa.');
      return;
    }
    setLocationError(null);
    const ok = await onSendText(content);
    if (ok) {
      setLocationText('');
      setPanel(null);
    } else {
      setLocationError('No se pudo enviar la ubicación.');
    }
  };

  if (readOnly) {
    return (
      <div className="border-t border-brand-line bg-brand-ice px-4 py-4 text-sm font-medium text-brand-muted">
        <p data-testid="chat-read-only-notice">
          La contratación finalizó o fue cancelada: el chat es de solo lectura.
        </p>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="relative flex-shrink-0 border-t border-brand-line bg-white p-3"
    >
      {panel === 'attach' && (
        <div
          role="dialog"
          aria-label="Adjuntar foto"
          data-testid="chat-attachment-panel"
          className="absolute bottom-full left-3 z-20 mb-2 w-[min(23rem,calc(100vw-2rem))] rounded-card border border-brand-line bg-white p-4 shadow-xl"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-heading text-base font-bold text-brand-ink">
                Adjuntar foto
              </h3>
              <p className="mt-0.5 text-xs text-brand-muted">
                Formatos .jpg, .png, .jpeg o .webp, hasta 5 MB.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setPanel(null)}
              aria-label="Cerrar adjuntos"
              className="text-brand-muted transition hover:text-brand-ink"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isBusy}
            className={`mt-3 w-full rounded-card border border-dashed border-brand-line px-3 py-3 text-sm font-semibold ${theme.dashedButton} disabled:cursor-not-allowed disabled:opacity-50`}
          >
            Elegir fotos
          </button>

          {rows.length > 0 && (
            <ul aria-label="Archivos seleccionados" className="mt-3 space-y-2">
              {rows.map((row) => (
                <li
                  key={row.id}
                  data-testid="chat-attachment-file"
                  className={`flex items-center gap-2 rounded-card border px-3 py-2 ${
                    row.status === 'error'
                      ? 'border-brand-danger-line bg-brand-danger-tint'
                      : 'border-brand-line'
                  }`}
                >
                  {row.isImage ? (
                    <ImageIcon
                      className="h-4 w-4 shrink-0 text-brand-muted"
                      aria-hidden="true"
                    />
                  ) : (
                    <FileText
                      className="h-4 w-4 shrink-0 text-brand-muted"
                      aria-hidden="true"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-brand-ink">
                      {row.name} · {row.sizeLabel}
                    </p>
                    {row.status === 'sending' && (
                      <p className="text-xs text-brand-muted">Enviando...</p>
                    )}
                    {row.status === 'sent' && (
                      <p className={`text-xs font-medium ${theme.accentText}`}>
                        Enviada
                      </p>
                    )}
                    {row.status === 'error' && (
                      <p className="text-xs font-medium text-brand-danger-ink">
                        {row.message}
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {panel === 'location' && (
        <div
          role="dialog"
          aria-label="Compartir ubicación"
          data-testid="chat-location-panel"
          className="absolute bottom-full left-3 z-20 mb-2 w-[min(23rem,calc(100vw-2rem))] rounded-card border border-brand-line bg-white p-4 shadow-xl"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-heading text-base font-bold text-brand-ink">
                Compartir ubicación
              </h3>
              <p className="mt-0.5 text-xs text-brand-muted">
                Texto libre, dirección o link a un mapa.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setPanel(null)}
              aria-label="Cerrar ubicación"
              className="text-brand-muted transition hover:text-brand-ink"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <input
            type="text"
            value={locationText}
            onChange={(event) => setLocationText(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                void handleSendLocation();
              }
            }}
            maxLength={2000}
            placeholder="Ej: Timbre 3B o https://maps.app.goo.gl/..."
            aria-label="Ubicación a compartir"
            data-testid="chat-location-input"
            className={`mt-3 w-full rounded-card border border-brand-line px-3 py-2 text-sm focus:outline-none focus:ring-2 ${theme.fieldRing}`}
          />

          {locationError !== null && (
            <p role="alert" className="mt-2 text-xs font-medium text-brand-danger-ink">
              {locationError}
            </p>
          )}

          <div className="mt-3 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setPanel(null)}
              data-testid="chat-location-cancel"
              className="rounded-card border border-brand-line px-3 py-2 text-sm font-semibold text-brand-ink transition hover:bg-brand-ice"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={() => void handleSendLocation()}
              disabled={isBusy}
              data-testid="chat-location-send"
              className="rounded-card border border-brand-line px-3 py-2 text-sm font-semibold text-brand-ink transition hover:bg-brand-ice disabled:cursor-not-allowed disabled:opacity-50"
            >
              Enviar ubicación
            </button>
          </div>
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
        multiple
        data-testid="chat-image-input"
        onChange={(event) => void handleFiles(event.target.files)}
        className="hidden"
      />

      <form onSubmit={handleSubmit} aria-busy={isBusy} className="flex items-center gap-2">
        <button
          type="button"
          data-testid="chat-attach-image"
          onClick={() => setPanel((current) => (current === 'attach' ? null : 'attach'))}
          disabled={isBusy}
          aria-label="Adjuntar foto"
          aria-expanded={panel === 'attach'}
          className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-card border border-brand-line text-brand-muted transition ${theme.iconButton} disabled:cursor-not-allowed disabled:opacity-50`}
        >
          <Paperclip className="h-5 w-5" aria-hidden="true" />
        </button>

        <button
          type="button"
          data-testid="chat-location-toggle"
          onClick={() =>
            setPanel((current) => (current === 'location' ? null : 'location'))
          }
          disabled={isBusy}
          aria-label="Compartir ubicación"
          aria-expanded={panel === 'location'}
          className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-card border border-brand-line text-brand-muted transition ${theme.iconButton} disabled:cursor-not-allowed disabled:opacity-50`}
        >
          <MapPin className="h-5 w-5" aria-hidden="true" />
        </button>

        <input
          type="text"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder={isUploading ? 'Enviando imagen...' : 'Escribí un mensaje'}
          aria-label="Nuevo mensaje"
          maxLength={2000}
          disabled={isTextDisabled}
          className={`h-10 flex-1 rounded-full border border-brand-line px-4 text-sm focus:outline-none focus:ring-2 ${theme.fieldRing} disabled:cursor-not-allowed disabled:opacity-60`}
        />

        <button
          type="submit"
          data-testid="send-chat-message"
          disabled={isTextDisabled || draft.trim().length === 0}
          aria-label="Enviar mensaje"
          className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-card border border-brand-line text-brand-ink transition ${theme.iconButton} disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus-visible:ring-2 ${theme.focusRing}`}
        >
          <Send className="h-5 w-5" aria-hidden="true" />
        </button>
      </form>
    </div>
  );
}
