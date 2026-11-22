import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { AppNotification } from '../../types/notification';
import { NotificationPopover } from './NotificationPopover';

const notification: AppNotification = {
  id: 1,
  type: 'CHAT_MESSAGE',
  title: 'Nuevo mensaje',
  message: 'Hola',
  quotationId: null,
  serviceRequestId: null,
  conversationId: 23,
  readAt: null,
  createdAt: '2026-10-30T21:01:00Z',
};

function renderPopover(role: string, status: 'success' | 'error' = 'success') {
  return render(
    <NotificationPopover
      notifications={[notification]}
      unreadCount={1}
      status={status}
      onMarkAllRead={vi.fn(async () => undefined)}
      onClickNotification={vi.fn()}
      onNavigateToHistory={vi.fn()}
      onRetry={vi.fn()}
      role={role}
    />,
  );
}

describe('NotificationPopover (colores por rol)', () => {
  it('el cliente ve los enlaces y el botón en verde, sin azul', () => {
    const { container } = renderPopover('CLIENT');

    expect(screen.getByTestId('notification-mark-all').className).toMatch(/text-brand-green/);
    expect(screen.getByTestId('notification-view-all-button').className).toMatch(/border-brand-green/);
    expect(container.innerHTML).not.toMatch(/brand-blue/);
  });

  it('el profesional ve los enlaces y el botón en azul de marca, sin verde', () => {
    const { container } = renderPopover('PROFESSIONAL');

    expect(screen.getByTestId('notification-mark-all').className).toMatch(/text-brand-blue/);
    expect(screen.getByTestId('notification-view-all-button').className).toMatch(/border-brand-blue/);
    expect(container.innerHTML).not.toMatch(/brand-green/);
  });

  it('el enlace "Reintentar" también sigue el color del rol', () => {
    renderPopover('CLIENT', 'error');
    expect(screen.getByRole('button', { name: 'Reintentar' }).className).toMatch(/text-brand-green/);
    expect(screen.getByRole('button', { name: 'Reintentar' }).className).not.toMatch(/blue/);
  });
});
