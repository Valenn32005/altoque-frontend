import { useCallback, useMemo, useState } from 'react';
import { useMyClientProfile } from '../../hooks/useMyClientProfile';
import { useMyProfessionalProfile } from '../../hooks/useMyProfessionalProfile';
import { useTradesCatalog } from '../../hooks/useTradesCatalog';
import { useProfessionalBankAccount } from '../../hooks/useProfessionalBankAccount';
import { onboardingService } from '../../services/onboardingService';
import type { OnboardingProfileSummary, OnboardingRole, OnboardingSubmission } from '../../types/onboarding';
import { OnboardingWizard } from './OnboardingWizard';

export interface OnboardingFlowProps {
  role: OnboardingRole;
  /** Se invoca cuando el backend confirmó la finalización y terminó la animación de cierre. */
  onFinished: () => void;
  /** Cancelar el registro: el contenedor decide qué hacer (p. ej. cerrar sesión). */
  onCancel?: () => void;
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return 'No pudimos completar tu onboarding. Intentá nuevamente.';
}

function buildClientSummary(
  profile: ReturnType<typeof useMyClientProfile>['profile']
): OnboardingProfileSummary | null {
  if (!profile) {
    return null;
  }
  return {
    fullName: profile.fullName,
    photoUrl: profile.avatarUrl,
    tradeNames: [],
    tradeCodes: [],
  };
}

function buildProfessionalSummary(
  profile: ReturnType<typeof useMyProfessionalProfile>['profile']
): OnboardingProfileSummary | null {
  if (!profile) {
    return null;
  }
  return {
    fullName: profile.fullName,
    photoUrl: profile.profileImageUrl,
    tradeNames: profile.trades.map((trade) => trade.name),
    visitCost: profile.visitCost ?? null,
    tradeCodes: profile.trades
      .map((trade) => trade.code)
      .filter((code): code is string => typeof code === 'string' && code.length > 0),
  };
}

function ClientOnboardingFlow({ onFinished, onCancel }: Pick<OnboardingFlowProps, 'onFinished' | 'onCancel'>) {
  const { profile, isFetching, errorMessage, updateProfile, uploadPhoto, refetch } = useMyClientProfile();
  const [isFinalizing, setIsFinalizing] = useState(false);
  const [finalizeError, setFinalizeError] = useState<string | null>(null);

  const summary = useMemo(() => buildClientSummary(profile), [profile]);

  const handleSubmit = useCallback(
    async (values: OnboardingSubmission): Promise<boolean> => {
      if (isFinalizing) {
        return false;
      }
      setIsFinalizing(true);
      setFinalizeError(null);

      try {
        const profileUpdated = await updateProfile({
          full_name: values.fullName,
          ...(values.visitCost !== null ? { visit_cost: values.visitCost } : {}),
        });
        if (!profileUpdated) {
          return false;
        }

        if (values.photoFile) {
          const photoUpdated = await uploadPhoto(values.photoFile);
          if (!photoUpdated) {
            return false;
          }
        }

        await onboardingService.completeOnboarding();
        return true;
      } catch (error) {
        setFinalizeError(getErrorMessage(error));
        return false;
      } finally {
        setIsFinalizing(false);
      }
    },
    [isFinalizing, updateProfile, uploadPhoto]
  );

  return (
    <OnboardingWizard
      role="CLIENT"
      profile={summary}
      isLoadingProfile={isFetching && !profile}
      loadError={!profile ? errorMessage : null}
      onRetryProfile={() => void refetch()}
      tradesState={{
        trades: [],
        status: 'success',
        error: null,
        reload: () => undefined,
      }}
      isSubmitting={isFinalizing}
      submitError={summary ? (finalizeError ?? errorMessage) : finalizeError}
      onSubmit={handleSubmit}
      onFinished={onFinished}
      onCancel={onCancel}
    />
  );
}

function ProfessionalOnboardingFlow({ onFinished, onCancel }: Pick<OnboardingFlowProps, 'onFinished' | 'onCancel'>) {
  const { profile, isFetching, errorMessage, updateProfile, changeTrades, uploadPhoto, refetch } =
    useMyProfessionalProfile();
  const { trades, status: tradesStatus, error: tradesError, reload: reloadTrades } = useTradesCatalog();
  const bankAccountState = useProfessionalBankAccount();
  const [isFinalizing, setIsFinalizing] = useState(false);
  const [finalizeError, setFinalizeError] = useState<string | null>(null);

  const summary = useMemo(() => buildProfessionalSummary(profile), [profile]);

  const handleSubmit = useCallback(
    async (values: OnboardingSubmission): Promise<boolean> => {
      if (isFinalizing) {
        return false;
      }
      setIsFinalizing(true);
      setFinalizeError(null);

      try {
        // Cambiar los oficios exige firmar la declaración jurada: se guardan por el endpoint que
        // la registra, y el resto del perfil se actualiza sin tocarlos.
        if (values.tradeCodes !== null) {
          if (!values.tradeDeclarationAccepted) {
            setFinalizeError('Debés aceptar la declaración jurada para los oficios elegidos.');
            return false;
          }
          const tradesChanged = await changeTrades(values.tradeCodes, true);
          if (!tradesChanged) {
            return false;
          }
        }

        const profileUpdated = await updateProfile({
          full_name: values.fullName,
          ...(values.visitCost !== null ? { visit_cost: values.visitCost } : {}),
          // Zona de cobertura capturada en el paso 5 (solo activada → se envía).
          ...(values.coverage !== null
            ? {
                coverage_latitude: values.coverage.latitude,
                coverage_longitude: values.coverage.longitude,
                coverage_radius_km: values.coverage.radiusKm,
              }
            : {}),
        });
        if (!profileUpdated) {
          return false;
        }

        if (values.photoFile) {
          const photoUpdated = await uploadPhoto(values.photoFile);
          if (!photoUpdated) {
            return false;
          }
        }

        if (values.bankAccount !== null) {
          const bankAccountSaved = await bankAccountState.save(values.bankAccount);
          if (bankAccountSaved === null) {
            setFinalizeError(
              bankAccountState.saveError?.message ??
                'No pudimos guardar tu cuenta bancaria. Revisá los datos e intentá nuevamente.'
            );
            return false;
          }
        }

        await onboardingService.completeOnboarding();
        return true;
      } catch (error) {
        setFinalizeError(getErrorMessage(error));
        return false;
      } finally {
        setIsFinalizing(false);
      }
    },
    [isFinalizing, updateProfile, changeTrades, uploadPhoto, bankAccountState.save, bankAccountState.saveError]
  );

  return (
    <OnboardingWizard
      role="PROFESSIONAL"
      profile={summary}
      isLoadingProfile={isFetching && !profile}
      loadError={!profile ? errorMessage : null}
      onRetryProfile={() => void refetch()}
      tradesState={{
        trades,
        status: tradesStatus,
        error: tradesError,
        reload: reloadTrades,
      }}
      isSubmitting={isFinalizing}
      submitError={summary ? (finalizeError ?? errorMessage) : finalizeError}
      onSubmit={handleSubmit}
      onFinished={onFinished}
      onCancel={onCancel}
      bankAccount={bankAccountState.account}
      bankAccountLoadStatus={bankAccountState.loadStatus}
      bankAccountLoadError={bankAccountState.loadError?.message ?? null}
      bankAccountSaveErrorFields={bankAccountState.saveError?.fields}
      onRetryBankAccount={bankAccountState.reload}
    />
  );
}

/**
 * Punto de entrada del onboarding. Separa los contenedores por rol para que
 * cada uno utilice únicamente el hook de perfil que le corresponde.
 */
export function OnboardingFlow({ role, onFinished, onCancel }: OnboardingFlowProps) {
  return role === 'PROFESSIONAL' ? (
    <ProfessionalOnboardingFlow onFinished={onFinished} onCancel={onCancel} />
  ) : (
    <ClientOnboardingFlow onFinished={onFinished} onCancel={onCancel} />
  );
}
