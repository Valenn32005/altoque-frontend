/**
 * Formulario compartido de publicación/edición de solicitudes (US 5 y US 17).
 * El componente maneja validación client-side por campo, fotos con previews
 * y el envío; la página decide la acción (crear o editar).
 */
import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import type { ServiceRequestPhoto } from '../../types/solicitud';
import {
  MAX_AVAILABILITY_LENGTH,
  MAX_DESCRIPTION_LENGTH,
  MAX_LOCATION_LENGTH,
  MAX_TITLE_LENGTH,
  validateRequiredText,
  validateSolicitudFiles,
} from '../../utils/solicitudValidation';

export interface SolicitudFormValues {
  readonly title: string;
  readonly description: string;
  readonly tradeCode: string | null;
  readonly serviceLocation: string;
  readonly availability: string;
  readonly photos: readonly File[];
  /** US 17: true si el usuario reemplazó el conjunto adjunto de fotos. */
  readonly photosChanged: boolean;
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
  readonly onSubmit: (values: SolicitudFormValues) => Promise<void>;
}

interface FieldErrors {
  title?: string;
  description?: string;
  serviceLocation?: string;
  availability?: string;
  photos?: string;
}

const PHOTOS_HINT =
  'Opcional: hasta 5 fotos (.jpg, .png o .jpeg) con un peso total de hasta 30 MB.';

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
  onSubmit,
}: SolicitudFormProps) {
  const [title, setTitle] = useState(initialValues?.title ?? '');
  const [description, setDescription] = useState(initialValues?.description ?? '');
  const [tradeCode, setTradeCode] = useState(initialValues?.tradeCode ?? '');
  const [serviceLocation, setServiceLocation] = useState(initialValues?.serviceLocation ?? '');
  const [availability, setAvailability] = useState(initialValues?.availability ?? '');
  const [files, setFiles] = useState<readonly File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<readonly string[]>([]);
  const [photosChanged, setPhotosChanged] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const previewUrlsRef = useRef<readonly string[]>([]);

  useEffect(() => {
    return () => {
      previewUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      previewUrlsRef.current = [];
    };
  }, []);

  const replaceSelectedFiles = (nextFiles: readonly File[]) => {
    previewUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));

    const nextPreviewUrls = nextFiles.map((file) => URL.createObjectURL(file));
    previewUrlsRef.current = nextPreviewUrls;

    setFiles(nextFiles);
    setPreviewUrls(nextPreviewUrls);
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(event.target.files ?? []);
    setFieldErrors((current) => ({ ...current, photos: undefined }));

    if (selectedFiles.length === 0) {
      replaceSelectedFiles([]);
      setPhotosChanged(false);
      return;
    }

    const filesValidation = validateSolicitudFiles(selectedFiles);
    if (!filesValidation.valid) {
      replaceSelectedFiles([]);
      setPhotosChanged(false);
      event.target.value = '';
      setFieldErrors((current) => ({
        ...current,
        photos: filesValidation.message ?? 'No se pudieron validar las fotos seleccionadas.',
      }));
      return;
    }

    replaceSelectedFiles(selectedFiles);
    setPhotosChanged(true);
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
      serviceLocation: validateRequiredText(
        serviceLocation,
        MAX_LOCATION_LENGTH,
        'La ubicación del servicio',
        'f',
      ).message,
      availability: validateRequiredText(
        availability,
        MAX_AVAILABILITY_LENGTH,
        'La disponibilidad horaria',
        'f',
      ).message,
    };

    const filesValidation = validateSolicitudFiles(files);
    if (!filesValidation.valid) {
      nextErrors.photos = filesValidation.message;
    }

    const hasErrors = Object.values(nextErrors).some((message) => message !== undefined);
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
    });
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
                    src={photo.imageUrl}
                    alt={`Foto actual de la solicitud ${photo.displayOrder + 1}`}
                    className="h-36 w-full object-cover"
                  />
                  <p className="px-3 py-2 text-xs font-medium text-gray-500">Foto actual</p>
                </li>
              ))}
            </ul>
          )}
          <input
            id="solicitud-photos"
            ref={fileInputRef}
            type="file"
            multiple
            accept=".jpg,.jpeg,.png,image/jpeg,image/png"
            disabled={isSubmitting}
            onChange={handleFileChange}
            className="block w-full cursor-pointer rounded-md border border-gray-300 bg-white p-2 text-sm text-gray-900 file:mr-3 file:rounded-md file:border-0 file:bg-blue-50 file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          />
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

        <div className="flex justify-end pt-2">
          <Button type="submit" variant="brand" isLoading={isSubmitting}>
            {isSubmitting ? submittingLabel : submitLabel}
          </Button>
        </div>
      </form>
    </>
  );
}
