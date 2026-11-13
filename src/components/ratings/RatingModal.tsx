/**
 * Modal de calificación y reseña (US 6, US 7 y US 25).
 *
 * Estrellas y reseña (≤ 500 caracteres, con contador) son opcionales de forma
 * independiente; no se puede enviar el formulario vacío. El envío lo ejecuta
 * el hook del padre: este componente solo comunica el error del backend, el
 * estado de carga y las acciones de cancelar/publicar.
 */
import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { Button } from '../ui/Button';
import { StarRatingInput } from './StarRatingInput';
import type { SubmitRatingPayload } from '../../types/rating';
import { RATING_MAX_COMMENT_LENGTH } from '../../types/rating';

export interface RatingModalProps {
  /** Título del modal, ej. "Calificar profesional". */
  readonly title: string;
  /** Contexto de a quién se califica, ej. "Vas a calificar a Juan Pérez por...". */
  readonly contextText: string;
  /** Aviso de visibilidad de la reseña (pública o solo para colegas). */
  readonly visibilityNotice: string;
  readonly isSubmitting: boolean;
  readonly apiError?: string | null;
  /** Texto alternativo del botón principal (ej. "Publicar comentario"). */
  readonly submitLabel?: string;
  readonly cancelLabel?: string;
  readonly onCancel: () => void;
  readonly onSubmit: (payload: SubmitRatingPayload) => void;
}

export const EMPTY_RATING_MESSAGE =
  'No podés enviar una calificación vacía: elegí estrellas o escribí una reseña.';

export function RatingModal({
  title,
  contextText,
  visibilityNotice,
  isSubmitting,
  apiError,
  submitLabel = 'Publicar calificación',
  cancelLabel = 'Cancelar',
  onCancel,
  onSubmit,
}: RatingModalProps) {
  const [rating, setRating] = useState<number | null>(null);
  const [comment, setComment] = useState('');
  const [emptyError, setEmptyError] = useState<string | null>(null);

  const dialogCardRef = useRef<HTMLDivElement | null>(null);
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);
  const submittingRef = useRef(isSubmitting);

  submittingRef.current = isSubmitting;

  useEffect(() => {
    previouslyFocusedRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialogCardRef.current
      ?.querySelector<HTMLInputElement>('input[type="radio"]')
      ?.focus();

    return () => {
      const previousElement = previouslyFocusedRef.current;
      if (previousElement?.isConnected) {
        previousElement.focus();
      }
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCancel();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [onCancel]);

  const handleCommentChange = (event: ChangeEvent<HTMLTextAreaElement>): void => {
    setComment(event.target.value);
    if (emptyError !== null) {
      setEmptyError(null);
    }
  };

  const handleRatingChange = (nextRating: number): void => {
    setRating(nextRating);
    if (emptyError !== null) {
      setEmptyError(null);
    }
  };

  const buildPayload = (): SubmitRatingPayload | null => {
    const trimmedComment = comment.trim();
    if (rating === null && trimmedComment.length === 0) {
      setEmptyError(EMPTY_RATING_MESSAGE);
      return null;
    }
    setEmptyError(null);
    return {
      ...(rating !== null ? { rating } : {}),
      ...(trimmedComment.length > 0 ? { comment: trimmedComment } : {}),
    };
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    if (submittingRef.current) {
      return;
    }
    const payload = buildPayload();
    if (payload === null) {
      return;
    }
    onSubmit(payload);
  };

  const handleRetry = (): void => {
    if (submittingRef.current) {
      return;
    }
    const payload = buildPayload();
    if (payload === null) {
      return;
    }
    onSubmit(payload);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div
        ref={dialogCardRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="rating-dialog-title"
        aria-describedby="rating-dialog-context"
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-card border border-brand-line bg-white p-6 shadow-lg"
      >
        <h2
          id="rating-dialog-title"
          className="font-heading text-lg font-bold text-brand-ink"
        >
          {title}
        </h2>
        <p id="rating-dialog-context" className="mt-2 text-sm text-brand-muted">
          {contextText}
        </p>

        {isSubmitting && (
          <p role="status" className="mt-3 text-sm font-medium text-brand-muted">
            Hay una publicación en progreso. Si cerrás ahora, el resultado se
            descartará.
          </p>
        )}

        {apiError !== null && apiError !== undefined && (
          <div role="alert" className="mt-3">
            <div className="rounded-md border border-brand-red/30 bg-brand-red-tint px-3 py-2 text-sm font-medium text-brand-red">
              {apiError}
            </div>
            <div className="mt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleRetry}
                disabled={isSubmitting}
              >
                Reintentar
              </Button>
            </div>
          </div>
        )}

        <form className="mt-4 space-y-4" onSubmit={handleSubmit} noValidate>
          <StarRatingInput
            name="rating-modal"
            value={rating}
            onChange={handleRatingChange}
            disabled={isSubmitting}
          />

          <div>
            <label
              htmlFor="rating-comment"
              className="text-sm font-medium text-brand-ink"
            >
              Reseña (opcional)
            </label>
            <textarea
              id="rating-comment"
              placeholder="Contá cómo fue la experiencia"
              value={comment}
              disabled={isSubmitting}
              maxLength={RATING_MAX_COMMENT_LENGTH}
              rows={4}
              onChange={handleCommentChange}
              className="mt-1 block w-full rounded-card border border-brand-line bg-white px-3 py-2 text-sm text-brand-ink placeholder:text-brand-muted focus:border-brand-green focus:outline-none focus:ring-2 focus:ring-brand-green disabled:opacity-60"
            />
            <p className="mt-1 text-right text-xs text-brand-muted" data-testid="rating-comment-counter">
              {comment.length}/{RATING_MAX_COMMENT_LENGTH}
            </p>
            {emptyError !== null && (
              <p role="alert" className="mt-1 text-xs font-medium text-brand-red" data-testid="rating-empty-error">
                {emptyError}
              </p>
            )}
          </div>

          <p className="rounded-md bg-brand-muted/10 px-3 py-2 text-xs text-brand-ink" data-testid="rating-visibility-notice">
            {visibilityNotice}
          </p>

          <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={onCancel}
              className="min-h-[44px]"
            >
              {cancelLabel}
            </Button>
            <Button
              type="submit"
              variant="brand"
              isLoading={isSubmitting}
              className="min-h-[44px]"
            >
              {isSubmitting ? 'Publicando...' : submitLabel}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
