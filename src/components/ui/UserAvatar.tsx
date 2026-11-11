/**
 * Avatar circular reutilizable: muestra la foto de perfil cuando existe y
 * cae a las iniciales del nombre cuando no hay imagen.
 */
import { useEffect, useState } from 'react';
import { toMediaSrc } from '../../utils/mediaUrl';

export type UserAvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

export interface UserAvatarProps {
  readonly name: string;
  readonly imageUrl?: string | null;
  readonly size?: UserAvatarSize;
  readonly className?: string;
  readonly testId?: string;
}

const SIZE_CLASSES: Record<UserAvatarSize, string> = {
  xs: 'h-7 w-7 text-xs',
  sm: 'h-9 w-9 text-xs',
  md: 'h-11 w-11 text-sm',
  lg: 'h-12 w-12 text-base',
  xl: 'h-16 w-16 text-lg',
} as const;

export function getUserInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return 'AL';
  }
  return parts
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
}

export function UserAvatar({
  name,
  imageUrl = null,
  size = 'md',
  className = '',
  testId = 'user-avatar',
}: UserAvatarProps) {
  const sizeClasses = SIZE_CLASSES[size];
  const normalizedImageUrl = imageUrl?.trim();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [normalizedImageUrl]);

  if (normalizedImageUrl && !failed) {
    return (
      <img loading="eager"
        src={toMediaSrc(normalizedImageUrl)}
        alt=""
        data-testid={testId}
        onError={() => setFailed(true)}
        className={`flex-shrink-0 rounded-full object-cover ${sizeClasses} ${className}`}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      data-testid={testId}
      className={`flex flex-shrink-0 items-center justify-center rounded-full bg-brand-green-tint font-semibold text-brand-green ${sizeClasses} ${className}`}
    >
      {getUserInitials(name)}
    </span>
  );
}
