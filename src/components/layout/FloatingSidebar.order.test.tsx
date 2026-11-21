import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { FloatingSidebar } from './FloatingSidebar';

function renderSidebar(isProfessional: boolean, hasMetricsAccess = false) {
  render(
    <MemoryRouter>
      <FloatingSidebar
        isProfessional={isProfessional}
        fullName="Ana Test"
        initials="AT"
        unreadCount={0}
        canSwitchRole={false}
        isSwitchingRole={false}
        onSwitchRole={vi.fn()}
        onLogout={vi.fn()}
        hasMetricsAccess={hasMetricsAccess}
      />
    </MemoryRouter>,
  );
  return within(screen.getByRole('navigation', { name: 'Navegación principal' }))
    .getAllByRole('link')
    .map((link) => link.getAttribute('aria-label'));
}

describe('FloatingSidebar orden', () => {
  it('profesional sin plan Max: termina en planes y no muestra métricas', () => {
    expect(renderSidebar(true)).toEqual([
      'Dashboard',
      'Notificaciones',
      'Solicitudes',
      'Mis cotizaciones',
      'Chats',
      'Trabajos activos',
      'Historial de trabajos',
      'Mis liquidaciones',
      'Planes Premium',
    ]);
  });

  it('profesional con plan Max: métricas queda al final, después de planes', () => {
    const labels = renderSidebar(true, true);
    expect(labels.slice(-2)).toEqual(['Planes Premium', 'Métricas']);
  });

  it('cliente: respeta el orden pedido', () => {
    expect(renderSidebar(false)).toEqual([
      'Dashboard',
      'Notificaciones',
      'Buscar profesionales',
      'Nueva solicitud',
      'Solicitud urgente',
      'Ver solicitudes',
      'Chats',
      'Trabajos activos',
      'Historial de trabajos',
      'Mis pagos',
      'Favoritos',
    ]);
  });
});
