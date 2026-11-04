import React, { useEffect, useRef, useState } from 'react';
import { useAuth } from '../../../hooks/useAuth';
import {
  useMyClientProfile,
  type UseMyClientProfileResult,
} from '../../../hooks/useMyClientProfile';
import {
  validateClientFullName,
  validateLocationZone,
  validatePhone,
  validateProfilePhotoFile,
} from '../../../utils/profileValidation';
import { getInitials } from '../ClientProfileHeader';
import { Alert } from '../../ui/Alert';
import { Button } from '../../ui/Button';
import { Input } from '../../ui/Input';
import type { UpdateClientProfileRequest } from '../../../types/clientProfile';
import { toMediaSrc } from '../../../utils/mediaUrl';
import {
  getClipboardFiles,
  isImageFile,
  isTextEntryTarget,
  normalizePastedFile,
} from '../../../utils/fileUpload';

export interface ClientProfileEditFormProps {
  /** Permite inyectar el hook useMyClientProfile para testing o composición */
  hook?: UseMyClientProfileResult;
  /** Permite inyectar el email de sesión para testing */
  userEmail?: string;
  /** Callback opcional invocado al guardar exitosamente */
  onSuccess?: () => void;
  /** Callback opcional para cancelar la edición o volver a /mi-perfil */
  onCancel?: () => void;
}

export function ClientProfileEditForm({
  hook: injectedHook,
  userEmail,
  onSuccess,
  onCancel,
}: ClientProfileEditFormProps) {
  const defaultHook = useMyClientProfile();
  const { user } = useAuth();

  const {
    profile,
    isFetching,
    isSubmitting,
    errorMessage,
    successMessage,
    updateProfile,
    uploadPhoto,
    clearMessages,
  } = injectedHook ?? defaultHook;

  const email = userEmail ?? user?.email ?? '';

  // Estados locales de los campos editables
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [locationZone, setLocationZone] = useState('');

  // Foto de perfil: archivo seleccionado, vista previa local y error de validación
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [isDraggingPhoto, setIsDraggingPhoto] = useState(false);
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  // Errores de validación sincrónica local
  const [fieldErrors, setFieldErrors] = useState<{
    fullName?: string;
    phone?: string;
    locationZone?: string;
  }>({});
  const [generalError, setGeneralError] = useState<string | null>(null);

  // Error al cargar imagen de avatar en el preview
  const [previewError, setPreviewError] = useState(false);

  // Sincroniza el formulario cuando el perfil llega o se actualiza
  useEffect(() => {
    if (profile) {
      setFullName(profile.fullName ?? '');
      setPhone(profile.phone ?? '');
      setLocationZone(profile.approximateZone ?? '');
      setPreviewError(false);
    }
  }, [profile]);

  // Libera la URL temporal de la vista previa cuando cambia o se desmonta
  useEffect(() => {
    return () => {
      if (photoPreviewUrl) {
        URL.revokeObjectURL(photoPreviewUrl);
      }
    };
  }, [photoPreviewUrl]);

  /**
   * Aplica una imagen elegida, pegada o arrastrada. Todas las vías pasan por
   * la misma validación de formato y tamaño antes de mostrar la vista previa.
   */
  const applyPhotoFile = (file: File | null) => {
    setPhotoError(null);

    if (!file) {
      setPhotoFile(null);
      setPhotoPreviewUrl(null);
      return;
    }

    const validation = validateProfilePhotoFile(file);
    if (!validation.valid) {
      setPhotoFile(null);
      setPhotoPreviewUrl(null);
      setPhotoError(validation.message ?? 'La imagen seleccionada no es válida.');
      return;
    }

    setPhotoFile(file);
    setPhotoPreviewUrl(URL.createObjectURL(file));
    setPreviewError(false);
  };

  const applyPhotoFileRef = useRef(applyPhotoFile);
  useEffect(() => {
    applyPhotoFileRef.current = applyPhotoFile;
  });

  useEffect(() => {
    const handlePaste = (event: ClipboardEvent) => {
      if (isSubmitting || event.defaultPrevented) {
        return;
      }

      if (isTextEntryTarget(event.target)) {
        return;
      }

      if (document.querySelector('[role="dialog"]')) {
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
  }, [isSubmitting]);

  // Selección del archivo de imagen: se valida en cliente antes de cualquier envío
  const handlePhotoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;

    if (file && !validateProfilePhotoFile(file).valid) {
      e.target.value = '';
    }

    applyPhotoFile(file);
  };

  const handlePhotoDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (!isSubmitting) {
      setIsDraggingPhoto(true);
    }
  };

  const handlePhotoDragLeave = () => {
    setIsDraggingPhoto(false);
  };

  const handlePhotoDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDraggingPhoto(false);

    if (isSubmitting) {
      return;
    }

    const [file] = Array.from(event.dataTransfer.files ?? []);
    if (file) {
      applyPhotoFile(file);
    }
  };

  // Envía la imagen al backend y actualiza el perfil con la URL devuelta
  const handleUploadPhoto = async () => {
    if (!photoFile || isSubmitting) {
      return;
    }

    const ok = await uploadPhoto(photoFile);
    if (ok) {
      setPhotoFile(null);
      setPhotoPreviewUrl(null);
      setPhotoError(null);
      if (photoInputRef.current) {
        photoInputRef.current.value = '';
      }
    }
  };

  // Solicita el borrado de la foto actual mediante el PATCH del perfil
  const handleRemovePhoto = async () => {
    if (isSubmitting) {
      return;
    }

    await updateProfile({ profile_photo_url: '' });
    setPhotoFile(null);
    setPhotoPreviewUrl(null);
    setPhotoError(null);
    if (photoInputRef.current) {
      photoInputRef.current.value = '';
    }
  };

  const handleFullNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFullName(e.target.value);
    if (fieldErrors.fullName) {
      setFieldErrors((prev) => ({ ...prev, fullName: undefined }));
    }
    setGeneralError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    clearMessages();
    setGeneralError(null);

    // Validaciones de cliente
    const nameValidation = validateClientFullName(fullName);
    if (!nameValidation.valid) {
      const msg = nameValidation.message ?? 'El nombre no puede quedar vacío.';
      setFieldErrors({ fullName: msg });
      setGeneralError(msg);
      return;
    }

    const phoneValidation = validatePhone(phone);
    if (!phoneValidation.valid) {
      const msg = phoneValidation.message;
      setFieldErrors({ phone: msg });
      setGeneralError(msg ?? null);
      return;
    }

    const zoneValidation = validateLocationZone(locationZone);
    if (!zoneValidation.valid) {
      const msg = zoneValidation.message;
      setFieldErrors({ locationZone: msg });
      setGeneralError(msg ?? null);
      return;
    }

    if (photoFile) {
      const photoValidation = validateProfilePhotoFile(photoFile);
      if (!photoValidation.valid) {
        const msg = photoValidation.message;
        setPhotoError(msg ?? null);
        setGeneralError(msg ?? null);
        return;
      }
    }

    setFieldErrors({});

    // La foto de perfil se gestiona de forma exclusiva mediante el endpoint de
    // carga de imagen, por lo que no se envía su URL en el PATCH del perfil.
    const payload: UpdateClientProfileRequest = {
      full_name: fullName.trim(),
      phone: phone.trim(),
      location_zone: locationZone.trim(),
    };

    const ok = await updateProfile(payload);
    if (ok && onSuccess) {
      onSuccess();
    }
  };

  if (isFetching && !profile) {
    return (
      <div
        role="status"
        aria-label="Cargando perfil..."
        className="mx-auto max-w-2xl rounded-xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8 animate-pulse space-y-6"
      >
        <div className="h-6 w-48 bg-gray-200 rounded" />
        <div className="flex items-center gap-4">
          <div className="h-20 w-20 rounded-full bg-gray-200" />
          <div className="space-y-2 flex-1">
            <div className="h-4 w-32 bg-gray-200 rounded" />
            <div className="h-3 w-48 bg-gray-200 rounded" />
          </div>
        </div>
        <div className="space-y-4 pt-4">
          <div className="h-10 bg-gray-200 rounded" />
          <div className="h-10 bg-gray-200 rounded" />
          <div className="h-10 bg-gray-200 rounded" />
        </div>
      </div>
    );
  }

  const currentPhotoUrl = toMediaSrc(profile?.avatarUrl);
  // La vista previa local del archivo seleccionado tiene prioridad sobre la foto ya guardada
  const previewSrc = photoPreviewUrl ?? currentPhotoUrl;
  const showPreviewImg = Boolean(previewSrc.trim() && !previewError);
  const initials = getInitials(fullName || 'Cliente');
  const activeError = generalError || errorMessage;

  return (
    <div className="mx-auto max-w-2xl rounded-xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
      <div className="border-b border-gray-100 pb-4">
        <h2 className="text-xl font-bold tracking-tight text-gray-900 sm:text-2xl">
          Editar perfil
        </h2>
        <p className="mt-1 text-xs text-gray-500">
          Los campos con <span className="text-red-600 font-semibold">*</span> son obligatorios.
        </p>
      </div>

      {/* Banner de error */}
      {activeError && (
        <div className="mt-4">
          <Alert variant="error" title="Error">
            {activeError}
          </Alert>
        </div>
      )}

      {/* Banner de éxito */}
      {successMessage && (
        <div className="mt-4">
          <Alert variant="success" title="Éxito">
            {successMessage}
          </Alert>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-6" noValidate>
        {/* Sección de Avatar con preview y carga de imagen */}
        <div
          data-testid="client-photo-dropzone"
          onDragOver={handlePhotoDragOver}
          onDragLeave={handlePhotoDragLeave}
          onDrop={handlePhotoDrop}
          className={`flex flex-col items-center gap-6 rounded-lg border-2 border-dashed p-4 transition-colors sm:flex-row ${
            isDraggingPhoto
              ? 'border-emerald-400 bg-emerald-50'
              : 'border-gray-100 bg-gray-50/60'
          }`}
        >
          <div className="relative flex-shrink-0">
            {showPreviewImg ? (
              <img
                src={previewSrc}
                alt={`Vista previa del avatar de ${fullName || 'cliente'}`}
                onError={() => setPreviewError(true)}
                className="h-20 w-20 rounded-full object-cover ring-4 ring-emerald-50 shadow-sm sm:h-24 sm:w-24"
              />
            ) : (
              <div
                data-testid="avatar-preview-fallback"
                className="flex h-20 w-20 items-center justify-center rounded-full bg-emerald-700 text-xl font-bold text-white shadow-sm ring-4 ring-emerald-50 sm:h-24 sm:w-24 sm:text-2xl"
                aria-label="Vista previa con iniciales"
              >
                {initials}
              </div>
            )}
          </div>
          <div className="flex-1 w-full space-y-3 text-center sm:text-left">
            <div className="space-y-1">
              <p className="text-sm font-semibold text-gray-900">Foto de perfil</p>
              <p className="text-xs text-gray-500">
                Subí una imagen desde tu dispositivo, arrastrala a esta zona o pegala con
                Ctrl+V. Formatos JPG, JPEG, PNG o WEBP. Tamaño máximo: 5 MB. Si no cargás ninguna
                imagen, se mostrarán tus iniciales.
              </p>
            </div>

            <div className="space-y-2">
              <label
                htmlFor="client-photo-file"
                className="block text-sm font-medium text-gray-700"
              >
                Imagen de perfil
              </label>
              <input
                id="client-photo-file"
                ref={photoInputRef}
                type="file"
                accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                onChange={handlePhotoFileChange}
                disabled={isSubmitting}
                aria-describedby="client-photo-file-note"
                className="block w-full text-sm text-gray-500 file:mr-4 file:rounded-md file:border-0 file:bg-emerald-50 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-emerald-700 hover:file:bg-emerald-100 disabled:opacity-50"
              />
              <p id="client-photo-file-note" className="text-xs text-gray-500">
                JPG, JPEG, PNG o WEBP de hasta 5 MB. También podés pegar con Ctrl+V o arrastrar la
                imagen.
              </p>
              {photoError && (
                <p role="alert" className="text-xs font-medium text-red-700">
                  {photoError}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 sm:justify-start">
              <Button
                type="button"
                onClick={handleUploadPhoto}
                isLoading={isSubmitting}
                disabled={isSubmitting || !photoFile}
                className="bg-emerald-700 hover:bg-emerald-800 focus:ring-emerald-500"
              >
                {isSubmitting ? 'Subiendo...' : 'Subir foto'}
              </Button>
              {currentPhotoUrl && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleRemovePhoto}
                  disabled={isSubmitting}
                >
                  Quitar foto
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* Nombre completo (obligatorio) */}
        <Input
          id="client-full-name"
          label="Nombre completo"
          required
          maxLength={255}
          value={fullName}
          onChange={handleFullNameChange}
          placeholder="Tu nombre y apellido"
          error={fieldErrors.fullName}
          autoComplete="name"
        />

        {/* Email en solo lectura */}
        <div className="flex flex-col gap-1">
          <label htmlFor="client-email" className="text-sm font-medium text-gray-700">
            Email
          </label>
          <input
            id="client-email"
            type="email"
            disabled
            readOnly
            value={email}
            aria-describedby="client-email-note"
            className="w-full rounded-md border border-gray-300 bg-gray-100 px-3 py-2 text-sm text-gray-500 shadow-sm cursor-not-allowed"
          />
          <p id="client-email-note" className="text-xs text-gray-500">
            Es el email con el que ingresás; no se puede cambiar desde acá.
          </p>
        </div>

        {/* Teléfono (opcional) */}
        <Input
          id="client-phone"
          label="Teléfono"
          type="tel"
          maxLength={30}
          value={phone}
          onChange={(e) => {
            setPhone(e.target.value);
            if (fieldErrors.phone) setFieldErrors((prev) => ({ ...prev, phone: undefined }));
          }}
          placeholder="Tu teléfono de contacto"
          error={fieldErrors.phone}
          autoComplete="tel"
        />

        {/* Ubicación / Zona aproximada (opcional) */}
        <Input
          id="client-location-zone"
          label="Ubicación"
          maxLength={150}
          value={locationZone}
          onChange={(e) => {
            setLocationZone(e.target.value);
            if (fieldErrors.locationZone) {
              setFieldErrors((prev) => ({ ...prev, locationZone: undefined }));
            }
          }}
          placeholder="Ej. Palermo, CABA"
          error={fieldErrors.locationZone}
        />

        {/* Botones de acción */}
        <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-3 pt-4 border-t border-gray-100">
          {onCancel && (
            <Button
              type="button"
              variant="outline"
              onClick={onCancel}
              disabled={isSubmitting}
            >
              Cancelar
            </Button>
          )}

          <Button
            type="submit"
            variant="primary"
            isLoading={isSubmitting}
            disabled={isSubmitting}
            className="bg-emerald-700 hover:bg-emerald-800 focus:ring-emerald-500"
          >
            {isSubmitting ? 'Guardando...' : 'Guardar cambios'}
          </Button>
        </div>
      </form>
    </div>
  );
}
