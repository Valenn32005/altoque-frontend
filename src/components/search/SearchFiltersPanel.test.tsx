import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { SearchFiltersDraft } from '../../types/search';
import { SearchFiltersPanel } from './SearchFiltersPanel';

const mockUseTradesCatalog = vi.fn();

vi.mock('../../hooks/useTradesCatalog', () => ({
  useTradesCatalog: () => mockUseTradesCatalog(),
}));

describe('SearchFiltersPanel', () => {
  const defaultDraft: SearchFiltersDraft = {
    tradeCode: '',
    minVisitCost: undefined,
    maxVisitCost: undefined,
    hasDocument: undefined,
    isVerified: undefined,
    sortBy: 'rating',
    sortOrder: 'desc',
  };

  const mockTrades = [
    { code: 'PLOMERIA', name: 'Plomería' },
    { code: 'ELECTRICISTA', name: 'Electricista' },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
    mockUseTradesCatalog.mockReturnValue({
      trades: mockTrades,
      status: 'success',
      error: null,
      reload: vi.fn(),
    });
  });

  it('renderiza selector de oficio con opciones del catálogo', () => {
    render(
      <SearchFiltersPanel
        draftFilters={defaultDraft}
        errors={{}}
        isValid={true}
        updateDraft={vi.fn()}
        applyFilters={vi.fn()}
        resetFilters={vi.fn()}
        setTradeCode={vi.fn()}
      />,
    );

    expect(screen.getByRole('combobox', { name: /Categoría \/ Oficio/i })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Seleccioná una categoría' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Plomería' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Electricista' })).toBeInTheDocument();
  });

  it('al cambiar el oficio llama a setTradeCode y opcionalmente a onSearch', async () => {
    const user = userEvent.setup();
    const setTradeCode = vi.fn();
    const onSearch = vi.fn();

    render(
      <SearchFiltersPanel
        draftFilters={defaultDraft}
        errors={{}}
        isValid={true}
        updateDraft={vi.fn()}
        applyFilters={vi.fn()}
        resetFilters={vi.fn()}
        setTradeCode={setTradeCode}
        onSearch={onSearch}
      />,
    );

    const select = screen.getByRole('combobox', { name: /Categoría \/ Oficio/i });
    await user.selectOptions(select, 'PLOMERIA');

    expect(setTradeCode).toHaveBeenCalledWith('PLOMERIA');
    expect(onSearch).toHaveBeenCalledTimes(1);
  });

  it('muestra error de validación de rango debajo de los campos de costo', () => {
    render(
      <SearchFiltersPanel
        draftFilters={{
          ...defaultDraft,
          tradeCode: 'PLOMERIA',
          minVisitCost: 20000,
          maxVisitCost: 10000,
        }}
        errors={{
          minVisitCost: 'El costo mínimo no puede superar al costo máximo.',
        }}
        isValid={false}
        updateDraft={vi.fn()}
        applyFilters={vi.fn()}
        resetFilters={vi.fn()}
        setTradeCode={vi.fn()}
      />,
    );

    expect(
      screen.getByText('El costo mínimo no puede superar al costo máximo.'),
    ).toBeInTheDocument();
  });

  it('los controles de verificado y cercanía reflejan la disponibilidad de US 19B', () => {
    render(
      <SearchFiltersPanel
        draftFilters={defaultDraft}
        errors={{}}
        isValid={true}
        updateDraft={vi.fn()}
        applyFilters={vi.fn()}
        resetFilters={vi.fn()}
        setTradeCode={vi.fn()}
      />,
    );

    const verifiedCheckbox = screen.getByRole('checkbox', { name: /Perfil verificado/i });
    expect(verifiedCheckbox).toBeDisabled();
    expect(screen.getByText('Próximamente')).toBeInTheDocument();

    const proximityCheckbox = screen.getByRole('checkbox', {
      name: /Cercanía a mi ubicación/i,
    });
    expect(proximityCheckbox).toBeEnabled();
    expect(
      screen.getByRole('button', { name: /Buscar cerca de mí/i }),
    ).toBeInTheDocument();
    expect(screen.queryByText('Cercanía no disponible aún')).not.toBeInTheDocument();
  });

  it('al seleccionar un radio solicita la ubicación y actualiza las coordenadas', async () => {
    const user = userEvent.setup();
    const updateDraft = vi.fn();

    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: {
        getCurrentPosition: vi.fn((success: PositionCallback) => {
          success({
            coords: {
              latitude: -34.6037,
              longitude: -58.3816,
              accuracy: 10,
              altitude: null,
              altitudeAccuracy: null,
              heading: null,
              speed: null,
            },
            timestamp: Date.now(),
          } as GeolocationPosition);
        }),
      },
    });

    try {
      render(
        <SearchFiltersPanel
          draftFilters={{ ...defaultDraft, tradeCode: 'PLOMERIA' }}
          errors={{}}
          isValid={true}
          updateDraft={updateDraft}
          applyFilters={vi.fn()}
          resetFilters={vi.fn()}
          setTradeCode={vi.fn()}
        />,
      );

      fireEvent.change(screen.getByRole('slider', { name: /Distancia máxima/i }), {
        target: { value: '5' },
      });

      await waitFor(() => {
        expect(updateDraft).toHaveBeenCalledWith('clientLatitude', -34.6037);
        expect(updateDraft).toHaveBeenCalledWith('clientLongitude', -58.3816);
        expect(updateDraft).toHaveBeenCalledWith('maxDistanceKm', 5);
      });
    } finally {
      Object.defineProperty(navigator, 'geolocation', {
        configurable: true,
        value: undefined,
      });
    }
  });

  it('el botón "Aplicar filtros" está deshabilitado si tradeCode está vacío o si !isValid', () => {
    const { rerender } = render(
      <SearchFiltersPanel
        draftFilters={defaultDraft} // tradeCode: ''
        errors={{}}
        isValid={true}
        updateDraft={vi.fn()}
        applyFilters={vi.fn()}
        resetFilters={vi.fn()}
        setTradeCode={vi.fn()}
      />,
    );

    const applyBtn = screen.getByRole('button', { name: /Aplicar filtros/i });
    expect(applyBtn).toBeDisabled();

    // Ahora con tradeCode pero no válido
    rerender(
      <SearchFiltersPanel
        draftFilters={{ ...defaultDraft, tradeCode: 'PLOMERIA' }}
        errors={{ minVisitCost: 'Error de rango' }}
        isValid={false}
        updateDraft={vi.fn()}
        applyFilters={vi.fn()}
        resetFilters={vi.fn()}
        setTradeCode={vi.fn()}
      />,
    );

    expect(screen.getByRole('button', { name: /Aplicar filtros/i })).toBeDisabled();

    // Con tradeCode y válido -> Habilitado
    rerender(
      <SearchFiltersPanel
        draftFilters={{ ...defaultDraft, tradeCode: 'PLOMERIA' }}
        errors={{}}
        isValid={true}
        updateDraft={vi.fn()}
        applyFilters={vi.fn()}
        resetFilters={vi.fn()}
        setTradeCode={vi.fn()}
      />,
    );

    expect(screen.getByRole('button', { name: /Aplicar filtros/i })).toBeEnabled();
  });

  it('botón "Limpiar filtros" siempre habilitado y llama a resetFilters', async () => {
    const user = userEvent.setup();
    const resetFilters = vi.fn();

    render(
      <SearchFiltersPanel
        draftFilters={defaultDraft}
        errors={{}}
        isValid={true}
        updateDraft={vi.fn()}
        applyFilters={vi.fn()}
        resetFilters={resetFilters}
        setTradeCode={vi.fn()}
      />,
    );

    const clearBtn = screen.getByRole('button', { name: /Limpiar filtros/i });
    expect(clearBtn).toBeEnabled();

    await user.click(clearBtn);
    expect(resetFilters).toHaveBeenCalledTimes(1);
  });

  it('actualiza campos de costo y documentación a través de updateDraft', async () => {
    const user = userEvent.setup();
    const updateDraft = vi.fn();

    render(
      <SearchFiltersPanel
        draftFilters={defaultDraft}
        errors={{}}
        isValid={true}
        updateDraft={updateDraft}
        applyFilters={vi.fn()}
        resetFilters={vi.fn()}
        setTradeCode={vi.fn()}
      />,
    );

    const minInput = screen.getByLabelText('Costo de visita mínimo');
    await user.type(minInput, '5');
    expect(updateDraft).toHaveBeenCalledWith('minVisitCost', 5);

    const docCheckbox = screen.getByRole('checkbox', {
      name: /Con matrícula \/ documentación/i,
    });
    await user.click(docCheckbox);
    expect(updateDraft).toHaveBeenCalledWith('hasDocument', true);
  });
});
