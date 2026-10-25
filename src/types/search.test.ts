import { describe, expect, it } from 'vitest';
import type {
  PageResult,
  ProfessionalSearchFilters,
  ProfessionalSummaryItem,
  SearchSortBy,
  SearchSortOrder,
} from './search';

describe('tipos de búsqueda de profesionales', () => {
  it('valida SearchSortBy con valores rating y visitCost', () => {
    const sortByRating: SearchSortBy = 'rating';
    const sortByCost: SearchSortBy = 'visitCost';

    expect(sortByRating).toBe('rating');
    expect(sortByCost).toBe('visitCost');
  });

  it('valida SearchSortOrder con valores asc y desc', () => {
    const orderAsc: SearchSortOrder = 'asc';
    const orderDesc: SearchSortOrder = 'desc';

    expect(orderAsc).toBe('asc');
    expect(orderDesc).toBe('desc');
  });

  it('valida ProfessionalSummaryItem con datos completos', () => {
    const item: ProfessionalSummaryItem = {
      id: 'f47ac10b-58cc-4372-a567-0e02b2c3d479',
      fullName: 'Mariano Rodríguez',
      profileImageUrl: 'https://example.com/avatar.jpg',
      trades: [{ code: 'PLOMERIA', name: 'Plomería' }],
      specialties: ['Instalaciones'],
      averageRating: 4.8,
      reviewsCount: 15,
      visitCost: 12500,
      hasDocument: true,
      isVerified: true,
    };

    expect(item.id).toBe('f47ac10b-58cc-4372-a567-0e02b2c3d479');
    expect(item.fullName).toBe('Mariano Rodríguez');
    expect(item.profileImageUrl).toBe('https://example.com/avatar.jpg');
    expect(item.trades).toEqual([{ code: 'PLOMERIA', name: 'Plomería' }]);
    expect(item.specialties).toEqual(['Instalaciones']);
    expect(item.averageRating).toBe(4.8);
    expect(item.reviewsCount).toBe(15);
    expect(item.visitCost).toBe(12500);
    expect(item.hasDocument).toBe(true);
    expect(item.isVerified).toBe(true);
  });

  it('valida ProfessionalSummaryItem con valores nulos opcionales', () => {
    const item: ProfessionalSummaryItem = {
      id: 'f47ac10b-58cc-4372-a567-0e02b2c3d479',
      fullName: 'Carlos Gómez',
      profileImageUrl: null,
      trades: [],
      specialties: [],
      averageRating: 0,
      reviewsCount: 0,
      visitCost: null,
      hasDocument: false,
      isVerified: false,
    };

    expect(item.profileImageUrl).toBeNull();
    expect(item.visitCost).toBeNull();
    expect(item.trades).toEqual([]);
    expect(item.hasDocument).toBe(false);
    expect(item.isVerified).toBe(false);
  });

  it('valida ProfessionalSearchFilters requeridos y opcionales', () => {
    const minimalFilters: ProfessionalSearchFilters = {
      tradeCode: 'GASISTA',
    };

    const fullFilters: ProfessionalSearchFilters = {
      tradeCode: 'ELECTRICISTA',
      minVisitCost: 5000,
      maxVisitCost: 20000,
      hasDocument: true,
      isVerified: false,
      sortBy: 'visitCost',
      sortOrder: 'asc',
      page: 0,
      size: 10,
    };

    expect(minimalFilters.tradeCode).toBe('GASISTA');
    expect(minimalFilters.minVisitCost).toBeUndefined();

    expect(fullFilters.tradeCode).toBe('ELECTRICISTA');
    expect(fullFilters.minVisitCost).toBe(5000);
    expect(fullFilters.maxVisitCost).toBe(20000);
    expect(fullFilters.hasDocument).toBe(true);
    expect(fullFilters.isVerified).toBe(false);
    expect(fullFilters.sortBy).toBe('visitCost');
    expect(fullFilters.sortOrder).toBe('asc');
    expect(fullFilters.page).toBe(0);
    expect(fullFilters.size).toBe(10);
  });

  it('valida estructura genérica de PageResult', () => {
    const item: ProfessionalSummaryItem = {
      id: 'f47ac10b-58cc-4372-a567-0e02b2c3d479',
      fullName: 'Mariano Rodríguez',
      profileImageUrl: null,
      trades: [{ code: 'PLOMERIA', name: 'Plomería' }],
      specialties: [],
      averageRating: 5.0,
      reviewsCount: 1,
      visitCost: null,
      hasDocument: true,
      isVerified: true,
    };

    const result: PageResult<ProfessionalSummaryItem> = {
      content: [item],
      page: 0,
      size: 10,
      totalElements: 1,
      totalPages: 1,
      isLast: true,
      hasNext: false,
    };

    expect(result.content).toHaveLength(1);
    expect(result.content[0].fullName).toBe('Mariano Rodríguez');
    expect(result.page).toBe(0);
    expect(result.size).toBe(10);
    expect(result.totalElements).toBe(1);
    expect(result.totalPages).toBe(1);
    expect(result.isLast).toBe(true);
    expect(result.hasNext).toBe(false);
  });
});
