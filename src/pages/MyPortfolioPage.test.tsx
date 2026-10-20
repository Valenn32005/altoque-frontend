import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MyPortfolioPage } from './MyPortfolioPage';
import { useMyPortfolio } from '../hooks/useMyPortfolio';
import type { UseMyPortfolioResult } from '../hooks/useMyPortfolio';
import type { PortfolioItem } from '../types/professional';
import type { PortfolioErrorCode, PortfolioUiError } from '../types/portfolio';

vi.mock('../hooks/useMyPortfolio', () => ({
  useMyPortfolio: vi.fn(),
}));

const mockedUseMyPortfolio = vi.mocked(useMyPortfolio);

const items: PortfolioItem[] = [
  {
    id: '11111111-1111-4111-8111-111111111111',
    title: 'Trabajo uno',
    description: 'Descripción uno',
    imageUrl: 'https://cdn.altoque.com/portfolio/uno.jpg',
    displayOrder: 0,
  },
  {
    id: '22222222-2222-4222-8222-222222222222',
    title: 'Trabajo dos',
    description: null,
    imageUrl: 'https://cdn.altoque.com/portfolio/dos.jpg',
    displayOrder: 1,
  },
];

function createHookResult(
  overrides: Partial<UseMyPortfolioResult> = {},
): UseMyPortfolioResult {
  return {
    items: [],
    isLoading: false,
    error: null,
    operation: null,
    refetch: vi.fn().mockResolvedValue(undefined),
    addItem: vi.fn().mockResolvedValue(true),
    updateItem: vi.fn().mockResolvedValue(true),
    deleteItem: vi.fn().mockResolvedValue(true),
    reorderItems: vi.fn().mockResolvedValue(true),
    clearError: vi.fn(),
    ...overrides,
  };
}

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/mi-portfolio']}>
      <Routes>
        <Route path="/mi-portfolio" element={<MyPortfolioPage />} />
        <Route path="/" element={<p>Inicio de AlToque</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('MyPortfolioPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('muestra el skeleton mientras carga', () => {
    mockedUseMyPortfolio.mockReturnValue(createHookResult({ isLoading: true }));

    renderPage();

    expect(screen.getByRole('heading', { name: 'Mi Portfolio' })).toBeInTheDocument();
    expect(
      screen.getByRole('status', { name: 'Cargando portfolio' }),
    ).toHaveAttribute('aria-busy', 'true');
    expect(screen.queryByLabelText('Foto')).not.toBeInTheDocument();
  });

  it('muestra el estado vacío y enfoca el input desde el CTA', () => {
    mockedUseMyPortfolio.mockReturnValue(createHookResult());

    renderPage();

    expect(
      screen.getByText('Todavía no cargaste fotos de tus trabajos'),
    ).toBeInTheDocument();
    expect(screen.getByText(/Fotos cargadas:/)).toHaveTextContent('0/5');

    fireEvent.click(screen.getByRole('button', { name: 'Subir mi primera foto' }));

    expect(screen.getByLabelText('Foto')).toHaveFocus();
  });

  it('renderiza el contador y las tarjetas cuando hay fotos', () => {
    mockedUseMyPortfolio.mockReturnValue(createHookResult({ items }));

    renderPage();

    expect(screen.getByText(/Fotos cargadas:/)).toHaveTextContent('2/5');
    expect(screen.getByText('Trabajo uno')).toBeInTheDocument();
    expect(screen.getByText('Trabajo dos')).toBeInTheDocument();
    expect(screen.getByAltText('Trabajo uno')).toBeInTheDocument();
    expect(
      screen.queryByText('Todavía no cargaste fotos de tus trabajos'),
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
    expect(screen.getByRole('heading', { name: 'Mi Portfolio' })).toBeInTheDocument();
    expect(screen.queryByText('Inicio de AlToque')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Foto')).not.toBeInTheDocument();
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
    [409, 'LIMIT_REACHED', 'Ya alcanzaste el límite de 5 fotos.'],
    [413, 'FILE_TOO_LARGE', 'El archivo supera el tamaño máximo permitido de 5 MB.'],
    [415, 'INVALID_FORMAT', 'Formato no válido. Solo se admiten JPG, JPEG o PNG.'],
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

  it('abre el diálogo, permite cancelar y confirma la eliminación', async () => {
    const result = createHookResult({ items });
    mockedUseMyPortfolio.mockReturnValue(result);

    renderPage();

    fireEvent.click(screen.getAllByRole('button', { name: 'Eliminar' })[0]);

    const firstDialog = screen.getByRole('dialog', { name: 'Eliminar foto' });
    expect(within(firstDialog).getByText('Trabajo uno')).toBeInTheDocument();
    fireEvent.click(within(firstDialog).getByRole('button', { name: 'Cancelar' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(result.deleteItem).not.toHaveBeenCalled();

    fireEvent.click(screen.getAllByRole('button', { name: 'Eliminar' })[0]);

    const secondDialog = screen.getByRole('dialog', { name: 'Eliminar foto' });
    fireEvent.click(within(secondDialog).getByRole('button', { name: 'Eliminar' }));

    await waitFor(() => expect(result.deleteItem).toHaveBeenCalledWith(items[0].id));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(screen.getByText('Foto eliminada correctamente.')).toBeInTheDocument();
  });

  it('conecta el alta del formulario con el hook', async () => {
    const result = createHookResult();
    mockedUseMyPortfolio.mockReturnValue(result);

    renderPage();

    const file = new File(['contenido'], 'foto.jpg', { type: 'image/jpeg' });
    fireEvent.change(screen.getByLabelText('Foto'), {
      target: { files: [file] },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Subir foto' }));

    await waitFor(() =>
      expect(result.addItem).toHaveBeenCalledWith({
        file,
        title: null,
        description: null,
      }),
    );
    expect(result.clearError).toHaveBeenCalled();
    expect(screen.getByText('Foto subida correctamente.')).toBeInTheDocument();
  });

  it('muestra feedback de éxito al editar los textos de una foto', async () => {
    const result = createHookResult({ items });
    mockedUseMyPortfolio.mockReturnValue(result);

    renderPage();

    fireEvent.click(screen.getAllByRole('button', { name: 'Editar' })[0]);
    fireEvent.change(screen.getByLabelText('Título'), {
      target: { value: 'Título actualizado' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));

    await waitFor(() =>
      expect(result.updateItem).toHaveBeenCalledWith(items[0].id, {
        title: 'Título actualizado',
        description: null,
      }),
    );
    expect(screen.getByText('Textos actualizados correctamente.')).toBeInTheDocument();
  });

  it('conecta el reordenamiento con los botones de mover', async () => {
    const result = createHookResult({ items });
    mockedUseMyPortfolio.mockReturnValue(result);

    renderPage();

    fireEvent.click(screen.getAllByRole('button', { name: 'Mover derecha' })[0]);

    await waitFor(() =>
      expect(result.reorderItems).toHaveBeenCalledWith([items[1].id, items[0].id]),
    );
    expect(screen.getByText('Orden actualizado correctamente.')).toBeInTheDocument();
  });
});
