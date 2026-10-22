export type PortfolioErrorCode =
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'LIMIT_REACHED'
  | 'FILE_TOO_LARGE'
  | 'INVALID_FORMAT'
  | 'VALIDATION_ERROR'
  | 'NETWORK_ERROR'
  | 'SERVER_ERROR'
  | 'UNKNOWN';

export class PortfolioApiError extends Error {
  readonly statusCode?: number;
  readonly code: PortfolioErrorCode;
  readonly isNetworkError: boolean;

  constructor(
    message: string,
    code: PortfolioErrorCode,
    statusCode?: number,
    isNetworkError = false,
  ) {
    super(message);
    this.name = 'PortfolioApiError';
    this.code = code;
    this.statusCode = statusCode;
    this.isNetworkError = isNetworkError;
  }
}

export interface CreatePortfolioWorkRequest {
  /** Entre 1 y 5 fotos seleccionadas para el nuevo trabajo. */
  readonly files: readonly File[];
  readonly title?: string | null;
  readonly description?: string | null;
}

export interface AddPortfolioPhotoRequest {
  readonly file: File;
}

export interface UpdatePortfolioWorkRequest {
  /** null = no cambiar; "" = borrar; string = reemplazar */
  readonly title: string | null;
  readonly description: string | null;
}

export interface ReorderPortfolioRequest {
  readonly itemIds: readonly string[];
}

export interface ReorderPortfolioPhotosRequest {
  readonly photoIds: readonly string[];
}

export interface PortfolioUiError {
  readonly code: PortfolioErrorCode;
  readonly message: string;
  readonly statusCode?: number;
}

export type PortfolioOperation =
  | { readonly type: 'upload' }
  | { readonly type: 'addPhoto'; readonly workId: string }
  | { readonly type: 'update'; readonly workId: string }
  | { readonly type: 'delete'; readonly workId: string }
  | { readonly type: 'deletePhoto'; readonly workId: string; readonly photoId: string }
  | { readonly type: 'reorder' }
  | { readonly type: 'reorderPhotos'; readonly workId: string };
