/**
 * Avatar circular de la contraparte del chat (US 16). Delega en el avatar
 * reutilizable para mostrar la foto real o, si no hay, las iniciales.
 */
import { UserAvatar, getUserInitials } from '../ui/UserAvatar';
import type { UserAvatarSize } from '../ui/UserAvatar';
import { ProfessionalPhoto } from '../plans/ProfessionalPhoto';

export interface ChatAvatarProps {
  readonly name: string;
  readonly imageUrl?: string | null;
  readonly size?: UserAvatarSize;
  readonly className?: string;
  /** Insignias del profesional contraparte (US 30 y US 34). */
  readonly badge?: 'PRO' | 'MAX' | null;
  readonly identityVerified?: boolean | null;
  /** Rol activo: las iniciales van en azul para el profesional y en verde para el cliente. */
  readonly role?: string;
}

export function getChatInitials(name: string): string {
  return getUserInitials(name);
}

export function ChatAvatar({
  name,
  imageUrl = null,
  size = 'md',
  className = '',
  badge = null,
  identityVerified = null,
  role,
}: ChatAvatarProps) {
  const photoSize = size === 'xs' || size === 'sm' ? 'sm' : size === 'xl' ? 'lg' : 'md';
  return (
    <ProfessionalPhoto badge={badge} identityVerified={identityVerified} size={photoSize}>
      <UserAvatar
        name={name}
        imageUrl={imageUrl}
        size={size}
        className={className}
        testId="chat-avatar"
        tone={role === 'PROFESSIONAL' ? 'blue' : 'green'}
      />
    </ProfessionalPhoto>
  );
}
