import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { RatingJobCard, type RatingJobInfo } from './RatingJobCard';

function renderCard(overrides: Partial<RatingJobInfo> = {}) {
  return render(
    <RatingJobCard
      serviceRequestId={42}
      title="Reparación de canaleta"
      tradeName="Plomería"
      completedAt="2026-01-10T15:00:00Z"
      {...overrides}
    />,
  );
}

describe('RatingJobCard', () => {
  it('muestra título, ID, oficio y fecha de finalización en formato es-AR', () => {
    renderCard({ tone: 'client' });

    const card = screen.getByRole('region', {
      name: /trabajo que estás calificando/i,
    });
    expect(card).toHaveTextContent('Reparación de canaleta');
    expect(card).toHaveTextContent('#42');
    expect(card).toHaveTextContent('Plomería');
    expect(card).toHaveTextContent('10/01/2026');
  });

  it('omite los datos opcionales ausentes sin mostrar undefined ni null', () => {
    renderCard({ serviceRequestId: null, tradeName: null, completedAt: null });

    const card = screen.getByRole('region', {
      name: /trabajo que estás calificando/i,
    });
    expect(card).toHaveTextContent('Reparación de canaleta');
    expect(card).not.toHaveTextContent('#');
    expect(card).not.toHaveTextContent('Oficio');
    expect(card).not.toHaveTextContent('Finalizado');
    expect(card).not.toHaveTextContent(/undefined|null|Fecha no disponible/i);
  });

  it('trunca visualmente títulos largos sin perder el texto completo', () => {
    const longTitle =
      'Instalación completa de sistema de calefacción central con radiadores en toda la casa';
    renderCard({ title: longTitle });

    const title = screen.getByText(longTitle);
    expect(title).toHaveClass('line-clamp-2');
    expect(title).toHaveAttribute('title', longTitle);
  });

  it('usa un texto seguro cuando el título viene vacío', () => {
    renderCard({ title: '   ' });

    expect(
      screen.getByRole('region', { name: /trabajo que estás calificando/i }),
    ).toHaveTextContent('Servicio sin título');
  });
});
