import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useCredentialDocument } from '../hooks/useCredentialDocument';
import { useProfessionalProfile } from '../hooks/useProfessionalProfile';
import { ProfileHeader } from '../components/profile/ProfileHeader';
import { SpecialtiesList } from '../components/profile/SpecialtiesList';
import { CredentialsCard } from '../components/profile/CredentialsCard';
import { RatingSummaryCard } from '../components/profile/RatingSummaryCard';
import { ReviewsList } from '../components/profile/ReviewsList';
import { PortfolioGallery } from '../components/profile/PortfolioGallery';
import { ProfileSkeleton } from '../components/profile/ProfileSkeleton';
import { ProfileErrorView } from '../components/profile/ProfileErrorView';
import { DocumentViewerModal } from '../components/profile/DocumentViewerModal';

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

  const {
    isLoading: isDocLoading,
    blobUrl,
    errorMessage: docErrorMessage,
    fetchDocument,
    closeDocument,
  } = useCredentialDocument();

  const [isDocModalOpen, setIsDocModalOpen] = useState(false);
  const [selectedCredentialTitle, setSelectedCredentialTitle] = useState('Comprobante de credencial');

  const handleBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
      return;
    }
    navigate('/');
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

  const isClient = user?.role === 'CLIENT';

  const handleViewDocument = (credentialId: string) => {
    const cred = profile.credentials.find((c) => c.id === credentialId);
    setSelectedCredentialTitle(cred?.title ?? 'Comprobante de credencial');
    setIsDocModalOpen(true);
    fetchDocument(profile.id, credentialId);
  };

  const handleCloseDocModal = () => {
    setIsDocModalOpen(false);
    closeDocument();
  };

  return (
    <div className="space-y-6">
      {isOwnProfile && profile.active === false && (
        <p
          role="status"
          className="rounded-mark border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900"
        >
          Tu perfil está inactivo. Los clientes no pueden verlo hasta que actives tu
          disponibilidad.
        </p>
      )}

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
          <CredentialsCard
            credentials={profile.credentials}
            professionalPublicId={isClient ? profile.id : undefined}
            onViewDocument={isClient ? handleViewDocument : undefined}
          />
          <RatingSummaryCard ratingSummary={profile.ratingSummary} />
        </div>
      </div>

      <DocumentViewerModal
        isOpen={isDocModalOpen}
        title={selectedCredentialTitle}
        blobUrl={blobUrl}
        isLoading={isDocLoading}
        errorMessage={docErrorMessage}
        onClose={handleCloseDocModal}
      />
    </div>
  );
}
