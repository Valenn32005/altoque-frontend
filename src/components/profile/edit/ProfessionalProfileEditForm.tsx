import React, { useEffect, useRef, useState } from 'react';
import { Link, useInRouterContext } from 'react-router-dom';
import { useAuth } from '../../../hooks/useAuth';
import {
  CoverageRadiusSection,
  DEFAULT_COVERAGE_RADIUS_KM,
  MAX_COVERAGE_RADIUS_KM,
  MIN_COVERAGE_RADIUS_KM,
} from '../CoverageRadiusSection';
import {
  useMyProfessionalProfile,
  type UseMyProfessionalProfileResult,
} from '../../../hooks/useMyProfessionalProfile';
import { MAX_PORTFOLIO_WORKS } from '../../../utils/portfolioValidation';
import { toMediaSrc } from '../../../utils/mediaUrl';
import { isValidMoneyAmount, MAX_VISIT_COST } from '../../../utils/moneyAmount';
import { buildVisitCostCommissionHelperTextForPlan, resolveEffectiveCommission } from '../../../utils/visitCostCommission';
import { useMySubscription } from '../../../hooks/useMySubscription';
import { useCommissionRate } from '../../../hooks/useCommissionRate';
import {
  validatePhone,
  validateProfessionalFullName,
  validateProfilePhotoFile,
} from '../../../utils/profileValidation';
import {
  getClipboardFiles,
  isImageFile,
  isTextEntryTarget,
  normalizePastedFile,
} from '../../../utils/fileUpload';
import { SpecialtyDeleteDialog } from './SpecialtyDeleteDialog';
import { ChangeProfessionDialog } from './ChangeProfessionDialog';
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
  /** Informa si hay cambios sin guardar (campos editados, foto elegida o cobertura tocada) */
  onDirtyChange?: (isDirty: boolean) => void;
}

/** Límites del rango de cobertura: ver {@link CoverageRadiusSection} (DEFAULT/MIN/MAX se reexportan desde ahí). */
export { DEFAULT_COVERAGE_RADIUS_KM, MAX_COVERAGE_RADIUS_KM, MIN_COVERAGE_RADIUS_KM };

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
    'inline-flex items-center justify-center rounded-lg border border-brand-line bg-white px-4 py-2 text-sm font-medium text-brand-ink shadow-sm hover:bg-brand-ice focus:outline-none focus:ring-2 focus:ring-brand-blue focus:ring-offset-2 transition-colors';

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
  onDirtyChange,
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
    changeTrades,
    uploadPhoto,
    removeSpecialty,
    addSpecialty,
    clearMessages,
  } = injectedHook ?? defaultHook;

  const email = userEmail ?? user?.email ?? '';

  // Estados locales de los campos editables
  const [fullName, setFullName] = useState('');
  const [description, setDescription] = useState('');
  const [phone, setPhone] = useState('');
  const [visitCost, setVisitCost] = useState('');
  const { commissionRate } = useCommissionRate();
  const { subscription } = useMySubscription();
  const effectiveCommission = resolveEffectiveCommission({
    subscriptionRate: subscription?.effectiveCommissionRate ?? null,
    baseRate: commissionRate,
    discountPct: null,
  });
  const commissionHelperText =
    commissionRate === null && subscription?.effectiveCommissionRate == null
      ? ''
      : buildVisitCostCommissionHelperTextForPlan(visitCost, effectiveCommission);
  const [active, setActive] = useState(true);

  // US 19A refactor: cobertura geográfica con radio en km (0 a 100), gobernada
  // por el toggle "Zona de cobertura activa". La captura de ubicación ocurre
  // al activar el toggle; el usuario nunca ve coordenadas crudas.
  const [coverageEnabled, setCoverageEnabled] = useState(false);
  const [coverageLatitude, setCoverageLatitude] = useState<number | null>(null);
  const [coverageLongitude, setCoverageLongitude] = useState<number | null>(null);
  const [coverageRadiusKm, setCoverageRadiusKm] = useState<number>(DEFAULT_COVERAGE_RADIUS_KM);
  // El radio solo se envía si el usuario movió el slider o cambió el toggle:
  // sin tocar los controles, el profesional conserva su valor actual en el backend.
  const [radiusTouched, setRadiusTouched] = useState(false);
  const [coverageError, setCoverageError] = useState<string | null>(null);

  // Foto de perfil: archivo seleccionado, vista previa local y error de validación
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [isDraggingPhoto, setIsDraggingPhoto] = useState(false);
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  // Modal para quitar especialidad
  const [specialtyToDelete, setSpecialtyToDelete] = useState<Specialty | null>(null);
  const [isDeletingSpecialty, setIsDeletingSpecialty] = useState(false);
  const [newSpecialtyName, setNewSpecialtyName] = useState('');
  const [newSpecialtyTradeCode, setNewSpecialtyTradeCode] = useState('');

  // Cambio de profesión con nueva firma de la declaración jurada
  const [isChangeProfessionOpen, setIsChangeProfessionOpen] = useState(false);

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
      setDescription(profile.description ?? '');
      if (!newSpecialtyTradeCode) {
        setNewSpecialtyTradeCode(profile.trades.find((trade) => trade.code)?.code ?? '');
      }
      setPhone(profile.phone ?? '');
      setVisitCost(profile.visitCost == null ? '' : String(profile.visitCost));
      setActive(profile.active ?? true);
      setCoverageLatitude(profile.coverageLatitude ?? null);
      setCoverageLongitude(profile.coverageLongitude ?? null);
      setCoverageRadiusKm(
        profile.coverageRadiusKm != null
          ? profile.coverageRadiusKm
          : DEFAULT_COVERAGE_RADIUS_KM,
      );
      // El toggle refleja si el perfil tiene zona de cobertura persistida.
      setCoverageEnabled(
        profile.coverageLatitude != null && profile.coverageLongitude != null,
      );
      setRadiusTouched(false);
      setPreviewError(false);
    }
  }, [profile, newSpecialtyTradeCode]);

  // Avisa al contenedor si hay cambios sin guardar respecto del perfil cargado
  const isDirty =
    profile != null &&
    (fullName !== (profile.fullName ?? '') ||
      description !== (profile.description ?? '') ||
      phone !== (profile.phone ?? '') ||
      visitCost !== (profile.visitCost == null ? '' : String(profile.visitCost)) ||
      active !== (profile.active ?? true) ||
      photoFile !== null ||
      radiusTouched ||
      coverageEnabled !==
        (profile.coverageLatitude != null && profile.coverageLongitude != null));
  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);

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

  // Envía la imagen al backend y actualiza el perfil con la URL devuelta.
  // La foto de un profesional nunca se elimina: solo se reemplaza.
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

  const handleFullNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFullName(e.target.value);
    if (fieldErrors.fullName) {
      setFieldErrors((prev) => ({ ...prev, fullName: undefined }));
    }
    setGeneralError(null);
  };

  // El toggle activó la sección: la sección ya capturó la ubicación y también
  // inició el tracking pasivo; al contenedor le queda guardar el estado.
  const handleCoverageCaptured = (latitude: number, longitude: number) => {
    setCoverageLatitude(latitude);
    setCoverageLongitude(longitude);
    setCoverageEnabled(true);
    setRadiusTouched(true);
    // Si el radio quedó en 0 (zona apagada o sin configurar), al activar la
    // zona se sugiere el radio por defecto para que la cobertura sea válida.
    setCoverageRadiusKm((current) =>
      current > MIN_COVERAGE_RADIUS_KM ? current : DEFAULT_COVERAGE_RADIUS_KM,
    );
    setCoverageError(null);
    setGeneralError(null);
  };

  // El toggle se apagó: radio en 0 km (sin cobertura) y tracking pausado
  // (la sección limpia su intervalo y deja de reportar ubicación).
  const handleCoverageDeactivate = () => {
    setCoverageEnabled(false);
    setRadiusTouched(true);
    setCoverageRadiusKm(MIN_COVERAGE_RADIUS_KM);
    setCoverageError(null);
  };

  const handleCoverageRadiusChange = (radiusKm: number) => {
    setCoverageRadiusKm(radiusKm);
    setRadiusTouched(true);
    setCoverageError(null);
  };

  const handleAddSpecialty = async () => {
    const name = newSpecialtyName.trim();
    if (!newSpecialtyTradeCode) {
      setGeneralError('Seleccioná el oficio de la especialidad.');
      return;
    }
    if (!name || name.length > 100) {
      setGeneralError('Escribí una especialidad de hasta 100 caracteres.');
      return;
    }
    clearMessages();
    setGeneralError(null);
    if (await addSpecialty({ trade_code: newSpecialtyTradeCode, name })) {
      setNewSpecialtyName('');
    }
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

    const parsedVisitCost = visitCost.trim() === '' ? null : Number(visitCost);
    if (parsedVisitCost === null || !isValidMoneyAmount(parsedVisitCost)) {
      const msg = 'El costo de visita es obligatorio, debe ser mayor a cero y admitir hasta dos decimales.';
      setGeneralError(msg);
      return;
    }
    if (parsedVisitCost > MAX_VISIT_COST) {
      setGeneralError('El costo de visita no puede superar $1.000.000.');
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
    // La zona activa exige tener centro capturado: el toggle garantiza la
    // captura, así que este corta es una defensa contra estados incoherentes.
    if (coverageEnabled && !hasCoordinates) {
      const msg = 'Activá la zona de cobertura: necesitamos tu ubicación para fijar el radio de cobertura.';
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
      description: description.trim(),
      phone: phone.trim(),
      ...(parsedVisitCost !== null ? { visit_cost: parsedVisitCost } : {}),
      active,
      ...(hasCoordinates
        ? {
            coverage_latitude: capturedLatitude,
            coverage_longitude: capturedLongitude,
          }
        : {}),
      // El radio solo se envía si hubo un cambio real por slider o toggle: un
      // profesional que no tocó la cobertura conserva su valor actual.
      ...(hasCoordinates && radiusTouched && parsedRadius !== initialRegion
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
        className="w-full rounded-card border border-brand-line bg-white p-6 shadow-sm sm:p-8 animate-pulse space-y-6"
      >
        <div className="h-6 w-48 bg-brand-line rounded" />
        <div className="flex items-center gap-4">
          <div className="h-20 w-20 rounded-full bg-brand-line" />
          <div className="space-y-2 flex-1">
            <div className="h-4 w-32 bg-brand-line rounded" />
            <div className="h-3 w-48 bg-brand-line rounded" />
          </div>
        </div>
        <div className="space-y-4 pt-4">
          <div className="h-10 bg-brand-line rounded" />
          <div className="h-10 bg-brand-line rounded" />
          <div className="h-10 bg-brand-line rounded" />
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
    <div className="w-full rounded-card border border-brand-line bg-white p-6 shadow-sm sm:p-8">
      <div className="border-b border-brand-line pb-4">
        <h2 className="font-heading text-xl font-bold text-brand-ink">
          Editar perfil profesional
        </h2>
        <p className="mt-1 text-xs text-brand-muted">
          Los campos con <span className="text-brand-red font-semibold">*</span> son obligatorios.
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
          data-testid="professional-photo-dropzone"
          onDragOver={handlePhotoDragOver}
          onDragLeave={handlePhotoDragLeave}
          onDrop={handlePhotoDrop}
          className={`flex flex-col items-center gap-6 rounded-lg border-2 border-dashed p-4 transition-colors sm:flex-row ${
            isDraggingPhoto
              ? 'border-brand-blue bg-brand-blue-tint'
              : 'border-brand-line bg-brand-ice/60'
          }`}
        >
          <div className="relative flex-shrink-0">
            {showPreviewImg ? (
              <img
                src={previewSrc}
                alt={`Vista previa del avatar de ${fullName || 'profesional'}`}
                onError={() => setPreviewError(true)}
                className="h-20 w-20 rounded-full object-cover ring-4 ring-brand-blue-tint shadow-sm sm:h-24 sm:w-24"
              />
            ) : (
              <div
                data-testid="avatar-preview-fallback"
                className="flex h-20 w-20 items-center justify-center rounded-full bg-brand-blue font-heading text-xl font-bold text-white shadow-sm ring-4 ring-brand-blue-tint sm:h-24 sm:w-24 sm:text-2xl"
                aria-label="Vista previa con iniciales"
              >
                {initials}
              </div>
            )}
          </div>
          <div className="flex-1 w-full space-y-3 text-center sm:text-left">
            <div className="space-y-1">
              <p className="text-sm font-semibold text-brand-ink">Foto de perfil</p>
              <p className="text-xs text-brand-muted">
                Subí una imagen desde tu dispositivo, arrastrala a esta zona o pegala con
                Ctrl+V. Formatos JPG, JPEG, PNG o WEBP. Tamaño máximo: 5 MB. La foto es obligatoria
                para profesionales: podés reemplazarla, pero no eliminarla.
              </p>
            </div>

            <div className="space-y-2">
              <label
                htmlFor="pro-photo-file"
                className="block text-sm font-medium text-brand-ink"
              >
                Imagen de perfil
              </label>
              <input
                id="pro-photo-file"
                ref={photoInputRef}
                type="file"
                accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                onChange={handlePhotoFileChange}
                disabled={isSubmitting}
                aria-describedby="pro-photo-file-note"
                className="block w-full text-sm text-brand-muted file:mr-4 file:rounded-lg file:border-0 file:bg-brand-blue-tint file:px-4 file:py-2 file:text-sm file:font-semibold file:text-brand-blue hover:file:bg-brand-blue-tint disabled:opacity-50"
              />
              <p id="pro-photo-file-note" className="text-xs text-brand-muted">
                JPG, JPEG, PNG o WEBP de hasta 5 MB. También podés pegar con Ctrl+V o arrastrar la
                imagen.
              </p>
              {photoError && (
                <p role="alert" className="text-xs font-medium text-brand-red">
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
                variant="brand-blue"
              >
                {isSubmitting
                  ? 'Subiendo...'
                  : currentPhotoUrl
                    ? 'Reemplazar foto'
                    : 'Subir foto'}
              </Button>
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

        {/* Descripción profesional (opcional) */}
        <div>
          <label
            htmlFor="pro-description"
            className="mb-1 block text-sm font-medium text-brand-ink"
          >
            Descripción profesional
          </label>
          <textarea
            id="pro-description"
            rows={4}
            maxLength={1000}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Contá brevemente tu experiencia, especialidad y forma de trabajo."
            className="w-full rounded-lg border border-brand-line px-3 py-2 text-sm text-brand-ink shadow-sm focus:border-brand-blue focus:outline-none focus:ring-2 focus:ring-brand-blue"
          />
          <p className="mt-1 text-xs text-brand-muted">
            Se muestra en tu ficha pública y en las cotizaciones que enviás. Máximo 1000 caracteres.
          </p>
        </div>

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

        <Input
          id="pro-visit-cost"
          label="Costo de visita"
          type="number"
          min="0.01"
          max={MAX_VISIT_COST}
          step="0.01"
          required
          value={visitCost}
          onChange={(event) => setVisitCost(event.target.value)}
          placeholder="Ej. 15000"
          helperText={`Es el importe que el cliente paga para contratarte. ${commissionHelperText}`.trim()}
        />

        {/* US 19A refactor: toggle de zona de cobertura + slider de radio.
            El switch activa el permiso del navegador y el tracking pasivo;
            los inputs de Latitud/Longitud ya no se le muestran al usuario. */}
        <CoverageRadiusSection
          enabled={coverageEnabled}
          latitude={coverageLatitude}
          longitude={coverageLongitude}
          radiusKm={coverageRadiusKm}
          onRadiusChange={handleCoverageRadiusChange}
          onLocationCaptured={handleCoverageCaptured}
          onDeactivate={handleCoverageDeactivate}
          error={coverageError}
          onError={setCoverageError}
          busy={isSubmitting}
        />

        {/* Control interactivo de disponibilidad */}
        <div className="border-t border-brand-line pt-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="space-y-0.5">
              <label
                htmlFor="pro-availability-toggle"
                className="text-sm font-semibold text-brand-ink cursor-pointer"
              >
                Disponibilidad operativa
              </label>
              <p className="text-xs text-brand-muted">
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
              <div className="w-11 h-6 bg-brand-line peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-brand-blue rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-brand-line after:border after:rounded-full after:h-5 after:w-5 after:transition peer-checked:bg-brand-blue" />
              <span className="ml-3 text-sm font-medium text-brand-ink">
                {active ? 'Disponible' : 'No disponible'}
              </span>
            </label>
          </div>
        </div>

        {/* Sección de Profesión / Oficios: cambio con nueva declaración jurada */}
        <section className="space-y-3 border-t border-brand-line pt-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h3 className="text-sm font-semibold text-brand-ink">Profesión u oficios</h3>
              <p className="mt-0.5 text-xs text-brand-muted">
                Los oficios que ejercés. Para cambiarlos tenés que firmar nuevamente la
                declaración jurada.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsChangeProfessionOpen(true)}
              disabled={isSubmitting}
              className="shrink-0"
            >
              Cambiar profesión
            </Button>
          </div>

          {profile?.trades && profile.trades.length > 0 ? (
            <ul className="flex flex-wrap gap-2">
              {profile.trades.map((trade) => (
                <li
                  key={trade.id}
                  className="rounded-full border border-brand-blue/20 bg-brand-blue-tint px-3 py-1 text-xs font-medium text-brand-blue-dark"
                >
                  {trade.name}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-brand-muted">Sin oficios registrados.</p>
          )}
        </section>

        {/* Sección de Especialidades */}
        <section className="space-y-3 border-t border-brand-line pt-6">
          <div>
            <h3 className="text-sm font-semibold text-brand-ink">Especialidades técnicas</h3>
            <p className="mt-0.5 text-xs text-brand-muted">
              Gestioná las especialidades que tenés asignadas.
            </p>
          </div>

          {!canDeleteSpecialty && specialties.length > 0 && (
            <div
              role="alert"
              className="rounded-lg border border-brand-warning-line bg-brand-warning-tint p-2.5 text-xs font-medium text-brand-warning-ink"
            >
              Debés conservar al menos una especialidad.
            </div>
          )}

          {specialties.length === 0 ? (
            <p className="text-xs text-brand-muted">Sin especialidades registradas.</p>
          ) : (
            <ul className="space-y-2">
              {specialties.map((spec) => (
                <li
                  key={spec.id}
                  className="flex items-center justify-between rounded-lg border border-brand-line bg-white px-3 py-2 text-sm shadow-sm"
                >
                  <div>
                    <span className="font-medium text-brand-ink">{spec.name}</span>
                    {spec.tradeName && (
                      <span className="ml-2 text-xs text-brand-muted">({spec.tradeName})</span>
                    )}
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={!canDeleteSpecialty || isSubmitting}
                    onClick={() => setSpecialtyToDelete(spec)}
                    className="text-brand-red hover:text-brand-red hover:bg-brand-red-tint border-brand-red/30"
                    aria-label={`Quitar especialidad ${spec.name}`}
                  >
                    Quitar
                  </Button>
                </li>
              ))}
            </ul>
          )}

          <div className="grid gap-3 border-t border-brand-line pt-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end">
            <label className="space-y-1 text-xs font-medium text-brand-ink">
              Oficio
              <select
                aria-label="Oficio de la nueva especialidad"
                value={newSpecialtyTradeCode}
                onChange={(event) => setNewSpecialtyTradeCode(event.target.value)}
                disabled={isSubmitting || !(profile?.trades.some((trade) => trade.code))}
                className="w-full rounded-lg border border-brand-line bg-white px-3 py-2 text-sm"
              >
                {(profile?.trades ?? []).filter((trade) => trade.code).map((trade) => (
                  <option key={trade.code} value={trade.code ?? ''}>{trade.name}</option>
                ))}
              </select>
            </label>
            <label className="space-y-1 text-xs font-medium text-brand-ink">
              Nueva especialidad técnica
              <input
                aria-label="Nueva especialidad técnica"
                value={newSpecialtyName}
                onChange={(event) => setNewSpecialtyName(event.target.value)}
                maxLength={100}
                disabled={isSubmitting}
                placeholder="Ej.: Instalación de bombas presurizadoras"
                className="w-full rounded-lg border border-brand-line px-3 py-2 text-sm"
              />
            </label>
            <Button
              type="button"
              variant="outline"
              disabled={isSubmitting || !newSpecialtyName.trim() || !newSpecialtyTradeCode}
              onClick={() => void handleAddSpecialty()}
            >
              Agregar especialidad
            </Button>
          </div>
        </section>

        {/* Sección de Portfolio */}
        <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-t border-brand-line pt-6">
          <div>
            <h3 className="text-sm font-semibold text-brand-ink">Portfolio de trabajos</h3>
            <p className="mt-0.5 text-xs text-brand-muted">
              Mostrá fotos de tus trabajos terminados para inspirar confianza en tus clientes.
            </p>
          </div>
          <PortfolioLink count={portfolioCount} />
        </section>

        {/* Botones de acción */}
        <div className="sticky bottom-0 -mx-6 flex flex-col-reverse gap-3 border-t border-brand-line bg-white/95 px-6 py-4 backdrop-blur-sm sm:static sm:mx-0 sm:flex-row sm:items-center sm:justify-end sm:bg-transparent sm:px-0 sm:pb-0 sm:backdrop-blur-none">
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
            variant="brand-blue"
            isLoading={isSubmitting}
            disabled={isSubmitting}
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
      {/* Diálogo para cambiar de profesión y firmar la nueva declaración */}
      {isChangeProfessionOpen && (
        <ChangeProfessionDialog
          fullName={profile?.fullName ?? fullName}
          currentTrades={profile?.trades ?? []}
          maxTrades={subscription?.maxTrades ?? null}
          isSubmitting={isSubmitting}
          onCancel={() => setIsChangeProfessionOpen(false)}
          onConfirm={async (codes, accepted) => {
            const ok = await changeTrades(codes, accepted);
            if (ok) {
              setIsChangeProfessionOpen(false);
            }
            return ok;
          }}
        />
      )}
    </div>
  );
}
