import { vi } from 'vitest';
import apiClient from './apiClient';
import { professionalService } from './professionalService';
import type { ProfessionalProfile } from '../types/professional';

vi.mock('./apiClient', () => ({
  default: {
    get: vi.fn(),
  },
}));

const mockedGet = vi.mocked(apiClient.get);

const profile: ProfessionalProfile = {
  id: 'f47ac10b-58cc-4372-a567-0e02b2c3d479',
  fullName: 'Mariano Rodríguez',
  profileImageUrl: null,
  trades: [],
  specialties: [],
  credentials: [],
  ratingSummary: { averageRating: 4.8, totalReviews: 34, hasReviews: true },
  recentReviews: [],
  portfolio: [],
};

describe('professionalService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('deserializa la respuesta 200 OK del backend', async () => {
    mockedGet.mockResolvedValueOnce({ data: profile });

    await expect(professionalService.getProfessionalProfile(profile.id)).resolves.toEqual(profile);
    expect(mockedGet).toHaveBeenCalledWith(`/api/professionals/${profile.id}`);
  });

  it('propaga el error HTTP 404', async () => {
    const notFound = new Error('Not Found');
    mockedGet.mockRejectedValueOnce(notFound);

    await expect(professionalService.getProfessionalProfile(profile.id)).rejects.toBe(notFound);
  });

  it('propaga el error HTTP 500', async () => {
    const serverError = new Error('Internal Server Error');
    mockedGet.mockRejectedValueOnce(serverError);

    await expect(professionalService.getProfessionalProfile(profile.id)).rejects.toBe(serverError);
  });
});
