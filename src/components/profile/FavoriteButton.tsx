import React from 'react';
import { Heart } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useFavorite } from '../../hooks/useFavorite';

export interface FavoriteButtonProps {
  professionalId: string;
  professionalName?: string;
  variant?: 'icon' | 'badge' | 'full';
  className?: string;
  onToggleSuccess?: (isFavorite: boolean) => void;
  onToggleError?: (error: string) => void;
}

export function FavoriteButton({
  professionalId,
  professionalName,
  variant = 'icon',
  className = '',
  onToggleSuccess,
  onToggleError,
}: FavoriteButtonProps) {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  // Los hooks siempre se invocan en el mismo orden, antes de cualquier return condicional.
  const { isFavorite, isToggling, toggleFavorite } = useFavorite(professionalId);

  // Solo visible para usuarios no autenticados (orienta al login) o clientes autenticados.
  // Usuarios con otro rol (ej. PROFESIONAL) no deben ver la acción de favorito.
  if (isAuthenticated && user?.role !== 'CLIENT') {
    return null;
  }

  const handleClick = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();

    if (!isAuthenticated || !user) {
      navigate('/login');
      return;
    }

    try {
      const result = await toggleFavorite();
      onToggleSuccess?.(result);
    } catch (err: unknown) {
      const errorMessage =
        err instanceof Error ? err.message : 'Error al actualizar favorito';
      onToggleError?.(errorMessage);
    }
  };

  const actionText = isFavorite ? 'Quitar de favoritos' : 'Agregar a favoritos';
  const accessibleLabel = professionalName
    ? isFavorite
      ? `Quitar a ${professionalName} de favoritos`
      : `Agregar a ${professionalName} a favoritos`
    : actionText;

  const baseStyles =
    'inline-flex items-center justify-center transition-colors focus:outline-none focus:ring-2 focus:ring-brand-red focus:ring-offset-2';

  const variantStyles =
    variant === 'icon'
      ? 'h-10 w-10 rounded-full border'
      : 'gap-2 rounded-full border px-4 py-2 text-sm font-semibold';

  const stateStyles = isFavorite
    ? 'border-brand-red/30 bg-brand-danger-tint text-brand-red hover:bg-brand-red-tint'
    : 'border-brand-line bg-white text-brand-muted hover:border-brand-red/40 hover:bg-brand-red-tint hover:text-brand-red';

  const disabledStyles = isToggling ? 'opacity-70 cursor-not-allowed' : '';

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={isToggling}
      aria-pressed={isFavorite}
      aria-label={accessibleLabel}
      aria-busy={isToggling}
      title={accessibleLabel}
      className={`${baseStyles} ${variantStyles} ${stateStyles} ${disabledStyles} ${className}`}
    >
      <Heart
        className={`h-5 w-5 transition-transform ${
          isFavorite ? 'fill-brand-red text-brand-red scale-110' : 'text-current'
        }`}
        aria-hidden="true"
      />
      {variant !== 'icon' && <span>{isFavorite ? 'En favoritos' : 'Guardar'}</span>}
    </button>
  );
}

export default FavoriteButton;
