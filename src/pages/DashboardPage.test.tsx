import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { DashboardPage } from './DashboardPage';
import { AuthProvider } from '../context/AuthContext';
import { SESSION_STORAGE_KEY } from '../services/apiClient';

function renderDashboard() {
  return render(
    <MemoryRouter initialEntries={['/dashboard']}>
      <AuthProvider>
        <DashboardPage />
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe('DashboardPage', () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify({
        id: 101,
        fullName: 'Carlos Gómez',
        email: 'carlos@altoque.com',
        role: 'CLIENT',
        token: 'jwt-token-123',
        authenticatedAt: Date.now(),
      }),
    );
  });

  it('muestra el layout privado con buscador, notificaciones y las tres tarjetas', async () => {
    renderDashboard();

    expect(
      await screen.findByRole('heading', { name: 'Trabajos activos' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Cotizaciones recibidas' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Favoritos' })).toBeInTheDocument();
    expect(
      screen.getByPlaceholderText('Buscar profesionales por oficio'),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Notificaciones' })).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Menú de Carlos Gómez' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Mi perfil' })).not.toBeInTheDocument();
  });

  it('despliega el menú del avatar y permite cerrar sesión', async () => {
    const user = userEvent.setup();
    renderDashboard();

    const avatar = await screen.findByRole('button', { name: 'Menú de Carlos Gómez' });
    await user.click(avatar);

    expect(screen.getByRole('menu', { name: 'Menú de usuario' })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'Mi perfil' })).toBeInTheDocument();

    await user.click(screen.getByRole('menuitem', { name: 'Cerrar sesión' }));

    expect(localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
  });
});
