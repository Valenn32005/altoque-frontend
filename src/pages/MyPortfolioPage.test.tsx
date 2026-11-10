import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MyPortfolioPage } from './MyPortfolioPage';
import { useMyPortfolio } from '../hooks/useMyPortfolio';
import { AuthProvider } from '../context/AuthContext';
import type { UseMyPortfolioResult } from '../hooks/useMyPortfolio';
import type { PortfolioWork } from '../types/professional';
import type { PortfolioErrorCode, PortfolioUiError } from '../types/portfolio';

vi.mock('../hooks/useMyPortfolio', () => ({
  useMyPortfolio: vi.fn(),
}));

const mockedUseMyPortfolio = vi.mocked(useMyPortfolio);

const works: PortfolioWork[] = [
  {
    id: '11111111-1111-4111-8111-111111111111',
    title: 'Trabajo uno',
    description: 'Descripción uno',
    displayOrder: 0,
    photos: [
      {
        id: '11111111-1111-4111-8111-aaaaaaaaaaaa',
        imageUrl: 'https://cdn.altoque.com/portfolio/uno-1.jpg',
        displayOrder: 0,
      },
      {
        id: '11111111-1111-4111-8111-bbbbbbbbbbbb',
        imageUrl: 'https://cdn.altoque.com/portfolio/uno-2.jpg',
        displayOrder: 1,
      },
    ],
  },
  {
    id: '22222222-2222-4222-8222-222222222222',
    title: 'Trabajo dos',
    description: null,
    displayOrder: 1,
    photos: [
      {
        id: '22222222-2222-4222-8222-aaaaaaaaaaaa',
        imageUrl: 'https://cdn.altoque.com/portfolio/dos-1.jpg',
        displayOrder: 0,
      },
    ],
  },
];

function createHookResult(
  overrides: Partial<UseMyPortfolioResult> = {},
): UseMyPortfolioResult {
  return {
    works: [],
    isLoading: false,
    error: null,
    operation: null,
    refetch: vi.fn().mockResolvedValue(undefined),
    addWork: vi.fn().mockResolvedValue(true),
    addPhoto: vi.fn().mockResolvedValue(true),
    updateWork: vi.fn().mockResolvedValue(true),
    deleteWork: vi.fn().mockResolvedValue(true),
    deletePhoto: vi.fn().mockResolvedValue(true),
    reorderWorks: vi.fn().mockResolvedValue(true),
    reorderPhotos: vi.fn().mockResolvedValue(true),
    clearError: vi.fn(),
    ...overrides,
  };
}

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/mi-portfolio']}>
      <AuthProvider>
        <Routes>
          <Route path="/mi-portfolio" element={<MyPortfolioPage />} />
          <Route path="/" element={<p>Inicio de AlToque</p>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe('MyPortfolioPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('muestra el skeleton mientras carga', () => {
    mockedUseMyPortfolio.mockReturnValue(createHookResult({ isLoading: true }));

    renderPage();

    expect(screen.getByRole('heading', { name: 'Mi portfolio' })).toBeInTheDocument();
    expect(
      screen.getByRole('status', { name: 'Cargando portfolio' }),
    ).toHaveAttribute('aria-busy', 'true');
    expect(screen.queryByLabelText('Fotos')).not.toBeInTheDocument();
  });

  it('muestra el estado vacío y enfoca el input desde el CTA', () => {
    mockedUseMyPortfolio.mockReturnValue(createHookResult());

    renderPage();

    expect(
      screen.getByText('Todavía no cargaste trabajos con fotos'),
    ).toBeInTheDocument();
    expect(screen.getByText(/0 de 4 trabajos/)).toHaveTextContent('0 fotos');

    fireEvent.click(screen.getByRole('button', { name: 'Crear mi primer trabajo' }));

    expect(screen.getByLabelText('Fotos')).toHaveFocus();
  });

  it('renderiza el contador, los trabajos y sus fotos de portada', () => {
    mockedUseMyPortfolio.mockReturnValue(createHookResult({ works }));

    renderPage();

    expect(screen.getByText(/2 de 4 trabajos/)).toHaveTextContent('3 fotos');
    expect(screen.getAllByLabelText('Título')[0]).toHaveValue('Trabajo uno');
    expect(screen.getAllByLabelText('Título')[1]).toHaveValue('Trabajo dos');
    expect(screen.getByAltText('Trabajo uno - foto 1')).toBeInTheDocument();
    expect(screen.getByText('2 fotos')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Agregar foto' })).toHaveLength(2);
    expect(
      screen.queryByText('Todavía no cargaste trabajos con fotos'),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByPlaceholderText('Buscar solicitudes por oficio'),
    ).not.toBeInTheDocument();
  });

  it('muestra el mensaje de sesión no válida ante un 401 sin redirigir', () => {
    mockedUseMyPortfolio.mockReturnValue(
      createHookResult({
        error: {
          code: 'UNAUTHORIZED',
          message: 'No autorizado',
          statusCode: 401,
        },
      }),
    );

    renderPage();

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Sesión no válida. Iniciá sesión nuevamente.',
    );
    expect(screen.getByRole('heading', { name: 'Mi portfolio' })).toBeInTheDocument();
    expect(screen.queryByText('Inicio de AlToque')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Fotos')).not.toBeInTheDocument();
  });

  it('muestra el mensaje de acceso denegado ante un 403', () => {
    mockedUseMyPortfolio.mockReturnValue(
      createHookResult({
        error: {
          code: 'FORBIDDEN',
          message: 'No permitido',
          statusCode: 403,
        },
      }),
    );

    renderPage();

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Esta sección es exclusiva para profesionales.',
    );
  });

  const mappedErrors: Array<[number, PortfolioErrorCode, string]> = [
    [400, 'VALIDATION_ERROR', 'Revisá los datos ingresados e intentá nuevamente.'],
    [404, 'NOT_FOUND', 'El recurso solicitado no existe.'],
    [409, 'LIMIT_REACHED', 'Ya alcanzaste el límite de 4 trabajos o 5 fotos por trabajo.'],
    [413, 'FILE_TOO_LARGE', 'El archivo supera el tamaño máximo permitido de 5 MB.'],
    [415, 'INVALID_FORMAT', 'Formato no válido. Solo se admiten JPG, JPEG, PNG o WEBP.'],
  ];

  it.each(mappedErrors)(
    'mapea el status %i a un mensaje claro',
    (statusCode, expectedCode, expectedMessage) => {
      const error: PortfolioUiError = {
        code: 'UNKNOWN',
        message: '',
        statusCode,
      };
      mockedUseMyPortfolio.mockReturnValue(createHookResult({ error }));

      renderPage();

      expect(screen.getByRole('alert')).toHaveTextContent(expectedMessage);
      expect(expectedCode).not.toBe('UNKNOWN');
    },
  );

  it('abre el diálogo de eliminación de trabajo, permite cancelar y confirma', async () => {
    const result = createHookResult({ works });
    mockedUseMyPortfolio.mockReturnValue(result);

    renderPage();

    fireEvent.click(screen.getAllByRole('button', { name: 'Eliminar trabajo' })[0]);

    const firstDialog = screen.getByRole('dialog', { name: 'Eliminar trabajo' });
    expect(within(firstDialog).getByText('Trabajo uno')).toBeInTheDocument();
    fireEvent.click(within(firstDialog).getByRole('button', { name: 'Cancelar' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(result.deleteWork).not.toHaveBeenCalled();

    fireEvent.click(screen.getAllByRole('button', { name: 'Eliminar trabajo' })[0]);

    const secondDialog = screen.getByRole('dialog', { name: 'Eliminar trabajo' });
    fireEvent.click(within(secondDialog).getByRole('button', { name: 'Eliminar' }));

    await waitFor(() => expect(result.deleteWork).toHaveBeenCalledWith(works[0].id));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(await screen.findByText('Trabajo eliminado correctamente.')).toBeInTheDocument();
  });

  it('confirma la eliminación de una foto desde el gestor de fotos', async () => {
    const result = createHookResult({ works });
    mockedUseMyPortfolio.mockReturnValue(result);

    renderPage();

    fireEvent.click(
      screen.getByRole('button', { name: 'Gestionar fotos de Trabajo uno' }),
    );

    const photosDialog = screen.getByRole('dialog', { name: 'Fotos de Trabajo uno' });
    fireEvent.click(
      within(photosDialog).getAllByRole('button', { name: 'Eliminar foto' })[0],
    );

    const confirmDialog = screen.getByRole('dialog', { name: 'Eliminar foto' });
    expect(within(confirmDialog).getByText(/foto 1/)).toBeInTheDocument();
    fireEvent.click(within(confirmDialog).getByRole('button', { name: 'Eliminar' }));

    await waitFor(() =>
      expect(result.deletePhoto).toHaveBeenCalledWith(works[0].id, works[0].photos[0].id),
    );
    expect(await screen.findByText('Foto eliminada correctamente.')).toBeInTheDocument();
    expect(
      screen.getByRole('dialog', { name: 'Fotos de Trabajo uno' }),
    ).toBeInTheDocument();
  });

  it('conecta la creación de un trabajo con el hook', async () => {
    const result = createHookResult();
    mockedUseMyPortfolio.mockReturnValue(result);

    renderPage();

    const file = new File(['contenido'], 'foto.jpg', { type: 'image/jpeg' });
    fireEvent.change(screen.getByLabelText('Fotos'), {
      target: { files: [file] },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Crear trabajo' }));

    await waitFor(() =>
      expect(result.addWork).toHaveBeenCalledWith({
        files: [file],
        title: null,
        description: null,
      }),
    );
    expect(result.clearError).toHaveBeenCalled();
    expect(await screen.findByText('Trabajo creado correctamente.')).toBeInTheDocument();
  });

  it('conecta la edición del título de un trabajo con el hook', async () => {
    const result = createHookResult({ works });
    mockedUseMyPortfolio.mockReturnValue(result);

    renderPage();

    const titleInput = screen.getAllByLabelText('Título')[0];
    fireEvent.change(titleInput, { target: { value: 'Título actualizado' } });
    fireEvent.blur(titleInput);

    await waitFor(() =>
      expect(result.updateWork).toHaveBeenCalledWith(works[0].id, {
        title: 'Título actualizado',
        description: null,
      }),
    );
    expect(await screen.findByText('Textos actualizados correctamente.')).toBeInTheDocument();
  });

  it('conecta la edición de la descripción de un trabajo con el hook', async () => {
    const result = createHookResult({ works });
    mockedUseMyPortfolio.mockReturnValue(result);

    renderPage();

    fireEvent.click(screen.getAllByRole('button', { name: 'Editar textos' })[0]);
    fireEvent.change(screen.getByLabelText('Descripción'), {
      target: { value: 'Nueva descripción' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));

    await waitFor(() =>
      expect(result.updateWork).toHaveBeenCalledWith(works[0].id, {
        title: null,
        description: 'Nueva descripción',
      }),
    );
  });

  it('conecta el reordenamiento de trabajos con el menú Mover', async () => {
    const result = createHookResult({ works });
    mockedUseMyPortfolio.mockReturnValue(result);

    renderPage();

    fireEvent.click(screen.getAllByRole('button', { name: 'Mover trabajo' })[0]);
    fireEvent.click(screen.getByRole('menuitem', { name: 'Mover a la derecha' }));

    await waitFor(() =>
      expect(result.reorderWorks).toHaveBeenCalledWith([works[1].id, works[0].id]),
    );
    expect(await screen.findByText('Orden de trabajos actualizado correctamente.')).toBeInTheDocument();
  });

  it('conecta el alta de una foto al trabajo desde el gestor', async () => {
    const result = createHookResult({ works });
    mockedUseMyPortfolio.mockReturnValue(result);

    renderPage();

    fireEvent.click(
      screen.getByRole('button', { name: 'Gestionar fotos de Trabajo uno' }),
    );
    const photosDialog = screen.getByRole('dialog', { name: 'Fotos de Trabajo uno' });

    const file = new File(['contenido'], 'foto.jpg', { type: 'image/jpeg' });
    fireEvent.change(within(photosDialog).getByLabelText('Agregar fotos al trabajo'), {
      target: { files: [file] },
    });
    fireEvent.click(within(photosDialog).getByRole('button', { name: 'Agregar 1 foto' }));

    await waitFor(() =>
      expect(result.addPhoto).toHaveBeenCalledWith(works[0].id, { file }),
    );
    expect(await screen.findByText('Foto agregada correctamente.')).toBeInTheDocument();
  });

  it('conecta el reordenamiento de fotos desde el gestor', async () => {
    const result = createHookResult({ works });
    mockedUseMyPortfolio.mockReturnValue(result);

    renderPage();

    fireEvent.click(
      screen.getByRole('button', { name: 'Gestionar fotos de Trabajo uno' }),
    );
    const photosDialog = screen.getByRole('dialog', { name: 'Fotos de Trabajo uno' });
    fireEvent.click(
      within(photosDialog).getAllByRole('button', { name: 'Mover foto a la derecha' })[0],
    );

    await waitFor(() =>
      expect(result.reorderPhotos).toHaveBeenCalledWith(works[0].id, [
        works[0].photos[1].id,
        works[0].photos[0].id,
      ]),
    );
    expect(await screen.findByText('Orden de fotos actualizado correctamente.')).toBeInTheDocument();
  });
});
