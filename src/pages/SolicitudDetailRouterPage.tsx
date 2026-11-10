import { useAuth } from '../hooks/useAuth';
import { ProfessionalSolicitudDetailPage } from './ProfessionalSolicitudDetailPage';
import { ClientSolicitudDetailPage } from './ClientSolicitudDetailPage';

export function SolicitudDetailRouterPage() {
  const { user } = useAuth();

  if (user?.role === 'PROFESSIONAL') {
    return <ProfessionalSolicitudDetailPage />;
  }

  return <ClientSolicitudDetailPage />;
}
