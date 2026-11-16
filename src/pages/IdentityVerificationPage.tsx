import { Link } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { PageContainer } from '../components/ui/PageContainer';
import { Button } from '../components/ui/Button';
import { GestureChallengeCard } from '../components/identity/GestureChallengeCard';
import { IdentityImageUploader } from '../components/identity/IdentityImageUploader';
import { IdentityPrivacyNotice } from '../components/identity/IdentityPrivacyNotice';
import { IdentityVerificationResult } from '../components/identity/IdentityVerificationResult';
import { IdentityVerificationStatusCard } from '../components/identity/IdentityVerificationStatusCard';
import { EDIT_PROFILE_PATH } from '../constants/routes';
import { useIdentityVerification } from '../hooks/useIdentityVerification';
import { IDENTITY_IMAGE_KINDS } from '../types/identityVerification';
import type { IdentityVerificationUiError } from '../types/identityVerification';

function LoadingState() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Cargando verificación de identidad"
      className="grid gap-6 lg:grid-cols-[1fr_380px]"
    >
      <span className="sr-only">Cargando verificación de identidad...</span>
      <div className="h-96 animate-pulse rounded-card border border-brand-line bg-brand-ice/70" />
      <div className="h-64 animate-pulse rounded-card border border-brand-line bg-brand-ice/70" />
    </div>
  );
}

function ErrorState({
  error,
  onRetry,
}: {
  readonly error: IdentityVerificationUiError;
  readonly onRetry: () => void;
}) {
  const needsProfile = error.code === 'PROFESSIONAL_PROFILE_NOT_FOUND';
  const sessionExpired = error.code === 'UNAUTHORIZED';
  const forbidden = error.code === 'FORBIDDEN';

  return (
    <div
      role="alert"
      className="mx-auto max-w-xl rounded-card border border-brand-line bg-white p-8 text-center shadow-sm"
    >
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand-danger-tint text-brand-danger">
        <AlertTriangle className="h-7 w-7" aria-hidden="true" />
      </div>
      <h2 className="mt-4 font-heading text-xl font-bold text-brand-ink">
        No pudimos cargar la verificación
      </h2>
      <p className="mt-2 text-sm text-brand-muted">{error.message}</p>
      <div className="mt-6 flex justify-center gap-3">
        {needsProfile && (
          <Link
            to={EDIT_PROFILE_PATH}
            className="inline-flex min-h-[44px] items-center rounded-lg bg-brand-blue px-4 py-2 text-sm font-medium text-white hover:bg-brand-blue-dark"
          >
            Completar mi perfil
          </Link>
        )}
        {sessionExpired && (
          <Link
            to="/login"
            className="inline-flex min-h-[44px] items-center rounded-lg bg-brand-blue px-4 py-2 text-sm font-medium text-white hover:bg-brand-blue-dark"
          >
            Iniciar sesión
          </Link>
        )}
        {!needsProfile && !sessionExpired && !forbidden && (
          <Button type="button" variant="primary" onClick={onRetry}>
            Reintentar
          </Button>
        )}
      </div>
    </div>
  );
}

/** US 34: sección `/verificar-identidad` del Profesional. */
export function IdentityVerificationPage() {
  const {
    status,
    isLoading,
    error,
    submitError,
    isStartingChallenge,
    isSubmitting,
    result,
    secondsRemaining,
    challengeExpired,
    files,
    fileErrors,
    failedImageKinds,
    canSubmit,
    issueChallenge,
    setFile,
    removeFile,
    submit,
    refetch,
  } = useIdentityVerification();

  const showForm =
    status !== null &&
    status.status === 'NO_VERIFICADA' &&
    status.attemptsRemaining > 0;

  return (
    <DashboardLayout variant="professional">
      <PageContainer className="space-y-4">
        <header className="pt-1">
          <h1 className="font-heading text-[30px] font-bold leading-tight text-brand-ink">
            Verificar identidad
          </h1>
          <p className="mt-1.5 text-sm text-brand-muted">
            Confirmá quién sos con tu DNI y una selfie. Tu perfil mostrará la
            distinción «Identidad verificada».
          </p>
        </header>

        {isLoading ? (
          <LoadingState />
        ) : error && status === null ? (
          <ErrorState error={error} onRetry={() => void refetch()} />
        ) : status ? (
          <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
            <div className="order-2 space-y-4 lg:order-1">
              {result && <IdentityVerificationResult result={result} />}

              {error && (
                <p
                  role="alert"
                  className="text-sm font-medium text-brand-danger-ink"
                >
                  {error.message}
                </p>
              )}

              {showForm && (
                <form
                  aria-label="Fotos de verificación"
                  noValidate
                  onSubmit={(event) => {
                    event.preventDefault();
                    void submit();
                  }}
                  className="space-y-4"
                >
                  <div className="grid gap-4 sm:grid-cols-2">
                    {IDENTITY_IMAGE_KINDS.map((kind) => (
                      <div
                        key={kind}
                        className={
                          kind === 'SELFIE' ? 'sm:col-span-2' : undefined
                        }
                      >
                        <IdentityImageUploader
                          kind={kind}
                          file={files[kind]}
                          error={fileErrors[kind] ?? null}
                          disabled={isSubmitting}
                          highlighted={failedImageKinds.includes(kind)}
                          onSelect={setFile}
                          onRemove={removeFile}
                        />
                      </div>
                    ))}
                  </div>

                  <IdentityPrivacyNotice />

                  {submitError && (
                    <div
                      role="alert"
                      className="rounded-lg border border-brand-danger-line bg-brand-danger-tint p-3 text-sm text-brand-danger-ink"
                    >
                      <p>{submitError.message}</p>
                      {submitError.code === 'DNI_REQUIRED' && (
                        <Link
                          to={EDIT_PROFILE_PATH}
                          className="mt-1 inline-block font-semibold underline"
                        >
                          Ir a editar mi perfil
                        </Link>
                      )}
                      {submitError.code ===
                        'PROFESSIONAL_PROFILE_NOT_FOUND' && (
                        <Link
                          to={EDIT_PROFILE_PATH}
                          className="mt-1 inline-block font-semibold underline"
                        >
                          Completar mi perfil
                        </Link>
                      )}
                    </div>
                  )}

                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    isLoading={isSubmitting}
                    disabled={!canSubmit}
                    className="min-h-[44px] w-full sm:w-auto"
                  >
                    {isSubmitting ? 'Enviando…' : 'Enviar para verificar'}
                  </Button>
                  {!canSubmit && !isSubmitting && (
                    <p className="text-xs text-brand-muted">
                      Necesitás un gesto vigente y las tres fotos para enviar.
                    </p>
                  )}
                </form>
              )}
            </div>

            <div className="order-1 space-y-4 lg:order-2">
              <IdentityVerificationStatusCard
                status={status}
                showDescription={result === null}
              />
              {showForm && (
                <GestureChallengeCard
                  gestureCode={status.gestureCode}
                  gestureEmoji={status.gestureEmoji}
                  gestureLabel={status.gestureLabel}
                  secondsRemaining={secondsRemaining}
                  expired={challengeExpired}
                  isRefreshing={isStartingChallenge}
                  onRegenerate={() => void issueChallenge()}
                />
              )}
            </div>
          </div>
        ) : null}
      </PageContainer>
    </DashboardLayout>
  );
}
