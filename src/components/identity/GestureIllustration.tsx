import closedFist from '../../assets/identity/gesture-closed-fist.webp';
import openPalm from '../../assets/identity/gesture-open-palm.webp';
import pointingUp from '../../assets/identity/gesture-pointing-up.webp';
import thumbsUp from '../../assets/identity/gesture-thumbs-up.webp';
import victory from '../../assets/identity/gesture-victory.webp';
import type { IdentityVerificationGestureCode } from '../../types/identityVerification';

const GESTURE_IMAGES: Record<IdentityVerificationGestureCode, string> = {
  THUMBS_UP: thumbsUp,
  VICTORY: victory,
  OPEN_PALM: openPalm,
  POINTING_UP: pointingUp,
  CLOSED_FIST: closedFist,
};

export interface GestureIllustrationProps {
  readonly gestureCode: IdentityVerificationGestureCode | null;
  readonly label?: string | null;
  readonly className?: string;
}

/** US 34: imagen de ejemplo de una persona haciendo una selfie con el gesto indicado. */
export function GestureIllustration({
  gestureCode,
  label = null,
  className = 'h-36 w-36',
}: GestureIllustrationProps) {
  const src = gestureCode ? GESTURE_IMAGES[gestureCode] : undefined;

  return (
    <div
      className={`overflow-hidden rounded-3xl bg-brand-blue-tint ${className}`}
      data-testid="gesture-illustration"
      data-gesture={gestureCode ?? 'NONE'}
    >
      {src && (
        <img
          src={src}
          alt={label ? `Ejemplo del gesto: ${label}` : 'Ejemplo del gesto'}
          className="h-full w-full object-cover"
        />
      )}
    </div>
  );
}
