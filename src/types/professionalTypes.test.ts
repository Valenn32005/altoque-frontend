import { describe, expect, it } from 'vitest';
import type {
  CreateCredentialRequest,
  CredentialResponseDTO,
  ProfessionalProfileOwnResponse,
  UpdateProfessionalProfileRequest,
} from './professional';

describe('tipos de perfil profesional propio y credenciales', () => {
  it('valida ProfessionalProfileOwnResponse con active', () => {
    const ownProfile: ProfessionalProfileOwnResponse = {
      id: 'f47ac10b-58cc-4372-a567-0e02b2c3d479',
      fullName: 'Martín Electricista',
      profileImageUrl: 'https://ejemplo.com/pro.jpg',
      active: true,
      trades: [{ id: 'trade-1', name: 'Electricidad' }],
      specialties: [{ id: 'spec-1', tradeName: 'Electricidad', name: 'Tableros e Instalaciones' }],
      credentials: [
        {
          id: 'cred-1',
          type: 'OFFICIAL_LICENSE',
          title: 'Matrícula COPIME',
          issuer: 'COPIME',
          licenseNumber: 'EL-12345',
          isVerified: false,
        },
      ],
      ratingSummary: {
        averageRating: 4.9,
        totalReviews: 8,
        hasReviews: true,
      },
      recentReviews: [],
      portfolio: [],
    };

    expect(ownProfile.id).toBe('f47ac10b-58cc-4372-a567-0e02b2c3d479');
    expect(ownProfile.active).toBe(true);
    expect(ownProfile.trades).toHaveLength(1);
    expect(ownProfile.specialties).toHaveLength(1);
    expect(ownProfile.credentials).toHaveLength(1);
  });

  it('valida ProfessionalProfileOwnResponse con disponibilidad inactiva', () => {
    const inactiveProfile: ProfessionalProfileOwnResponse = {
      id: 'f47ac10b-58cc-4372-a567-0e02b2c3d480',
      fullName: 'Carlos Plomero',
      profileImageUrl: null,
      active: false,
      trades: [],
      specialties: [],
      credentials: [],
      ratingSummary: {
        averageRating: null,
        totalReviews: 0,
        hasReviews: false,
      },
      recentReviews: [],
      portfolio: [],
    };

    expect(inactiveProfile.active).toBe(false);
    expect('phone' in inactiveProfile).toBe(false);
  });

  it('valida UpdateProfessionalProfileRequest con campos en snake_case', () => {
    const updateRequest: UpdateProfessionalProfileRequest = {
      full_name: 'Martín Nuevo Nombre',
      profile_image_url: 'https://ejemplo.com/avatar-editado.jpg',
      active: false,
      specialty_ids: ['spec-1', 'spec-2'],
    };

    expect(updateRequest.full_name).toBe('Martín Nuevo Nombre');
    expect(updateRequest.profile_image_url).toBe('https://ejemplo.com/avatar-editado.jpg');
    expect(updateRequest.active).toBe(false);
    expect(updateRequest.specialty_ids).toEqual(['spec-1', 'spec-2']);
  });

  it('valida UpdateProfessionalProfileRequest con valores parciales y null', () => {
    const partialRequest: UpdateProfessionalProfileRequest = {
      active: true,
    };

    expect(partialRequest.active).toBe(true);
    expect(partialRequest.full_name).toBeUndefined();
  });

  it('valida CreateCredentialRequest en camelCase (licenseNumber)', () => {
    const newCredential: CreateCredentialRequest = {
      type: 'TECHNICAL_CERTIFICATION',
      title: 'Instalador Certificado de Aires Split',
      issuer: 'Cámara Argentina de Refrigeración',
      licenseNumber: 'CERT-9876',
      year: 2024,
    };

    expect(newCredential.type).toBe('TECHNICAL_CERTIFICATION');
    expect(newCredential.title).toBe('Instalador Certificado de Aires Split');
    expect(newCredential.issuer).toBe('Cámara Argentina de Refrigeración');
    expect(newCredential.licenseNumber).toBe('CERT-9876');
    expect(newCredential.year).toBe(2024);

    const minimalCredential: CreateCredentialRequest = {
      type: 'TECHNICAL_CERTIFICATION',
      title: 'Certificación de oficio',
    };

    expect(minimalCredential.issuer).toBeUndefined();
    expect(minimalCredential.licenseNumber).toBeUndefined();
    expect(minimalCredential.year).toBeUndefined();
  });

  it('valida CredentialResponseDTO devuelto tras creación o carga de documento', () => {
    const responseDto: CredentialResponseDTO = {
      id: 'cred-uuid-1234',
      type: 'OFFICIAL_LICENSE',
      title: 'Matrícula Nacional Gasista',
      issuer: 'ENARGAS',
      licenseNumber: 'GAS-5544',
      year: 2023,
      status: 'PENDING',
      documentUrl: 'https://al-toque.s3.amazonaws.com/credentials/doc.pdf',
    };

    expect(responseDto.id).toBe('cred-uuid-1234');
    expect(responseDto.status).toBe('PENDING');
    expect(responseDto.year).toBe(2023);
    expect(responseDto.documentUrl).toBe('https://al-toque.s3.amazonaws.com/credentials/doc.pdf');
  });
});
