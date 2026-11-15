/**
 * Modal de calificación y reseña (US 6, US 7 y US 25).
 *
 * En el flujo de calificación automática (pendientes al cerrar el servicio) las
 * estrellas son OBLIGATORIAS (1 a 5) y la reseña es opcional (máx. 500). El envío
 * se habilita solo con estrellas elegidas; con `dismissible` falso no se puede
 * cerrar el modal (sin cancelar, sin ESC, sin click afuera) y el foco queda
 * atrapado dentro del diálogo. El envío lo ejecuta el hook del padre: este
 * componente solo comunica el error del backend, el estado de carga y las
 * acciones de publicar.
 */
import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent, FormEvent, KeyboardEvent } from 'react';
import { Button } from '../ui/Button';
import { StarRatingInput } from './StarRatingInput';
import { RatingJobCard, type RatingJobInfo } from './RatingJobCard';
import type { SubmitRatingPayload } from '../../types/rating';
import { RATING_MAX_COMMENT_LENGTH } from '../../types/rating';

export interface RatingModalProps {
  /** Título del modal, ej. "Calificar profesional". */
  readonly title: string;
  /** Contexto de a quién se califica, ej. "Vas a calificar a Juan Pérez por...". */
  readonly contextText: string;
  /**
   * Referencia del trabajo que se está calificando. Se muestra como tarjeta
   * debajo del contexto para evitar calificaciones cruzadas.
   */
  readonly job?: RatingJobInfo | null;
  /** Aviso de visibilidad de la reseña (pública o solo para colegas). */
  readonly visibilityNotice: string;
  readonly isSubmitting: boolean;
  readonly apiError?: string | null;
  /** Texto alternativo del botón principal (ej. "Publicar comentario"). */
  readonly submitLabel?: string;
  readonly cancelLabel?: string;
  /** `false` para el modal obligatorio (pendiente al cerrar): sin cancelar ni ESC. */
  readonly dismissible?: boolean;
  readonly onCancel: () => void;
  readonly onSubmit: (payload: SubmitRatingPayload) => void;
}

export const MANDATORY_RATING_MESSAGE = 'La calificación por estrellas es obligatoria.';

export function RatingModal({
  title,
  contextText,
  job,
  visibilityNotice,
  isSubmitting,
  apiError,
  submitLabel = 'Publicar calificación',
  cancelLabel = 'Cancelar',
  dismissible = true,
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

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (event.key === 'Escape') {
      if (dismissible) {
        event.preventDefault();
        onCancel();
      }
      return;
    }

    if (event.key === 'Tab') {
      const container = dialogCardRef.current;
      if (container === null) {
        return;
      }
      const focusables = container.querySelectorAll<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
      );
      if (focusables.length === 0) {
        return;
      }
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && (active === first || active === container)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    }
  };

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
    if (rating === null) {
      // Flujo obligatorio: las estrellas son obligatorias (1 a 5); la reseña
      // sigue siendo opcional.
      setEmptyError(MANDATORY_RATING_MESSAGE);
      return null;
    }
    setEmptyError(null);
    return {
      rating,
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
    <div
      data-testid="rating-overlay"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
    >
      <div
        ref={dialogCardRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="rating-dialog-title"
        aria-describedby="rating-dialog-context"
        onKeyDown={handleKeyDown}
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

        {job !== null && job !== undefined && <RatingJobCard {...job} />}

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
            {dismissible && (
              <Button
                type="button"
                variant="outline"
                onClick={onCancel}
                className="min-h-[44px]"
              >
                {cancelLabel}
              </Button>
            )}
            <Button
              type="submit"
              variant="brand"
              isLoading={isSubmitting}
              disabled={isSubmitting || rating === null}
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
