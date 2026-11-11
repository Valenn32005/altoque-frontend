import { useState } from 'react';
import { Flag } from 'lucide-react';
import { Button, type ButtonProps } from '../ui/Button';
import { useAuth } from '../../hooks/useAuth';
import type { ReportTarget } from '../../types/reports';
import { ReportUserModal } from './ReportUserModal';

export interface ReportUserButtonProps {
  target: ReportTarget;
  targetFullName?: string;
  className?: string;
  size?: ButtonProps['size'];
}

export function ReportUserButton({
  target,
  targetFullName,
  className = '',
  size = 'sm',
}: ReportUserButtonProps) {
  let auth: ReturnType<typeof useAuth> | null = null;
  try {
    auth = useAuth();
  } catch {
    auth = null;
  }
  const user = auth?.user ?? null;
  const isInitializing = auth?.isInitializing ?? false;

  const [isOpen, setIsOpen] = useState(false);

  // 1. Si está cargando la sesión o el usuario no está autenticado, no se muestra
  if (isInitializing || !user) {
    return null;
  }

  // 2. Administradores no reportan desde fichas públicas
  if (user.role === 'ADMIN') {
    return null;
  }

  // 3. Verificación de perfil propio agnóstica del rol activo
  if (target.type === 'client') {
    const rawId = target.clientId;
    if (String(rawId) === 'me' || rawId === user.id) {
      return null;
    }
    if (!Number.isInteger(rawId) || rawId <= 0) {
      return null;
    }
  } else if (target.type === 'professional') {
    const rawProfId = target.professionalId?.trim();
    if (!rawProfId || rawProfId === 'me') {
      return null;
    }
    if (user.professionalId && user.professionalId === rawProfId) {
      return null;
    }
  }

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size={size}
        onClick={() => setIsOpen(true)}
        className={`inline-flex items-center gap-1.5 text-brand-ink hover:text-brand-red hover:border-brand-red/30 transition-colors ${className}`}
        aria-label={targetFullName ? `Reportar a ${targetFullName}` : 'Reportar usuario'}
      >
        <Flag className="h-4 w-4 text-brand-red" aria-hidden="true" />
        <span>Reportar usuario</span>
      </Button>

      {isOpen && (
        <ReportUserModal
          isOpen={isOpen}
          onClose={() => setIsOpen(false)}
          target={target}
          targetFullName={targetFullName}
        />
      )}
    </>
  );
}
