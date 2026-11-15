/**
 * Input de calificación por estrellas (1 a 5) accesible por teclado (US 6/7/25).
 *
 * Usa radios nativos dentro de un fieldset: la navegación con flechas y el
 * anuncio por lectores de pantalla salen gratis de la plataforma.
 */
import type { ChangeEvent } from 'react';

export interface StarRatingInputProps {
  readonly value: number | null;
  readonly onChange: (rating: number) => void;
  readonly disabled?: boolean;
  /** Nombre único del grupo de radios (dos modales no deben chocar). */
  readonly name: string;
}

const STAR_LABELS: Record<number, string> = {
  1: '1 estrella: muy malo',
  2: '2 estrellas: malo',
  3: '3 estrellas: regular',
  4: '4 estrellas: bueno',
  5: '5 estrellas: excelente',
};

export function StarRatingInput({
  value,
  onChange,
  disabled = false,
  name,
}: StarRatingInputProps) {
  const handleChange = (event: ChangeEvent<HTMLInputElement>): void => {
    const rating = Number(event.target.value);
    if (Number.isInteger(rating) && rating >= 1 && rating <= 5) {
      onChange(rating);
    }
  };

  return (
    <fieldset
      className="mt-1"
      data-testid={`star-rating-${name}`}
    >
      <legend className="text-sm font-medium text-brand-ink">
        Calificación
        <span className="ml-0.5 text-brand-red" aria-hidden="true">
          *
        </span>
        <span className="sr-only"> (obligatorio)</span>
      </legend>
      <div className="mt-2 flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((starIndex) => {
          const isChecked = value === starIndex;
          return (
            <label
              key={starIndex}
              title={STAR_LABELS[starIndex]}
              className={`cursor-pointer rounded p-1 transition-colors ${
                disabled ? 'cursor-not-allowed opacity-60' : 'hover:bg-amber-50'
              }`}
            >
              <input
                type="radio"
                name={name}
                value={starIndex}
                checked={isChecked}
                disabled={disabled}
                onChange={handleChange}
                aria-label={STAR_LABELS[starIndex]}
                aria-required="true"
                className="peer sr-only"
              />
              <svg
                className={`h-8 w-8 transition-colors ${
                  value !== null && starIndex <= value
                    ? 'text-amber-400 fill-amber-400 peer-focus-visible:ring-2 peer-focus-visible:ring-brand-green peer-focus-visible:ring-offset-2'
                    : 'text-gray-300 fill-gray-200 peer-focus-visible:ring-2 peer-focus-visible:ring-brand-green peer-focus-visible:ring-offset-2'
                } peer-checked:text-amber-400 peer-checked:fill-amber-400`}
                viewBox="0 0 20 20"
                aria-hidden="true"
              >
                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
              </svg>
            </label>
          );
        })}
        {value !== null && (
          <span className="ml-2 text-sm font-semibold text-brand-ink" data-testid={`star-rating-value-${name}`}>
            {value} / 5
          </span>
        )}
      </div>
    </fieldset>
  );
}
