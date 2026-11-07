/**
 * Avatar circular de la contraparte del chat (US 16). Delega en el avatar
 * reutilizable para mostrar la foto real o, si no hay, las iniciales.
 */
import { UserAvatar, getUserInitials } from '../ui/UserAvatar';
import type { UserAvatarSize } from '../ui/UserAvatar';

export interface ChatAvatarProps {
  readonly name: string;
  readonly imageUrl?: string | null;
  readonly size?: UserAvatarSize;
  readonly className?: string;
}

export function getChatInitials(name: string): string {
  return getUserInitials(name);
}

export function ChatAvatar({ name, imageUrl = null, size = 'md', className = '' }: ChatAvatarProps) {
  return (
    <UserAvatar
      name={name}
      imageUrl={imageUrl}
      size={size}
      className={className}
      testId="chat-avatar"
    />
  );
}
