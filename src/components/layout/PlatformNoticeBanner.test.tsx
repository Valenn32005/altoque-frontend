import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { PlatformNoticeBanner } from './PlatformNoticeBanner';
import { NotificationCard } from './NotificationCard';
import { isPlatformNotification } from '../../utils/platformNotification';
import type { AppNotification } from '../../types/notification';

const notification: AppNotification = {
  id: 7,
  type: 'PLATFORM_PLANS_UPDATED',
  title: 'Cambiaron los precios de los planes premium',
  message: 'Plan Pro: mensual $10.000 → $12.500.',
  quotationId: null,
  serviceRequestId: null,
  conversationId: null,
  readAt: null,
  createdAt: '2026-11-20T12:00:00Z',
};

describe('avisos de la plataforma', () => {
  it('reconoce los tipos de aviso de la plataforma', () => {
    expect(isPlatformNotification({ type: 'PLATFORM_COMMISSION_UPDATED' })).toBe(true);
    expect(isPlatformNotification({ type: 'PLATFORM_PLANS_UPDATED' })).toBe(true);
    expect(isPlatformNotification({ type: 'CHAT_MESSAGE' })).toBe(false);
  });

  it('el cartel muestra la etiqueta "Aviso de AlToque", el texto y las acciones', async () => {
    const user = userEvent.setup();
    const onOpen = vi.fn();
    const onMarkRead = vi.fn();
    const onDelete = vi.fn();
    render(
      <PlatformNoticeBanner
        notification={notification}
        onOpen={onOpen}
        onMarkRead={onMarkRead}
        onDelete={onDelete}
        formatDate={() => '20 nov 2026'}
      />
    );

    expect(screen.getByTestId('platform-notice-7')).toHaveTextContent('AlToque');
    expect(screen.getByText('Aviso nuevo')).toBeInTheDocument();
    expect(screen.getByText('Cambio de precios')).toBeInTheDocument();
    expect(screen.getByText(/Mensaje automático/)).toBeInTheDocument();
    expect(screen.getByText(notification.message)).toBeInTheDocument();

    await user.click(screen.getByText(notification.title));
    expect(onOpen).toHaveBeenCalledWith(notification);
    await user.click(screen.getByRole('button', { name: /Marcar como leída/ }));
    expect(onMarkRead).toHaveBeenCalledWith(notification);
    await user.click(screen.getByRole('button', { name: /Eliminar notificación/ }));
    expect(onDelete).toHaveBeenCalledWith(notification);
  });

  it('la campana muestra solo el texto, resaltado en amarillo y sin la card', () => {
    render(<NotificationCard notification={notification} onClick={vi.fn()} role="PROFESSIONAL" />);

    expect(screen.getByText(notification.title)).toBeInTheDocument();
    expect(screen.getByText(notification.message)).toBeInTheDocument();
    expect(screen.getByTestId('notification-icon-platform-7')).toBeInTheDocument();
    expect(screen.getByTestId('notification-item-7').className).toContain('bg-brand-warning-tint');
    expect(screen.queryByText('Aviso nuevo')).not.toBeInTheDocument();
  });
});
