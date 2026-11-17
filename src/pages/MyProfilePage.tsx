import { Navigate, useNavigate } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useMyClientProfile } from '../hooks/useMyClientProfile';
import { useMyProfessionalProfile } from '../hooks/useMyProfessionalProfile';
import { ClientProfileCard } from '../components/profile/ClientProfileCard';
import { ProfessionalProfileCard } from '../components/profile/ProfessionalProfileCard';
import { ClientProfileLoadingSkeleton } from '../components/profile/ClientProfileLoadingSkeleton';
import { ProfileSkeleton } from '../components/profile/ProfileSkeleton';
import { IdentityVerificationSummaryCard } from '../components/profile/IdentityVerificationSummaryCard';
import { Button } from '../components/ui/Button';

function MyClientProfileView() {
  const navigate = useNavigate();
  const { profile, isFetching, errorMessage, refetch } = useMyClientProfile();

  if (isFetching) {
    return <ClientProfileLoadingSkeleton />;
  }

  if (errorMessage || !profile) {
    return (
      <div
        role="alert"
        className="mx-auto max-w-xl rounded-card border border-brand-line bg-white p-8 text-center shadow-sm"
      >
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand-danger-tint text-brand-danger">
          <AlertTriangle className="h-7 w-7" aria-hidden="true" />
        </div>
        <h2 className="mt-4 font-heading text-xl font-bold text-brand-ink">
          Error al cargar el perfil
        </h2>
        <p className="mt-2 text-sm text-brand-muted">
          {errorMessage || 'No fue posible cargar tu perfil. Revisá tu conexión a internet.'}
        </p>
        <div className="mt-6 flex justify-center">
          <Button type="button" variant="primary" onClick={() => void refetch()}>
            Reintentar
          </Button>
        </div>
      </div>
    );
  }

  return (
    <ClientProfileCard
      profile={profile}
      isOwnProfile={true}
      onEdit={() => navigate('/mi-perfil/editar')}
    />
  );
}

function MyProfessionalProfileView() {
  const navigate = useNavigate();
  const { profile, isFetching, errorMessage, refetch } = useMyProfessionalProfile();

  if (isFetching) {
    return <ProfileSkeleton />;
  }

  if (errorMessage || !profile) {
    return (
      <div
        role="alert"
        className="mx-auto max-w-xl rounded-card border border-brand-line bg-white p-8 text-center shadow-sm"
      >
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand-danger-tint text-brand-danger">
          <AlertTriangle className="h-7 w-7" aria-hidden="true" />
        </div>
        <h2 className="mt-4 font-heading text-xl font-bold text-brand-ink">
          Error al cargar el perfil
        </h2>
        <p className="mt-2 text-sm text-brand-muted">
          {errorMessage || 'No fue posible cargar tu perfil. Revisá tu conexión a internet.'}
        </p>
        <div className="mt-6 flex justify-center">
          <Button type="button" variant="primary" onClick={() => void refetch()}>
            Reintentar
          </Button>
        </div>
      </div>
    );
  }

  return (
    <ProfessionalProfileCard
      profile={profile}
      onEdit={() => navigate('/mi-perfil/editar')}
      identityBanner={<IdentityVerificationSummaryCard />}
    />
  );
}

export function MyProfilePage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  if (user?.role === undefined) {
    return (
      <div className="mx-auto my-12 max-w-md rounded-card border border-brand-line bg-white p-8 text-center shadow-sm">
        <h2 className="mb-2 text-xl font-bold text-brand-ink">
          Para ver tu perfil necesitamos que vuelvas a iniciar sesión
        </h2>
        <p className="mb-6 text-sm text-brand-muted">
          Para acceder a esta sección se requiere actualizar los datos de tu sesión activa.
        </p>
        <button
          type="button"
          onClick={() => {
            logout();
            navigate('/login');
          }}
          className="w-full rounded-lg bg-brand-blue px-4 py-2.5 font-bold text-white transition-colors hover:bg-brand-blue-dark"
        >
          Iniciar sesión
        </button>
      </div>
    );
  }

  if (user.role === 'ADMIN') {
    return <Navigate to="/admin" replace />;
  }

  if (user.role === 'CLIENT') {
    return <MyClientProfileView />;
  }

  return <MyProfessionalProfileView />;
}
