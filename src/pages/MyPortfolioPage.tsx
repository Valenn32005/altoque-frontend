import { useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { useMyPortfolio } from '../hooks/useMyPortfolio';
import { PortfolioUploadForm } from '../components/portfolio/PortfolioUploadForm';
import { PortfolioWorkCard } from '../components/portfolio/PortfolioWorkCard';
import { PortfolioPhotosDialog } from '../components/portfolio/PortfolioPhotosDialog';
import { PortfolioEmptyState } from '../components/portfolio/PortfolioEmptyState';
import { PortfolioErrorMessage } from '../components/portfolio/PortfolioErrorMessage';
import { PortfolioLoadingState } from '../components/portfolio/PortfolioLoadingState';
import { DeleteConfirmationDialog } from '../components/portfolio/DeleteConfirmationDialog';
import type { PortfolioDeletionTarget } from '../components/portfolio/DeleteConfirmationDialog';
import type { PortfolioPhoto, PortfolioWork } from '../types/professional';
import type {
  CreatePortfolioWorkRequest,
  PortfolioErrorCode,
  PortfolioUiError,
  UpdatePortfolioWorkRequest,
} from '../types/portfolio';
import { MAX_PORTFOLIO_WORKS } from '../utils/portfolioValidation';
import { PageContainer } from '../components/ui/PageContainer';

const FALLBACK_MESSAGES: Record<PortfolioErrorCode, string> = {
  VALIDATION_ERROR: 'Revisá los datos ingresados e intentá nuevamente.',
  UNAUTHORIZED: 'Sesión no válida. Iniciá sesión nuevamente.',
  FORBIDDEN: 'Esta sección es exclusiva para profesionales.',
  NOT_FOUND: 'El recurso solicitado no existe.',
  LIMIT_REACHED: 'Ya alcanzaste el límite de 4 trabajos o 5 fotos por trabajo.',
  FILE_TOO_LARGE: 'El archivo supera el tamaño máximo permitido de 5 MB.',
  INVALID_FORMAT: 'Formato no válido. Solo se admiten JPG, JPEG, PNG o WEBP.',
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

type PendingDeletion =
  | { readonly kind: 'work'; readonly work: PortfolioWork }
  | {
      readonly kind: 'photo';
      readonly work: PortfolioWork;
      readonly photo: PortfolioPhoto;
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

function toDeletionTarget(pending: PendingDeletion): PortfolioDeletionTarget {
  if (pending.kind === 'work') {
    return { kind: 'work', workTitle: pending.work.title };
  }

  const sortedPhotos = [...pending.work.photos].sort(
    (first, second) => first.displayOrder - second.displayOrder,
  );
  const position = sortedPhotos.findIndex((photo) => photo.id === pending.photo.id) + 1;

  return {
    kind: 'photo',
    workTitle: pending.work.title,
    photoPosition: position > 0 ? position : 1,
  };
}

export function MyPortfolioPage() {
  const {
    works,
    isLoading,
    error,
    operation,
    refetch,
    addWork,
    addPhoto,
    updateWork,
    deleteWork,
    deletePhoto,
    reorderWorks,
    reorderPhotos,
    clearError,
  } = useMyPortfolio();

  const uploadInputRef = useRef<HTMLInputElement | null>(null);
  const [pendingDeletion, setPendingDeletion] = useState<PendingDeletion | null>(null);
  const [managingWorkId, setManagingWorkId] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const displayError = error ? getDisplayError(error) : null;
  const isUploading = operation?.type === 'upload';
  const isCardBusy = operation !== null;
  const totalPhotos = works.reduce((total, work) => total + work.photos.length, 0);
  const remainingSlots = Math.max(MAX_PORTFOLIO_WORKS - works.length, 0);
  const managedWork = managingWorkId
    ? works.find((work) => work.id === managingWorkId) ?? null
    : null;
  const isDeletingSelectedItem =
    pendingDeletion !== null &&
    ((pendingDeletion.kind === 'work' &&
      operation?.type === 'delete' &&
      operation.workId === pendingDeletion.work.id) ||
      (pendingDeletion.kind === 'photo' &&
        operation?.type === 'deletePhoto' &&
        operation.workId === pendingDeletion.work.id &&
        operation.photoId === pendingDeletion.photo.id));

  const handleCreateWork = async (
    input: CreatePortfolioWorkRequest,
  ): Promise<boolean> => {
    clearError();
    setSuccessMessage(null);
    const success = await addWork(input);
    if (success) {
      setSuccessMessage('Trabajo creado correctamente.');
    }
    return success;
  };

  const handleAddPhoto = async (workId: string, file: File): Promise<boolean> => {
    clearError();
    setSuccessMessage(null);
    const success = await addPhoto(workId, { file });
    if (success) {
      setSuccessMessage('Foto agregada correctamente.');
    }
    return success;
  };

  const handleUpdateWork = async (
    workId: string,
    payload: UpdatePortfolioWorkRequest,
  ): Promise<boolean> => {
    setSuccessMessage(null);
    const success = await updateWork(workId, payload);
    if (success) {
      setSuccessMessage('Textos actualizados correctamente.');
    }
    return success;
  };

  const handleMoveWork = async (workId: string, direction: 'left' | 'right') => {
    const currentIndex = works.findIndex((work) => work.id === workId);
    if (currentIndex < 0) {
      return;
    }

    const targetIndex = direction === 'left' ? currentIndex - 1 : currentIndex + 1;
    if (targetIndex < 0 || targetIndex >= works.length) {
      return;
    }

    const orderedIds = works.map((work) => work.id);
    [orderedIds[currentIndex], orderedIds[targetIndex]] = [
      orderedIds[targetIndex],
      orderedIds[currentIndex],
    ];

    setSuccessMessage(null);
    const success = await reorderWorks(orderedIds);
    if (success) {
      setSuccessMessage('Orden de trabajos actualizado correctamente.');
    }
  };

  const handleMovePhoto = async (
    workId: string,
    photoId: string,
    direction: 'left' | 'right',
  ) => {
    const work = works.find((candidate) => candidate.id === workId);
    if (!work) {
      return;
    }

    const sortedPhotos = [...work.photos].sort(
      (first, second) => first.displayOrder - second.displayOrder,
    );
    const currentIndex = sortedPhotos.findIndex((photo) => photo.id === photoId);
    if (currentIndex < 0) {
      return;
    }

    const targetIndex = direction === 'left' ? currentIndex - 1 : currentIndex + 1;
    if (targetIndex < 0 || targetIndex >= sortedPhotos.length) {
      return;
    }

    const orderedIds = sortedPhotos.map((photo) => photo.id);
    [orderedIds[currentIndex], orderedIds[targetIndex]] = [
      orderedIds[targetIndex],
      orderedIds[currentIndex],
    ];

    setSuccessMessage(null);
    const success = await reorderPhotos(workId, orderedIds);
    if (success) {
      setSuccessMessage('Orden de fotos actualizado correctamente.');
    }
  };

  const handleUploadClick = () => {
    const input = uploadInputRef.current;
    if (!input) {
      return;
    }

    input.focus();
    input.click();
  };

  const handleConfirmDelete = async () => {
    if (!pendingDeletion) {
      return;
    }

    setSuccessMessage(null);

    if (pendingDeletion.kind === 'work') {
      const workId = pendingDeletion.work.id;
      const success = await deleteWork(workId);
      if (success) {
        setPendingDeletion(null);
        if (managingWorkId === workId) {
          setManagingWorkId(null);
        }
        setSuccessMessage('Trabajo eliminado correctamente.');
      }
      return;
    }

    const success = await deletePhoto(
      pendingDeletion.work.id,
      pendingDeletion.photo.id,
    );
    if (success) {
      setPendingDeletion(null);
      setSuccessMessage('Foto eliminada correctamente.');
    }
  };

  return (
    <DashboardLayout variant="professional">
      <PageContainer className="space-y-4">
        <header className="pt-1">
          <h1 className="font-heading text-[30px] font-bold leading-tight text-brand-ink">
            Mi portfolio
          </h1>
          <p className="mt-1.5 text-sm text-brand-muted">
            {works.length} de {MAX_PORTFOLIO_WORKS} trabajos · {totalPhotos}{' '}
            {totalPhotos === 1 ? 'foto' : 'fotos'}. Los cambios se ven al instante en tu
            perfil público.
          </p>
        </header>

        {successMessage && (
          <p
            role="status"
            aria-live="polite"
            className="inline-flex rounded-[10px] bg-brand-green-tint px-4 py-2.5 text-sm font-medium text-brand-green-dark"
          >
            {successMessage}
          </p>
        )}

        {isLoading ? (
          <PortfolioLoadingState />
        ) : displayError && works.length === 0 ? (
          <PortfolioErrorMessage
            error={displayError}
            onRetry={() => {
              void refetch();
            }}
          />
        ) : (
          <>
            <PortfolioUploadForm
              currentWorkCount={works.length}
              isUploading={isUploading}
              onUpload={handleCreateWork}
              onError={clearError}
              inputRef={uploadInputRef}
            />

            {displayError && (
              <PortfolioErrorMessage
                error={displayError}
                onRetry={() => {
                  void refetch();
                }}
              />
            )}

            {works.length === 0 ? (
              <PortfolioEmptyState onUploadClick={handleUploadClick} />
            ) : (
              <section aria-label="Fotos del portfolio">
                <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
                  {works.map((work, index) => (
                    <PortfolioWorkCard
                      key={work.id}
                      work={work}
                      canMoveLeft={index > 0}
                      canMoveRight={index < works.length - 1}
                      isBusy={isCardBusy}
                      onUpdate={handleUpdateWork}
                      onDeleteRequest={(targetWork) =>
                        setPendingDeletion({ kind: 'work', work: targetWork })
                      }
                      onMoveLeft={(workId) => {
                        void handleMoveWork(workId, 'left');
                      }}
                      onMoveRight={(workId) => {
                        void handleMoveWork(workId, 'right');
                      }}
                      onManagePhotos={(targetWork) => setManagingWorkId(targetWork.id)}
                    />
                  ))}

                  {Array.from({ length: remainingSlots }, (_, index) => (
                    <button
                      key={`add-slot-${index}`}
                      type="button"
                      aria-label="Agregar foto"
                      onClick={handleUploadClick}
                      className="flex h-full min-h-[220px] flex-col items-center justify-center gap-1 rounded-[18px] border-2 border-dashed border-brand-line bg-brand-ice/40 text-brand-muted transition-colors hover:border-brand-cyan hover:bg-brand-ice hover:text-brand-blue focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
                    >
                      <Plus className="h-6 w-6" aria-hidden="true" />
                      <span className="text-xs font-medium">Agregar foto</span>
                    </button>
                  ))}
                </div>
              </section>
            )}
          </>
        )}

        {managedWork && (
          <PortfolioPhotosDialog
            work={managedWork}
            isBusy={isCardBusy}
            onClose={() => setManagingWorkId(null)}
            onAddPhoto={handleAddPhoto}
            onDeletePhotoRequest={(targetWork, photo) =>
              setPendingDeletion({ kind: 'photo', work: targetWork, photo })
            }
            onMovePhotoLeft={(workId, photoId) => {
              void handleMovePhoto(workId, photoId, 'left');
            }}
            onMovePhotoRight={(workId, photoId) => {
              void handleMovePhoto(workId, photoId, 'right');
            }}
            onError={clearError}
          />
        )}

        {pendingDeletion && (
          <DeleteConfirmationDialog
            target={toDeletionTarget(pendingDeletion)}
            isDeleting={isDeletingSelectedItem}
            onCancel={() => setPendingDeletion(null)}
            onConfirm={() => {
              void handleConfirmDelete();
            }}
          />
        )}
      </PageContainer>
    </DashboardLayout>
  );
}
