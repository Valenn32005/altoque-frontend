import React, { useEffect, useState } from 'react';
import { useAuth } from '../../../hooks/useAuth';
import {
  useMyClientProfile,
  type UseMyClientProfileResult,
} from '../../../hooks/useMyClientProfile';
import {
  validateClientFullName,
  validateClientPhotoUrl,
  validateLocationZone,
  validatePhone,
} from '../../../utils/profileValidation';
import { getInitials } from '../ClientProfileHeader';
import { Alert } from '../../ui/Alert';
import { Button } from '../../ui/Button';
import { Input } from '../../ui/Input';
import type { UpdateClientProfileRequest } from '../../../types/clientProfile';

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
    clearMessages,
  } = injectedHook ?? defaultHook;

  const email = userEmail ?? user?.email ?? '';

  // Estados locales de los campos editables
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [locationZone, setLocationZone] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');

  // Errores de validación sincrónica local
  const [fieldErrors, setFieldErrors] = useState<{
    fullName?: string;
    phone?: string;
    locationZone?: string;
    photoUrl?: string;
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
      setPhotoUrl(profile.avatarUrl ?? '');
      setPreviewError(false);
    }
  }, [profile]);

  // Manejo de cambio en la URL de foto para reiniciar estado de error de preview
  const handlePhotoUrlChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPhotoUrl(e.target.value);
    setPreviewError(false);
    if (fieldErrors.photoUrl) {
      setFieldErrors((prev) => ({ ...prev, photoUrl: undefined }));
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

    const photoValidation = validateClientPhotoUrl(photoUrl);
    if (!photoValidation.valid) {
      const msg = photoValidation.message;
      setFieldErrors({ photoUrl: msg });
      setGeneralError(msg ?? null);
      return;
    }

    setFieldErrors({});

    // Si el usuario limpió un campo opcional, se envía cadena vacía "" para solicitar el borrado
    const payload: UpdateClientProfileRequest = {
      full_name: fullName.trim(),
      phone: phone.trim(),
      location_zone: locationZone.trim(),
      profile_photo_url: photoUrl.trim(),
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

  const showPreviewImg = Boolean(photoUrl.trim() && !previewError);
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
        {/* Sección de Avatar con preview */}
        <div className="flex flex-col sm:flex-row items-center gap-6 rounded-lg border border-gray-100 bg-gray-50/60 p-4">
          <div className="relative flex-shrink-0">
            {showPreviewImg ? (
              <img
                src={photoUrl.trim()}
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
          <div className="flex-1 space-y-1 text-center sm:text-left">
            <p className="text-sm font-semibold text-gray-900">Foto de perfil</p>
            <p className="text-xs text-gray-500">
              Podés ingresar una URL pública de imagen (JPG, PNG o WEBP). Si el campo queda vacío o la imagen no carga, se mostrarán tus iniciales.
            </p>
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

        {/* URL de foto de perfil (opcional) */}
        <Input
          id="client-photo-url"
          label="URL de foto de perfil"
          type="url"
          maxLength={512}
          value={photoUrl}
          onChange={handlePhotoUrlChange}
          placeholder="https://ejemplo.com/tu-foto.jpg"
          error={fieldErrors.photoUrl}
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
