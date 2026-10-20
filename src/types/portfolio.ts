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

export interface CreatePortfolioItemRequest {
  readonly file: File;
  readonly title?: string | null;
  readonly description?: string | null;
}

export interface UpdatePortfolioItemRequest {
  /** null = no cambiar; "" = borrar; string = reemplazar */
  readonly title: string | null;
  readonly description: string | null;
}

export interface ReorderPortfolioRequest {
  readonly itemIds: readonly string[];
}

export interface PortfolioUiError {
  readonly code: PortfolioErrorCode;
  readonly message: string;
  readonly statusCode?: number;
}

export type PortfolioOperation =
  | { readonly type: 'upload' }
  | { readonly type: 'update'; readonly itemId: string }
  | { readonly type: 'delete'; readonly itemId: string }
  | { readonly type: 'reorder' };
