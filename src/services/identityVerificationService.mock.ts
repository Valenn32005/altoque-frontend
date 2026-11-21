import type { IIdentityVerificationService } from './identityVerificationService';
import { IdentityVerificationApiError } from '../types/identityVerification';
import type {
  IdentityVerificationAttemptResult,
  IdentityVerificationGestureCode,
  IdentityVerificationStatus,
  SubmitIdentityVerificationAttemptRequest,
} from '../types/identityVerification';
import { IDENTITY_IMAGE_KINDS } from '../types/identityVerification';
import { validateIdentityImage } from '../utils/identityImageValidation';

export type IdentityVerificationMockOutcome =
  | 'VERIFIED'
  | 'FAILED'
  | 'PENDING_REVIEW'
  | 'PROVIDER_UNAVAILABLE';

export interface IdentityVerificationMockConfiguration {
  /** Resultados a consumir en orden; por defecto ['VERIFIED']. */
  readonly outcomes?: readonly IdentityVerificationMockOutcome[];
  /** TTL del desafío en ms; por defecto 10 minutos. */
  readonly challengeTtlMs?: number;
}

export interface IIdentityVerificationMockService extends IIdentityVerificationService {
  configure(config: IdentityVerificationMockConfiguration): void;
  reset(): void;
}

const MAX_ATTEMPTS = 3;
const DEFAULT_TTL_MS = 10 * 60 * 1000;
const DEFAULT_OUTCOMES: readonly IdentityVerificationMockOutcome[] = ['VERIFIED'];

const GESTURES: ReadonlyArray<{
  readonly code: IdentityVerificationGestureCode;
  readonly label: string;
  readonly emoji: string;
}> = [
  { code: 'THUMBS_UP', label: 'Pulgar arriba', emoji: '👍' },
  { code: 'VICTORY', label: 'Señal de victoria', emoji: '✌️' },
  { code: 'OPEN_PALM', label: 'Palma abierta', emoji: '✋' },
  { code: 'POINTING_UP', label: 'Dedo índice hacia arriba', emoji: '☝️' },
  { code: 'CLOSED_FIST', label: 'Puño cerrado', emoji: '✊' },
];

interface MockState {
  status: IdentityVerificationStatus['status'];
  attemptsUsed: number;
  challenge: { code: IdentityVerificationGestureCode; expiresAt: number } | null;
  outcomes: readonly IdentityVerificationMockOutcome[];
  outcomeIndex: number;
  challengeTtlMs: number;
  nextAttemptId: number;
}

function createInitialState(): MockState {
  return {
    status: 'NO_VERIFICADA',
    attemptsUsed: 0,
    challenge: null,
    outcomes: DEFAULT_OUTCOMES,
    outcomeIndex: 0,
    challengeTtlMs: DEFAULT_TTL_MS,
    nextAttemptId: 1,
  };
}

let state: MockState = createInitialState();

function isChallengeActive(): boolean {
  return state.challenge !== null && state.challenge.expiresAt > Date.now();
}

function buildStatus(): IdentityVerificationStatus {
  const attemptsRemaining = Math.max(MAX_ATTEMPTS - state.attemptsUsed, 0);
  const verified = state.status === 'VERIFICADA';
  const pending = state.status === 'PENDIENTE_DE_REVISION';
  const active = !verified && !pending && isChallengeActive();
  const gesture = active
    ? GESTURES.find((candidate) => candidate.code === state.challenge?.code)
    : undefined;

  let blockingReason: IdentityVerificationStatus['blockingReason'] = null;
  if (verified) {
    blockingReason = 'ALREADY_VERIFIED';
  } else if (pending) {
    blockingReason = attemptsRemaining === 0 ? 'ATTEMPTS_EXHAUSTED' : 'PENDING_ADMIN_REVIEW';
  } else if (!active) {
    blockingReason = 'CHALLENGE_REQUIRED';
  }

  return {
    status: state.status,
    verified,
    attemptsUsed: state.attemptsUsed,
    attemptsRemaining,
    gestureCode: gesture?.code ?? null,
    gestureLabel: gesture?.label ?? null,
    gestureEmoji: gesture?.emoji ?? null,
    gestureExpiresAt:
      gesture && state.challenge ? new Date(state.challenge.expiresAt).toISOString() : null,
    canSubmit: blockingReason === null,
    blockingReason,
  };
}

function fail(code: IdentityVerificationApiError['code'], message: string, statusCode: number) {
  return new IdentityVerificationApiError(message, code, statusCode);
}

function assertEditable(): void {
  if (state.status === 'VERIFICADA') {
    throw fail('ALREADY_VERIFIED', 'Tu identidad ya está verificada.', 409);
  }
  if (state.status === 'PENDIENTE_DE_REVISION') {
    throw fail('PENDING_ADMIN_REVIEW', 'Tu solicitud está pendiente de revisión.', 409);
  }
}

/** Permite que el perfil mock refleje la verificación simulada (badge público). */
export function isMockIdentityVerified(): boolean {
  return state.status === 'VERIFICADA';
}

export const identityVerificationMockService: IIdentityVerificationMockService = {
  configure(config: IdentityVerificationMockConfiguration): void {
    if (config.outcomes !== undefined) {
      state.outcomes = config.outcomes.length > 0 ? config.outcomes : DEFAULT_OUTCOMES;
      state.outcomeIndex = 0;
    }
    if (config.challengeTtlMs !== undefined) {
      state.challengeTtlMs = config.challengeTtlMs;
    }
  },

  reset(): void {
    state = createInitialState();
  },

  async getStatus(): Promise<IdentityVerificationStatus> {
    return buildStatus();
  },

  async issueChallenge(): Promise<IdentityVerificationStatus> {
    assertEditable();
    const gesture = GESTURES[Math.floor(Math.random() * GESTURES.length)];
    state.challenge = {
      code: gesture.code,
      expiresAt: Date.now() + state.challengeTtlMs,
    };
    return buildStatus();
  },

  async submitAttempt(
    input: SubmitIdentityVerificationAttemptRequest,
  ): Promise<IdentityVerificationAttemptResult> {
    assertEditable();

    if (state.challenge === null) {
      throw fail('CHALLENGE_REQUIRED', 'Generá un gesto antes de enviar las fotos.', 400);
    }
    if (!isChallengeActive()) {
      throw fail('CHALLENGE_EXPIRED', 'El gesto venció. Generá uno nuevo para continuar.', 400);
    }
    if (state.challenge.code !== input.gestureCode) {
      throw fail('CHALLENGE_MISMATCH', 'El gesto no coincide con el vigente.', 400);
    }

    const files = { DNI_FRONT: input.dniFront, DNI_BACK: input.dniBack, SELFIE: input.selfie };
    for (const kind of IDENTITY_IMAGE_KINDS) {
      const file = files[kind];
      const message = validateIdentityImage(kind, file);
      if (message !== null) {
        throw fail(
          !file ? 'MISSING_IMAGE' : file.size === 0 ? 'EMPTY_IMAGE' : 'VALIDATION_ERROR',
          message,
          400,
        );
      }
    }

    const outcome = state.outcomes[Math.min(state.outcomeIndex, state.outcomes.length - 1)];
    state.outcomeIndex += 1;

    if (outcome === 'PROVIDER_UNAVAILABLE') {
      // Falla transitoria: no consume intento y conserva el desafío.
      throw fail(
        'PROVIDER_UNAVAILABLE',
        'No pudimos procesar tus fotos en este momento. No se descontó ningún intento.',
        503,
      );
    }

    const attemptId = state.nextAttemptId;
    state.nextAttemptId += 1;
    const expected = state.challenge.code;
    // El desafío es de un solo uso.
    state.challenge = null;

    if (outcome === 'VERIFIED') {
      state.attemptsUsed += 1;
      state.status = 'VERIFICADA';
      return {
        attemptId,
        result: 'VERIFIED',
        status: 'VERIFICADA',
        attemptsUsed: state.attemptsUsed,
        attemptsRemaining: Math.max(MAX_ATTEMPTS - state.attemptsUsed, 0),
        gestureExpected: expected,
        gestureDetected: expected,
        failureReasons: [],
        message: 'Tu identidad fue verificada correctamente.',
        resolvedAt: new Date().toISOString(),
      };
    }

    if (outcome === 'PENDING_REVIEW') {
      // Inconsistencia de identidad: deriva a revisión sin consumir intentos.
      state.status = 'PENDIENTE_DE_REVISION';
      return {
        attemptId,
        result: 'PENDING_REVIEW',
        status: 'PENDIENTE_DE_REVISION',
        attemptsUsed: state.attemptsUsed,
        attemptsRemaining: Math.max(MAX_ATTEMPTS - state.attemptsUsed, 0),
        gestureExpected: expected,
        gestureDetected: expected,
        failureReasons: [],
        message:
          'Detectamos una inconsistencia en los datos. Un administrador revisará tu solicitud.',
        resolvedAt: null,
      };
    }

    state.attemptsUsed += 1;
    const exhausted = state.attemptsUsed >= MAX_ATTEMPTS;
    if (exhausted) {
      state.status = 'PENDIENTE_DE_REVISION';
    }
    return {
      attemptId,
      result: exhausted ? 'PENDING_REVIEW' : 'FAILED',
      status: exhausted ? 'PENDIENTE_DE_REVISION' : 'NO_VERIFICADA',
      attemptsUsed: state.attemptsUsed,
      attemptsRemaining: Math.max(MAX_ATTEMPTS - state.attemptsUsed, 0),
      gestureExpected: expected,
      gestureDetected: null,
      failureReasons: ['La foto del frente del DNI no es legible. Volvé a subirla, sacada con buena luz.'],
      message: exhausted
        ? 'Agotaste los intentos. Un administrador revisará tu solicitud.'
        : 'No pudimos verificar tu identidad. Revisá las fotos e intentá nuevamente.',
      resolvedAt: null,
    };
  },
};
