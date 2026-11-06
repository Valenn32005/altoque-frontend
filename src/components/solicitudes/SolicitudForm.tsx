/**
 * Formulario compartido de publicación/edición de solicitudes (US 5 y US 17).
 * El componente maneja validación client-side por campo, fotos con previews
 * y el envío; la página decide la acción (crear o editar).
 */
import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent, DragEvent, FormEvent } from 'react';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { useCurrentLocation } from '../../hooks/useCurrentLocation';
import { AddressAutocompleteInput } from './AddressAutocompleteInput';
import type { AddressCandidateDTO } from '../../services/geocodingService';
import { ARGENTINA_PROVINCES, CABA_GEOREF_VALUE } from '../../constants/argentinaProvinces';
import { SCHEDULE_DAYS, type ScheduleDay } from '../../types/schedule';
import {
  TIME_SLOT_OPTIONS,
  TIME_SLOT_HOURS,
  getTimeSlotHoursLabel,
  type ServiceRequestTimeSlot,
  type ServiceRequestPhoto,
} from '../../types/solicitud';
import {
  MAX_AVAILABILITY_LENGTH,
  MAX_DESCRIPTION_LENGTH,
  MAX_LOCATION_LENGTH,
  MAX_TITLE_LENGTH,
  validateOptionalLimit,
  validateRequiredText,
  validateSolicitudFiles,
} from '../../utils/solicitudValidation';
import { toMediaSrc } from '../../utils/mediaUrl';
import {
  getClipboardFiles,
  isImageFile,
  isTextEntryTarget,
  normalizePastedFile,
} from '../../utils/fileUpload';

export interface SolicitudFormValues {
  readonly title: string;
  readonly description: string;
  readonly tradeCode: string | null;
  readonly serviceLocation: string;
  readonly availability: string;
  readonly photos: readonly File[];
  /** US 17: true si el usuario reemplazó el conjunto adjunto de fotos. */
  readonly photosChanged: boolean;
  /** US 19B: coordenadas capturadas automáticamente para la solicitud. */
  readonly serviceLatitude: number | null;
  readonly serviceLongitude: number | null;
  /** US 4B: nomenclatura normalizada de Georef; null en ingreso manual o legado. */
  readonly serviceAddressNormalized: string | null;
  /** US 4B: aclaraciones de ubicación ("Timbre 3B"). */
  readonly serviceLocationNotes: string | null;
  /** US 4B: origen de las coordenadas enviadas. */
  readonly locationSource: 'BROWSER' | 'GEOCODED' | null;
  /** US 4B (V116): días de la semana preferidos (1 a 7, lunes a domingo). */
  readonly preferredDaysOfWeek: readonly ScheduleDay[];
  /** US 4B (V116): horas fraccionadas dentro de la franja; vacío = franja completa. */
  readonly preferredHours: readonly number[];
  /** US 4B: franja horaria elegida; null en edición legada. */
  readonly preferredTimeSlots: readonly ServiceRequestTimeSlot[];
}

export interface SolicitudFormProps {
  readonly isSubmitting: boolean;
  readonly submitLabel: string;
  readonly submittingLabel: string;
  /** Mensaje del backend cuando la publicación/edición fue rechazada. */
  readonly apiError?: string | null;
  /** Valores iniciales para la edición (US 17); en creación van vacíos. */
  readonly initialValues?: {
    readonly title?: string;
    readonly description?: string;
    readonly tradeCode?: string | null;
    readonly serviceLocation?: string;
    readonly availability?: string;
  };
  readonly existingPhotos?: readonly ServiceRequestPhoto[];
  readonly trades: readonly { code: string; name: string }[];
  readonly tradesStatus: 'loading' | 'success' | 'empty' | 'error';
  readonly tradesError?: string | null;
  readonly onReloadTrades?: () => void;
  /**
   * US 19B: cuando es true (creación de solicitud), se intenta capturar la
   * geolocalización del navegador y se ofrece como origen BROWSER.
   */
  readonly requireLocation?: boolean;
  /**
   * US 4B: en creación los campos de dirección y disponibilidad usan la
   * interfaz estructurada (autocompletado + fecha/franja); en edición se
   * mantienen los textos clásicos.
   */
  readonly mode?: 'create' | 'edit';
  readonly onSubmit: (values: SolicitudFormValues) => Promise<void>;
}

interface FieldErrors {
  title?: string;
  description?: string;
  serviceLocation?: string;
  locationNotes?: string;
  availability?: string;
  photos?: string;
  location?: string;
  preferredDays?: string;
  preferredTimeSlots?: string;
}

const PHOTOS_HINT =
  'Opcional: hasta 5 fotos (.jpg, .png o .jpeg) con un peso total de hasta 30 MB. Podés agregarlas de a una, pegarlas con Ctrl+V o arrastrarlas a la zona de carga.';

/** US 4B (V116): ordena los días elegidos según el orden de la semana. */
function sortScheduleDays(days: readonly ScheduleDay[]): readonly ScheduleDay[] {
  return SCHEDULE_DAYS.filter((option) => days.includes(option.value)).map(
    (option) => option.value,
  );
}

export function SolicitudForm({
  isSubmitting,
  submitLabel,
  submittingLabel,
  apiError,
  initialValues,
  existingPhotos,
  trades,
  tradesStatus,
  tradesError,
  onReloadTrades,
  requireLocation = false,
  mode: modeProp,
  onSubmit,
}: SolicitudFormProps) {
  // US 4B: sin valores iniciales (creación) el modo estructurado es el
  // predeterminado; edición conserva los textos clásicos.
  const mode = modeProp ?? (initialValues ? 'edit' : 'create');
  const isCreateMode = mode === 'create';
  const [title, setTitle] = useState(initialValues?.title ?? '');
  const [description, setDescription] = useState(initialValues?.description ?? '');
  const [tradeCode, setTradeCode] = useState(initialValues?.tradeCode ?? '');
  const [serviceLocation, setServiceLocation] = useState(initialValues?.serviceLocation ?? '');
  const [availability, setAvailability] = useState(initialValues?.availability ?? '');
  const [files, setFiles] = useState<readonly File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<readonly string[]>([]);
  const [photosChanged, setPhotosChanged] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  // US 4B: estado estructurado de la creación de solicitudes.
  const [addressMode, setAddressMode] = useState<'search' | 'manual'>('search');
  const [selectedCandidate, setSelectedCandidate] = useState<AddressCandidateDTO | null>(null);
  const [locationNotes, setLocationNotes] = useState('');
  // US 4B (V116): provincia primero (CABA por defecto), días 1..7, franja y
  // horas fraccionadas opcionales dentro de la franja.
  const [province, setProvince] = useState(CABA_GEOREF_VALUE);
  const [preferredDays, setPreferredDays] = useState<readonly ScheduleDay[]>([]);
  const [preferredTimeSlots, setPreferredTimeSlots] = useState<readonly ServiceRequestTimeSlot[]>([]);
  const [preferredHours, setPreferredHours] = useState<readonly number[]>([]);

  const {
    status: locationStatus,
    latitude: currentLatitude,
    longitude: currentLongitude,
    errorMessage: locationErrorMessage,
    requestLocation,
  } = useCurrentLocation();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const previewUrlsRef = useRef<readonly string[]>([]);
  const hasRequestedLocationRef = useRef(false);

  useEffect(() => {
    if (!requireLocation || hasRequestedLocationRef.current) {
      return;
    }
    hasRequestedLocationRef.current = true;
    void requestLocation();
  }, [requireLocation, requestLocation]);

  useEffect(() => {
    return () => {
      previewUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      previewUrlsRef.current = [];
    };
  }, []);

  useEffect(() => {
    if (locationStatus === 'ready') {
      setFieldErrors((current) =>
        current.location ? { ...current, location: undefined } : current,
      );
    }
  }, [locationStatus]);

  const replaceSelectedFiles = (nextFiles: readonly File[]) => {
    previewUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));

    const nextPreviewUrls = nextFiles.map((file) => URL.createObjectURL(file));
    previewUrlsRef.current = nextPreviewUrls;

    setFiles(nextFiles);
    setPreviewUrls(nextPreviewUrls);
  };

  /**
   * Suma fotos a la selección actual. Es el punto común para los tres métodos
   * de carga (selector, portapapeles y arrastrar y soltar), de modo que todos
   * pasen por la misma validación de formato, tamaño y cantidad.
   */
  const addSelectedFiles = (selectedFiles: readonly File[]) => {
    if (selectedFiles.length === 0) {
      return;
    }

    setFieldErrors((current) => ({ ...current, photos: undefined }));

    // Las selecciones sucesivas se acumulan en lugar de reemplazar las fotos
    // anteriores, evitando que una nueva elección pise a la anterior.
    const nextFiles = [...files];
    for (const file of selectedFiles) {
      const isDuplicate = nextFiles.some(
        (existing) =>
          existing.name === file.name &&
          existing.size === file.size &&
          existing.lastModified === file.lastModified,
      );
      if (!isDuplicate) {
        nextFiles.push(file);
      }
    }

    const filesValidation = validateSolicitudFiles(nextFiles);
    if (!filesValidation.valid) {
      // Se conservan las fotos ya cargadas y solo se informa el error.
      setFieldErrors((current) => ({
        ...current,
        photos: filesValidation.message ?? 'No se pudieron validar las fotos seleccionadas.',
      }));
      return;
    }

    replaceSelectedFiles(nextFiles);
    setPhotosChanged(true);
  };

  const addSelectedFilesRef = useRef(addSelectedFiles);
  useEffect(() => {
    addSelectedFilesRef.current = addSelectedFiles;
  });

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(event.target.files ?? []);
    // Se limpia el input para permitir volver a elegir el mismo archivo más
    // adelante: las fotos ya seleccionadas viven en el estado del formulario.
    event.target.value = '';
    setFieldErrors((current) => ({ ...current, photos: undefined }));

    addSelectedFiles(selectedFiles);
  };

  useEffect(() => {
    const handlePaste = (event: ClipboardEvent) => {
      if (isSubmitting || event.defaultPrevented) {
        return;
      }

      // El texto pegado en campos de texto sigue su curso normal.
      if (isTextEntryTarget(event.target)) {
        return;
      }

      // Si hay un diálogo abierto (por ejemplo, confirmaciones) el pegado no
      // debe modificar el formulario que queda detrás.
      if (document.querySelector('[role="dialog"]')) {
        return;
      }

      const pastedFiles = getClipboardFiles(event.clipboardData, isImageFile).map(
        (file, index) => normalizePastedFile(file, index),
      );

      if (pastedFiles.length === 0) {
        return;
      }

      event.preventDefault();
      addSelectedFilesRef.current(pastedFiles);
    };

    document.addEventListener('paste', handlePaste);

    return () => {
      document.removeEventListener('paste', handlePaste);
    };
  }, [isSubmitting]);

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (!isSubmitting) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);

    if (isSubmitting) {
      return;
    }

    const droppedFiles = Array.from(event.dataTransfer.files ?? []);
    addSelectedFiles(droppedFiles);
  };

  const handleRemoveFile = (index: number) => {
    const remainingFiles = files.filter((_, fileIndex) => fileIndex !== index);
    replaceSelectedFiles(remainingFiles);
    setPhotosChanged(remainingFiles.length > 0);
    setFieldErrors((current) => ({ ...current, photos: undefined }));

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const nextErrors: FieldErrors = {
      title: validateRequiredText(title, MAX_TITLE_LENGTH, 'El título').message,
      description: validateRequiredText(
        description,
        MAX_DESCRIPTION_LENGTH,
        'La descripción del problema',
        'f',
      ).message,
    };

    if (isCreateMode) {
      // US 4B (V116): provincia + dirección por autocompletado o manual +
      // disponibilidad semanal estructurada (días, franja y horas).
      nextErrors.serviceLocation = validateRequiredText(
        serviceLocation,
        MAX_LOCATION_LENGTH,
        'La ubicación del servicio',
        'f',
      ).message;
      nextErrors.locationNotes = validateOptionalLimit(
        locationNotes,
        MAX_LOCATION_LENGTH,
        'Las notas de ubicación',
      );
      nextErrors.preferredDays =
        preferredDays.length === 0
          ? 'Elegí al menos un día de la semana.'
          : undefined;
      nextErrors.preferredTimeSlots =
        preferredTimeSlots.length === 0 ? 'Elegí al menos una franja horaria.' : undefined;
    } else {
      nextErrors.availability = validateRequiredText(
        availability,
        MAX_AVAILABILITY_LENGTH,
        'La disponibilidad horaria',
        'f',
      ).message;
    }

    const filesValidation = validateSolicitudFiles(files);
    if (!filesValidation.valid) {
      nextErrors.photos = filesValidation.message;
    }

    const hasErrors = Object.values(nextErrors).some((message) => message !== undefined);

    const hasBrowserLocation =
      currentLatitude !== null &&
      currentLongitude !== null &&
      Number.isFinite(currentLatitude) &&
      Number.isFinite(currentLongitude);

    if (isCreateMode) {
      // US 4B: si el navegador no dio origen BROWSER, el autocompletado o el
      // ingreso manual habilitan continuar sin bloquear la publicación.
      if (hasErrors) {
        setFieldErrors(nextErrors);
        return;
      }

      setFieldErrors({});

      // US 4B: la elección de un candidato geocodificado manda la información
      // normalizada y sus coordenadas; el ingreso manual conserva la lectura
      // del navegador (BROWSER) cuando está disponible.
      const useCandidate = addressMode === 'search' && selectedCandidate !== null;
      const serviceLatitude = useCandidate ? selectedCandidate.latitude : hasBrowserLocation ? currentLatitude : null;
      const serviceLongitude = useCandidate ? selectedCandidate.longitude : hasBrowserLocation ? currentLongitude : null;
      const locationSource: 'BROWSER' | 'GEOCODED' | null = useCandidate
        ? 'GEOCODED'
        : hasBrowserLocation
          ? 'BROWSER'
          : null;

      await onSubmit({
        title: title.trim(),
        description: description.trim(),
        tradeCode: tradeCode.length > 0 ? tradeCode : null,
        serviceLocation: serviceLocation.trim(),
        availability: '',
        photos: files,
        photosChanged,
        serviceLatitude: serviceLatitude !== null && Number.isFinite(serviceLatitude) ? serviceLatitude : null,
        serviceLongitude: serviceLongitude !== null && Number.isFinite(serviceLongitude) ? serviceLongitude : null,
        serviceAddressNormalized: useCandidate ? selectedCandidate.address : null,
        serviceLocationNotes: locationNotes.trim() || null,
        locationSource,
        preferredDaysOfWeek: sortScheduleDays(preferredDays),
        preferredHours: [...preferredHours].sort((a, b) => a - b),
        preferredTimeSlots,
      });
      return;
    }

    if (hasErrors) {
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});

    await onSubmit({
      title: title.trim(),
      description: description.trim(),
      tradeCode: tradeCode.length > 0 ? tradeCode : null,
      serviceLocation: serviceLocation.trim(),
      availability: availability.trim(),
      photos: files,
      photosChanged,
      serviceLatitude: hasBrowserLocation ? currentLatitude : null,
      serviceLongitude: hasBrowserLocation ? currentLongitude : null,
      serviceAddressNormalized: null,
      serviceLocationNotes: null,
      locationSource: null,
      preferredDaysOfWeek: [],
      preferredHours: [],
      preferredTimeSlots: [],
    });
  };

  /** US 4B (V116): alterna un día en la disponibilidad semanal. */
  const togglePreferredDay = (day: ScheduleDay) => {
    setFieldErrors((current) => ({ ...current, preferredDays: undefined }));
    setPreferredDays((current) =>
      current.includes(day)
        ? current.filter((value) => value !== day)
        : [...current, day],
    );
  };

  /**
   * US 4B (V116): elige la franja y descarta las horas fraccionadas: los
   * rangos no se solapan, así que las horas del turno anterior pierden
   * sentido al cambiarlo.
   */
  const togglePreferredTimeSlot = (slot: ServiceRequestTimeSlot) => {
    setFieldErrors((current) => ({ ...current, preferredTimeSlots: undefined }));
    setPreferredTimeSlots((current) => current.includes(slot)
      ? current.filter((value) => value !== slot)
      : [...current, slot]);
    setPreferredHours([]);
  };

  /** US 4B (V116): alterna una hora dentro de la franja elegida. */
  const togglePreferredHour = (hour: number) => {
    setPreferredHours((current) =>
      current.includes(hour)
        ? current.filter((value) => value !== hour)
        : [...current, hour],
    );
  };

  return (
    <>
      {apiError && (
        <div className="mt-4" role="alert">
          <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">
            {apiError}
          </div>
        </div>
      )}

      <form
        className="mt-6 space-y-5 rounded-card border border-brand-line bg-white p-6 shadow-sm"
        aria-label="Formulario de solicitud"
        onSubmit={handleSubmit}
        noValidate
      >
        {requireLocation && (
          <div
            data-testid="solicitud-geolocation-status"
            className={`rounded-md border px-4 py-3 text-sm ${
              locationStatus === 'ready'
                ? 'border-green-200 bg-green-50 text-green-800'
                : locationStatus === 'loading' || locationStatus === 'idle'
                  ? 'border-blue-200 bg-blue-50 text-blue-800'
                  : 'border-red-200 bg-red-50 text-red-800'
            }`}
          >
            {locationStatus === 'ready' ? (
              <p role="status" className="flex items-center gap-2 font-medium">
                <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                  <path
                    fillRule="evenodd"
                    d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.857-9.809a.75.75 0 00-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 10-1.06 1.061l2.5 2.5a.75.75 0 001.137-.089l4-5.5z"
                    clipRule="evenodd"
                  />
                </svg>
                Ubicación detectada automáticamente
              </p>
            ) : locationStatus === 'loading' || locationStatus === 'idle' ? (
              <p role="status" className="flex items-center gap-2 font-medium">
                <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                </svg>
                Obteniendo tu ubicación...
              </p>
            ) : (
              <div role="alert" className="space-y-2">
                <p className="font-semibold">No pudimos obtener tu ubicación</p>
                <p>
                  {locationErrorMessage ??
                    'Podés continuar con el buscador de direcciones o usar el ingreso manual.'}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setFieldErrors((current) => ({ ...current, location: undefined }));
                    void requestLocation();
                  }}
                  className="font-semibold text-red-700 underline hover:text-red-900"
                >
                  Reintentar detección de ubicación
                </button>
              </div>
            )}
          </div>
        )}

        {fieldErrors.location && (
          <p role="alert" className="text-xs font-medium text-red-600">
            {fieldErrors.location}
          </p>
        )}

        <Input
          id="solicitud-title"
          label="Título"
          required
          placeholder="Ej: Reparación de canilla monocomando"
          value={title}
          maxLength={MAX_TITLE_LENGTH}
          error={fieldErrors.title}
          disabled={isSubmitting}
          onChange={(event) => {
            setTitle(event.target.value);
            setFieldErrors((current) => ({ ...current, title: undefined }));
          }}
        />

        <div className="flex flex-col gap-1">
          <label htmlFor="solicitud-description" className="text-sm font-medium text-gray-700">
            Descripción del problema
            <span className="ml-0.5 text-red-600" aria-hidden="true">
              *
            </span>
          </label>
          <textarea
            id="solicitud-description"
            required
            rows={5}
            placeholder="Contanos qué necesita ser reparado o instalado"
            value={description}
            maxLength={MAX_DESCRIPTION_LENGTH}
            aria-invalid={fieldErrors.description ? true : undefined}
            disabled={isSubmitting}
            onChange={(event) => {
              setDescription(event.target.value);
              setFieldErrors((current) => ({ ...current, description: undefined }));
            }}
            className={`w-full rounded-md border px-3 py-2 text-sm text-gray-900 shadow-sm transition-colors placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-offset-0 disabled:cursor-not-allowed disabled:bg-gray-100 ${
              fieldErrors.description
                ? 'border-red-400 focus:border-red-500 focus:ring-red-300'
                : 'border-gray-300 focus:border-blue-500 focus:ring-blue-300'
            }`}
          />
          {fieldErrors.description ? (
            <p role="alert" className="text-xs font-medium text-red-600">
              {fieldErrors.description}
            </p>
          ) : null}
          <p className="text-xs text-gray-500" data-testid="description-counter">
            {description.length}/{MAX_DESCRIPTION_LENGTH}
          </p>
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="solicitud-trade" className="text-sm font-medium text-gray-700">
            Tipo de servicio / oficio
          </label>
          <select
            id="solicitud-trade"
            value={tradeCode ?? ''}
            disabled={isSubmitting || tradesStatus === 'loading'}
            onChange={(event) => setTradeCode(event.target.value)}
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm text-gray-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-300 focus:ring-offset-0 disabled:cursor-not-allowed disabled:bg-gray-100"
          >
            <option value="">Sin oficio específico</option>
            {trades.map((trade) => (
              <option key={trade.code} value={trade.code}>
                {trade.name}
              </option>
            ))}
          </select>
          {tradesStatus === 'loading' && (
            <p className="text-xs text-gray-500">Cargando oficios...</p>
          )}
          {tradesStatus === 'error' && (
            <p role="alert" className="text-xs font-medium text-red-600">
              {tradesError}
              {onReloadTrades && (
                <button
                  type="button"
                  onClick={onReloadTrades}
                  className="ml-2 font-semibold text-blue-700 hover:underline"
                >
                  Reintentar
                </button>
              )}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="solicitud-photos" className="text-sm font-medium text-gray-700">
              Fotos
            </label>
            <span className="text-xs text-gray-500">{files.length}/5 seleccionadas</span>
          </div>
          {existingPhotos && existingPhotos.length > 0 && !photosChanged && (
            <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {existingPhotos.map((photo) => (
                <li
                  key={`${photo.id}`}
                  className="overflow-hidden rounded-card border border-gray-200 bg-gray-50"
                >
                  <img
                    src={toMediaSrc(photo.imageUrl)}
                    alt={`Foto actual de la solicitud ${photo.displayOrder + 1}`}
                    className="h-36 w-full object-cover"
                  />
                  <p className="px-3 py-2 text-xs font-medium text-gray-500">Foto actual</p>
                </li>
              ))}
            </ul>
          )}
          <div
            data-testid="solicitud-photos-dropzone"
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            aria-disabled={isSubmitting}
            className={`rounded-md border-2 border-dashed p-2 transition-colors ${
              isDragging
                ? 'border-blue-500 bg-blue-50'
                : 'border-gray-200 bg-gray-50/60'
            } ${isSubmitting ? 'cursor-not-allowed opacity-70' : ''}`}
          >
            <input
              id="solicitud-photos"
              ref={fileInputRef}
              type="file"
              multiple
              accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
              disabled={isSubmitting}
              onChange={handleFileChange}
              className="block w-full cursor-pointer rounded-md border border-gray-300 bg-white p-2 text-sm text-gray-900 file:mr-3 file:rounded-md file:border-0 file:bg-blue-50 file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            />
            <p className="mt-2 text-xs text-gray-500">
              Arrastrá una foto acá, pegala con Ctrl+V o elegí un archivo.
            </p>
          </div>
          {existingPhotos && existingPhotos.length > 0 && (
            <p className="text-xs text-gray-500">
              Seleccionar reemplaza por completo el conjunto de fotos actuales.
            </p>
          )}
          <p className="text-xs text-gray-500">{PHOTOS_HINT}</p>
          {fieldErrors.photos && (
            <p role="alert" className="text-xs font-medium text-red-600">
              {fieldErrors.photos}
            </p>
          )}
        </div>

        {files.length > 0 && (
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {files.map((file, index) => (
              <li
                key={`${file.name}-${index}`}
                className="overflow-hidden rounded-card border border-gray-200 bg-gray-50"
              >
                <img
                  src={previewUrls[index]}
                  alt={`Previsualización de ${file.name}`}
                  className="h-36 w-full object-cover"
                />
                <div className="flex items-center justify-between gap-2 px-3 py-2">
                  <span className="truncate text-xs font-medium text-gray-500" title={file.name}>
                    {file.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveFile(index)}
                    disabled={isSubmitting}
                    aria-label={`Quitar ${file.name}`}
                    className="text-xs font-semibold text-red-700 hover:underline disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    Quitar
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}

        {isCreateMode ? (
          <div className="space-y-4">
            <div
              className="flex items-center gap-3 text-sm"
              data-testid="solicitud-address-mode"
            >
              <span className="font-medium text-gray-700">¿Cómo cargás la dirección?</span>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => {
                  setFieldErrors((current) => ({
                    ...current,
                    serviceLocation: undefined,
                  }));
                  setAddressMode(addressMode === 'search' ? 'manual' : 'search');
                }}
                className="font-semibold text-blue-700 underline hover:text-blue-900 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {addressMode === 'search'
                  ? 'Ingresar manualmente'
                  : 'Volver al buscador de direcciones'}
              </button>
            </div>

            {addressMode === 'search' ? (
              <div className="space-y-2">
                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="solicitud-province"
                    className="text-sm font-medium text-gray-700"
                  >
                    Provincia
                    <span className="ml-0.5 text-red-600" aria-hidden="true">
                      *
                    </span>
                  </label>
                  <select
                    id="solicitud-province"
                    data-testid="solicitud-province"
                    value={province}
                    disabled={isSubmitting}
                    onChange={(event) => {
                      setProvince(event.target.value);
                      setSelectedCandidate(null);
                    }}
                    className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 shadow-sm transition-colors focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-300 focus:ring-offset-0 disabled:cursor-not-allowed disabled:bg-gray-100"
                  >
                    {ARGENTINA_PROVINCES.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                  <p className="text-xs text-gray-500">
                    Elegí primero la provincia para acotar la búsqueda de direcciones.
                  </p>
                </div>

                <AddressAutocompleteInput
                  id="solicitud-address"
                  label="Ubicación del servicio"
                  value={serviceLocation}
                  province={province}
                  error={fieldErrors.serviceLocation}
                  disabled={isSubmitting}
                  onChange={(value) => {
                    setServiceLocation(value);
                    setSelectedCandidate(null);
                    setFieldErrors((current) => ({
                      ...current,
                      serviceLocation: undefined,
                    }));
                  }}
                  onSelect={(candidate) => {
                    setServiceLocation(candidate.address);
                    setSelectedCandidate(candidate);
                    setFieldErrors((current) => ({
                      ...current,
                      serviceLocation: undefined,
                    }));
                  }}
                />
              </div>
            ) : (
              <div className="space-y-2">
                <Input
                  id="solicitud-location"
                  label="Ubicación del servicio"
                  required
                  placeholder="Ej: Palermo, CABA"
                  value={serviceLocation}
                  maxLength={MAX_LOCATION_LENGTH}
                  error={fieldErrors.serviceLocation}
                  disabled={isSubmitting}
                  onChange={(event) => {
                    setServiceLocation(event.target.value);
                    setFieldErrors((current) => ({
                      ...current,
                      serviceLocation: undefined,
                    }));
                  }}
                />
                {requireLocation && locationStatus !== 'ready' && (
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => {
                      setFieldErrors((current) => ({ ...current, location: undefined }));
                      void requestLocation();
                    }}
                    className="text-xs font-semibold text-blue-700 underline hover:text-blue-900 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    Usar mi ubicación actual (GPS del navegador)
                  </button>
                )}
                {locationStatus === 'ready' && (
                  <p role="status" className="text-xs font-medium text-green-700">
                    Ubicación detectada automáticamente
                  </p>
                )}
              </div>
            )}

            <Input
              id="solicitud-location-notes"
              label="Apto / Timbre (opcional)"
              placeholder="Ej: Timbre 3B, blanco con portón gris"
              value={locationNotes}
              maxLength={MAX_LOCATION_LENGTH}
              error={fieldErrors.locationNotes}
              disabled={isSubmitting}
              onChange={(event) => {
                setLocationNotes(event.target.value);
                setFieldErrors((current) => ({ ...current, locationNotes: undefined }));
              }}
            />
          </div>
        ) : (
          <Input
            id="solicitud-location"
            label="Ubicación del servicio"
            required
            placeholder="Ej: Palermo, CABA"
            value={serviceLocation}
            maxLength={MAX_LOCATION_LENGTH}
            error={fieldErrors.serviceLocation}
            disabled={isSubmitting}
            onChange={(event) => {
              setServiceLocation(event.target.value);
              setFieldErrors((current) => ({ ...current, serviceLocation: undefined }));
            }}
          />
        )}

        {isCreateMode ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <fieldset className="flex flex-col gap-1">
              <legend className="text-sm font-medium text-gray-700">
                Días de la semana
                <span className="ml-0.5 text-red-600" aria-hidden="true">
                  *
                </span>
              </legend>
              <div
                className="grid grid-cols-2 gap-1 rounded-md border border-gray-300 px-3 py-2"
                data-testid="solicitud-preferred-days"
              >
                {SCHEDULE_DAYS.map((option) => (
                  <label
                    key={option.value}
                    htmlFor={`solicitud-day-${option.value}`}
                    className="flex items-center gap-2 text-sm text-gray-900"
                  >
                    <input
                      id={`solicitud-day-${option.value}`}
                      data-testid={`solicitud-day-${option.value}`}
                      type="checkbox"
                      name="solicitud-preferred-days"
                      value={option.value}
                      checked={preferredDays.includes(option.value)}
                      disabled={isSubmitting}
                      onChange={() => {
                        togglePreferredDay(option.value);
                      }}
                    />
                    {option.label}
                  </label>
                ))}
              </div>
              {fieldErrors.preferredDays ? (
                <p role="alert" className="text-xs font-medium text-red-600">
                  {fieldErrors.preferredDays}
                </p>
              ) : null}
            </fieldset>

            <fieldset className="flex flex-col gap-1">
              <legend className="text-sm font-medium text-gray-700">
                Franja horaria
                <span className="ml-0.5 text-red-600" aria-hidden="true">
                  *
                </span>
              </legend>
              <div className="flex flex-col gap-1 rounded-md border border-gray-300 px-3 py-2">
                {TIME_SLOT_OPTIONS.map((option) => (
                  <label
                    key={option.value}
                    htmlFor={`solicitud-slot-${option.value}`}
                    className="flex items-center gap-2 text-sm text-gray-900"
                  >
                    <input
                      id={`solicitud-slot-${option.value}`}
                      data-testid={`solicitud-slot-${option.value}`}
                      type="checkbox"
                      name="solicitud-preferred-time-slots"
                      value={option.value}
                      checked={preferredTimeSlots.includes(option.value)}
                      disabled={isSubmitting}
                      onChange={() => {
                        togglePreferredTimeSlot(option.value);
                      }}
                    />
                    {option.label}
                  </label>
                ))}
              </div>
              {fieldErrors.preferredTimeSlots ? (
                <p role="alert" className="text-xs font-medium text-red-600">
                  {fieldErrors.preferredTimeSlots}
                </p>
              ) : null}
            </fieldset>

            {preferredTimeSlots.length > 0 && (
              <fieldset className="flex flex-col gap-1 sm:col-span-2">
                <legend className="text-sm font-medium text-gray-700">
                  Horas específicas (opcional)
                </legend>
                <div
                  className="flex flex-wrap gap-2 rounded-md border border-gray-300 px-3 py-2"
                  data-testid="solicitud-preferred-hours"
                >
                  {[...new Set(preferredTimeSlots.flatMap((slot) => TIME_SLOT_HOURS[slot]))]
                    .sort((first, second) => first - second)
                    .map((hour) => (
                    <label
                      key={hour}
                      htmlFor={`solicitud-hour-${hour}`}
                      className="flex items-center gap-1.5 text-sm text-gray-900"
                    >
                      <input
                        id={`solicitud-hour-${hour}`}
                        data-testid={`solicitud-hour-${hour}`}
                        type="checkbox"
                        name="solicitud-preferred-hours"
                        value={hour}
                        checked={preferredHours.includes(hour)}
                        disabled={isSubmitting}
                        onChange={() => {
                          togglePreferredHour(hour);
                        }}
                      />
                      {getTimeSlotHoursLabel(hour)}
                    </label>
                  ))}
                </div>
                <p className="text-xs text-gray-500">
                  Dejalo vacío para la franja completa. Al cambiar de franja se
                  borra la selección.
                </p>
              </fieldset>
            )}
          </div>
        ) : (
          <Input
            id="solicitud-availability"
            label="Disponibilidad horaria"
            required
            placeholder="Ej: Lunes a viernes de 9 a 18"
            value={availability}
            maxLength={MAX_AVAILABILITY_LENGTH}
            error={fieldErrors.availability}
            disabled={isSubmitting}
            onChange={(event) => {
              setAvailability(event.target.value);
              setFieldErrors((current) => ({ ...current, availability: undefined }));
            }}
          />
        )}

        <div className="flex justify-end pt-2">
          <Button type="submit" variant="brand" isLoading={isSubmitting}>
            {isSubmitting ? submittingLabel : submitLabel}
          </Button>
        </div>
      </form>
    </>
  );
}
