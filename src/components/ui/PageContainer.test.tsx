import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PageContainer } from './PageContainer';

describe('PageContainer', () => {
  it('por defecto ocupa todo el ancho y no impone un máximo ni centrado', () => {
    render(<PageContainer data-testid="box">contenido</PageContainer>);

    const box = screen.getByTestId('box');
    expect(box).toHaveClass('w-full');
    expect(box.className).not.toMatch(/max-w-|mx-auto/);
    expect(box.className).not.toMatch(/\bpx-/);
  });

  it('la variante "reading" acota a 896 px y centra', () => {
    render(
      <PageContainer variant="reading" data-testid="box">
        texto
      </PageContainer>,
    );

    expect(screen.getByTestId('box')).toHaveClass('mx-auto', 'w-full', 'max-w-4xl');
  });

  it('la variante "wide" mide 1075 px (20 % más que "reading") y centra', () => {
    render(
      <PageContainer variant="wide" data-testid="box">
        contenido
      </PageContainer>,
    );

    expect(screen.getByTestId('box')).toHaveClass('mx-auto', 'w-full', 'max-w-[1075px]');
  });

  it('"padded" agrega el relleno lateral responsivo', () => {
    render(
      <PageContainer padded data-testid="box">
        contenido
      </PageContainer>,
    );

    expect(screen.getByTestId('box')).toHaveClass('px-4', 'sm:px-6', 'lg:px-8');
  });

  it('respeta el elemento, las clases extra y los atributos de accesibilidad', () => {
    render(
      <PageContainer as="section" aria-labelledby="titulo" className="space-y-6" data-testid="box">
        <h2 id="titulo">Título</h2>
      </PageContainer>,
    );

    const box = screen.getByTestId('box');
    expect(box.tagName).toBe('SECTION');
    expect(box).toHaveClass('space-y-6');
    expect(screen.getByRole('region', { name: 'Título' })).toBe(box);
  });
});
