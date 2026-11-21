import { RefreshCw } from 'lucide-react';
import { Button } from '../ui/Button';
import type { IdentityVerificationGestureCode } from '../../types/identityVerification';
import { GestureIllustration } from './GestureIllustration';

export interface GestureChallengeCardProps {
  readonly gestureCode?: IdentityVerificationGestureCode | null;
  readonly gestureEmoji: string | null;
  readonly gestureLabel: string | null;
  readonly secondsRemaining: number | null;
  readonly expired: boolean;
  readonly isRefreshing?: boolean;
  readonly onRegenerate: () => void;
}

function formatRemaining(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

/** US 34: gesto vigente con emoji y etiqueta provistos por el backend (sin catálogo local). */
export function GestureChallengeCard({
  gestureCode = null,
  gestureEmoji,
  gestureLabel,
  secondsRemaining,
  expired,
  isRefreshing = false,
  onRegenerate,
}: GestureChallengeCardProps) {
  const hasGesture = gestureLabel !== null || gestureEmoji !== null;

  return (
    <section
      aria-labelledby="gesture-challenge-title"
      className={`rounded-card border border-brand-line bg-white p-6 shadow-sm ${
        expired ? 'opacity-70' : ''
      }`}
    >
      <h2
        id="gesture-challenge-title"
        className="font-heading text-lg font-bold text-brand-ink"
      >
        Tu gesto de verificación
      </h2>

      {hasGesture ? (
        <div className="mt-4 flex flex-col items-center text-center">
          {gestureCode ? (
            <GestureIllustration
              gestureCode={gestureCode}
              label={gestureLabel}
            />
          ) : (
            <span
              className="flex h-36 w-36 items-center justify-center rounded-3xl bg-brand-blue-tint text-6xl"
              aria-hidden="true"
            >
              {gestureEmoji}
            </span>
          )}
          <p className="mt-4 text-base font-bold text-brand-ink">
            {gestureLabel}
          </p>
          <p className="mt-0.5 text-sm text-brand-muted">
            Imitá este gesto en tu selfie
          </p>
          {secondsRemaining !== null && !expired && (
            <p
              role="timer"
              className="mt-1 text-sm font-semibold text-brand-blue-dark"
            >
              Vence en {formatRemaining(secondsRemaining)}
            </p>
          )}
        </div>
      ) : (
        <p className="mt-3 text-sm text-brand-muted">
          Generá un gesto para poder adjuntar tu selfie de verificación.
        </p>
      )}

      {expired && (
        <p
          role="status"
          className="mt-4 rounded-lg border border-brand-warning-line bg-brand-warning-tint px-3 py-2 text-sm font-medium text-brand-warning-ink"
        >
          El gesto venció. Generá uno nuevo para continuar.
        </p>
      )}

      {(expired || !hasGesture) && (
        <div className="mt-4">
          <Button
            type="button"
            variant="primary"
            isLoading={isRefreshing}
            onClick={onRegenerate}
            className="min-h-[44px]"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            {hasGesture ? 'Generar nuevo gesto' : 'Generar gesto'}
          </Button>
        </div>
      )}
    </section>
  );
}
