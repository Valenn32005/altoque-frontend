/**
 * Pantalla "Nueva solicitud" del cliente (US 5).
 * Formulario con oficio opcional del catálogo, descripción obligatoria,
 * fotos opcionales, ubicación y disponibilidad horaria.
 */
import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { useTradesCatalog } from '../hooks/useTradesCatalog';
import { useCreateSolicitud } from '../hooks/useCreateSolicitud';
import {
  MAX_DESCRIPTION_LENGTH,
  MAX_TITLE_LENGTH,
  MAX_LOCATION_LENGTH,
  MAX_AVAILABILITY_LENGTH,
  validateRequiredText,
  validateSolicitudFiles,
} from '../utils/solicitudValidation';

export const NEW_SOLICITUD_PATH = '/solicitudes/nueva';

interface FieldErrors {
  title?: string;
  description?: string;
  trade?: string;
  serviceLocation?: string;
  availability?: string;
  photos?: string;
}

const PHOTOS_HINT =
  'Opcional: entre 1 y 5 fotos (.jpg, .png o .jpeg) con un peso total de hasta 30 MB.';

export function NewSolicitudPage() {
  const tradesCatalog = useTradesCatalog();
  const { status, error, created, create } = useCreateSolicitud();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [tradeCode, setTradeCode] = useState('');
  const [serviceLocation, setServiceLocation] = useState('');
  const [availability, setAvailability] = useState('');
  const [files, setFiles] = useState<readonly File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<readonly string[]>([]);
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
      return;
    }

    const filesValidation = validateSolicitudFiles(selectedFiles);
    if (!filesValidation.valid) {
      replaceSelectedFiles([]);
      event.target.value = '';
      setFieldErrors((current) => ({
        ...current,
        photos: filesValidation.message ?? 'No se pudieron validar las fotos seleccionadas.',
      }));
      return;
    }

    replaceSelectedFiles(selectedFiles);
  };

  const handleRemoveFile = (index: number) => {
    replaceSelectedFiles(files.filter((_, fileIndex) => fileIndex !== index));
    setFieldErrors((current) => ({ ...current, photos: undefined }));

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const nextErrors: FieldErrors = {
      title: validateRequiredText(title, MAX_TITLE_LENGTH, 'El título').message,
      description:
        validateRequiredText(
          description,
          MAX_DESCRIPTION_LENGTH,
          'La descripción del problema',
          'f',
        ).message,
      serviceLocation:
        validateRequiredText(
          serviceLocation,
          MAX_LOCATION_LENGTH,
          'La ubicación del servicio',
          'f',
        ).message,
      availability:
        validateRequiredText(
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

    await create({
      title: title.trim(),
      description: description.trim(),
      tradeCode: tradeCode.length > 0 ? tradeCode : null,
      serviceLocation: serviceLocation.trim(),
      availability: availability.trim(),
      photos: files,
    });
  };

  if (status === 'success' && created) {
    return (
      <DashboardLayout>
        <div className="mx-auto max-w-xl rounded-card border border-brand-line bg-white p-8 text-center shadow-sm">
          <h1 className="font-heading text-2xl font-bold text-brand-ink">
            ¡Solicitud publicada!
          </h1>
          <p className="mt-3 text-sm text-brand-muted">
            La solicitud quedó en estado <strong>Abierta</strong> y ya está visible para los
            profesionales de la zona.
          </p>
          <p className="mt-4 rounded-mark bg-brand-ice px-4 py-3 text-sm font-semibold text-brand-ink">
            {created.title}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button variant="outline" onClick={() => window.history.back()}>
              Volver
            </Button>
            <Link to="/dashboard" data-testid="back-to-dashboard">
              <Button variant="brand">Ir al inicio</Button>
            </Link>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-2xl">
        <h1 className="font-heading text-2xl font-bold text-brand-ink">Nueva solicitud</h1>
        <p className="mt-1 text-sm text-brand-muted">
          Publicá tu solicitud para que profesionales de la zona puedan cotizarla.
        </p>

        {error && (
          <div className="mt-4" role="alert">
            <div className="rounded-mark border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">
              {error.message}
            </div>
          </div>
        )}

        <form
          className="mt-6 space-y-5 rounded-card border border-brand-line bg-white p-6 shadow-sm"
          aria-label="Formulario de nueva solicitud"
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
            disabled={status === 'submitting'}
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
              disabled={status === 'submitting'}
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
              value={tradeCode}
              disabled={status === 'submitting' || tradesCatalog.status === 'loading'}
              onChange={(event) => {
                setTradeCode(event.target.value);
                setFieldErrors((current) => ({ ...current, trade: undefined }));
              }}
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm text-gray-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-300 focus:ring-offset-0 disabled:cursor-not-allowed disabled:bg-gray-100"
            >
              <option value="">Sin oficio específico</option>
              {tradesCatalog.trades.map((trade) => (
                <option key={trade.code} value={trade.code}>
                  {trade.name}
                </option>
              ))}
            </select>
            {tradesCatalog.status === 'loading' && (
              <p className="text-xs text-gray-500">Cargando oficios...</p>
            )}
            {tradesCatalog.status === 'error' && tradesCatalog.error && (
              <p role="alert" className="text-xs font-medium text-red-600">
                {tradesCatalog.error}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="solicitud-photos" className="text-sm font-medium text-gray-700">
                Fotos
              </label>
              <span className="text-xs text-gray-500">
                {files.length}/{5} seleccionadas
              </span>
            </div>
            <input
              id="solicitud-photos"
              ref={fileInputRef}
              type="file"
              multiple
              accept=".jpg,.jpeg,.png,image/jpeg,image/png"
              disabled={status === 'submitting'}
              onChange={handleFileChange}
              className="block w-full cursor-pointer rounded-md border border-gray-300 bg-white p-2 text-sm text-gray-900 file:mr-3 file:rounded-md file:border-0 file:bg-blue-50 file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            />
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
                  className="overflow-hidden rounded-mark border border-gray-200 bg-gray-50"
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
                      disabled={status === 'submitting'}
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
            disabled={status === 'submitting'}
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
            disabled={status === 'submitting'}
            onChange={(event) => {
              setAvailability(event.target.value);
              setFieldErrors((current) => ({ ...current, availability: undefined }));
            }}
          />

          <div className="flex justify-end pt-2">
            <Button type="submit" variant="brand" isLoading={status === 'submitting'}>
              {status === 'submitting' ? 'Publicando...' : 'Publicar solicitud'}
            </Button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
}
