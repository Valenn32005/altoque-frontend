/**
 * Índice de `/solicitudes`: resuelve la experiencia según el rol.
 */
import { useAuth } from '../hooks/useAuth';
import { MisSolicitudesPage } from './MisSolicitudesPage';
import { ProfessionalSolicitudesPage } from './ProfessionalSolicitudesPage';

export function SolicitudesIndexPage() {
  const { user } = useAuth();

  if (user?.role === 'PROFESSIONAL') {
    return <ProfessionalSolicitudesPage />;
  }

  return <MisSolicitudesPage />;
}
