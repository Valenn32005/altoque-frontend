import apiClient from './apiClient';
import type { ProfessionalProfile } from '../types/professional';

export interface IProfessionalService {
  getProfessionalProfile(id: string): Promise<ProfessionalProfile>;
}

export const professionalService: IProfessionalService = {
  async getProfessionalProfile(id: string): Promise<ProfessionalProfile> {
    const response = await apiClient.get<ProfessionalProfile>(`/api/professionals/${id}`);
    return response.data;
  },
};
