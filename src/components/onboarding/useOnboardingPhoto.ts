import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent, DragEvent } from 'react';
import {
  getClipboardFiles,
  isImageFile,
  isTextEntryTarget,
  normalizePastedFile,
} from '../../utils/fileUpload';
import { validateProfilePhotoFile } from '../../utils/profileValidation';

export interface UseOnboardingPhotoOptions {
  /** Bloquea pegar y arrastrar mientras se envía el formulario. */
  busy: boolean;
  /** El atajo de pegado solo aplica mientras se muestra el paso de la foto. */
  isPhotoStep: boolean;
  /** Recibe el mensaje de error de validación, o `null` para limpiarlo. */
  onPhotoError: (message: string | null) => void;
}

/**
 * Estado y manejadores de la foto de perfil del asistente: elegir, pegar o
 * arrastrar una imagen, con la misma validación de formato y tamaño en las tres
 * vías, y vista previa local que se libera al cambiar o desmontar.
 */
export function useOnboardingPhoto({ busy, isPhotoStep, onPhotoError }: UseOnboardingPhotoOptions) {
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);
  const [isDraggingPhoto, setIsDraggingPhoto] = useState(false);
  const photoInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!photoFile) {
      setPhotoPreviewUrl(null);
      return;
    }
    const previewUrl = URL.createObjectURL(photoFile);
    setPhotoPreviewUrl(previewUrl);
    return () => URL.revokeObjectURL(previewUrl);
  }, [photoFile]);

  /**
   * Aplica una foto elegida, pegada o arrastrada. Las tres vías comparten la
   * validación de formato y tamaño antes de guardar el archivo.
   */
  const applyPhotoFile = (file: File | null) => {
    onPhotoError(null);

    if (!file) {
      setPhotoFile(null);
      return;
    }

    const result = validateProfilePhotoFile(file);
    if (!result.valid) {
      setPhotoFile(null);
      onPhotoError(result.message ?? 'La imagen seleccionada no es válida.');
      return;
    }

    setPhotoFile(file);
  };

  const applyPhotoFileRef = useRef(applyPhotoFile);
  useEffect(() => {
    applyPhotoFileRef.current = applyPhotoFile;
  });

  useEffect(() => {
    if (!isPhotoStep) {
      return;
    }

    const handlePaste = (event: ClipboardEvent) => {
      if (busy || event.defaultPrevented || isTextEntryTarget(event.target)) {
        return;
      }

      const [file] = getClipboardFiles(event.clipboardData, isImageFile);
      if (!file) {
        return;
      }

      event.preventDefault();
      applyPhotoFileRef.current(normalizePastedFile(file, 0));
    };

    document.addEventListener('paste', handlePaste);

    return () => {
      document.removeEventListener('paste', handlePaste);
    };
  }, [busy, isPhotoStep]);

  const handlePhotoChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;

    if (file && !validateProfilePhotoFile(file).valid) {
      event.target.value = '';
    }

    applyPhotoFile(file);
  };

  const handlePhotoDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (!busy) {
      setIsDraggingPhoto(true);
    }
  };

  const handlePhotoDragLeave = () => {
    setIsDraggingPhoto(false);
  };

  const handlePhotoDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDraggingPhoto(false);

    if (busy) {
      return;
    }

    const [file] = Array.from(event.dataTransfer.files ?? []);
    if (file) {
      applyPhotoFile(file);
    }
  };

  const removeSelectedPhoto = () => {
    setPhotoFile(null);
    onPhotoError(null);
    if (photoInputRef.current) {
      photoInputRef.current.value = '';
    }
  };

  return {
    photoFile,
    photoPreviewUrl,
    isDraggingPhoto,
    photoInputRef,
    handlePhotoChange,
    handlePhotoDragOver,
    handlePhotoDragLeave,
    handlePhotoDrop,
    removeSelectedPhoto,
  };
}
