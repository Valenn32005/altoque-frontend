import React, { useEffect, useRef, useState } from 'react';
import { Link, useInRouterContext } from 'react-router-dom';
import { useAuth } from '../../../hooks/useAuth';
import { useGeolocation } from '../../../hooks/useGeolocation';
import {
  useMyProfessionalProfile,
  type UseMyProfessionalProfileResult,
} from '../../../hooks/useMyProfessionalProfile';
import { MAX_PORTFOLIO_WORKS } from '../../../utils/portfolioValidation';
import { toMediaSrc } from '../../../utils/mediaUrl';
import {
  validatePhone,
  validateProfessionalFullName,
  validateProfilePhotoFile,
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

/** Valor por defecto del radio de cobertura en km cuando el perfil no tiene uno guardado. */
export const DEFAULT_COVERAGE_RADIUS_KM = 10;
/** Límites del rango de cobertura expresado en kilómetros. */
export const MIN_COVERAGE_RADIUS_KM = 0;
export const MAX_COVERAGE_RADIUS_KM = 100;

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
  const label = `Mi Portfolio (${count} de ${MAX_PORTFOLIO_WORKS} trabajos)`;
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
    uploadPhoto,
    removeSpecialty,
    clearMessages,
  } = injectedHook ?? defaultHook;

  const email = userEmail ?? user?.email ?? '';

  // Estados locales de los campos editables
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [active, setActive] = useState(true);

  // US 19A refactor: cobertura geográfica con radio en km (0 a 100)
  const [coverageLatitude, setCoverageLatitude] = useState<number | null>(null);
  const [coverageLongitude, setCoverageLongitude] = useState<number | null>(null);
  const [coverageRadiusKm, setCoverageRadiusKm] = useState<number>(DEFAULT_COVERAGE_RADIUS_KM);
  // El radio solo se envía si el usuario movió el slider: sin tocar el control,
  // un profesional sin radio configurado conserva su valor actual en el backend.
  const [radiusTouched, setRadiusTouched] = useState(false);
  const [coverageError, setCoverageError] = useState<string | null>(null);
  const geolocation = useGeolocation();

  // Foto de perfil: archivo seleccionado, vista previa local y error de validación
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  // Modal para quitar especialidad
  const [specialtyToDelete, setSpecialtyToDelete] = useState<Specialty | null>(null);
  const [isDeletingSpecialty, setIsDeletingSpecialty] = useState(false);

  // Errores de validación sincrónica local
  const [fieldErrors, setFieldErrors] = useState<{
    fullName?: string;
    phone?: string;
  }>({});
  const [generalError, setGeneralError] = useState<string | null>(null);

  // Error al cargar imagen de avatar en el preview
  const [previewError, setPreviewError] = useState(false);

  // Sincroniza el formulario cuando el perfil llega o se actualiza
  useEffect(() => {
    if (profile) {
      setFullName(profile.fullName ?? '');
      setPhone(profile.phone ?? '');
      setActive(profile.active ?? true);
      setCoverageLatitude(profile.coverageLatitude ?? null);
      setCoverageLongitude(profile.coverageLongitude ?? null);
      setCoverageRadiusKm(
        profile.coverageRadiusKm != null
          ? profile.coverageRadiusKm
          : DEFAULT_COVERAGE_RADIUS_KM,
      );
      setRadiusTouched(false);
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

  // Selección del archivo de imagen: se valida en cliente antes de cualquier envío
  const handlePhotoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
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

    await updateProfile({ profile_image_url: '' });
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

  const handleCaptureLocation = async () => {
    setCoverageError(null);
    const result = await geolocation.requestLocation();
    if (result) {
      setCoverageLatitude(result.latitude);
      setCoverageLongitude(result.longitude);
      setGeneralError(null);
    }
  };

  const handleCoverageRadiusChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const next = Number(event.target.value);
    setCoverageRadiusKm(Number.isFinite(next) ? next : DEFAULT_COVERAGE_RADIUS_KM);
    setRadiusTouched(true);
    setCoverageError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    clearMessages();
    setGeneralError(null);
    setCoverageError(null);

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

    const parsedRadius = coverageRadiusKm;
    if (parsedRadius < MIN_COVERAGE_RADIUS_KM || parsedRadius > MAX_COVERAGE_RADIUS_KM) {
      const msg = 'El radio de cobertura debe estar entre 0 y 100 km.';
      setCoverageError(msg);
      setGeneralError(msg);
      return;
    }

    const hasCoordinates = coverageLatitude !== null && coverageLongitude !== null;
    if (radiusTouched && !hasCoordinates) {
      const msg =
        'Para definir el radio de cobertura primero capturá tu ubicación actual.';
      setCoverageError(msg);
      setGeneralError(msg);
      return;
    }

    if (coverageLatitude !== null && (coverageLatitude < -90 || coverageLatitude > 90)) {
      const msg = 'La latitud de cobertura debe estar entre -90 y 90.';
      setCoverageError(msg);
      setGeneralError(msg);
      return;
    }

    if (
      coverageLongitude !== null &&
      (coverageLongitude < -180 || coverageLongitude > 180)
    ) {
      const msg = 'La longitud de cobertura debe estar entre -180 y 180.';
      setCoverageError(msg);
      setGeneralError(msg);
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
    const initialRegion = profile?.coverageRadiusKm ?? null;
    const capturedLatitude = coverageLatitude;
    const capturedLongitude = coverageLongitude;
    const payload: UpdateProfessionalProfileRequest = {
      full_name: fullName.trim(),
      phone: phone.trim(),
      active,
      ...(capturedLatitude !== null && capturedLongitude !== null
        ? {
            coverage_latitude: capturedLatitude,
            coverage_longitude: capturedLongitude,
          }
        : {}),
      // El radio solo se envía si el usuario movió el slider: así un
      // profesional sin radio configurado lo conserva (null = sin límite).
      ...(radiusTouched && parsedRadius !== initialRegion
        ? { coverage_radius_km: parsedRadius }
        : {}),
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

  const currentPhotoUrl = toMediaSrc(profile?.profileImageUrl ?? null);
  // La vista previa local del archivo seleccionado tiene prioridad sobre la foto ya guardada
  const previewSrc = photoPreviewUrl ?? currentPhotoUrl;
  const showPreviewImg = Boolean(previewSrc.trim() && !previewError);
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
        {/* Sección de Avatar con preview y carga de imagen */}
        <div className="flex flex-col sm:flex-row items-center gap-6 rounded-lg border border-gray-100 bg-gray-50/60 p-4">
          <div className="relative flex-shrink-0">
            {showPreviewImg ? (
              <img
                src={previewSrc}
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
          <div className="flex-1 w-full space-y-3 text-center sm:text-left">
            <div className="space-y-1">
              <p className="text-sm font-semibold text-gray-900">Foto de perfil</p>
              <p className="text-xs text-gray-500">
                Subí una imagen desde tu dispositivo. Formatos JPG, JPEG o PNG. Tamaño máximo: 5 MB.
                Si no cargás ninguna imagen, se mostrarán tus iniciales.
              </p>
            </div>

            <div className="space-y-2">
              <label
                htmlFor="pro-photo-file"
                className="block text-sm font-medium text-gray-700"
              >
                Imagen de perfil
              </label>
              <input
                id="pro-photo-file"
                ref={photoInputRef}
                type="file"
                accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                onChange={handlePhotoFileChange}
                disabled={isSubmitting}
                aria-describedby="pro-photo-file-note"
                className="block w-full text-sm text-gray-500 file:mr-4 file:rounded-md file:border-0 file:bg-blue-50 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-blue-700 hover:file:bg-blue-100 disabled:opacity-50"
              />
              <p id="pro-photo-file-note" className="text-xs text-gray-500">
                JPG, JPEG o PNG de hasta 5 MB.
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
                className="bg-blue-600 hover:bg-blue-700 focus:ring-blue-500"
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

        {/* US 19A refactor: centro y radio de cobertura */}
        <section
          aria-labelledby="pro-coverage-title"
          className="space-y-4 rounded-lg border border-gray-100 bg-gray-50/60 p-4"
        >
          <div>
            <h3 id="pro-coverage-title" className="text-sm font-semibold text-gray-900">
              Radio de cobertura
            </h3>
            <p className="mt-0.5 text-xs text-gray-500">
              Capturá tu ubicación actual desde el navegador y definí tu radio de
              atención en kilómetros.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={handleCaptureLocation}
              isLoading={geolocation.isLoading}
              disabled={isSubmitting || geolocation.isLoading || !geolocation.isSupported}
            >
              {geolocation.isLoading
                ? 'Obteniendo ubicación...'
                : 'Obtener mi ubicación actual'}
            </Button>
            {!geolocation.isSupported && (
              <p className="text-xs font-medium text-amber-700">
                Tu navegador no soporta geolocalización.
              </p>
            )}
          </div>

          {geolocation.error && (
            <p role="alert" className="text-xs font-medium text-red-700">
              {geolocation.error}
            </p>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              id="pro-coverage-latitude"
              label="Latitud"
              value={
                coverageLatitude !== null ? coverageLatitude.toFixed(6) : ''
              }
              readOnly
              placeholder="Sin ubicación capturada"
              helperText="Se completa automáticamente con la Geolocation API."
            />
            <Input
              id="pro-coverage-longitude"
              label="Longitud"
              value={
                coverageLongitude !== null ? coverageLongitude.toFixed(6) : ''
              }
              readOnly
              placeholder="Sin ubicación capturada"
              helperText="Se completa automáticamente con la Geolocation API."
            />
          </div>

          <div>
            <label
              htmlFor="pro-coverage-radius"
              className="block text-sm font-medium text-gray-700"
            >
              Radio de cobertura (km)
            </label>
            <div className="mt-1 flex items-center gap-3">
              <input
                id="pro-coverage-radius"
                type="range"
                min={MIN_COVERAGE_RADIUS_KM}
                max={MAX_COVERAGE_RADIUS_KM}
                step={1}
                value={coverageRadiusKm}
                onChange={handleCoverageRadiusChange}
                disabled={isSubmitting}
                aria-describedby="pro-coverage-radius-value"
                className="h-2 w-full cursor-pointer appearance-none rounded-full bg-gray-200 accent-blue-600 disabled:opacity-50"
              />
              <span
                id="pro-coverage-radius-value"
                className="min-w-14 text-right text-sm font-semibold tabular-nums text-gray-900"
              >
                {coverageRadiusKm} km
              </span>
            </div>
            <p className="mt-1 text-xs text-gray-500">
              Entre 0 y 100 km. Con 0 km no recibís solicitudes (sin cobertura).
            </p>
            {coverageError && (
              <p role="alert" className="mt-1 text-xs font-medium text-red-700">
                {coverageError}
              </p>
            )}
          </div>
        </section>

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
