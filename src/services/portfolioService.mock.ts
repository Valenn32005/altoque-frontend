import type { IPortfolioService } from './portfolioService';
import type { PortfolioPhoto, PortfolioWork } from '../types/professional';
import type {
  AddPortfolioPhotoRequest,
  CreatePortfolioWorkRequest,
  UpdatePortfolioWorkRequest,
} from '../types/portfolio';
import { PortfolioApiError } from '../types/portfolio';
import {
  MAX_PHOTOS_PER_WORK,
  MAX_PORTFOLIO_WORKS,
  normalizePortfolioText,
  validatePortfolioFile,
  validatePortfolioFiles,
  validatePortfolioText,
  validatePortfolioWorkLimit,
  validateReorder,
} from '../utils/portfolioValidation';
import type { PortfolioValidationResult } from '../utils/portfolioValidation';
import { isValidUuid } from '../utils/uuid';

export interface IPortfolioMockService extends IPortfolioService {
  reset(): void;
}

const INITIAL_PORTFOLIO: readonly PortfolioWork[] = [
  {
    id: '11111111-1111-4111-8111-111111111111',
    title: 'Instalación de caldera',
    description: 'Instalación y calibración de caldera dual.',
    displayOrder: 0,
    photos: [
      {
        id: '11111111-1111-4111-8111-aaaaaaaaaaaa',
        imageUrl: 'https://cdn.altoque.com/portfolio/caldera.jpg',
        displayOrder: 0,
      },
      {
        id: '11111111-1111-4111-8111-bbbbbbbbbbbb',
        imageUrl: 'https://cdn.altoque.com/portfolio/caldera-detalle.jpg',
        displayOrder: 1,
      },
    ],
  },
  {
    id: '22222222-2222-4222-8222-222222222222',
    title: null,
    description: 'Renovación completa del baño principal.',
    displayOrder: 1,
    photos: [
      {
        id: '22222222-2222-4222-8222-aaaaaaaaaaaa',
        imageUrl: 'https://cdn.altoque.com/portfolio/bano.jpg',
        displayOrder: 0,
      },
    ],
  },
];

function cloneWork(work: PortfolioWork): PortfolioWork {
  return {
    ...work,
    photos: work.photos.map((photo) => ({ ...photo })),
  };
}

function createInitialWorks(): PortfolioWork[] {
  return INITIAL_PORTFOLIO.map(cloneWork);
}

let works: PortfolioWork[] = createInitialWorks();
let nextWorkNumber = 0;
let nextPhotoNumber = 0;

function createWorkId(): string {
  nextWorkNumber += 1;
  return `00000000-0000-4000-8000-${nextWorkNumber.toString(16).padStart(12, '0')}`;
}

function createPhotoId(): string {
  nextPhotoNumber += 1;
  return `00000000-0000-4000-9000-${nextPhotoNumber.toString(16).padStart(12, '0')}`;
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
      'El identificador del elemento no es válido.',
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

function sortedWorks(): PortfolioWork[] {
  return [...works]
    .sort((first, second) => first.displayOrder - second.displayOrder)
    .map(cloneWork);
}

function findWork(workId: string): PortfolioWork {
  const work = works.find((portfolioWork) => portfolioWork.id === workId);
  if (!work) {
    throw new PortfolioApiError('El recurso solicitado no existe.', 'NOT_FOUND', 404);
  }
  return work;
}

function findPhoto(work: PortfolioWork, photoId: string): PortfolioPhoto {
  const photo = work.photos.find((candidate) => candidate.id === photoId);
  if (!photo) {
    throw new PortfolioApiError('El recurso solicitado no existe.', 'NOT_FOUND', 404);
  }
  return photo;
}

export const portfolioMockService: IPortfolioMockService = {
  async list(): Promise<readonly PortfolioWork[]> {
    return sortedWorks();
  },

  async create(input: CreatePortfolioWorkRequest): Promise<PortfolioWork> {
    assertValid(validatePortfolioWorkLimit(works.length));
    assertValid(validatePortfolioFiles(input.files));

    if (input.title !== undefined && input.title !== null) {
      assertValid(validatePortfolioText(input.title));
    }

    if (input.description !== undefined && input.description !== null) {
      assertValid(validatePortfolioText(input.description));
    }

    const createdWork: PortfolioWork = {
      id: createWorkId(),
      title: normalizeOptionalText(input.title),
      description: normalizeOptionalText(input.description),
      displayOrder: works.length,
      photos: input.files.map((file, index) => ({
        id: createPhotoId(),
        imageUrl: URL.createObjectURL(file),
        displayOrder: index,
      })),
    };

    works = [...works, createdWork];
    return cloneWork(createdWork);
  },

  async addPhoto(
    workId: string,
    input: AddPortfolioPhotoRequest,
  ): Promise<PortfolioWork> {
    assertValidId(workId);
    const work = findWork(workId);
    assertValid(validatePortfolioFile(input.file, work.photos.length));

    const updatedWork: PortfolioWork = {
      ...work,
      photos: [
        ...work.photos,
        {
          id: createPhotoId(),
          imageUrl: URL.createObjectURL(input.file),
          displayOrder: work.photos.length,
        },
      ],
    };

    works = works.map((candidate) => (candidate.id === workId ? updatedWork : candidate));
    return cloneWork(updatedWork);
  },

  async update(
    workId: string,
    payload: UpdatePortfolioWorkRequest,
  ): Promise<PortfolioWork> {
    assertValidId(workId);
    const currentWork = findWork(workId);

    if (payload.title !== null) {
      assertValid(validatePortfolioText(payload.title));
    }

    if (payload.description !== null) {
      assertValid(validatePortfolioText(payload.description));
    }

    const updatedWork: PortfolioWork = {
      ...currentWork,
      title: payload.title === null ? currentWork.title : normalizePortfolioText(payload.title),
      description:
        payload.description === null
          ? currentWork.description ?? null
          : normalizePortfolioText(payload.description),
    };

    works = works.map((candidate) => (candidate.id === workId ? updatedWork : candidate));
    return cloneWork(updatedWork);
  },

  async remove(workId: string): Promise<void> {
    assertValidId(workId);
    findWork(workId);

    works = works
      .filter((work) => work.id !== workId)
      .map((work, index) => ({ ...work, displayOrder: index }));
  },

  async removePhoto(workId: string, photoId: string): Promise<void> {
    assertValidId(workId);
    assertValidId(photoId);
    const work = findWork(workId);
    findPhoto(work, photoId);

    const updatedWork: PortfolioWork = {
      ...work,
      photos: work.photos
        .filter((photo) => photo.id !== photoId)
        .map((photo, index) => ({ ...photo, displayOrder: index })),
    };

    works = works.map((candidate) => (candidate.id === workId ? updatedWork : candidate));
  },

  async reorder(itemIds: readonly string[]): Promise<readonly PortfolioWork[]> {
    const currentIds = works.map((work) => work.id);
    assertValid(validateReorder(itemIds, currentIds, MAX_PORTFOLIO_WORKS));

    const worksById = new Map(works.map((work) => [work.id, work]));
    const reorderedWorks: PortfolioWork[] = itemIds.map((id, index) => {
      const work = worksById.get(id);
      if (!work) {
        throw new PortfolioApiError('El recurso solicitado no existe.', 'NOT_FOUND', 404);
      }
      return { ...work, displayOrder: index };
    });

    works = reorderedWorks;
    return sortedWorks();
  },

  async reorderPhotos(
    workId: string,
    photoIds: readonly string[],
  ): Promise<PortfolioWork> {
    assertValidId(workId);
    const work = findWork(workId);
    const currentIds = work.photos.map((photo) => photo.id);
    assertValid(validateReorder(photoIds, currentIds, MAX_PHOTOS_PER_WORK));

    const photosById = new Map(work.photos.map((photo) => [photo.id, photo]));
    const updatedWork: PortfolioWork = {
      ...work,
      photos: photoIds.map((id, index) => {
        const photo = photosById.get(id);
        if (!photo) {
          throw new PortfolioApiError('El recurso solicitado no existe.', 'NOT_FOUND', 404);
        }
        return { ...photo, displayOrder: index };
      }),
    };

    works = works.map((candidate) => (candidate.id === workId ? updatedWork : candidate));
    return cloneWork(updatedWork);
  },

  reset(): void {
    works = createInitialWorks();
    nextWorkNumber = 0;
    nextPhotoNumber = 0;
  },
};
