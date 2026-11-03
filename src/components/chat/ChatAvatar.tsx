/**
 * Avatar circular con iniciales para el chat (US 16).
 */
export interface ChatAvatarProps {
  readonly name: string;
  readonly size?: 'sm' | 'md' | 'lg';
  readonly className?: string;
}

const SIZE_CLASSES = {
  sm: 'h-9 w-9 text-xs',
  md: 'h-11 w-11 text-sm',
  lg: 'h-12 w-12 text-base',
} as const;

export function getChatInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return 'AL';
  }
  return parts
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
}

export function ChatAvatar({ name, size = 'md', className = '' }: ChatAvatarProps) {
  return (
    <span
      aria-hidden="true"
      data-testid="chat-avatar"
      className={`flex flex-shrink-0 items-center justify-center rounded-full bg-brand-green-tint font-semibold text-brand-green ${SIZE_CLASSES[size]} ${className}`}
    >
      {getChatInitials(name)}
    </span>
  );
}
