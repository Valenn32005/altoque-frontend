import { useRef, useState } from 'react';
import { Link, useInRouterContext } from 'react-router-dom';
import { useMyPortfolio } from '../hooks/useMyPortfolio';
import { PortfolioCounter } from '../components/portfolio/PortfolioCounter';
import { PortfolioUploadForm } from '../components/portfolio/PortfolioUploadForm';
import { PortfolioPhotoCard } from '../components/portfolio/PortfolioPhotoCard';
import { PortfolioEmptyState } from '../components/portfolio/PortfolioEmptyState';
import { PortfolioErrorMessage } from '../components/portfolio/PortfolioErrorMessage';
import { PortfolioLoadingState } from '../components/portfolio/PortfolioLoadingState';
import { DeleteConfirmationDialog } from '../components/portfolio/DeleteConfirmationDialog';
import type { PortfolioItem } from '../types/professional';
import type {
  CreatePortfolioItemRequest,
  PortfolioErrorCode,
  PortfolioUiError,
  UpdatePortfolioItemRequest,
} from '../types/portfolio';

const FALLBACK_MESSAGES: Record<PortfolioErrorCode, string> = {
  VALIDATION_ERROR: 'Revisá los datos ingresados e intentá nuevamente.',
  UNAUTHORIZED: 'Sesión no válida. Iniciá sesión nuevamente.',
  FORBIDDEN: 'Esta sección es exclusiva para profesionales.',
  NOT_FOUND: 'El recurso solicitado no existe.',
  LIMIT_REACHED: 'Ya alcanzaste el límite de 5 fotos.',
  FILE_TOO_LARGE: 'El archivo supera el tamaño máximo permitido de 5 MB.',
  INVALID_FORMAT: 'Formato no válido. Solo se admiten JPG, JPEG o PNG.',
  NETWORK_ERROR: 'No se pudo conectar con el servidor.',
  SERVER_ERROR: 'Ocurrió un error en el servidor.',
  UNKNOWN: 'Ocurrió un error inesperado.',
};

const STATUS_TO_CODE: Partial<Record<number, PortfolioErrorCode>> = {
  400: 'VALIDATION_ERROR',
  401: 'UNAUTHORIZED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  409: 'LIMIT_REACHED',
  413: 'FILE_TOO_LARGE',
  415: 'INVALID_FORMAT',
};

function getDisplayError(error: PortfolioUiError): PortfolioUiError {
  const code = STATUS_TO_CODE[error.statusCode ?? 0] ?? error.code;
  const fallbackMessage = FALLBACK_MESSAGES[code] ?? FALLBACK_MESSAGES.UNKNOWN;

  if (code === 'UNAUTHORIZED' || code === 'FORBIDDEN') {
    return { ...error, code, message: fallbackMessage };
  }

  return {
    ...error,
    code,
    message: error.message.trim().length > 0 ? error.message : fallbackMessage,
  };
}

export function MyPortfolioPage() {
  const {
    items,
    isLoading,
    error,
    operation,
    refetch,
    addItem,
    updateItem,
    deleteItem,
    reorderItems,
    clearError,
  } = useMyPortfolio();

  const isInRouter = useInRouterContext();
  const uploadInputRef = useRef<HTMLInputElement | null>(null);
  const [itemToDelete, setItemToDelete] = useState<PortfolioItem | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const displayError = error ? getDisplayError(error) : null;
  const isUploading = operation?.type === 'upload';
  const isCardBusy = operation !== null;
  const isDeletingSelectedItem =
    itemToDelete !== null &&
    operation?.type === 'delete' &&
    operation.itemId === itemToDelete.id;

  const handleUpload = async (input: CreatePortfolioItemRequest): Promise<boolean> => {
    clearError();
    setSuccessMessage(null);
    const success = await addItem(input);
    if (success) {
      setSuccessMessage('Foto subida correctamente.');
    }
    return success;
  };

  const handleUpdate = async (
    id: string,
    payload: UpdatePortfolioItemRequest,
  ): Promise<boolean> => {
    setSuccessMessage(null);
    const success = await updateItem(id, payload);
    if (success) {
      setSuccessMessage('Textos actualizados correctamente.');
    }
    return success;
  };

  const handleMove = async (id: string, direction: 'left' | 'right') => {
    const currentIndex = items.findIndex((item) => item.id === id);
    if (currentIndex < 0) {
      return;
    }

    const targetIndex = direction === 'left' ? currentIndex - 1 : currentIndex + 1;
    if (targetIndex < 0 || targetIndex >= items.length) {
      return;
    }

    const orderedIds = items.map((item) => item.id);
    [orderedIds[currentIndex], orderedIds[targetIndex]] = [
      orderedIds[targetIndex],
      orderedIds[currentIndex],
    ];

    setSuccessMessage(null);
    const success = await reorderItems(orderedIds);
    if (success) {
      setSuccessMessage('Orden actualizado correctamente.');
    }
  };

  const handleUploadClick = () => {
    uploadInputRef.current?.focus();
  };

  const handleConfirmDelete = async () => {
    if (!itemToDelete) {
      return;
    }

    setSuccessMessage(null);
    const success = await deleteItem(itemToDelete.id);
    if (success) {
      setItemToDelete(null);
      setSuccessMessage('Foto eliminada correctamente.');
    }
  };

  return (
    <div className="space-y-6">
      <nav aria-label="Breadcrumb" className="text-sm text-brand-muted">
        <ol className="flex flex-wrap items-center gap-2">
          <li>
            {isInRouter ? (
              <Link to="/" className="font-medium text-brand-blue hover:underline">
                Inicio
              </Link>
            ) : (
              <a href="/" className="font-medium text-brand-blue hover:underline">
                Inicio
              </a>
            )}
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="font-semibold text-brand-ink">
            Mi Portfolio
          </li>
        </ol>
      </nav>

      <header>
        <h1 className="font-heading text-3xl font-bold text-brand-ink">Mi Portfolio</h1>
        <p className="mt-2 max-w-2xl text-sm text-brand-muted">
          Mostrá tus mejores trabajos. Podés cargar hasta 5 fotos, editar sus textos y
          ordenarlas como prefieras.
        </p>
      </header>

      {successMessage && (
        <p
          role="status"
          aria-live="polite"
          className="rounded-mark border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900"
        >
          {successMessage}
        </p>
      )}

      {isLoading ? (
        <PortfolioLoadingState />
      ) : displayError && items.length === 0 ? (
        <PortfolioErrorMessage
          error={displayError}
          onRetry={() => {
            void refetch();
          }}
        />
      ) : (
        <>
          <PortfolioCounter count={items.length} />

          {displayError && (
            <PortfolioErrorMessage
              error={displayError}
              onRetry={() => {
                void refetch();
              }}
            />
          )}

          <PortfolioUploadForm
            currentCount={items.length}
            isUploading={isUploading}
            onUpload={handleUpload}
            onError={clearError}
            inputRef={uploadInputRef}
          />

          {items.length === 0 ? (
            <PortfolioEmptyState onUploadClick={handleUploadClick} />
          ) : (
            <section aria-labelledby="portfolio-photos-title" className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h2
                  id="portfolio-photos-title"
                  className="font-heading text-xl font-bold text-brand-ink"
                >
                  Mis fotos
                </h2>
                <span className="text-sm text-brand-muted">
                  {items.length} de 5 fotos
                </span>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((item, index) => (
                  <PortfolioPhotoCard
                    key={item.id}
                    item={item}
                    canMoveLeft={index > 0}
                    canMoveRight={index < items.length - 1}
                    isBusy={isCardBusy}
                    onUpdate={handleUpdate}
                    onDeleteRequest={setItemToDelete}
                    onMoveLeft={(itemId) => handleMove(itemId, 'left')}
                    onMoveRight={(itemId) => handleMove(itemId, 'right')}
                  />
                ))}
              </div>
            </section>
          )}
        </>
      )}

      {itemToDelete && (
        <DeleteConfirmationDialog
          item={itemToDelete}
          isDeleting={isDeletingSelectedItem}
          onCancel={() => setItemToDelete(null)}
          onConfirm={() => {
            void handleConfirmDelete();
          }}
        />
      )}
    </div>
  );
}
