import apiClient from './apiClient';
import type { FeaturedProfessional } from '../types/featuredProfessional';

const FEATURED_PROFESSIONALS_URL = '/api/v1/public/featured-professionals';

/** Profesionales reales con foto que se muestran en la página de presentación (público). */
export async function getFeaturedProfessionals(): Promise<FeaturedProfessional[]> {
  const response = await apiClient.get<FeaturedProfessional[]>(FEATURED_PROFESSIONALS_URL);
  return Array.isArray(response.data) ? response.data : [];
}
