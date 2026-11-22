import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { AppNotification } from '../../types/notification';
import { NotificationCard } from './NotificationCard';
import { getNotificationCategory } from '../../utils/notificationUtils';

describe('NotificationCard (US 27 Variantes visuales)', () => {
  it('renderiza la variante de aviso urgente con fondo de alerta, badge URGENTE y punto rojo', () => {
    const urgentNotification: AppNotification = {
      id: 1,
      type: 'URGENT_REQUEST_ALERT',
      title: 'Urgencia: persona bloqueada fuera de su casa, a 2 km',
      message: 'Urgencia cerrajería',
      quotationId: null,
      serviceRequestId: 10,
      conversationId: null,
      requestTitle: 'Apertura de puerta',
      isUrgent: true,
      urgencyDistanceKm: 2,
      readAt: null,
      createdAt: '2026-11-09T03:00:00Z',
    };

    const handleClick = vi.fn();

    render(<NotificationCard notification={urgentNotification} onClick={handleClick} />);

    expect(screen.getByText('Urgente')).toBeInTheDocument();
    expect(
      screen.getByText('Urgencia: persona bloqueada fuera de su casa, a 2 km'),
    ).toBeInTheDocument();
    expect(screen.getByText('Solicitud: Apertura de puerta')).toBeInTheDocument();
    expect(screen.getByText(/Estado de solicitudes/)).toBeInTheDocument();
    expect(screen.getByText(/No leída/)).toBeInTheDocument();

    const dot = screen.getByTestId(`notification-unread-dot-${urgentNotification.id}`);
    expect(dot).toBeInTheDocument();
    expect(dot).toHaveClass('bg-brand-red');

    const button = screen.getByTestId(`notification-item-${urgentNotification.id}`);
    expect(button).toHaveClass('bg-brand-red-tint/75');
  });

  it('renderiza la cotización aceptada con el color del rol: verde para el cliente y azul para el profesional', () => {
    const quoteNotification: AppNotification = {
      id: 2,
      type: 'QUOTATION_ACCEPTED',
      title: 'José Carlos S. aceptó tu cotización de $80.000',
      message: 'Cotización aceptada',
      quotationId: 301,
      serviceRequestId: 12,
      conversationId: null,
      requestTitle: 'Cerradura rota',
      readAt: null,
      createdAt: '2026-11-09T02:00:00Z',
    };

    const client = render(<NotificationCard notification={quoteNotification} onClick={vi.fn()} role="CLIENT" />);

    expect(
      screen.getByText('José Carlos S. aceptó tu cotización de $80.000'),
    ).toBeInTheDocument();
    expect(screen.getByText('Solicitud: Cerradura rota')).toBeInTheDocument();

    // Cliente: verde de marca en el punto, el fondo y el título del trabajo; nada de azul.
    expect(screen.getByTestId(`notification-unread-dot-${quoteNotification.id}`)).toHaveClass('bg-brand-green');
    expect(screen.getByTestId(`notification-item-${quoteNotification.id}`)).toHaveClass('bg-brand-green-tint/75');
    expect(screen.getByText('Solicitud: Cerradura rota').className).toMatch(/text-brand-green/);
    expect(client.container.innerHTML).not.toMatch(/brand-blue/);
    client.unmount();

    // Profesional: conserva el azul de marca.
    const professional = render(
      <NotificationCard notification={quoteNotification} onClick={vi.fn()} role="PROFESSIONAL" />,
    );
    expect(screen.getByTestId(`notification-unread-dot-${quoteNotification.id}`)).toHaveClass('bg-brand-blue');
    expect(screen.getByTestId(`notification-item-${quoteNotification.id}`)).toHaveClass('bg-brand-blue-tint/75');
    expect(professional.container.innerHTML).not.toMatch(/brand-green/);
  });

  it('renderiza pago liberado con fondo blanco y sin punto de no leída cuando está leída', () => {
    const paymentNotification: AppNotification = {
      id: 3,
      type: 'PAYMENT_RELEASED',
      title: 'Se liberó tu pago de $45.000',
      message: 'Pago acreditado',
      quotationId: 299,
      serviceRequestId: 15,
      conversationId: null,
      requestTitle: 'Cambio de cerradura',
      readAt: '2026-11-08T03:00:00Z',
      createdAt: '2026-11-08T03:00:00Z',
    };

    render(<NotificationCard notification={paymentNotification} onClick={vi.fn()} />);

    expect(screen.getByText('Se liberó tu pago de $45.000')).toBeInTheDocument();
    expect(screen.getByText('Solicitud: Cambio de cerradura')).toBeInTheDocument();
    expect(screen.getByText(/Pagos/)).toBeInTheDocument();
    expect(screen.getByText(/Leída/)).toBeInTheDocument();

    expect(
      screen.queryByTestId(`notification-unread-dot-${paymentNotification.id}`),
    ).not.toBeInTheDocument();

    const button = screen.getByTestId(`notification-item-${paymentNotification.id}`);
    expect(button).toHaveClass('bg-white');
  });

  it('ejecuta onClick al hacer click en la tarjeta', async () => {
    const notification: AppNotification = {
      id: 4,
      type: 'PAYMENT_RELEASED',
      title: 'Se liberó tu pago de $45.000',
      message: 'Pago acreditado',
      quotationId: null,
      serviceRequestId: null,
      conversationId: null,
      readAt: null,
      createdAt: '2026-11-08T03:00:00Z',
    };

    const handleClick = vi.fn();
    render(<NotificationCard notification={notification} onClick={handleClick} />);

    await userEvent.click(screen.getByTestId(`notification-item-${notification.id}`));
    expect(handleClick).toHaveBeenCalledWith(notification);
  });
});

describe('NotificationCard — cambio de la comisión de la plataforma', () => {
  it('muestra el título y el mensaje fijo, resaltado como aviso de la plataforma', () => {
    const commissionNotification: AppNotification = {
      id: 9,
      type: 'PLATFORM_COMMISSION_UPDATED',
      title: 'Cambió la comisión de la plataforma',
      message:
        'La comisión que AlToque retiene de tus cobros pasó del 10% al 12,5%. Aplica a los pagos que se confirmen de ahora en adelante.',
      quotationId: null,
      serviceRequestId: null,
      conversationId: null,
      readAt: null,
      createdAt: '2026-11-11T12:00:00Z',
    };

    render(
      <NotificationCard notification={commissionNotification} onClick={vi.fn()} role="PROFESSIONAL" />
    );

    expect(screen.getByText('Cambió la comisión de la plataforma')).toBeInTheDocument();
    expect(screen.getByText(/pasó del 10% al 12,5%\. Aplica a los pagos/)).toBeInTheDocument();
    expect(screen.getByTestId('notification-icon-platform-9')).toBeInTheDocument();
    expect(screen.getByText(/Pagos/)).toBeInTheDocument();
  });

  it('US 37: reconoce el tipo URGENT_REQUEST que emite el backend, aunque no traiga isUrgent', () => {
    const fromBackend: AppNotification = {
      id: 2,
      type: 'URGENT_REQUEST',
      title: '¡Nueva solicitud urgente en tu zona!',
      message: "Se ha publicado una solicitud urgente que coincide con tu oficio y cobertura: 'Pérdida de agua'.",
      quotationId: null,
      serviceRequestId: 11,
      conversationId: null,
      readAt: null,
      createdAt: '2026-11-13T03:00:00Z',
    };

    expect(getNotificationCategory(fromBackend)).toBe('REQUEST_STATUS');
    render(<NotificationCard notification={fromBackend} onClick={() => undefined} role="PROFESSIONAL" />);
    expect(screen.getByText('¡Nueva solicitud urgente en tu zona!')).toBeInTheDocument();
  });

  it('el ícono de una cotización aceptada sigue el color del rol: verde para el cliente, azul para el profesional', () => {
    const accepted: AppNotification = {
      id: 3,
      type: 'QUOTATION_ACCEPTED',
      title: 'Cotización aceptada',
      message: 'Tu cotización fue aceptada',
      quotationId: 1,
      serviceRequestId: 2,
      conversationId: null,
      readAt: null,
      createdAt: '2026-10-30T21:01:00Z',
    };

    const client = render(<NotificationCard notification={accepted} onClick={() => undefined} role="CLIENT" />);
    const clientIcon = client.container.querySelector('svg')?.parentElement as HTMLElement;
    expect(clientIcon.className).toMatch(/text-brand-green/);
    expect(clientIcon.className).not.toMatch(/blue/);
    client.unmount();

    const professional = render(
      <NotificationCard notification={accepted} onClick={() => undefined} role="PROFESSIONAL" />,
    );
    const professionalIcon = professional.container.querySelector('svg')?.parentElement as HTMLElement;
    expect(professionalIcon.className).toMatch(/text-brand-blue/);
    expect(professionalIcon.className).not.toMatch(/green/);
  });
});
