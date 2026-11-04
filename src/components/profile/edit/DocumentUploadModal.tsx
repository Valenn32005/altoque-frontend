import React, { useEffect, useRef, useState } from 'react';
import type { DragEvent } from 'react';
import { Button } from '../../ui/Button';
import { Alert } from '../../ui/Alert';
import { validateProfileDocument } from '../../../utils/profileValidation';
import {
  DOCUMENT_FILE_EXTENSIONS,
  getClipboardFiles,
  isTextEntryTarget,
  normalizePastedFile,
} from '../../../utils/fileUpload';

export interface DocumentUploadModalProps {
  isOpen: boolean;
  credential: { id: string; title: string } | null;
  isUploading?: boolean;
  onClose: () => void;
  onUpload: (credentialId: string, file: File) => Promise<boolean>;
}

export function DocumentUploadModal({
  isOpen,
  credential,
  isUploading = false,
  onClose,
  onUpload,
}: DocumentUploadModalProps) {
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const activeUploading = isUploading || isSubmitting;

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (isOpen) {
      previouslyFocusedRef.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
      document.getElementById('upload-document-input')?.focus();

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

  const resetState = () => {
    setSelectedFile(null);
    setValidationError(null);
    setSuccessMessage(null);
    setIsSubmitting(false);
    setIsDragging(false);
  };

  const handleClose = () => {
    resetState();
    onClose();
  };

  /**
   * Aplica un archivo elegido, pegado o arrastrado. Las tres vías comparten la
   * validación de formato (PDF, JPG, JPEG, PNG, WEBP) y tamaño.
   */
  const applySelectedFile = (file: File | null): boolean => {
    setValidationError(null);
    setSuccessMessage(null);

    if (!file) {
      setSelectedFile(null);
      return false;
    }

    const validation = validateProfileDocument(file);
    if (!validation.valid) {
      setValidationError(validation.message ?? 'Archivo no válido.');
      setSelectedFile(null);
      return false;
    }

    setSelectedFile(file);
    return true;
  };

  const applySelectedFileRef = useRef(applySelectedFile);
  useEffect(() => {
    applySelectedFileRef.current = applySelectedFile;
  });

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handlePaste = (event: ClipboardEvent) => {
      if (activeUploading || event.defaultPrevented || isTextEntryTarget(event.target)) {
        return;
      }

      // Si hay otro diálogo por encima, el pegado no debe tocar este formulario.
      if (document.querySelectorAll('[role="dialog"]').length > 1) {
        return;
      }

      const [file] = getClipboardFiles(event.clipboardData);
      if (!file) {
        return;
      }

      event.preventDefault();
      applySelectedFileRef.current(
        normalizePastedFile(file, 0, DOCUMENT_FILE_EXTENSIONS, 'archivo-pegado'),
      );
    };

    document.addEventListener('paste', handlePaste);

    return () => {
      document.removeEventListener('paste', handlePaste);
    };
  }, [activeUploading, isOpen]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;

    if (file && !applySelectedFile(file)) {
      e.target.value = '';
    }
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (!activeUploading) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);

    if (activeUploading) {
      return;
    }

    const [file] = Array.from(event.dataTransfer.files ?? []);
    if (file) {
      applySelectedFile(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isUploading || isSubmitting || !credential) return;

    if (!selectedFile) {
      setValidationError('Seleccioná un archivo no vacío.');
      return;
    }

    const validation = validateProfileDocument(selectedFile);
    if (!validation.valid) {
      setValidationError(validation.message ?? 'Archivo no válido.');
      return;
    }

    setIsSubmitting(true);
    setValidationError(null);

    try {
      const ok = await onUpload(credential.id, selectedFile);
      if (ok) {
        setSuccessMessage('Comprobante subido exitosamente.');
        setTimeout(() => {
          handleClose();
        }, 800);
      }
    } catch {
      setValidationError('Error al subir el comprobante. Intentá nuevamente.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen || !credential) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="upload-document-title"
        className="w-full max-w-lg rounded-card bg-white p-6 shadow-xl"
      >
        <div className="border-b border-gray-100 pb-3">
          <h2
            id="upload-document-title"
            className="font-heading text-xl font-bold text-brand-ink"
          >
            Subir comprobante respaldatorio
          </h2>
          <p className="mt-1 text-sm text-brand-muted">
            Credencial:{' '}
            <span className="font-semibold text-brand-ink">{credential.title}</span>
          </p>
        </div>

        {validationError && (
          <div className="mt-4">
            <Alert variant="error" title="Error">
              {validationError}
            </Alert>
          </div>
        )}

        {successMessage && (
          <div className="mt-4">
            <Alert variant="success" title="Éxito">
              {successMessage}
            </Alert>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4" noValidate>
          <div
            data-testid="document-upload-dropzone"
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`rounded-md border-2 border-dashed p-3 transition-colors ${
              isDragging
                ? 'border-blue-500 bg-blue-50'
                : 'border-gray-200 bg-gray-50/60'
            }`}
          >
            <label
              htmlFor="upload-document-input"
              className="block text-sm font-medium text-gray-700"
            >
              Archivo de comprobante
            </label>
            <p className="mt-0.5 text-xs text-gray-500">
              Formatos aceptados: PDF, JPG, JPEG, PNG, WEBP. Tamaño máximo: 5 MB.
            </p>
            <input
              id="upload-document-input"
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              disabled={activeUploading}
              className="mt-2 block w-full text-sm text-gray-500 file:mr-4 file:rounded-md file:border-0 file:bg-blue-50 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-blue-700 hover:file:bg-blue-100 disabled:opacity-50"
            />
            <p className="mt-2 text-xs text-gray-500">
              Arrastrá el archivo acá, pegalo con Ctrl+V o elegilo desde tu dispositivo.
            </p>
          </div>

          {selectedFile && !validationError && (
            <div className="rounded-md border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
              Archivo seleccionado:{' '}
              <span className="font-semibold">{selectedFile.name}</span> (
              {(selectedFile.size / 1024).toFixed(1)} KB)
            </div>
          )}

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end pt-3 border-t border-gray-100">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={activeUploading}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              variant="primary"
              isLoading={activeUploading}
              disabled={activeUploading || !selectedFile}
              className="bg-blue-600 hover:bg-blue-700 focus:ring-blue-500"
            >
              {activeUploading ? 'Subiendo comprobante...' : 'Subir comprobante'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
