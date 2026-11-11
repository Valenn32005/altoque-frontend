import { useNavigate, useParams } from 'react-router-dom';
import { useClientProfile } from '../hooks/useClientProfile';
import { useAuth } from '../hooks/useAuth';
import { ClientProfileCard } from '../components/profile/ClientProfileCard';
import { ClientProfileLoadingSkeleton } from '../components/profile/ClientProfileLoadingSkeleton';
import { ClientProfileErrorState } from '../components/profile/ClientProfileErrorState';

export interface ClientProfilePageProps {
  /**
   * Identificador opcional para testing directo sin depender de useParams.
   */
  clientId?: string;
}

export function ClientProfilePage({ clientId: propClientId }: ClientProfilePageProps) {
  const params = useParams<{ clientId: string }>();
  const navigate = useNavigate();
  const { user, isInitializing } = useAuth();

  const effectiveClientId = propClientId || params.clientId;
  const isOwnProfile =
    effectiveClientId === 'me' ||
    (user?.role === 'CLIENT' && effectiveClientId === String(user.id));

  const { isLoading, data, errorType, errorMessage, statusCode, retry } =
    useClientProfile(effectiveClientId, {
      useOwnProfile: isOwnProfile,
      autoFetch: !isInitializing,
    });

  const handleBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/');
    }
  };

  if (isInitializing) {
    return <ClientProfileLoadingSkeleton />;
  }

  const displayName =
    data?.fullName || (isOwnProfile ? 'Mi perfil' : effectiveClientId || 'Perfil');

  return (
    <div className="space-y-6">
      {/* Banner de contexto de la Historia de Usuario para Profesionales */}
      <nav aria-label="Miga de pan" className="flex items-center text-xs text-brand-muted">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="hover:text-brand-blue transition-colors"
        >
          Inicio
        </button>
        <span className="mx-2 text-gray-300">/</span>
        <span className="text-brand-muted">Clientes</span>
        <span className="mx-2 text-gray-300">/</span>
        <span className="font-semibold text-brand-ink truncate max-w-xs">
          {displayName}
        </span>
      </nav>

      {isLoading && <ClientProfileLoadingSkeleton />}

      {!isLoading && (errorType || !data) && (
        <ClientProfileErrorState
          errorType={errorType}
          errorMessage={errorMessage}
          statusCode={statusCode}
          isOwnProfile={isOwnProfile}
          onRetry={retry}
          onBack={handleBack}
        />
      )}

      {!isLoading && data && (
        <ClientProfileCard
          profile={data}
          isOwnProfile={isOwnProfile}
          onBack={handleBack}
          viewerRole={user?.role}
        />
      )}
    </div>
  );
}
