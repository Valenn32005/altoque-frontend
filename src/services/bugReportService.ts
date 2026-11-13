import axios from 'axios';
import apiClient from './apiClient';

export const BUG_REPORT_MIN_LENGTH = 10;
export const BUG_REPORT_MAX_LENGTH = 2000;
export const BUG_REPORT_MAX_FILE_BYTES = 5 * 1024 * 1024;
export const BUG_REPORT_ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

const GENERIC_ERROR = 'No se pudo enviar el reporte. Intentá nuevamente más tarde.';

function extractMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    if (!error.response) {
      return 'No fue posible conectar con el servidor. Revisá tu conexión a internet.';
    }
    const data = error.response.data as { message?: unknown } | undefined;
    if (error.response.status < 500 && typeof data?.message === 'string' && data.message.trim()) {
      return data.message;
    }
  }
  return GENERIC_ERROR;
}

/** Envía un reporte de bug (usuarios autenticados). La captura es opcional. */
export async function submitBugReport(description: string, screenshot?: File | null): Promise<void> {
  const formData = new FormData();
  formData.append('description', description.trim());
  if (screenshot) {
    formData.append('screenshot', screenshot);
  }
  try {
    await apiClient.post('/api/v1/bug-reports', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  } catch (error: unknown) {
    throw new Error(extractMessage(error));
  }
}
