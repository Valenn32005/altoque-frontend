import { useNavigate, useParams } from 'react-router-dom';
import { useProfessionalProfile } from '../hooks/useProfessionalProfile';
import { ProfileHeader } from '../components/profile/ProfileHeader';
import { SpecialtiesList } from '../components/profile/SpecialtiesList';
import { CredentialsCard } from '../components/profile/CredentialsCard';
import { RatingSummaryCard } from '../components/profile/RatingSummaryCard';
import { ReviewsList } from '../components/profile/ReviewsList';
import { PortfolioGallery } from '../components/profile/PortfolioGallery';
import { ProfileSkeleton } from '../components/profile/ProfileSkeleton';
import { ProfileErrorView } from '../components/profile/ProfileErrorView';

export function ProfessionalProfilePage() {
  const { id } = useParams<{ id: string }>();
  const { profile, isLoading, error, refetch } = useProfessionalProfile(id);
  const navigate = useNavigate();

  const handleBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
      return;
    }
    navigate('/');
  };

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
      <ProfileHeader
        fullName={profile.fullName}
        profileImageUrl={profile.profileImageUrl}
        trades={profile.trades}
        ratingSummary={profile.ratingSummary}
        onBackClick={handleBack}
      />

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
