import { describe, expect, it } from 'vitest';
import type { ClientProfile, UpdateClientProfileRequest } from './clientProfile';

describe('tipos de perfil de cliente', () => {
  it('valida ClientProfile completo', () => {
    const profile: ClientProfile = {
      clientId: 101,
      fullName: 'Juan Pérez',
      avatarUrl: 'https://ejemplo.com/avatar.jpg',
      approximateZone: 'Palermo, CABA',
      memberSince: '2026-01-15T10:00:00Z',
      averageRating: 4.8,
      totalReviewsCount: 12,
      totalRequestsCount: 5,
      completedHiringsCount: 4,
      reviews: [],
    };

    expect(profile.clientId).toBe(101);
    expect(profile.fullName).toBe('Juan Pérez');
    expect(profile.approximateZone).toBe('Palermo, CABA');
  });

  it('valida ClientProfile sin teléfono (el teléfono ya no forma parte del perfil)', () => {
    const profileWithoutPhone: ClientProfile = {
      clientId: 103,
      fullName: 'Carlos López',
      avatarUrl: null,
      approximateZone: 'Caballito, CABA',
      memberSince: '2026-03-01T08:00:00Z',
      averageRating: 5,
      totalReviewsCount: 2,
      totalRequestsCount: 2,
      completedHiringsCount: 2,
      reviews: [],
    };

    expect('phone' in profileWithoutPhone).toBe(false);
  });

  it('valida UpdateClientProfileRequest con campos completos en snake_case', () => {
    const request: UpdateClientProfileRequest = {
      full_name: 'Juan Carlos Pérez',
      profile_photo_url: 'https://ejemplo.com/nueva-foto.jpg',
      location_zone: 'Belgrano, CABA',
    };

    expect(request.full_name).toBe('Juan Carlos Pérez');
    expect(request.profile_photo_url).toBe('https://ejemplo.com/nueva-foto.jpg');
    expect(request.location_zone).toBe('Belgrano, CABA');
  });

  it('valida UpdateClientProfileRequest con valores parciales, null y cadena vacía para limpiar datos', () => {
    const partialRequest: UpdateClientProfileRequest = {
      full_name: 'Juan Pérez',
    };

    const clearFieldsRequest: UpdateClientProfileRequest = {
      location_zone: null,
      profile_photo_url: '',
    };

    expect(partialRequest.full_name).toBe('Juan Pérez');
    expect(clearFieldsRequest.location_zone).toBeNull();
    expect(clearFieldsRequest.profile_photo_url).toBe('');
  });
});
