import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { DashboardPage } from './DashboardPage';
import { AuthProvider } from '../context/AuthContext';
import { SESSION_STORAGE_KEY } from '../services/apiClient';

vi.mock('../components/onboarding/OnboardingFlow', () => ({
  OnboardingFlow: ({
    role,
    onFinished,
  }: {
    role: 'CLIENT' | 'PROFESSIONAL';
    onFinished: () => void;
  }) => (
    <div role="dialog" aria-label={`Onboarding ${role}`}>
      <button type="button" onClick={onFinished}>
        Completar onboarding
      </button>
    </div>
  ),
}));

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
    expect(screen.getByRole('link', { name: 'Buscar profesionales' })).toHaveAttribute(
      'href',
      '/buscar',
    );
    expect(screen.getByRole('complementary')).toHaveClass('bg-brand-green');
    expect(
      screen.getByRole('button', { name: 'Menú de Carlos Gómez' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Mi perfil' })).not.toBeInTheDocument();
  });

  it('adapta el tema y las secciones del Dashboard al rol profesional', async () => {
    localStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify({
        id: 202,
        fullName: 'Mariano Profesional',
        email: 'mariano@altoque.com',
        role: 'PROFESSIONAL',
        profileCompleted: true,
        token: 'jwt-token-professional',
        authenticatedAt: Date.now(),
      }),
    );

    renderDashboard();

    expect(
      await screen.findByRole('heading', { name: 'Trabajos activos' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Cotizaciones enviadas' })).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: 'Cotizaciones recibidas' }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Favoritos' })).not.toBeInTheDocument();
    expect(
      screen.queryByPlaceholderText('Buscar profesionales por oficio'),
    ).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Notificaciones' })).toBeInTheDocument();

    const sidebar = screen.getByRole('complementary');
    expect(sidebar).toHaveClass('bg-brand-blue');
    expect(sidebar).not.toHaveClass('bg-brand-green');
    expect(screen.getByRole('link', { name: 'Ir al Dashboard' })).toHaveClass(
      'text-brand-blue',
    );
    expect(
      screen.getByRole('button', { name: 'Menú de Mariano Profesional' }),
    ).toHaveClass('text-brand-blue');
  });

  it('no abre el onboarding si profileCompleted ya es true', async () => {
    localStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify({
        id: 101,
        fullName: 'Carlos Gómez',
        email: 'carlos@altoque.com',
        role: 'CLIENT',
        profileCompleted: true,
        token: 'jwt-token-123',
        authenticatedAt: Date.now(),
      }),
    );

    renderDashboard();

    expect(
      await screen.findByRole('heading', { name: 'Trabajos activos' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(document.querySelector('[inert]')).toBeNull();
  });

  it('muestra el onboarding automáticamente si profileCompleted es false y habilita el Dashboard al finalizar', async () => {
    const user = userEvent.setup();
    localStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify({
        id: 101,
        fullName: 'Carlos Gómez',
        email: 'carlos@altoque.com',
        role: 'CLIENT',
        profileCompleted: false,
        token: 'jwt-token-123',
        authenticatedAt: Date.now(),
      }),
    );

    renderDashboard();

    expect(screen.getByRole('dialog', { name: 'Onboarding CLIENT' })).toBeInTheDocument();
    expect(document.querySelector('[inert]')).not.toBeNull();

    await user.click(screen.getByRole('button', { name: 'Completar onboarding' }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: 'Onboarding CLIENT' })).not.toBeInTheDocument();
      expect(document.querySelector('[inert]')).toBeNull();
    });

    const stored = JSON.parse(localStorage.getItem(SESSION_STORAGE_KEY) ?? '{}');
    expect(stored.profileCompleted).toBe(true);
  });

  it('no abre el onboarding en sesiones legadas sin profileCompleted', async () => {
    renderDashboard();

    expect(
      await screen.findByRole('heading', { name: 'Trabajos activos' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(document.querySelector('[inert]')).toBeNull();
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
