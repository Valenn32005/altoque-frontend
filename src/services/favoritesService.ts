import axios from 'axios';
import apiClient from './apiClient';
import type {
  FavoriteStatusResponse,
  PaginatedFavoritesResponse,
} from '../types/favorites';

export const FAVORITES_API_BASE_PATH = '/api/v1/clients/me/favorites';

/**
 * Consulta si un profesional específico está en la lista de favoritos del cliente autenticado.
 */
export async function checkIsFavorite(professionalId: string): Promise<boolean> {
  const url = `${FAVORITES_API_BASE_PATH}/${encodeURIComponent(professionalId)}`;
  const response = await apiClient.get<FavoriteStatusResponse>(url);
  return Boolean(response.data?.isFavorite);
}

/**
 * Agrega un profesional a la lista de favoritos del cliente.
 * Trata el código 409 (Conflict - ya en favoritos) de forma idempotente como éxito.
 */
export async function addFavorite(professionalId: string): Promise<void> {
  const url = `${FAVORITES_API_BASE_PATH}/${encodeURIComponent(professionalId)}`;
  try {
    await apiClient.put(url);
  } catch (error: unknown) {
    if (axios.isAxiosError(error) && error.response?.status === 409) {
      // Idempotente: ya estaba en favoritos
      return;
    }
    throw error;
  }
}

/**
 * Quita un profesional de la lista de favoritos del cliente.
 * Trata el código 404 (Not Found - ya no está en favoritos) de forma idempotente como éxito.
 */
export async function removeFavorite(professionalId: string): Promise<void> {
  const url = `${FAVORITES_API_BASE_PATH}/${encodeURIComponent(professionalId)}`;
  try {
    await apiClient.delete(url);
  } catch (error: unknown) {
    if (axios.isAxiosError(error) && error.response?.status === 404) {
      // Idempotente: no estaba o ya fue quitado
      return;
    }
    throw error;
  }
}

/**
 * Obtiene la lista paginada de profesionales favoritos del cliente autenticado.
 */
export async function getFavorites(
  page: number = 0,
  size: number = 20,
): Promise<PaginatedFavoritesResponse> {
  const response = await apiClient.get<PaginatedFavoritesResponse>(FAVORITES_API_BASE_PATH, {
    params: { page, size },
  });
  return response.data;
}

export const favoritesService = {
  checkIsFavorite,
  addFavorite,
  removeFavorite,
  getFavorites,
};

export default favoritesService;
