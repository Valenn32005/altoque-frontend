import type { IPortfolioService } from './portfolioService';
import type { PortfolioItem } from '../types/professional';
import type {
  CreatePortfolioItemRequest,
  UpdatePortfolioItemRequest,
} from '../types/portfolio';
import { PortfolioApiError } from '../types/portfolio';
import {
  normalizePortfolioText,
  validatePortfolioFile,
  validatePortfolioText,
  validateReorder,
} from '../utils/portfolioValidation';
import type { PortfolioValidationResult } from '../utils/portfolioValidation';
import { isValidUuid } from '../utils/uuid';

export interface IPortfolioMockService extends IPortfolioService {
  reset(): void;
}

const INITIAL_PORTFOLIO: readonly PortfolioItem[] = [
  {
    id: '11111111-1111-4111-8111-111111111111',
    title: 'Instalación de caldera',
    description: 'Instalación y calibración de caldera dual.',
    imageUrl: 'https://cdn.altoque.com/portfolio/caldera.jpg',
    displayOrder: 0,
  },
  {
    id: '22222222-2222-4222-8222-222222222222',
    title: null,
    description: 'Renovación completa del baño principal.',
    imageUrl: 'https://cdn.altoque.com/portfolio/bano.jpg',
    displayOrder: 1,
  },
  {
    id: '33333333-3333-4333-8333-333333333333',
    title: 'Reparación de termotanque',
    description: null,
    imageUrl: 'https://cdn.altoque.com/portfolio/termotanque.jpg',
    displayOrder: 2,
  },
];

function createInitialItems(): PortfolioItem[] {
  return INITIAL_PORTFOLIO.map((item) => ({ ...item }));
}

let items: PortfolioItem[] = createInitialItems();
let nextItemNumber = 0;

function createId(): string {
  nextItemNumber += 1;
  return `00000000-0000-4000-8000-${nextItemNumber.toString(16).padStart(12, '0')}`;
}

function toPortfolioApiError(result: PortfolioValidationResult): PortfolioApiError | null {
  if (result.valid) {
    return null;
  }

  const message = result.message ?? 'Error en la solicitud.';

  switch (result.code) {
    case 'LIMIT_REACHED':
      return new PortfolioApiError(message, 'LIMIT_REACHED', 409);
    case 'FILE_TOO_LARGE':
      return new PortfolioApiError(message, 'FILE_TOO_LARGE', 413);
    case 'INVALID_FORMAT':
      return new PortfolioApiError(message, 'INVALID_FORMAT', 415);
    default:
      return new PortfolioApiError(message, 'VALIDATION_ERROR', 400);
  }
}

function assertValid(result: PortfolioValidationResult): void {
  const error = toPortfolioApiError(result);
  if (error) {
    throw error;
  }
}

function assertValidId(id: string): void {
  if (!isValidUuid(id)) {
    throw new PortfolioApiError(
      'El identificador de la foto no es válido.',
      'VALIDATION_ERROR',
      400,
    );
  }
}

function normalizeOptionalText(value: string | null | undefined): string | null {
  if (value === null || value === undefined) {
    return null;
  }
  return normalizePortfolioText(value);
}

function sortedItems(): PortfolioItem[] {
  return [...items]
    .sort((first, second) => first.displayOrder - second.displayOrder)
    .map((item) => ({ ...item }));
}

function findItem(id: string): PortfolioItem {
  const item = items.find((portfolioItem) => portfolioItem.id === id);
  if (!item) {
    throw new PortfolioApiError('El recurso solicitado no existe.', 'NOT_FOUND', 404);
  }
  return item;
}

export const portfolioMockService: IPortfolioMockService = {
  async list(): Promise<readonly PortfolioItem[]> {
    return sortedItems();
  },

  async create(input: CreatePortfolioItemRequest): Promise<PortfolioItem> {
    assertValid(validatePortfolioFile(input.file, items.length));

    if (input.title !== undefined && input.title !== null) {
      assertValid(validatePortfolioText(input.title));
    }

    if (input.description !== undefined && input.description !== null) {
      assertValid(validatePortfolioText(input.description));
    }

    const createdItem: PortfolioItem = {
      id: createId(),
      title: normalizeOptionalText(input.title),
      description: normalizeOptionalText(input.description),
      imageUrl: URL.createObjectURL(input.file),
      displayOrder: items.length,
    };

    items = [...items, createdItem];
    return { ...createdItem };
  },

  async update(id: string, payload: UpdatePortfolioItemRequest): Promise<PortfolioItem> {
    assertValidId(id);
    const currentItem = findItem(id);

    if (payload.title !== null) {
      assertValid(validatePortfolioText(payload.title));
    }

    if (payload.description !== null) {
      assertValid(validatePortfolioText(payload.description));
    }

    const updatedItem: PortfolioItem = {
      ...currentItem,
      title: payload.title === null ? currentItem.title : normalizePortfolioText(payload.title),
      description:
        payload.description === null
          ? currentItem.description ?? null
          : normalizePortfolioText(payload.description),
    };

    items = items.map((item) => (item.id === id ? updatedItem : item));
    return { ...updatedItem };
  },

  async remove(id: string): Promise<void> {
    assertValidId(id);
    findItem(id);

    items = items
      .filter((item) => item.id !== id)
      .map((item, index) => ({ ...item, displayOrder: index }));
  },

  async reorder(itemIds: readonly string[]): Promise<readonly PortfolioItem[]> {
    const currentIds = items.map((item) => item.id);
    assertValid(validateReorder(itemIds, currentIds));

    const itemsById = new Map(items.map((item) => [item.id, item]));
    const reorderedItems: PortfolioItem[] = itemIds.map((id, index) => {
      const item = itemsById.get(id);
      if (!item) {
        throw new PortfolioApiError('El recurso solicitado no existe.', 'NOT_FOUND', 404);
      }
      return { ...item, displayOrder: index };
    });

    items = reorderedItems;
    return sortedItems();
  },

  reset(): void {
    items = createInitialItems();
    nextItemNumber = 0;
  },
};
