import { TOUR_BLUR_PX, TOUR_DIM_OPACITY } from '../tour/tourBackdrop';
import { useCallback, useEffect, useRef, useState } from 'react';
import { LogoAnimado } from '../brand/LogoAnimado';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  BriefcaseBusiness,
  Camera,
  Check,
  HeartHandshake,
  ImagePlus,
  Loader2,
  LockKeyhole,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Trash2,
  UserRound,
  UsersRound,
} from 'lucide-react';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { BankAccountForm, type BankAccountFieldName } from '../bankAccount/BankAccountForm';
import type { ProfessionalBankAccount, SaveBankAccountRequest } from '../../types/bankAccount';
import type { BankAccountLoadStatus } from '../../hooks/useProfessionalBankAccount';
import { ensureMaskedCuit } from '../../utils/bankAccountValidation';
import { Link } from 'react-router-dom';
import { PROFESSIONAL_BANK_ACCOUNT_PATH } from '../../constants/routes';
import {
  CoverageRadiusSection,
  DEFAULT_COVERAGE_RADIUS_KM,
  MIN_COVERAGE_RADIUS_KM,
} from '../profile/CoverageRadiusSection';
import type {
  OnboardingProfileSummary,
  OnboardingRole,
  OnboardingSubmission,
  OnboardingTradesState,
} from '../../types/onboarding';
import { validateFullName } from '../../utils/profileValidation';
import { isValidMoneyAmount, MAX_VISIT_COST } from '../../utils/moneyAmount';
import { buildVisitCostCommissionHelperTextForPlan, resolveEffectiveCommission } from '../../utils/visitCostCommission';
import { useMySubscription } from '../../hooks/useMySubscription';
import { buildTradeLimitState } from '../../utils/planBenefits';
import { TradeLimitNotice } from '../plans/TradeLimitNotice';
import { useCommissionRate } from '../../hooks/useCommissionRate';
import {
  buildDeclarationText,
  getSelectedTrades,
  validateTrades,
} from '../../utils/professionalRegistration';
import {
  CLOSE_ANIMATION_MS,
  getInitials,
  getSteps,
  normalizeTradeName,
  type FormErrors,
} from './onboardingHelpers';
import { ROLE_THEMES } from './roleTheme';
import { useOnboardingPhoto } from './useOnboardingPhoto';

export interface OnboardingWizardProps {
  role: OnboardingRole;
  profile: OnboardingProfileSummary | null;
  isLoadingProfile: boolean;
  loadError: string | null;
  onRetryProfile: () => void;
  tradesState: OnboardingTradesState & { reload: () => void };
  isSubmitting: boolean;
  submitError: string | null;
  onSubmit: (values: OnboardingSubmission) => Promise<boolean>;
  onFinished: () => void;
  /** Si se pasa, se muestra "Cancelar registro" (con confirmación). */
  onCancel?: () => void;
  bankAccount?: ProfessionalBankAccount | null;
  bankAccountLoadStatus?: BankAccountLoadStatus;
  bankAccountLoadError?: string | null;
  bankAccountSaveErrorFields?: readonly { field: string; message: string }[];
  onRetryBankAccount?: () => void;
}

export function OnboardingWizard({
  role,
  profile,
  isLoadingProfile,
  loadError,
  onRetryProfile,
  tradesState,
  isSubmitting,
  submitError,
  onSubmit,
  onFinished,
  onCancel,
  bankAccount = null,
  bankAccountLoadStatus = 'ready',
  bankAccountLoadError = null,
  bankAccountSaveErrorFields = [],
  onRetryBankAccount,
}: OnboardingWizardProps) {
  const steps = getSteps(role);
  const totalSteps = steps.length;
  const [step, setStep] = useState(1);
  const [fullName, setFullName] = useState('');
  const [visitCost, setVisitCost] = useState('');
  const { commissionRate } = useCommissionRate();
  const { subscription } = useMySubscription();
  const effectiveCommission = resolveEffectiveCommission({
    subscriptionRate: subscription?.effectiveCommissionRate ?? null,
    baseRate: commissionRate,
    discountPct: null,
  });
  const commissionHelperText =
    commissionRate === null && subscription?.effectiveCommissionRate == null
      ? ''
      : buildVisitCostCommissionHelperTextForPlan(visitCost, effectiveCommission);
  const [selectedTradeCodes, setSelectedTradeCodes] = useState<string[]>([]);
  const tradeLimit = buildTradeLimitState({
    maxTrades: subscription?.maxTrades ?? null,
    selectedCount: selectedTradeCodes.length,
    showUpgradeCta: true,
  });
  const [isTradeSelectionDirty, setIsTradeSelectionDirty] = useState(false);
  const [tradeDeclarationAccepted, setTradeDeclarationAccepted] = useState(false);
  // Paso 5 (profesionales): zona de cobertura con toggle y slider de radio.
  const [coverageEnabled, setCoverageEnabled] = useState(false);
  const [coverageLatitude, setCoverageLatitude] = useState<number | null>(null);
  const [coverageLongitude, setCoverageLongitude] = useState<number | null>(null);
  const [coverageRadiusKm, setCoverageRadiusKm] = useState<number>(DEFAULT_COVERAGE_RADIUS_KM);
  const [coverageError, setCoverageError] = useState<string | null>(null);
  const [errors, setErrors] = useState<FormErrors>({});
  const [localSubmitError, setLocalSubmitError] = useState<string | null>(null);
  const [isFinalizing, setIsFinalizing] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [confirmingCancel, setConfirmingCancel] = useState(false);

  const dialogRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const closeTimerRef = useRef<number | null>(null);
  const initializedProfileRef = useRef<string | null>(null);
  const tradesInitializedRef = useRef(false);
  // Oficios declarados (con su declaración jurada) al abrir el asistente.
  const initialTradeCodesRef = useRef<readonly string[]>([]);

  const isProfessional = role === 'PROFESSIONAL';
  const theme = ROLE_THEMES[role] ?? (isProfessional ? ROLE_THEMES.PROFESSIONAL : ROLE_THEMES.CLIENT);
  const busy = isSubmitting || isFinalizing;
  const submittedErrorMessage = localSubmitError ?? submitError;
  const hasExistingTrades = Boolean(
    isProfessional && profile && ((profile.tradeCodes?.length ?? 0) > 0 || profile.tradeNames.length > 0)
  );

  // Hay que firmar la declaración jurada cuando los oficios a guardar difieren de los ya
  // declarados (o cuando todavía no había ninguno). Volver a la selección original no la exige.
  const initialTradeCodes = initialTradeCodesRef.current;
  const tradeSelectionChanged =
    isProfessional &&
    isTradeSelectionDirty &&
    (!hasExistingTrades ||
      selectedTradeCodes.length !== initialTradeCodes.length ||
      selectedTradeCodes.some((code) => !initialTradeCodes.includes(code)));

  const profileKey = profile ? [profile.fullName, profile.tradeNames.join('|')].join('~') : null;

  useEffect(() => {
    if (!profile || profileKey === null || initializedProfileRef.current === profileKey) {
      return;
    }
    initializedProfileRef.current = profileKey;
    setFullName(profile.fullName);
    setVisitCost(profile.visitCost == null ? '' : String(profile.visitCost));
  }, [profile, profileKey]);

  useEffect(() => {
    if (!profile || tradesInitializedRef.current || tradesState.status !== 'success') {
      return;
    }

    // Preferimos los códigos que ya expone el perfil para que la selección sea
    // exacta. El fallback por nombre mantiene compatibilidad con respuestas
    // anteriores que solo incluían `tradeNames`.
    const declaredCodes = profile.tradeCodes ?? [];
    const codes =
      declaredCodes.length > 0
        ? [...declaredCodes]
        : profile.tradeNames
            .map((name) => {
              const normalizedName = normalizeTradeName(name);
              return tradesState.trades.find((trade) => normalizeTradeName(trade.name) === normalizedName)?.code;
            })
            .filter((code): code is string => Boolean(code));

    setSelectedTradeCodes(codes);
    initialTradeCodesRef.current = codes;
    tradesInitializedRef.current = true;
  }, [profile, tradesState.status, tradesState.trades]);

  useEffect(() => {
    if (!isLoadingProfile) {
      headingRef.current?.focus();
    }
  }, [step, isLoadingProfile]);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  useEffect(() => {
    const node = dialogRef.current;
    if (!node) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        // El onboarding no puede descartarse: completarlo es obligatorio.
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      if (event.key !== 'Tab') {
        return;
      }

      const focusable = Array.from(
        node.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), [href], select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      );
      if (focusable.length === 0) {
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown, true);
    return () => {
      document.removeEventListener('keydown', handleKeyDown, true);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  const clearError = useCallback((field: keyof FormErrors) => {
    setErrors((current) => {
      if (!current[field]) {
        return current;
      }
      const next = { ...current };
      delete next[field];
      return next;
    });
  }, []);

  const {
    photoFile,
    photoPreviewUrl,
    isDraggingPhoto,
    photoInputRef,
    handlePhotoChange,
    handlePhotoDragOver,
    handlePhotoDragLeave,
    handlePhotoDrop,
    removeSelectedPhoto,
  } = useOnboardingPhoto({
    busy,
    isPhotoStep: step === 3,
    onPhotoError: (message) => {
      if (message === null) {
        clearError('photo');
      } else {
        setErrors((current) => ({ ...current, photo: message }));
      }
    },
  });

  const validateCurrentStep = useCallback((): boolean => {
    const nextErrors: FormErrors = {};

    if (step === 2) {
      const nameResult = validateFullName(fullName, role);
      if (!nameResult.valid && nameResult.message) {
        nextErrors.fullName = nameResult.message;
      }
      if (isProfessional && visitCost.trim() === '') {
        nextErrors.visitCost = 'El costo de visita es obligatorio.';
      } else if (isProfessional && !isValidMoneyAmount(Number(visitCost))) {
        nextErrors.visitCost = 'Ingresá un costo de visita mayor a cero y con hasta dos decimales.';
      } else if (isProfessional && Number(visitCost) > MAX_VISIT_COST) {
        nextErrors.visitCost = 'El costo de visita no puede superar $1.000.000.';
      }
    }

    if (step === 3) {
      const hasPhoto = Boolean(photoFile || profile?.photoUrl);
      if (isProfessional && !hasPhoto) {
        nextErrors.photo = 'Los profesionales deben cargar una foto de perfil.';
      }
    }

    if (step === 4) {
      // Si el profesional ya declaró oficios en el registro y no tocó la
      // selección, no debe volver a elegirlos para continuar.
      if (!hasExistingTrades || isTradeSelectionDirty) {
        const tradeError = validateTrades(selectedTradeCodes);
        if (tradeError) {
          nextErrors.trades = tradeError;
        } else if (tradeSelectionChanged && !tradeDeclarationAccepted) {
          nextErrors.trades = 'Debés aceptar la declaración jurada para los oficios elegidos.';
        }
      }
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }, [
    fullName,
    hasExistingTrades,
    isProfessional,
    isTradeSelectionDirty,
    visitCost,
    photoFile,
    profile?.photoUrl,
    role,
    selectedTradeCodes,
    step,
    tradeSelectionChanged,
    tradeDeclarationAccepted,
  ]);

  const closeWithAnimation = useCallback(() => {
    if (isClosing) {
      return;
    }
    setIsClosing(true);
    closeTimerRef.current = window.setTimeout(() => {
      onFinished();
    }, CLOSE_ANIMATION_MS);
  }, [isClosing, onFinished]);

  const handleContinue = async () => {
    if (busy || isLoadingProfile || loadError) {
      return;
    }
    setLocalSubmitError(null);
    if (!validateCurrentStep()) {
      return;
    }

    if (step < totalSteps) {
      setStep((current) => current + 1);
      return;
    }

    setIsFinalizing(true);
    try {
      const hasCoverageCoordinates = coverageEnabled && coverageLatitude !== null && coverageLongitude !== null;
      const completed = await onSubmit({
        fullName: fullName.trim(),
        visitCost: isProfessional && visitCost.trim() !== '' ? Number(visitCost) : null,
        photoFile,
        // `null` indica que los oficios ya registrados no se modificaron.
        tradeCodes: tradeSelectionChanged ? selectedTradeCodes : null,
        tradeDeclarationAccepted: tradeSelectionChanged && tradeDeclarationAccepted,
        // La cobertura se persiste vía PATCH del perfil solo si el profesional
        // activó la zona y capturó su ubicación en el paso 5.
        coverage: hasCoverageCoordinates
          ? {
              latitude: coverageLatitude,
              longitude: coverageLongitude,
              radiusKm: coverageRadiusKm,
            }
          : null,
        bankAccount: null,
      });
      if (completed) {
        closeWithAnimation();
      } else {
        setIsFinalizing(false);
      }
    } catch {
      setLocalSubmitError('No pudimos guardar tus datos. Revisá tu conexión e intentá nuevamente.');
      setIsFinalizing(false);
    }
  };

  const handleBankAccountSubmit = async (request: SaveBankAccountRequest) => {
    if (busy) return;
    setLocalSubmitError(null);
    setIsFinalizing(true);
    try {
      const hasCoverageCoordinates = coverageEnabled && coverageLatitude !== null && coverageLongitude !== null;
      const completed = await onSubmit({
        fullName: fullName.trim(),
        visitCost: visitCost.trim() ? Number(visitCost) : null,
        photoFile,
        tradeCodes: tradeSelectionChanged ? selectedTradeCodes : null,
        tradeDeclarationAccepted: tradeSelectionChanged && tradeDeclarationAccepted,
        coverage: hasCoverageCoordinates
          ? {
              latitude: coverageLatitude!,
              longitude: coverageLongitude!,
              radiusKm: coverageRadiusKm,
            }
          : null,
        bankAccount: request,
      });
      if (completed) closeWithAnimation();
      else setIsFinalizing(false);
    } catch {
      setLocalSubmitError('No pudimos guardar tus datos. Revisá tu conexión e intentá nuevamente.');
      setIsFinalizing(false);
    }
  };

  const bankAccountFieldErrors: Partial<Record<BankAccountFieldName, string>> = {};
  for (const issue of bankAccountSaveErrorFields) {
    if (['accountType', 'accountIdentifier', 'holderName', 'holderCuit'].includes(issue.field)) {
      bankAccountFieldErrors[issue.field as BankAccountFieldName] = issue.message;
    }
  }

  const renderBankAccount = () => {
    if (bankAccountLoadStatus === 'loading') return <p role="status">Cargando tu cuenta bancaria…</p>;
    if (bankAccountLoadStatus === 'error')
      return (
        <div role="alert" className="space-y-3">
          <p>{bankAccountLoadError ?? 'No pudimos cargar tu cuenta bancaria.'}</p>
          <Button type="button" variant="outline" onClick={onRetryBankAccount}>
            Reintentar
          </Button>
        </div>
      );
    if (bankAccount)
      return (
        <section className="rounded-card border border-brand-line bg-brand-ice p-5">
          <h2 className="font-heading text-xl font-bold">Cuenta bancaria vinculada</h2>
          <p className="mt-3">
            {bankAccount.accountType}: {bankAccount.accountIdentifier}
          </p>
          <p>Titular: {bankAccount.holderName}</p>
          <p>CUIT: {ensureMaskedCuit(bankAccount.holderCuit)}</p>
          <Link className="mt-3 inline-block font-semibold text-brand-blue underline" to={PROFESSIONAL_BANK_ACCOUNT_PATH}>
            Modificar datos bancarios
          </Link>
        </section>
      );
    return (
      <div>
        <h2 className="font-heading text-xl font-bold">¿Dónde vas a recibir tus pagos?</h2>
        <p className="my-2 text-sm text-brand-muted">Completá tu cuenta bancaria para poder cobrar tus servicios.</p>
        <BankAccountForm
          isSubmitting={busy}
          serverFieldErrors={bankAccountFieldErrors}
          submitLabel="Finalizar"
          onSubmit={(request) => void handleBankAccountSubmit(request)}
        />
      </div>
    );
  };

  // Paso 5: la sección captura la ubicación al activar el toggle y también
  // inicia el tracking pasivo; al wizard solo le queda guardar el estado.
  const handleCoverageCaptured = (latitude: number, longitude: number) => {
    setCoverageLatitude(latitude);
    setCoverageLongitude(longitude);
    setCoverageEnabled(true);
    setCoverageRadiusKm((current) => (current > MIN_COVERAGE_RADIUS_KM ? current : DEFAULT_COVERAGE_RADIUS_KM));
    setCoverageError(null);
  };

  const handleCoverageDeactivate = () => {
    setCoverageEnabled(false);
    setCoverageRadiusKm(MIN_COVERAGE_RADIUS_KM);
    setCoverageError(null);
  };

  const handleCoverageRadiusChange = (radiusKm: number) => {
    setCoverageRadiusKm(radiusKm);
    setCoverageError(null);
  };

  const toggleTrade = (code: string) => {
    setIsTradeSelectionDirty(true);
    // La declaración se firma sobre los oficios definitivos: al cambiarlos hay que aceptarla de nuevo.
    setTradeDeclarationAccepted(false);
    clearError('trades');
    setSelectedTradeCodes((current) => {
      if (current.includes(code)) {
        return current.filter((item) => item !== code);
      }
      return [...current, code];
    });
  };

  const isFinalStep = step === totalSteps;
  const photoUrl = photoPreviewUrl ?? profile?.photoUrl ?? null;
  const isPhotoReady = Boolean(photoFile || profile?.photoUrl);
  const selectedTradesCount = selectedTradeCodes.length;

  const renderWelcome = () => (
    <div className="space-y-6">
      <div>
        <span
          className={`inline-flex items-center gap-2 rounded-full ${theme.tintBg} px-3 py-1 text-xs font-bold ${theme.textDark}`}
        >
          <HeartHandshake size={14} aria-hidden="true" />
          Comunidad AlToque
        </span>
        <h2
          ref={headingRef}
          id="onboarding-step-title"
          tabIndex={-1}
          className="mt-4 font-heading text-2xl font-bold text-brand-ink outline-none sm:text-3xl"
        >
          Te damos la bienvenida a AlToque
        </h2>
        <p className="mt-2 text-sm leading-6 text-brand-muted">
          Antes de empezar, queremos contarte cómo cuidamos a clientes y profesionales en cada trabajo.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <article className="rounded-card border border-brand-line bg-brand-ice p-4">
          <UsersRound className={theme.text} size={22} aria-hidden="true" />
          <h3 className="mt-3 text-sm font-bold text-brand-ink">Comunidad</h3>
          <p className="mt-1 text-xs leading-5 text-brand-muted">
            Tratamos con respeto, respondemos a tiempo y cuidamos la reputación de todos.
          </p>
        </article>
        <article className="rounded-card border border-brand-line bg-brand-ice p-4">
          <ShieldCheck className={theme.text} size={22} aria-hidden="true" />
          <h3 className="mt-3 text-sm font-bold text-brand-ink">Seguridad</h3>
          <p className="mt-1 text-xs leading-5 text-brand-muted">
            Verificamos identidades y te acompañamos para que coordines con tranquilidad.
          </p>
        </article>
        <article className="rounded-card border border-brand-line bg-brand-ice p-4">
          <BadgeCheck className={theme.textDark} size={22} aria-hidden="true" />
          <h3 className="mt-3 text-sm font-bold text-brand-ink">Confianza</h3>
          <p className="mt-1 text-xs leading-5 text-brand-muted">
            Las reseñas y calificaciones construyen una red de profesionales confiables.
          </p>
        </article>
      </div>

      <div className="rounded-card border border-brand-line p-4 sm:p-5">
        <h3 className="text-sm font-bold text-brand-ink">Nuestras normas de convivencia</h3>
        <ul className="mt-3 space-y-2.5 text-sm text-brand-muted">
          <li className="flex gap-2.5">
            <Check className={`mt-0.5 flex-shrink-0 ${theme.text}`} size={17} aria-hidden="true" />
            Comunicate con respeto y sin discriminación.
          </li>
          <li className="flex gap-2.5">
            <Check className={`mt-0.5 flex-shrink-0 ${theme.text}`} size={17} aria-hidden="true" />
            Coordiná los trabajos y pagos dentro de la plataforma.
          </li>
          <li className="flex gap-2.5">
            <Check className={`mt-0.5 flex-shrink-0 ${theme.text}`} size={17} aria-hidden="true" />
            No compartas datos sensibles ni acuerdes por fuera de AlToque.
          </li>
          <li className="flex gap-2.5">
            <LockKeyhole className={`mt-0.5 flex-shrink-0 ${theme.text}`} size={17} aria-hidden="true" />
            Tu información personal está protegida y solo se usa para brindarte el servicio.
          </li>
        </ul>
      </div>
    </div>
  );

  const renderPersonalData = () => (
    <div className="space-y-6">
      <div>
        <span
          className={`inline-flex items-center gap-2 rounded-full ${theme.tintBg} px-3 py-1 text-xs font-bold ${theme.textDark}`}
        >
          <UserRound size={14} aria-hidden="true" />
          Tus datos
        </span>
        <h2
          ref={headingRef}
          id="onboarding-step-title"
          tabIndex={-1}
          className="mt-4 font-heading text-2xl font-bold text-brand-ink outline-none sm:text-3xl"
        >
          Confirmá tus datos personales
        </h2>
        <p className="mt-2 text-sm leading-6 text-brand-muted">
          Así te van a identificar clientes y profesionales dentro de AlToque.
        </p>
      </div>

      <div className="space-y-5">
        <Input
          tone={isProfessional ? 'blue' : 'green'}
          id="onboarding-full-name"
          label="Nombre y apellido"
          value={fullName}
          onChange={(event) => {
            setFullName(event.target.value);
            clearError('fullName');
          }}
          error={errors.fullName}
          helperText="Usá tu nombre real para generar confianza."
          autoComplete="name"
          required
        />
        {isProfessional && (
          <Input
          tone={isProfessional ? 'blue' : 'green'}
            id="onboarding-visit-cost"
            label="Costo de visita"
            type="number"
            min="0.01"
            max={MAX_VISIT_COST}
            step="0.01"
            required
            value={visitCost}
            onChange={(event) => {
              setVisitCost(event.target.value);
              clearError('visitCost');
            }}
            error={errors.visitCost}
            helperText={`Obligatorio. Es el importe que el cliente paga para contratarte. ${commissionHelperText}`.trim()}
          />
        )}
      </div>
    </div>
  );

  const renderPhoto = () => (
    <div className="space-y-6">
      <div>
        <span
          className={`inline-flex items-center gap-2 rounded-full ${theme.tintBg} px-3 py-1 text-xs font-bold ${theme.textDark}`}
        >
          <Camera size={14} aria-hidden="true" />
          Presentate
        </span>
        <h2
          ref={headingRef}
          id="onboarding-step-title"
          tabIndex={-1}
          className="mt-4 font-heading text-2xl font-bold text-brand-ink outline-none sm:text-3xl"
        >
          Tu foto de perfil
        </h2>
        <p className="mt-2 text-sm leading-6 text-brand-muted">
          {isProfessional
            ? 'Una foto clara y de buena calidad es obligatoria para que los clientes reconozcan tu perfil.'
            : 'Sumá una foto para que la comunidad te reconozca. En tu caso es opcional.'}
        </p>
      </div>

      <div
        data-testid="onboarding-photo-dropzone"
        onDragOver={handlePhotoDragOver}
        onDragLeave={handlePhotoDragLeave}
        onDrop={handlePhotoDrop}
        className={`flex flex-col items-center gap-5 rounded-card border-2 border-dashed p-6 transition-colors sm:flex-row sm:items-center sm:justify-start ${
          isDraggingPhoto ? `${theme.border} ${theme.tintBg}` : 'border-brand-line bg-brand-ice'
        }`}
      >
        {photoUrl ? (
          <img
            src={photoUrl}
            alt="Foto de perfil seleccionada"
            className="h-24 w-24 flex-shrink-0 rounded-full border-4 border-white object-cover shadow-sm"
          />
        ) : (
          <span
            aria-hidden="true"
            className={`flex h-24 w-24 flex-shrink-0 items-center justify-center rounded-full border-4 border-white ${theme.bg} font-heading text-2xl font-bold text-white shadow-sm`}
          >
            {getInitials(fullName || profile?.fullName || '')}
          </span>
        )}

        <div className="w-full text-center sm:text-left">
          <div className="flex flex-col items-center gap-2 sm:flex-row">
            <label
              htmlFor="onboarding-photo"
              className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-full ${theme.bg} px-5 py-2.5 text-sm font-bold text-white transition ${theme.bgHover} focus-within:ring-2 ${theme.focusWithinRing} focus-within:ring-offset-2`}
            >
              <ImagePlus size={17} aria-hidden="true" />
              {photoFile ? 'Elegir otra foto' : 'Seleccionar foto'}
            </label>
            <input
              ref={photoInputRef}
              id="onboarding-photo"
              type="file"
              accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
              className="sr-only"
              aria-describedby="onboarding-photo-helper"
              onChange={handlePhotoChange}
            />
            {photoFile && (
              <button
                type="button"
                onClick={removeSelectedPhoto}
                className="inline-flex items-center justify-center gap-1.5 rounded-full px-3 py-2 text-xs font-bold text-brand-red transition hover:bg-brand-red-tint focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
              >
                <Trash2 size={15} aria-hidden="true" />
                Quitar
              </button>
            )}
          </div>

          <p id="onboarding-photo-helper" className="mt-2 text-xs leading-5 text-brand-muted">
            Una sola imagen en formato JPG, JPEG, PNG o WEBP, de hasta 5 MB. Podés elegirla, arrastrarla a esta zona o
            pegarla con Ctrl+V.
            {isProfessional && !isPhotoReady && (
              <span className="mt-1 block font-semibold text-brand-red">
                La foto es obligatoria para profesionales.
              </span>
            )}
            {!isProfessional && <span className="mt-1 block">Podés continuar sin foto y agregarla más adelante.</span>}
          </p>
          {photoFile && <p className="mt-2 truncate text-xs font-medium text-brand-ink">{photoFile.name}</p>}
        </div>
      </div>

      {errors.photo && (
        <p role="alert" className="text-sm font-medium text-brand-red">
          {errors.photo}
        </p>
      )}
    </div>
  );

  const renderProfessionalData = () => (
    <div className="space-y-6">
      <div>
        <span
          className={`inline-flex items-center gap-2 rounded-full ${theme.tintBg} px-3 py-1 text-xs font-bold ${theme.textDark}`}
        >
          <BriefcaseBusiness size={14} aria-hidden="true" />
          Tu trabajo
        </span>
        <h2
          ref={headingRef}
          id="onboarding-step-title"
          tabIndex={-1}
          className="mt-4 font-heading text-2xl font-bold text-brand-ink outline-none sm:text-3xl"
        >
          Confirmá tus oficios
        </h2>
        <p className="mt-2 text-sm leading-6 text-brand-muted">
          {hasExistingTrades
            ? 'Ya cargamos los oficios de tu registro. Podés ajustarlos si querés y confirmarlos.'
            : 'Elegí los oficios que ofrecés para mostrarte a los clientes que los buscan.'}
        </p>
      </div>

      <fieldset>
        <legend className="text-sm font-bold text-brand-ink">
          Oficios <span className="font-normal text-brand-muted">({selectedTradesCount} seleccionados)</span>
        </legend>
        {hasExistingTrades && (
          <p className="mt-1 text-xs leading-5 text-brand-muted">
            Los oficios definidos en tu registro ya están seleccionados. Este paso es opcional para ellos.
          </p>
        )}

        {tradesState.status === 'loading' && (
          <div
            role="status"
            aria-label="Cargando oficios"
            className="mt-3 flex items-center gap-2 rounded-card border border-brand-line bg-brand-ice px-4 py-5 text-sm text-brand-muted"
          >
            <Loader2 size={17} className={`animate-spin ${theme.text}`} aria-hidden="true" />
            Cargando el catálogo de oficios...
          </div>
        )}

        {tradesState.status === 'error' && (
          <div className="mt-3 rounded-card border border-brand-red/30 bg-brand-red-tint p-4 text-sm text-brand-red">
            <p>{tradesState.error ?? 'No pudimos cargar los oficios.'}</p>
            <button
              type="button"
              onClick={tradesState.reload}
              className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold underline underline-offset-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
            >
              <RefreshCw size={14} aria-hidden="true" />
              Reintentar
            </button>
          </div>
        )}

        {tradesState.status === 'empty' && (
          <p className="mt-3 rounded-card border border-brand-line bg-brand-ice p-4 text-sm text-brand-muted">
            Todavía no hay oficios disponibles. Reintentá en unos instantes.
          </p>
        )}

        {tradesState.status === 'success' && (
          <div className="mt-3 grid gap-2 sm:grid-cols-2" role="group" aria-label="Oficios disponibles">
            {tradesState.trades.map((trade) => {
              const isSelected = selectedTradeCodes.includes(trade.code);
              return (
                <button
                  key={trade.code}
                  type="button"
                  role="checkbox"
                  aria-checked={isSelected}
                  disabled={busy || (tradeLimit.isAtLimit && !isSelected)}
                  onClick={() => toggleTrade(trade.code)}
                  className={`flex items-center gap-2.5 rounded-card border px-3.5 py-3 text-left text-sm font-medium transition focus:outline-none focus:ring-2 ${theme.focusRing} focus:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-50 ${
                    isSelected
                      ? `${theme.border} ${theme.tintBg} ${theme.textDark}`
                      : `border-brand-line bg-white text-brand-ink ${theme.borderHover} hover:bg-brand-ice`
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-lg border ${
                      isSelected ? `${theme.border} ${theme.bg} text-white` : 'border-brand-line bg-white'
                    }`}
                  >
                    {isSelected && <Check size={13} strokeWidth={3} />}
                  </span>
                  {trade.name}
                </button>
              );
            })}
          </div>
        )}
        {/* Sin enlace a /planes: salir del asistente permitiría saltearse el resto del perfil. */}
        <TradeLimitNotice
          notice={
            tradeLimit.notice === null
              ? null
              : `${tradeLimit.notice}. Podrás elegir tu plan cuando termines de completar tu perfil.`
          }
        />
        {tradeSelectionChanged && selectedTradeCodes.length > 0 && (
          <section
            aria-labelledby="onboarding-declaration-title"
            className="mt-4 rounded-card border border-brand-line bg-brand-ice p-4"
          >
            <h3 id="onboarding-declaration-title" className="text-sm font-bold text-brand-ink">
              Declaración jurada
            </h3>
            <p className="mt-1 text-xs leading-5 text-brand-muted">
              Cambiaste tus oficios: para guardarlos tenés que firmar la declaración sobre los oficios definitivos.
            </p>
            <p
              data-testid="onboarding-declaration-text"
              className="mt-3 rounded-card border border-brand-line bg-white p-3 text-sm leading-6 text-brand-ink"
            >
              {buildDeclarationText(fullName, getSelectedTrades([...tradesState.trades], selectedTradeCodes))}
            </p>
            <label className="mt-3 flex cursor-pointer items-start gap-2.5 text-sm text-brand-ink">
              <input
                type="checkbox"
                checked={tradeDeclarationAccepted}
                disabled={busy}
                onChange={(event) => {
                  setTradeDeclarationAccepted(event.target.checked);
                  clearError('trades');
                }}
                className="mt-0.5 h-4 w-4 flex-shrink-0"
              />
              <span>Acepto la declaración jurada para los oficios elegidos.</span>
            </label>
          </section>
        )}
        {errors.trades && (
          <p role="alert" className="mt-2 text-xs font-medium text-brand-red">
            {errors.trades}
          </p>
        )}
      </fieldset>
    </div>
  );

  const renderCoverage = () => (
    <div className="space-y-6">
      <div>
        <span
          className={`inline-flex items-center gap-2 rounded-full ${theme.tintBg} px-3 py-1 text-xs font-bold ${theme.textDark}`}
        >
          <MapPin size={14} aria-hidden="true" />
          Tu zona de trabajo
        </span>
        <h2
          ref={headingRef}
          id="onboarding-step-title"
          tabIndex={-1}
          className="mt-4 font-heading text-2xl font-bold text-brand-ink outline-none sm:text-3xl"
        >
          Zona de cobertura
        </h2>
        <p className="mt-2 text-sm leading-6 text-brand-muted">
          Activá tu zona para aparecer en las búsquedas de clientes cercanos. Podés configurarla más adelante desde tu
          perfil.
        </p>
      </div>

      <CoverageRadiusSection
        enabled={coverageEnabled}
        latitude={coverageLatitude}
        longitude={coverageLongitude}
        radiusKm={coverageRadiusKm}
        onRadiusChange={handleCoverageRadiusChange}
        onLocationCaptured={handleCoverageCaptured}
        onDeactivate={handleCoverageDeactivate}
        error={coverageError}
        onError={setCoverageError}
        busy={busy}
      />
    </div>
  );

  const renderCurrentStep = () => {
    if (isLoadingProfile && !profile) {
      return (
        <div
          role="status"
          aria-label="Preparando tu perfil"
          className="flex min-h-[280px] flex-col items-center justify-center gap-3 text-center"
        >
          <h2 ref={headingRef} id="onboarding-step-title" tabIndex={-1} className="sr-only">
            Preparando tu perfil
          </h2>
          <Loader2 size={30} className={`animate-spin ${theme.text}`} aria-hidden="true" />
          <p className="text-sm font-medium text-brand-muted">Preparando tu perfil...</p>
        </div>
      );
    }

    if (loadError && !profile) {
      return (
        <div className="flex min-h-[280px] flex-col items-center justify-center gap-3 text-center">
          <AlertCircle size={34} className="text-brand-red" aria-hidden="true" />
          <h2
            ref={headingRef}
            id="onboarding-step-title"
            tabIndex={-1}
            className="font-heading text-xl font-bold text-brand-ink outline-none"
          >
            No pudimos cargar tu perfil
          </h2>
          <p className="max-w-md text-sm text-brand-muted">{loadError}</p>
          <Button type="button" variant={theme.buttonVariant} onClick={onRetryProfile}>
            <RefreshCw size={16} aria-hidden="true" className="mr-1.5" />
            Reintentar
          </Button>
        </div>
      );
    }

    if (!profile) {
      return (
        <div className="flex min-h-[280px] flex-col items-center justify-center gap-2 text-center">
          <AlertCircle size={30} className="text-brand-red" aria-hidden="true" />
          <h2
            ref={headingRef}
            id="onboarding-step-title"
            tabIndex={-1}
            className="font-heading text-xl font-bold text-brand-ink outline-none"
          >
            No encontramos tu perfil
          </h2>
          <p className="text-sm text-brand-muted">No encontramos los datos de tu perfil. Reintentá para continuar.</p>
          <Button type="button" variant="outline" onClick={onRetryProfile}>
            Reintentar
          </Button>
        </div>
      );
    }

    switch (step) {
      case 1:
        return renderWelcome();
      case 2:
        return renderPersonalData();
      case 3:
        return renderPhoto();
      case 4:
        return renderProfessionalData();
      case 5:
        return renderCoverage();
      case 6:
        return renderBankAccount();
      default:
        return null;
    }
  };

  const currentStepLabel = steps[step - 1]?.label ?? '';
  const primaryLabel =
    step === 1
      ? 'Acepto y continuar'
      : isFinalStep
        ? 'Finalizar'
        : 'Continuar';

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6">
      {/* Mismo fondo que el recorrido guiado y sin desvanecerse al cerrar, para que el paso de uno
          al otro no tenga saltos en el fondo. */}
      <div
        aria-hidden="true"
        data-testid="onboarding-backdrop"
        className="absolute inset-0"
        style={{
          backgroundColor: `rgba(0,0,0,${TOUR_DIM_OPACITY})`,
          backdropFilter: `blur(${TOUR_BLUR_PX}px)`,
          WebkitBackdropFilter: `blur(${TOUR_BLUR_PX}px)`,
        }}
      />

      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="onboarding-step-title"
        className={`relative z-10 flex max-h-[94vh] w-full max-w-2xl flex-col overflow-hidden rounded-card bg-white shadow-2xl ring-1 ring-black/5 transition duration-200 ${
          isClosing ? 'translate-y-2 scale-[0.98] opacity-0' : 'translate-y-0 scale-100 opacity-100'
        }`}
      >
        <header className="flex-shrink-0 border-b border-brand-line px-5 pb-4 pt-5 sm:px-7">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <LogoAnimado
                role={isProfessional ? 'professional' : 'client'}
                surface="light"
                scale={0.56}
                showWord={false}
              />
              <div>
                <p className="font-heading text-base font-bold leading-none text-brand-ink">AlToque</p>
                <p className="mt-1 text-xs font-medium text-brand-muted">Completá tu perfil</p>
              </div>
            </div>
            <p className="text-right text-xs font-semibold text-brand-muted">
              Paso {step} de {totalSteps}
              <span className="mt-0.5 block text-xs font-normal text-brand-muted">{currentStepLabel}</span>
            </p>
          </div>

          <div
            role="progressbar"
            aria-valuemin={1}
            aria-valuemax={totalSteps}
            aria-valuenow={step}
            aria-label="Progreso del onboarding"
            className="mt-4 h-1.5 overflow-hidden rounded-full bg-brand-line"
          >
            <div
              className={`h-full rounded-full ${theme.bg} transition-[width] duration-300`}
              style={{ width: `${(step / totalSteps) * 100}%` }}
            />
          </div>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-7 sm:py-6">
          {submittedErrorMessage && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2.5 rounded-card border border-brand-red/30 bg-brand-red-tint px-3.5 py-3 text-sm text-brand-red"
            >
              <AlertCircle size={18} className="mt-0.5 flex-shrink-0" aria-hidden="true" />
              <p>{submittedErrorMessage}</p>
            </div>
          )}
          {renderCurrentStep()}
        </div>

        <footer className="flex flex-shrink-0 flex-col gap-3 border-t border-brand-line bg-white px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-7">
          <div className="flex flex-wrap items-center gap-2">
            {onCancel &&
              (confirmingCancel ? (
                <div
                  role="alertdialog"
                  aria-label="Confirmar cancelación del registro"
                  className="flex flex-wrap items-center gap-2 text-sm"
                >
                  <span className="text-brand-muted">¿Salir del registro?</span>
                  <Button type="button" variant="outline" onClick={onCancel} disabled={busy}>
                    Sí, salir
                  </Button>
                  <Button type="button" variant="outline" onClick={() => setConfirmingCancel(false)}>
                    Seguir registrándome
                  </Button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmingCancel(true)}
                  disabled={busy}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-400 disabled:opacity-50"
                >
                  Cancelar registro
                </button>
              ))}
            {step > 1 && (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setLocalSubmitError(null);
                  setErrors({});
                  setStep((current) => current - 1);
                }}
                disabled={busy}
              >
                <ArrowLeft size={16} aria-hidden="true" className="mr-1.5" />
                Atrás
              </Button>
            )}
          </div>

          <div className="flex justify-end">
            {!(step === 6 && bankAccount === null && bankAccountLoadStatus === 'ready') && (
              <Button
                type="button"
                variant={theme.buttonVariant}
                size="lg"
                onClick={() => void handleContinue()}
                isLoading={busy}
                disabled={
                  isLoadingProfile ||
                  Boolean(loadError && !profile) ||
                  (step === 6 && bankAccountLoadStatus !== 'ready')
                }
              >
                {busy ? 'Guardando...' : primaryLabel}
                {!busy &&
                  (isFinalStep ? (
                    <Check size={18} aria-hidden="true" className="ml-2" />
                  ) : (
                    <ArrowRight size={18} aria-hidden="true" className="ml-2" />
                  ))}
              </Button>
            )}
          </div>
        </footer>
      </div>
    </div>
  );
}
