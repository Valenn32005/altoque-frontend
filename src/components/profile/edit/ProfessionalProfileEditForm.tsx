import React, { useEffect, useState } from 'react';
import { Link, useInRouterContext } from 'react-router-dom';
import { useAuth } from '../../../hooks/useAuth';
import {
  useMyProfessionalProfile,
  type UseMyProfessionalProfileResult,
} from '../../../hooks/useMyProfessionalProfile';
import {
  validatePhone,
  validateProfessionalFullName,
  validateProfessionalPhotoUrl,
} from '../../../utils/profileValidation';
import { SpecialtyDeleteDialog } from './SpecialtyDeleteDialog';
import { Alert } from '../../ui/Alert';
import { Button } from '../../ui/Button';
import { Input } from '../../ui/Input';
import type {
  Specialty,
  UpdateProfessionalProfileRequest,
} from '../../../types/professional';

export interface ProfessionalProfileEditFormProps {
  /** Permite inyectar el hook useMyProfessionalProfile para testing o composición */
  hook?: UseMyProfessionalProfileResult;
  /** Permite inyectar el email de sesión para testing */
  userEmail?: string;
  /** Callback opcional invocado al guardar exitosamente */
  onSuccess?: () => void;
  /** Callback opcional para cancelar la edición o volver a /mi-perfil */
  onCancel?: () => void;
}

function getInitials(fullName: string): string {
  return (
    fullName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join('') || 'P'
  );
}

function PortfolioLink({ count }: { count: number }) {
  const inRouter = useInRouterContext();
  const label = `Mi Portfolio (${count} de 5 fotos)`;
  const className =
    'inline-flex items-center justify-center rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors';

  if (inRouter) {
    return (
      <Link to="/mi-portfolio" className={className}>
        {label}
      </Link>
    );
  }
  return (
    <a href="/mi-portfolio" className={className}>
      {label}
    </a>
  );
}

export function ProfessionalProfileEditForm({
  hook: injectedHook,
  userEmail,
  onSuccess,
  onCancel,
}: ProfessionalProfileEditFormProps) {
  const defaultHook = useMyProfessionalProfile();
  const { user } = useAuth();

  const {
    profile,
    isFetching,
    isSubmitting,
    errorMessage,
    successMessage,
    updateProfile,
    removeSpecialty,
    clearMessages,
  } = injectedHook ?? defaultHook;

  const email = userEmail ?? user?.email ?? '';

  // Estados locales de los campos editables
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [active, setActive] = useState(true);

  // Modal para quitar especialidad
  const [specialtyToDelete, setSpecialtyToDelete] = useState<Specialty | null>(null);
  const [isDeletingSpecialty, setIsDeletingSpecialty] = useState(false);

  // Errores de validación sincrónica local
  const [fieldErrors, setFieldErrors] = useState<{
    fullName?: string;
    phone?: string;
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
      setPhotoUrl(profile.profileImageUrl ?? '');
      setActive(profile.active ?? true);
      setPreviewError(false);
    }
  }, [profile]);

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
    const nameValidation = validateProfessionalFullName(fullName);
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

    const photoValidation = validateProfessionalPhotoUrl(photoUrl);
    if (!photoValidation.valid) {
      const msg = photoValidation.message;
      setFieldErrors({ photoUrl: msg });
      setGeneralError(msg ?? null);
      return;
    }

    setFieldErrors({});

    // Si el usuario limpió un campo opcional, se envía cadena vacía "" para solicitar el borrado
    const payload: UpdateProfessionalProfileRequest = {
      full_name: fullName.trim(),
      phone: phone.trim(),
      profile_image_url: photoUrl.trim(),
      active,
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
  const initials = getInitials(fullName || 'Profesional');
  const activeError = generalError || errorMessage;
  const specialties = profile?.specialties ?? [];
  const canDeleteSpecialty = specialties.length > 1;
  const portfolioCount = profile?.portfolio?.length ?? 0;

  return (
    <div className="mx-auto max-w-2xl rounded-xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
      <div className="border-b border-gray-100 pb-4">
        <h2 className="text-xl font-bold tracking-tight text-gray-900 sm:text-2xl">
          Editar perfil profesional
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
                alt={`Vista previa del avatar de ${fullName || 'profesional'}`}
                onError={() => setPreviewError(true)}
                className="h-20 w-20 rounded-full object-cover ring-4 ring-blue-50 shadow-sm sm:h-24 sm:w-24"
              />
            ) : (
              <div
                data-testid="avatar-preview-fallback"
                className="flex h-20 w-20 items-center justify-center rounded-full bg-brand-blue font-heading text-xl font-bold text-white shadow-sm ring-4 ring-blue-50 sm:h-24 sm:w-24 sm:text-2xl"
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
          id="pro-full-name"
          label="Nombre completo"
          required
          maxLength={150}
          value={fullName}
          onChange={handleFullNameChange}
          placeholder="Tu nombre y apellido"
          error={fieldErrors.fullName}
          autoComplete="name"
        />

        {/* Email de sesión (solo lectura) */}
        <Input
          id="pro-email"
          label="Email"
          type="email"
          value={email}
          disabled
          readOnly
          helperText="Es el email con el que ingresás; no se puede cambiar desde acá."
        />

        {/* Teléfono (opcional) */}
        <Input
          id="pro-phone"
          label="Teléfono"
          type="tel"
          maxLength={30}
          value={phone}
          onChange={(e) => {
            setPhone(e.target.value);
            if (fieldErrors.phone) {
              setFieldErrors((prev) => ({ ...prev, phone: undefined }));
            }
          }}
          placeholder="Ej. +54 11 1234-5678"
          error={fieldErrors.phone}
          autoComplete="tel"
        />

        {/* URL de foto de perfil (opcional) */}
        <Input
          id="pro-photo-url"
          label="URL de foto de perfil"
          type="url"
          maxLength={500}
          value={photoUrl}
          onChange={handlePhotoUrlChange}
          placeholder="https://ejemplo.com/tu-foto.jpg"
          error={fieldErrors.photoUrl}
        />

        {/* Control interactivo de disponibilidad */}
        <div className="rounded-lg border border-gray-100 bg-gray-50/70 p-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="space-y-0.5">
              <label
                htmlFor="pro-availability-toggle"
                className="text-sm font-semibold text-gray-900 cursor-pointer"
              >
                Disponibilidad operativa
              </label>
              <p className="text-xs text-gray-500">
                {active
                  ? 'Disponible para recibir solicitudes de clientes.'
                  : 'No disponible para recibir nuevas solicitudes.'}
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                id="pro-availability-toggle"
                type="checkbox"
                checked={active}
                onChange={(e) => setActive(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-blue-500 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600" />
              <span className="ml-3 text-sm font-medium text-gray-900">
                {active ? 'Disponible' : 'No disponible'}
              </span>
            </label>
          </div>
        </div>

        {/* Sección de Especialidades */}
        <section className="space-y-3 rounded-lg border border-gray-100 bg-gray-50/60 p-4">
          <div>
            <h3 className="text-sm font-semibold text-gray-900">Especialidades técnicas</h3>
            <p className="mt-0.5 text-xs text-gray-500">
              Gestioná las especialidades que tenés asignadas.
            </p>
          </div>

          {!canDeleteSpecialty && specialties.length > 0 && (
            <div
              role="alert"
              className="rounded-md border border-amber-200 bg-amber-50 p-2.5 text-xs font-medium text-amber-800"
            >
              Debés conservar al menos una especialidad.
            </div>
          )}

          {specialties.length === 0 ? (
            <p className="text-xs text-gray-500">Sin especialidades registradas.</p>
          ) : (
            <ul className="space-y-2">
              {specialties.map((spec) => (
                <li
                  key={spec.id}
                  className="flex items-center justify-between rounded-md border border-gray-200 bg-white px-3 py-2 text-sm shadow-sm"
                >
                  <div>
                    <span className="font-medium text-gray-900">{spec.name}</span>
                    {spec.tradeName && (
                      <span className="ml-2 text-xs text-gray-500">({spec.tradeName})</span>
                    )}
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={!canDeleteSpecialty || isSubmitting}
                    onClick={() => setSpecialtyToDelete(spec)}
                    className="text-red-600 hover:text-red-700 hover:bg-red-50 border-red-200"
                    aria-label={`Quitar especialidad ${spec.name}`}
                  >
                    Quitar
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Sección de Portfolio */}
        <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 rounded-lg border border-gray-100 bg-gray-50/60 p-4">
          <div>
            <h3 className="text-sm font-semibold text-gray-900">Portfolio de trabajos</h3>
            <p className="mt-0.5 text-xs text-gray-500">
              Mostrá fotos de tus trabajos terminados para inspirar confianza en tus clientes.
            </p>
          </div>
          <PortfolioLink count={portfolioCount} />
        </section>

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
            className="bg-blue-600 hover:bg-blue-700 focus:ring-blue-500"
          >
            {isSubmitting ? 'Guardando...' : 'Guardar cambios'}
          </Button>
        </div>
      </form>

      {/* Diálogo accesible para confirmar la eliminación de especialidad */}
      {specialtyToDelete && (
        <SpecialtyDeleteDialog
          specialty={specialtyToDelete}
          isDeleting={isDeletingSpecialty}
          onCancel={() => setSpecialtyToDelete(null)}
          onConfirm={async () => {
            setIsDeletingSpecialty(true);
            const ok = await removeSpecialty(specialtyToDelete.id);
            setIsDeletingSpecialty(false);
            if (ok) {
              setSpecialtyToDelete(null);
            }
          }}
        />
      )}
    </div>
  );
}
