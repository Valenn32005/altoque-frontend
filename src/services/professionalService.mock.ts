import type { IProfessionalService } from './professionalService';
import { isMockIdentityVerified } from './identityVerificationService.mock';
import type { ApiErrorResponse } from '../types/clientProfile';
import type {
  ChangeProfessionalTradesRequest,
  CreateProfessionalSpecialtyRequest,
  CreateCredentialRequest,
  Credential,
  CredentialResponseDTO,
  ProfessionalProfile,
  ProfessionalProfileOwnResponse,
  Specialty,
  UpdateProfessionalProfileRequest,
} from '../types/professional';
import type { ScheduleSlot } from '../types/schedule';
import { validateProfileDocument, validateProfilePhotoFile } from '../utils/profileValidation';

export interface IProfessionalMockService extends IProfessionalService {
  reset(): void;
}

class MockProfessionalError extends Error {
  readonly statusCode?: number;
  readonly apiError?: ApiErrorResponse;
  readonly isNetworkError: boolean;

  constructor(
    message: string,
    statusCode?: number,
    apiError?: ApiErrorResponse,
    isNetworkError = false,
  ) {
    super(message);
    this.name = 'ProfessionalApiError';
    this.statusCode = statusCode;
    this.apiError = apiError;
    this.isNetworkError = isNetworkError;
  }
}

const ALL_KNOWN_SPECIALTIES: readonly Specialty[] = [
  { id: 'spec-tableros', tradeName: 'Electricidad', name: 'Tableros e Instalaciones' },
  { id: 'spec-iluminacion', tradeName: 'Electricidad', name: 'Iluminación LED y Automatización' },
  { id: 'spec-aire', tradeName: 'Electricidad', name: 'Instalación de Aire Acondicionado' },
];

const INITIAL_PROFESSIONAL_PROFILE: ProfessionalProfileOwnResponse = {
  id: 'f47ac10b-58cc-4372-a567-0e02b2c3d479',
  fullName: 'Mariano Rodríguez',
  profileImageUrl: 'https://cdn.altoque.com/avatars/mariano.jpg',
  phone: '+541155554444',
  active: true,
  acceptsUrgent: false,
  identityVerified: false,
  coverageLatitude: -34.603722,
  coverageLongitude: -58.381592,
  coverageRadiusKm: 12,
  trades: [{ id: 'trade-electricidad', name: 'Electricidad', iconUrl: null }],
  specialties: [
    { id: 'spec-tableros', tradeName: 'Electricidad', name: 'Tableros e Instalaciones' },
    { id: 'spec-iluminacion', tradeName: 'Electricidad', name: 'Iluminación LED y Automatización' },
  ],
  credentials: [
    {
      id: 'cred-1',
      type: 'OFFICIAL_LICENSE',
      title: 'Matrícula COPIME',
      issuer: 'COPIME',
      licenseNumber: 'COP-9876',
      year: 2018,
      isVerified: true,
    },
  ],
  ratingSummary: {
    averageRating: 4.9,
    totalReviews: 12,
    hasReviews: true,
  },
  recentReviews: [
    {
      id: 'rev-1',
      clientName: 'Ana López',
      rating: 5,
      comment: 'Excelente trabajo con la térmica.',
      serviceCategory: 'Electricidad',
      createdAt: '2026-03-01T10:00:00Z',
    },
  ],
  portfolio: [
    {
      id: 'port-1',
      title: 'Tablero trifásico',
      description: 'Instalación completa de tablero trifásico.',
      displayOrder: 0,
      photos: [
        {
          id: 'port-photo-1',
          imageUrl: 'https://cdn.altoque.com/portfolio/tablero.jpg',
          displayOrder: 0,
        },
      ],
    },
  ],
};

function cloneProfile(profile: ProfessionalProfileOwnResponse): ProfessionalProfileOwnResponse {
  return {
    ...profile,
    trades: profile.trades.map((t) => ({ ...t })),
    specialties: profile.specialties.map((s) => ({ ...s })),
    credentials: profile.credentials.map((c) => ({ ...c })),
    ratingSummary: { ...profile.ratingSummary },
    recentReviews: profile.recentReviews.map((r) => ({ ...r })),
    portfolio: profile.portfolio.map((work) => ({
      ...work,
      photos: work.photos.map((photo) => ({ ...photo })),
    })),
  };
}

let currentProfile: ProfessionalProfileOwnResponse = cloneProfile(INITIAL_PROFESSIONAL_PROFILE);
let currentSchedule: ScheduleSlot[] = [];
const credentialDocuments = new Map<string, Blob>();
let nextCredentialNumber = 100;

function cloneSchedule(slots: readonly ScheduleSlot[]): ScheduleSlot[] {
  return slots.map((slot) => ({ ...slot }));
}

export const professionalMockService: IProfessionalMockService = {
  async getMyProfile(): Promise<ProfessionalProfileOwnResponse> {
    return cloneProfile(currentProfile);
  },

  async updateMyProfile(
    payload: UpdateProfessionalProfileRequest,
  ): Promise<ProfessionalProfileOwnResponse> {
    // full_name: vacío o solo espacios rechaza con 400
    if (payload.full_name !== undefined && payload.full_name !== null) {
      const trimmedName = payload.full_name.trim();
      if (trimmedName.length === 0) {
        throw new MockProfessionalError(
          'El nombre completo no puede estar vacío ni contener solo espacios.',
          400,
          {
            timestamp: new Date().toISOString(),
            status: 400,
            error: 'Bad Request',
            message: 'El nombre completo no puede estar vacío ni contener solo espacios.',
            path: '/api/v1/professionals/me/profile',
          },
        );
      }
      currentProfile = { ...currentProfile, fullName: trimmedName };
    }

    // active: conmutar disponibilidad operativa
    if (typeof payload.active === 'boolean') {
      currentProfile = { ...currentProfile, active: payload.active };
    }

    // phone: "" limpia a null, texto actualiza, null u omitido conserva
    if (payload.phone !== undefined) {
      if (payload.phone === '') {
        currentProfile = { ...currentProfile, phone: null };
      } else if (payload.phone !== null) {
        currentProfile = { ...currentProfile, phone: payload.phone.trim() };
      }
    }

    // profile_image_url: "" limpia a null, texto actualiza, null u omitido conserva
    if (payload.profile_image_url !== undefined) {
      if (payload.profile_image_url === '') {
        currentProfile = { ...currentProfile, profileImageUrl: null };
      } else if (payload.profile_image_url !== null) {
        currentProfile = { ...currentProfile, profileImageUrl: payload.profile_image_url.trim() };
      }
    }

    // trades: códigos del catálogo; se reflejan como oficios del perfil.
    if (payload.trades !== undefined && payload.trades !== null) {
      if (payload.trades.length === 0) {
        throw new MockProfessionalError(
          'Debe seleccionar al menos un oficio.',
          400,
          {
            timestamp: new Date().toISOString(),
            status: 400,
            error: 'Bad Request',
            message: 'Debe seleccionar al menos un oficio.',
            path: '/api/v1/professionals/me/profile',
          },
        );
      }
      currentProfile = {
        ...currentProfile,
        trades: payload.trades.map((code) => {
          const existing = currentProfile.trades.find(
            (trade) => trade.id === code || trade.name.toLowerCase() === code.toLowerCase(),
          );
          return existing ?? { id: code, name: code, iconUrl: null };
        }),
      };
    }

    // US 19A: coordenadas y radio de cobertura (en km, rango 0 a 100).
    const hasCoverageLatitude = payload.coverage_latitude !== undefined
      && payload.coverage_latitude !== null;
    const hasCoverageLongitude = payload.coverage_longitude !== undefined
      && payload.coverage_longitude !== null;
    const hasCoverageRadius = payload.coverage_radius_km !== undefined
      && payload.coverage_radius_km !== null;

    if (hasCoverageLatitude !== hasCoverageLongitude) {
      throw new MockProfessionalError(
        'La ubicación de cobertura requiere latitud y longitud.',
        400,
        {
          timestamp: new Date().toISOString(),
          status: 400,
          error: 'Bad Request',
          message: 'La ubicación de cobertura requiere latitud y longitud.',
          path: '/api/v1/professionals/me/profile',
        },
      );
    }

    if (hasCoverageRadius && !hasCoverageLatitude) {
      throw new MockProfessionalError(
        'Un radio de cobertura requiere obligatoriamente una ubicación central definida.',
        400,
        {
          timestamp: new Date().toISOString(),
          status: 400,
          error: 'Bad Request',
          message:
            'Un radio de cobertura requiere obligatoriamente una ubicación central definida.',
          path: '/api/v1/professionals/me/profile',
        },
      );
    }

    if (hasCoverageRadius) {
      const radiusKm = payload.coverage_radius_km as number;
      if (radiusKm < 0 || radiusKm > 100) {
        throw new MockProfessionalError(
          'El radio de cobertura debe estar entre 0 y 100 km.',
          400,
          {
            timestamp: new Date().toISOString(),
            status: 400,
            error: 'Bad Request',
            message: 'El radio de cobertura debe estar entre 0 y 100 km.',
            path: '/api/v1/professionals/me/profile',
          },
        );
      }
    }

    if (hasCoverageLatitude) {
      const latitude = payload.coverage_latitude as number;
      const longitude = payload.coverage_longitude as number;
      if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
        throw new MockProfessionalError(
          'Las coordenadas de cobertura están fuera de rango.',
          400,
          {
            timestamp: new Date().toISOString(),
            status: 400,
            error: 'Bad Request',
            message: 'Las coordenadas de cobertura están fuera de rango.',
            path: '/api/v1/professionals/me/profile',
          },
        );
      }

      currentProfile = {
        ...currentProfile,
        coverageLatitude: latitude,
        coverageLongitude: longitude,
        coverageRadiusKm: hasCoverageRadius
          ? (payload.coverage_radius_km as number)
          : null,
      };
    }

    // specialty_ids:
    // [] vacío rechaza con 400 (debe conservar al menos una especialidad)
    // ids desconocidos rechazan con 404
    // texto válido actualiza la lista de especialidades
    if (payload.specialty_ids !== undefined && payload.specialty_ids !== null) {
      if (payload.specialty_ids.length === 0) {
        throw new MockProfessionalError(
          'Debe conservar al menos una especialidad.',
          400,
          {
            timestamp: new Date().toISOString(),
            status: 400,
            error: 'Bad Request',
            message: 'Debe conservar al menos una especialidad.',
            path: '/api/v1/professionals/me/profile',
          },
        );
      }

      const nextSpecialties: Specialty[] = [];
      for (const id of payload.specialty_ids) {
        const found =
          ALL_KNOWN_SPECIALTIES.find((s) => s.id === id) ||
          currentProfile.specialties.find((s) => s.id === id);

        if (!found) {
          throw new MockProfessionalError(
            `Especialidad con id ${id} no encontrada.`,
            404,
            {
              timestamp: new Date().toISOString(),
              status: 404,
              error: 'Not Found',
              message: `Especialidad con id ${id} no encontrada.`,
              path: '/api/v1/professionals/me/profile',
            },
          );
        }
        nextSpecialties.push({ ...found });
      }

      currentProfile = {
        ...currentProfile,
        specialties: nextSpecialties,
      };
    }

    // accepts_urgent: preferencia para recibir solicitudes urgentes (US 21).
    if (
      payload.accepts_urgent !== undefined &&
      payload.accepts_urgent !== null
    ) {
      currentProfile = {
        ...currentProfile,
        acceptsUrgent: Boolean(payload.accepts_urgent),
      };
    }

    return cloneProfile(currentProfile);
  },

  async addMySpecialty(payload: CreateProfessionalSpecialtyRequest): Promise<Specialty> {
    const name = payload.name.trim();
    const trade = currentProfile.trades.find((item) => item.code === payload.trade_code);
    if (!name || name.length > 100 || !trade) {
      throw new MockProfessionalError('Revisá el oficio y el nombre de la especialidad.', 400);
    }
    const existing = currentProfile.specialties.find(
      (item) => item.tradeName === trade.name && item.name.toLocaleLowerCase() === name.toLocaleLowerCase(),
    );
    if (existing) {
      return { ...existing };
    }
    const specialty = { id: `custom-${crypto.randomUUID()}`, tradeName: trade.name, name };
    currentProfile = { ...currentProfile, specialties: [...currentProfile.specialties, specialty] };
    return { ...specialty };
  },

  async changeMyTrades(
    payload: ChangeProfessionalTradesRequest,
  ): Promise<ProfessionalProfileOwnResponse> {
    if (!payload.declaration_accepted) {
      throw new MockProfessionalError(
        'La declaración jurada debe ser aceptada.',
        400,
        {
          timestamp: new Date().toISOString(),
          status: 400,
          error: 'Bad Request',
          message: 'La declaración jurada debe ser aceptada.',
          path: '/api/v1/professionals/me/trades',
        },
      );
    }

    if (payload.trades.length === 0) {
      throw new MockProfessionalError(
        'Debe seleccionar al menos un oficio.',
        400,
        {
          timestamp: new Date().toISOString(),
          status: 400,
          error: 'Bad Request',
          message: 'Debe seleccionar al menos un oficio.',
          path: '/api/v1/professionals/me/trades',
        },
      );
    }

    currentProfile = {
      ...currentProfile,
      trades: payload.trades.map((code) => {
        const existing = currentProfile.trades.find(
          (trade) => trade.id === code || trade.name.toLowerCase() === code.toLowerCase(),
        );
        return existing ?? { id: code, name: code, iconUrl: null };
      }),
    };

    return cloneProfile(currentProfile);
  },

  async createCredential(payload: CreateCredentialRequest): Promise<CredentialResponseDTO> {
    const trimmedTitle = payload.title?.trim() ?? '';
    if (trimmedTitle.length === 0) {
      throw new MockProfessionalError(
        'El título de la credencial es obligatorio.',
        400,
        {
          timestamp: new Date().toISOString(),
          status: 400,
          error: 'Bad Request',
          message: 'El título de la credencial es obligatorio.',
          path: '/api/v1/professionals/me/credentials',
        },
      );
    }

    nextCredentialNumber += 1;
    const credId = `cred-${nextCredentialNumber}`;

    const newCredential: Credential = {
      id: credId,
      type: payload.type,
      title: trimmedTitle,
      issuer: payload.issuer?.trim() || null,
      licenseNumber: payload.licenseNumber?.trim() || null,
      year: payload.year ?? null,
      isVerified: false,
    };

    currentProfile = {
      ...currentProfile,
      credentials: [...currentProfile.credentials, newCredential],
    };

    return {
      id: credId,
      type: newCredential.type,
      title: newCredential.title,
      issuer: newCredential.issuer ?? null,
      licenseNumber: newCredential.licenseNumber ?? null,
      year: newCredential.year ?? null,
      status: 'PENDING',
      documentUrl: null,
    };
  },

  async updateCredential(
    credentialId: string,
    payload: CreateCredentialRequest,
  ): Promise<CredentialResponseDTO> {
    const existing = currentProfile.credentials.find((c) => c.id === credentialId);
    if (!existing) {
      throw new MockProfessionalError(
        'Credencial no encontrada.',
        404,
        {
          timestamp: new Date().toISOString(),
          status: 404,
          error: 'Not Found',
          message: 'Credencial no encontrada.',
          path: `/api/v1/professionals/me/credentials/${credentialId}`,
        },
      );
    }

    const trimmedTitle = payload.title?.trim() ?? '';
    if (trimmedTitle.length === 0) {
      throw new MockProfessionalError(
        'El título de la credencial es obligatorio.',
        400,
        {
          timestamp: new Date().toISOString(),
          status: 400,
          error: 'Bad Request',
          message: 'El título de la credencial es obligatorio.',
          path: `/api/v1/professionals/me/credentials/${credentialId}`,
        },
      );
    }

    const updated: Credential = {
      ...existing,
      type: payload.type,
      title: trimmedTitle,
      issuer: payload.issuer?.trim() || null,
      licenseNumber: payload.licenseNumber?.trim() || null,
      year: payload.year ?? null,
    };

    currentProfile = {
      ...currentProfile,
      credentials: currentProfile.credentials.map((c) =>
        c.id === credentialId ? updated : c,
      ),
    };

    return {
      id: updated.id,
      type: updated.type,
      title: updated.title,
      issuer: updated.issuer ?? null,
      licenseNumber: updated.licenseNumber ?? null,
      year: updated.year ?? null,
      status: 'PENDING',
      documentUrl: credentialDocuments.has(credentialId)
        ? `/api/v1/professionals/${currentProfile.id}/credentials/${credentialId}/document`
        : null,
    };
  },

  async deleteCredential(credentialId: string): Promise<void> {
    const exists = currentProfile.credentials.some((c) => c.id === credentialId);
    if (!exists) {
      throw new MockProfessionalError(
        'Credencial no encontrada.',
        404,
        {
          timestamp: new Date().toISOString(),
          status: 404,
          error: 'Not Found',
          message: 'Credencial no encontrada.',
          path: `/api/v1/professionals/me/credentials/${credentialId}`,
        },
      );
    }

    currentProfile = {
      ...currentProfile,
      credentials: currentProfile.credentials.filter((c) => c.id !== credentialId),
    };
    credentialDocuments.delete(credentialId);
  },

  async uploadCredentialDocument(
    credentialId: string,
    file: File,
  ): Promise<CredentialResponseDTO> {
    const credential = currentProfile.credentials.find((c) => c.id === credentialId);
    if (!credential) {
      throw new MockProfessionalError(
        'Credencial no encontrada.',
        404,
        {
          timestamp: new Date().toISOString(),
          status: 404,
          error: 'Not Found',
          message: 'Credencial no encontrada.',
          path: `/api/v1/professionals/me/credentials/${credentialId}/document`,
        },
      );
    }

    const validation = validateProfileDocument(file);
    if (!validation.valid) {
      let statusCode = 400;
      if (validation.code === 'FILE_TOO_LARGE') {
        statusCode = 413;
      } else if (validation.code === 'INVALID_FORMAT') {
        statusCode = 415;
      }

      const message = validation.message ?? 'Documento no válido.';
      throw new MockProfessionalError(
        message,
        statusCode,
        {
          timestamp: new Date().toISOString(),
          status: statusCode,
          error: statusCode === 413 ? 'Payload Too Large' : statusCode === 415 ? 'Unsupported Media Type' : 'Bad Request',
          message,
          path: `/api/v1/professionals/me/credentials/${credentialId}/document`,
        },
      );
    }

    credentialDocuments.set(credentialId, file);

    return {
      id: credential.id,
      type: credential.type,
      title: credential.title,
      issuer: credential.issuer ?? null,
      licenseNumber: credential.licenseNumber ?? null,
      year: credential.year ?? null,
      status: 'PENDING',
      documentUrl: `/api/v1/professionals/${currentProfile.id}/credentials/${credentialId}/document`,
    };
  },

  async getCredentialDocument(publicId: string, credentialId: string): Promise<Blob> {
    if (publicId !== currentProfile.id) {
      throw new MockProfessionalError(
        'Profesional no encontrado.',
        404,
        {
          timestamp: new Date().toISOString(),
          status: 404,
          error: 'Not Found',
          message: 'Profesional no encontrado.',
          path: `/api/v1/professionals/${publicId}/credentials/${credentialId}/document`,
        },
      );
    }

    const blob = credentialDocuments.get(credentialId);
    if (!blob) {
      throw new MockProfessionalError(
        'Documento no encontrado.',
        404,
        {
          timestamp: new Date().toISOString(),
          status: 404,
          error: 'Not Found',
          message: 'Documento respaldatorio no encontrado para la credencial.',
          path: `/api/v1/professionals/${publicId}/credentials/${credentialId}/document`,
        },
      );
    }

    return blob;
  },

  async uploadMyProfilePhoto(file: File): Promise<ProfessionalProfileOwnResponse> {
    const validation = validateProfilePhotoFile(file);
    if (!validation.valid) {
      const statusCode =
        validation.code === 'FILE_TOO_LARGE'
          ? 413
          : validation.code === 'INVALID_FORMAT'
            ? 415
            : 400;

      const message = validation.message ?? 'Imagen no válida.';
      throw new MockProfessionalError(
        message,
        statusCode,
        {
          timestamp: new Date().toISOString(),
          status: statusCode,
          error:
            statusCode === 413
              ? 'Payload Too Large'
              : statusCode === 415
                ? 'Unsupported Media Type'
                : 'Bad Request',
          message,
          path: '/api/v1/professionals/me/profile/photo',
        },
      );
    }

    const extension = file.name.split('.').pop()?.toLowerCase() ?? 'jpg';
    currentProfile = {
      ...currentProfile,
      profileImageUrl: `/media/mock-avatar-${Date.now()}.${extension}`,
    };

    return cloneProfile(currentProfile);
  },

  async getMyProfessionalProfile(): Promise<ProfessionalProfile> {
    return professionalMockService.getProfessionalProfile('spec-tableros');
  },

  async getMySchedule(): Promise<ScheduleSlot[]> {
    return cloneSchedule(currentSchedule);
  },

  async updateMySchedule(slots: readonly ScheduleSlot[]): Promise<ScheduleSlot[]> {
    currentSchedule = cloneSchedule(slots);
    return cloneSchedule(currentSchedule);
  },

  async updateMyLocation(): Promise<void> {
    // En modo mock no se persiste la ubicación: el tracking es best-effort.
  },

  async getProfessionalProfile(id: string): Promise<ProfessionalProfile> {
    if (id !== currentProfile.id) {
      throw new MockProfessionalError(
        'Profesional no encontrado.',
        404,
        {
          timestamp: new Date().toISOString(),
          status: 404,
          error: 'Not Found',
          message: 'Profesional no encontrado.',
          path: `/api/professionals/${id}`,
        },
      );
    }

    if (!currentProfile.active) {
      throw new MockProfessionalError(
        'Profesional no disponible o inactivo.',
        404,
        {
          timestamp: new Date().toISOString(),
          status: 404,
          error: 'Not Found',
          message: 'El profesional no está disponible actualmente.',
          path: `/api/professionals/${id}`,
        },
      );
    }

    const profile = cloneProfile(currentProfile);
    return {
      id: profile.id,
      fullName: profile.fullName,
      profileImageUrl: profile.profileImageUrl,
      identityVerified: isMockIdentityVerified(),
      trades: profile.trades,
      specialties: profile.specialties,
      credentials: profile.credentials,
      ratingSummary: profile.ratingSummary,
      recentReviews: profile.recentReviews,
      portfolio: profile.portfolio,
    };
  },

  reset(): void {
    currentProfile = cloneProfile(INITIAL_PROFESSIONAL_PROFILE);
    currentSchedule = [];
    credentialDocuments.clear();
    nextCredentialNumber = 100;
  },
};
