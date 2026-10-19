import { fireEvent, render, screen, within } from '@testing-library/react';
import { PortfolioGallery } from './PortfolioGallery';
import type { PortfolioItem } from '../../types/professional';

const portfolio: readonly PortfolioItem[] = [
  {
    id: '77777777-8888-9999-aaaa-bbbbbbbbbbbb',
    title: 'Instalación de caldera dual',
    description: 'Renovación integral de sala de máquinas.',
    imageUrl: 'https://cdn.altoque.com/portfolio/caldera.jpg',
    displayOrder: 1,
  },
];

describe('PortfolioGallery', () => {
  it('muestra la galería de trabajos previos', () => {
    render(<PortfolioGallery portfolio={portfolio} />);

    expect(screen.getByText('Instalación de caldera dual')).toBeInTheDocument();
    expect(screen.getByAltText('Instalación de caldera dual')).toBeInTheDocument();
  });

  it('abre y cierra la imagen ampliada', () => {
    render(<PortfolioGallery portfolio={portfolio} />);

    fireEvent.click(screen.getByRole('button', { name: 'Ver proyecto Instalación de caldera dual' }));

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(
      within(screen.getByRole('dialog')).getByText('Renovación integral de sala de máquinas.'),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Cerrar imagen ampliada' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('muestra el estado vacío cuando no hay portfolio', () => {
    render(<PortfolioGallery portfolio={[]} />);

    expect(
      screen.getByText('Este profesional todavía no cargó proyectos en su portfolio'),
    ).toBeInTheDocument();
  });

  it('muestra un placeholder si la imagen falla al cargar', () => {
    render(<PortfolioGallery portfolio={portfolio} />);

    fireEvent.error(screen.getByAltText('Instalación de caldera dual'));

    expect(screen.getByText('Imagen no disponible')).toBeInTheDocument();
  });
});
