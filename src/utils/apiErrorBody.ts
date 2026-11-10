import axios from 'axios';

export interface ParsedApiErrorField {
  readonly field: string;
  readonly message: string;
}

/** Cuerpo de error normalizado del backend (`{code, message, fields}` o el formato genérico). */
export interface ParsedApiError {
  readonly statusCode?: number;
  readonly code?: string;
  readonly message?: string;
  readonly fields: readonly ParsedApiErrorField[];
  /** true si no hubo respuesta del servidor (corte de red, timeout). */
  readonly isNetworkError: boolean;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function parseFields(value: unknown): readonly ParsedApiErrorField[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.filter(
    (item): item is ParsedApiErrorField =>
      isRecord(item) && typeof item.field === 'string' && typeof item.message === 'string',
  );
}

/**
 * Con `responseType: 'blob'` axios entrega los errores JSON como Blob: se lo
 * convierte a texto y se parsea para no perder el código de error del backend.
 */
async function readBody(data: unknown): Promise<unknown> {
  if (typeof Blob !== 'undefined' && data instanceof Blob) {
    try {
      return JSON.parse(await data.text());
    } catch {
      return undefined;
    }
  }
  return data;
}

/** Devuelve null si el error no proviene de axios. */
export async function parseApiError(error: unknown): Promise<ParsedApiError | null> {
  if (!axios.isAxiosError(error)) {
    return null;
  }

  if (!error.response) {
    return { fields: [], isNetworkError: true };
  }

  const body = await readBody(error.response.data);
  const record = isRecord(body) ? body : {};

  return {
    statusCode: error.response.status,
    code: typeof record.code === 'string' ? record.code : undefined,
    message:
      typeof record.message === 'string' && record.message.trim().length > 0
        ? record.message
        : undefined,
    fields: parseFields(record.fields),
    isNetworkError: false,
  };
}
