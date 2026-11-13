import { afterEach, describe, expect, it } from 'vitest';
import { ratingMockService, resetRatingMockStateForTests } from './ratingService.mock';

describe('ratingService.mock (US 6/7/25)', () => {
  afterEach(() => {
    resetRatingMockStateForTests();
  });

  it('devuelve alreadyRated false con el nombre de la contraparte', async () => {
    const status = await ratingMockService.getServiceReviewStatus(101);

    expect(status.alreadyRated).toBe(false);
    expect(status.professionalName).toBe('Profesional Demo');
    expect(status.rating).toBeNull();
  });

  it('publica la calificación y recalcula el resumen con distribución 5→1', async () => {
    const created = await ratingMockService.submitServiceReview(
      102,
      { rating: 5, comment: 'Excelente trabajo.' },
    );

    expect(created.rating).toBe(5);
    expect(created.comment).toBe('Excelente trabajo.');
    expect(created.resumen.hasReviews).toBe(true);
    expect(created.resumen.ratingDistribution).toHaveLength(5);
    expect(created.resumen.ratingDistribution[0]).toEqual({ rating: 5, count: 1 });
  });

  it('rechaza duplicados por variante con 409', async () => {
    const requestId = 103;
    await ratingMockService.submitClientReview(requestId, { rating: 4 });

    await expect(
      ratingMockService.submitClientReview(requestId, { rating: 2 }),
    ).rejects.toMatchObject({ code: 'DUPLICATE', statusCode: 409 });

    // La variante community convive con la pública (US 25): dos partes.
    await expect(
      ratingMockService.submitCommunityReview(requestId, { rating: 3 }),
    ).resolves.toMatchObject({ rating: 3 });
  });

  it('rechaza el formulario vacío y el rango inválido con 400', async () => {
    await expect(
      ratingMockService.submitServiceReview(104, {}),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'No podés enviar una calificación vacía: elegí estrellas o escribí una reseña.',
    });

    await expect(
      ratingMockService.submitServiceReview(105, { rating: 6 }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'La calificación debe estar entre 1 y 5 estrellas.',
    });
  });

  it('el feed de comunidad expone el promedio combinado y los comentarios', async () => {
    const requestId = 106;
    await ratingMockService.submitClientReview(requestId, { rating: 4 });
    await ratingMockService.submitCommunityReview(requestId, { rating: 2, comment: 'Para colegas.' });

    const feed = await ratingMockService.getClientCommunityReviews(1001);

    expect(feed.clientName).toBe('Mariana Gómez');
    expect(feed.ratingSummary.totalReviews).toBe(2);
    // Promedio combinado: (4 + 2) / 2 = 3.
    expect(feed.ratingSummary.averageRating).toBe(3);
    expect(feed.comentarios.length).toBeGreaterThan(0);
    expect(feed.comentarios[0].professionalName).toBe('Profesional Demo');
  });

  it('rechaza requestIds inválidos', async () => {
    await expect(
      ratingMockService.getServiceReviewStatus(0),
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
  });
});
