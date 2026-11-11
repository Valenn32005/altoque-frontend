import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TradeSearchBox } from './TradeSearchBox';
import { authService } from '../../services/authService';
import { searchService } from '../../services/searchService';

vi.mock('../../services/authService', () => ({
  authService: { listTrades: vi.fn() },
}));

vi.mock('../../services/searchService', () => ({
  searchService: { searchProfessionals: vi.fn() },
}));

const JUAN = {
  id: 'f47ac10b-58cc-4372-a567-0e02b2c3d479',
  fullName: 'Juan Pérez',
  profileImageUrl: null,
  trades: [{ code: 'ELECTRICISTA', name: 'Electricista' }],
  specialties: [],
  averageRating: 0,
  reviewsCount: 0,
  visitCost: null,
  hasDocument: false,
  isVerified: false,
};

const PLACEHOLDER = 'Buscar profesionales por oficio';

function LocationProbe() {
  const location = useLocation();
  return <div data-testid="location">{location.pathname + location.search}</div>;
}

function renderBox(initialEntry = '/dashboard') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <TradeSearchBox placeholder={PLACEHOLDER} />
      <Routes>
        <Route path="*" element={<LocationProbe />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('TradeSearchBox', () => {
  beforeEach(() => {
    vi.mocked(authService.listTrades).mockResolvedValue([
      { code: 'PLOMERO', name: 'Plomero' },
      { code: 'GASISTA', name: 'Gasista' },
      { code: 'ELECTRICISTA', name: 'Electricista' },
    ]);
    vi.mocked(searchService.searchProfessionals).mockResolvedValue({
      content: [],
      page: 0,
      size: 5,
      totalElements: 0,
      totalPages: 0,
      isLast: true,
      hasNext: false,
    });
  });

  it('sugiere oficios mientras se escribe, sin distinguir tildes ni mayúsculas', async () => {
    const user = userEvent.setup();
    renderBox();

    await user.type(screen.getByRole('combobox'), 'PLO');

    expect(await screen.findByRole('option', { name: /^Plomero/ })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: /^Gasista/ })).not.toBeInTheDocument();
  });

  it('al elegir una sugerencia navega a /buscar con el oficio', async () => {
    const user = userEvent.setup();
    renderBox();

    await user.type(screen.getByRole('combobox'), 'gas');
    await user.click(await screen.findByRole('option', { name: /^Gasista/ }));

    expect(screen.getByTestId('location')).toHaveTextContent('/buscar?oficio=GASISTA');
    expect(screen.getByRole('combobox')).toHaveValue('Gasista');
  });

  it('con Enter elige la primera sugerencia', async () => {
    const user = userEvent.setup();
    renderBox();

    await user.type(screen.getByRole('combobox'), 'plo');
    await screen.findByRole('option', { name: /^Plomero/ });
    await user.keyboard('{Enter}');

    expect(screen.getByTestId('location')).toHaveTextContent('/buscar?oficio=PLOMERO');
  });

  it('el ícono de lupa también ejecuta la búsqueda', async () => {
    const user = userEvent.setup();
    renderBox();

    await user.type(screen.getByRole('combobox'), 'elec');
    await screen.findByRole('option', { name: /^Electricista/ });
    await user.click(screen.getByRole('button', { name: 'Buscar' }));

    expect(screen.getByTestId('location')).toHaveTextContent('/buscar?oficio=ELECTRICISTA');
  });

  it('sin oficio coincidente, Enter busca por nombre en el catálogo', async () => {
    const user = userEvent.setup();
    renderBox();

    await user.type(screen.getByRole('combobox'), 'Juan');
    await user.keyboard('{Enter}');

    expect(screen.getByTestId('location')).toHaveTextContent('/buscar?q=Juan');
  });

  it('sugiere profesionales por nombre y al elegir uno abre su ficha', async () => {
    vi.mocked(searchService.searchProfessionals).mockResolvedValue({
      content: [JUAN],
      page: 0,
      size: 5,
      totalElements: 1,
      totalPages: 1,
      isLast: true,
      hasNext: false,
    });
    const user = userEvent.setup();
    renderBox();

    await user.type(screen.getByRole('combobox'), 'Juan');
    await user.click(await screen.findByRole('option', { name: /Juan Pérez/ }));

    expect(searchService.searchProfessionals).toHaveBeenCalledWith(
      expect.objectContaining({ q: 'Juan', size: 5 }),
    );
    expect(screen.getByTestId('location')).toHaveTextContent(`/profesionales/${JUAN.id}`);
  });

  it('la fila "Buscar profesionales llamados" lleva a /buscar?q=', async () => {
    const user = userEvent.setup();
    renderBox();

    await user.type(screen.getByRole('combobox'), 'Ana');
    await user.click(
      await screen.findByRole('option', { name: /Buscar profesionales llamados/ }),
    );

    expect(screen.getByTestId('location')).toHaveTextContent('/buscar?q=Ana');
  });

  it('con una sola letra no consulta profesionales', async () => {
    const user = userEvent.setup();
    renderBox();

    await user.type(screen.getByRole('combobox'), 'J');
    await screen.findByRole('option', { name: /Buscar profesionales llamados/ });

    expect(searchService.searchProfessionals).not.toHaveBeenCalled();
  });

  it('muestra el nombre buscado cuando la URL ya trae ?q= y la X lo limpia', async () => {
    const user = userEvent.setup();
    renderBox('/buscar?q=Juan');

    expect(screen.getByRole('combobox')).toHaveValue('Juan');
    await user.click(screen.getByRole('button', { name: 'Limpiar búsqueda' }));

    expect(screen.getByRole('combobox')).toHaveValue('');
    expect(screen.getByTestId('location')).toHaveTextContent(/^\/buscar$/);
  });

  it('la X limpia el campo, cierra las sugerencias y quita el filtro en /buscar', async () => {
    const user = userEvent.setup();
    renderBox('/buscar?oficio=PLOMERO');

    await waitFor(() => expect(screen.getByRole('combobox')).toHaveValue('Plomero'));
    await user.click(screen.getByRole('button', { name: 'Limpiar búsqueda' }));

    expect(screen.getByRole('combobox')).toHaveValue('');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(screen.getByTestId('location')).toHaveTextContent(/^\/buscar$/);
  });
});
