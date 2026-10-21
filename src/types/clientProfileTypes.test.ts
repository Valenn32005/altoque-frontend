import { describe, expect, it } from 'vitest';
import type { ClientProfile, UpdateClientProfileRequest } from './clientProfile';

describe('tipos de perfil de cliente', () => {
  it('valida ClientProfile con teléfono informado', () => {
    const profile: ClientProfile = {
      clientId: 101,
      fullName: 'Juan Pérez',
      avatarUrl: 'https://ejemplo.com/avatar.jpg',
      phone: '+541198765432',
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
    expect(profile.phone).toBe('+541198765432');
    expect(profile.approximateZone).toBe('Palermo, CABA');
  });

  it('valida ClientProfile con teléfono null o ausente (compatibilidad con ficha pública de US 32)', () => {
    const profileWithNullPhone: ClientProfile = {
      clientId: 102,
      fullName: 'María García',
      avatarUrl: null,
      phone: null,
      approximateZone: null,
      memberSince: '2026-02-01T12:00:00Z',
      averageRating: 0,
      totalReviewsCount: 0,
      totalRequestsCount: 1,
      completedHiringsCount: 0,
      reviews: [],
    };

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

    expect(profileWithNullPhone.phone).toBeNull();
    expect(profileWithoutPhone.phone).toBeUndefined();
    expect('phone' in profileWithoutPhone).toBe(false);
  });

  it('valida UpdateClientProfileRequest con campos completos en snake_case', () => {
    const request: UpdateClientProfileRequest = {
      full_name: 'Juan Carlos Pérez',
      phone: '+541112345678',
      profile_photo_url: 'https://ejemplo.com/nueva-foto.jpg',
      location_zone: 'Belgrano, CABA',
    };

    expect(request.full_name).toBe('Juan Carlos Pérez');
    expect(request.phone).toBe('+541112345678');
    expect(request.profile_photo_url).toBe('https://ejemplo.com/nueva-foto.jpg');
    expect(request.location_zone).toBe('Belgrano, CABA');
  });

  it('valida UpdateClientProfileRequest con valores parciales, null y cadena vacía para limpiar datos', () => {
    const partialRequest: UpdateClientProfileRequest = {
      full_name: 'Juan Pérez',
    };

    const clearFieldsRequest: UpdateClientProfileRequest = {
      phone: '',
      location_zone: null,
      profile_photo_url: '',
    };

    expect(partialRequest.full_name).toBe('Juan Pérez');
    expect(partialRequest.phone).toBeUndefined();
    expect(clearFieldsRequest.phone).toBe('');
    expect(clearFieldsRequest.location_zone).toBeNull();
    expect(clearFieldsRequest.profile_photo_url).toBe('');
  });
});
