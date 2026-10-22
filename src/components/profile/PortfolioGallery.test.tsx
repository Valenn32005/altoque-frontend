import { fireEvent, render, screen, within } from '@testing-library/react';
import { PortfolioGallery } from './PortfolioGallery';
import type { PortfolioWork } from '../../types/professional';

const basePortfolioWork: PortfolioWork = {
  id: '77777777-8888-9999-aaaa-bbbbbbbbbbbb',
  title: 'Instalación de caldera dual',
  description: 'Renovación integral de sala de máquinas.',
  displayOrder: 1,
  photos: [
    {
      id: '77777777-8888-9999-aaaa-aaaaaaaaaaaa',
      imageUrl: 'https://cdn.altoque.com/portfolio/caldera.jpg',
      displayOrder: 0,
    },
    {
      id: '77777777-8888-9999-aaaa-cccccccccccc',
      imageUrl: 'https://cdn.altoque.com/portfolio/caldera-detalle.jpg',
      displayOrder: 1,
    },
  ],
};

const portfolio: readonly PortfolioWork[] = [basePortfolioWork];

function portfolioWithTitle(title: string | null): readonly PortfolioWork[] {
  return [{ ...basePortfolioWork, title }];
}

describe('PortfolioGallery', () => {
  it('muestra la galería de trabajos previos con la portada y cantidad de fotos', () => {
    render(<PortfolioGallery portfolio={portfolio} />);

    expect(screen.getByText('Instalación de caldera dual')).toBeInTheDocument();
    expect(screen.getByAltText('Instalación de caldera dual')).toHaveAttribute(
      'src',
      basePortfolioWork.photos[0].imageUrl,
    );
    expect(screen.getByText('2 fotos')).toBeInTheDocument();
  });

  it('abre el trabajo y permite navegar entre sus fotos', () => {
    render(<PortfolioGallery portfolio={portfolio} />);

    fireEvent.click(
      screen.getByRole('button', { name: 'Ver proyecto Instalación de caldera dual' }),
    );

    const dialog = screen.getByRole('dialog');
    expect(
      within(dialog).getByText('Renovación integral de sala de máquinas.'),
    ).toBeInTheDocument();
    expect(within(dialog).getByRole('img')).toHaveAttribute(
      'src',
      basePortfolioWork.photos[0].imageUrl,
    );

    fireEvent.click(within(dialog).getByRole('button', { name: 'Ver foto 2' }));

    expect(within(dialog).getByRole('img')).toHaveAttribute(
      'src',
      basePortfolioWork.photos[1].imageUrl,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Cerrar imagen ampliada' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  const emptyTitles: readonly [string, string | null][] = [
    ['null', null],
    ['vacío', ''],
    ['solo espacios', '   '],
  ];

  for (const [label, title] of emptyTitles) {
    it(`usa textos alternativos seguros con título ${label}`, () => {
      render(<PortfolioGallery portfolio={portfolioWithTitle(title)} />);

      expect(screen.getByAltText('Trabajo del portfolio')).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: 'Ver proyecto sin título' }),
      ).toBeInTheDocument();
      expect(screen.queryByText('Trabajo del portfolio')).not.toBeInTheDocument();
      expect(screen.queryByText('null')).not.toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: 'Ver proyecto sin título' }));

      const dialog = screen.getByRole('dialog', { name: 'Proyecto sin título' });

      expect(within(dialog).getByAltText('Trabajo del portfolio')).toBeInTheDocument();
      expect(
        within(dialog).getByRole('heading', { name: 'Trabajo del portfolio' }),
      ).toBeInTheDocument();
      expect(within(dialog).queryByText('null')).not.toBeInTheDocument();
    });
  }

  it('muestra el título válido en alt, aria-label y encabezado del modal', () => {
    render(<PortfolioGallery portfolio={portfolioWithTitle('Trabajo válido')} />);

    expect(screen.getByText('Trabajo válido')).toBeInTheDocument();
    expect(screen.getByAltText('Trabajo válido')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Ver proyecto Trabajo válido' }));

    const dialog = screen.getByRole('dialog', { name: 'Proyecto Trabajo válido' });

    expect(within(dialog).getByAltText('Trabajo válido')).toBeInTheDocument();
    expect(
      within(dialog).getByRole('heading', { name: 'Trabajo válido' }),
    ).toBeInTheDocument();
  });

  it('recorta los espacios del título antes de mostrarlo', () => {
    render(<PortfolioGallery portfolio={portfolioWithTitle('  Trabajo válido  ')} />);

    expect(screen.getByText('Trabajo válido')).toBeInTheDocument();
    expect(screen.getByAltText('Trabajo válido')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Ver proyecto Trabajo válido' }),
    ).toBeInTheDocument();
  });

  it('muestra el estado vacío cuando no hay portfolio', () => {
    render(<PortfolioGallery portfolio={[]} />);

    expect(
      screen.getByText('Este profesional todavía no cargó proyectos en su portfolio'),
    ).toBeInTheDocument();
  });

  it('muestra un placeholder si la imagen de portada falla al cargar', () => {
    render(<PortfolioGallery portfolio={portfolio} />);

    fireEvent.error(screen.getByAltText('Instalación de caldera dual'));

    expect(screen.getByText('Imagen no disponible')).toBeInTheDocument();
  });
});
