import { describe, expect, it } from 'vitest';
import { PortfolioApiError } from './portfolio';
import type {
  CreatePortfolioItemRequest,
  PortfolioOperation,
  PortfolioUiError,
  ReorderPortfolioRequest,
  UpdatePortfolioItemRequest,
} from './portfolio';

describe('PortfolioApiError', () => {
  it('crea un error de API con message, code y statusCode', () => {
    const error = new PortfolioApiError(
      'Ya alcanzaste el límite de 5 fotos.',
      'LIMIT_REACHED',
      409,
    );

    expect(error).toBeInstanceOf(Error);
    expect(error).toBeInstanceOf(PortfolioApiError);
    expect(error.name).toBe('PortfolioApiError');
    expect(error.message).toBe('Ya alcanzaste el límite de 5 fotos.');
    expect(error.code).toBe('LIMIT_REACHED');
    expect(error.statusCode).toBe(409);
    expect(error.isNetworkError).toBe(false);
  });

  it('marca los errores de red sin statusCode', () => {
    const error = new PortfolioApiError(
      'No se pudo conectar con el servidor.',
      'NETWORK_ERROR',
      undefined,
      true,
    );

    expect(error.code).toBe('NETWORK_ERROR');
    expect(error.statusCode).toBeUndefined();
    expect(error.isNetworkError).toBe(true);
  });
});

describe('tipos de request del portfolio', () => {
  it('acepta CreatePortfolioItemRequest con textos nulos', () => {
    const request = {
      file: new File(['contenido'], 'trabajo.jpg', { type: 'image/jpeg' }),
      title: null,
      description: null,
    } satisfies CreatePortfolioItemRequest;

    expect(request.file.name).toBe('trabajo.jpg');
    expect(request.title).toBeNull();
    expect(request.description).toBeNull();
  });

  it('acepta UpdatePortfolioItemRequest con null y cadena vacía', () => {
    const request = {
      title: null,
      description: '',
    } satisfies UpdatePortfolioItemRequest;

    expect(request.title).toBeNull();
    expect(request.description).toBe('');
  });

  it('acepta ReorderPortfolioRequest con una lista inmutable de IDs', () => {
    const request = {
      itemIds: ['item-1', 'item-2', 'item-3'],
    } satisfies ReorderPortfolioRequest;

    expect(request.itemIds).toEqual(['item-1', 'item-2', 'item-3']);
  });

  it('compone PortfolioUiError y PortfolioOperation', () => {
    const uiError = {
      code: 'UNAUTHORIZED',
      message: 'Sesión no válida.',
      statusCode: 401,
    } satisfies PortfolioUiError;

    const operations: readonly PortfolioOperation[] = [
      { type: 'upload' },
      { type: 'update', itemId: 'item-1' },
      { type: 'delete', itemId: 'item-1' },
      { type: 'reorder' },
    ];

    expect(uiError.statusCode).toBe(401);
    expect(operations).toHaveLength(4);
  });
});
