import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useProfessionalProfile } from '../hooks/useProfessionalProfile';
import { ProfileHeader } from '../components/profile/ProfileHeader';
import { SpecialtiesList } from '../components/profile/SpecialtiesList';
import { CredentialsCard } from '../components/profile/CredentialsCard';
import { RatingSummaryCard } from '../components/profile/RatingSummaryCard';
import { ReviewsList } from '../components/profile/ReviewsList';
import { PortfolioGallery } from '../components/profile/PortfolioGallery';
import { ProfileSkeleton } from '../components/profile/ProfileSkeleton';
import { ProfileErrorView } from '../components/profile/ProfileErrorView';
import { ProBadge } from '../components/plans/ProBadge';

export function ProfessionalProfilePage() {
  const { id } = useParams<{ id: string }>();
  const { user, isInitializing } = useAuth();
  const isOwnProfile =
    user?.role === 'PROFESSIONAL' &&
    (id === 'me' || (Boolean(id) && user.professionalId === id));
  const { profile, isLoading, error, refetch } = useProfessionalProfile(id, {
    useOwnProfile: isOwnProfile,
    autoFetch: !isInitializing,
  });
  const navigate = useNavigate();

  const handleBack = () => {
    navigate(-1);
  };

  if (isInitializing) {
    return <ProfileSkeleton />;
  }

  if (isLoading) {
    return <ProfileSkeleton />;
  }

  if (error || !profile) {
    return (
      <ProfileErrorView
        errorType={error?.type ?? 'NOT_FOUND'}
        errorMessage={error?.message}
        onRetry={refetch}
        onBack={() => navigate('/')}
      />
    );
  }

  return (
    <div className="space-y-6">
      {isOwnProfile && profile.active === false && (
        <p
          role="status"
          className="rounded-card border border-brand-warning-line bg-brand-warning-tint px-4 py-3 text-sm font-medium text-brand-warning-ink"
        >
          Tu perfil está inactivo. Los clientes no pueden verlo hasta que actives tu
          disponibilidad.
        </p>
      )}

      <div className="flex justify-center">
        <ProBadge badge={profile.badge} />
      </div>

      <ProfileHeader
        professionalId={profile.id ?? id}
        fullName={profile.fullName}
        profileImageUrl={profile.profileImageUrl}
        description={profile.description}
        trades={profile.trades}
        ratingSummary={profile.ratingSummary}
        visitCost={profile.visitCost}
        identityVerified={profile.identityVerified}
        badge={profile.badge}
        onBackClick={handleBack}
      />
      {user?.role === 'CLIENT' && profile.id && (
        <Link
          to={`/solicitudes/nueva?profesional=${encodeURIComponent(profile.id)}`}
          className="inline-flex w-fit items-center justify-center gap-2 rounded-lg bg-brand-green px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-green-dark focus:outline-none focus:ring-2 focus:ring-brand-green focus:ring-offset-2"
        >
          Enviar oferta de trabajo
        </Link>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <SpecialtiesList specialties={profile.specialties} />
          <ReviewsList
            reviews={profile.recentReviews}
            ratingSummary={profile.ratingSummary}
          />
          <PortfolioGallery portfolio={profile.portfolio} />
        </div>

        <div className="space-y-6">
          <CredentialsCard credentials={profile.credentials} />
          <RatingSummaryCard ratingSummary={profile.ratingSummary} />
        </div>
      </div>
    </div>
  );
}
