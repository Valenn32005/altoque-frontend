import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { FloatingSidebar } from './FloatingSidebar';

function renderSidebar(unreadCount: number, chatUnreadCount: number) {
  return render(
    <MemoryRouter>
      <FloatingSidebar
        isProfessional={false}
        fullName="Ana Test"
        initials="AT"
        unreadCount={unreadCount}
        chatUnreadCount={chatUnreadCount}
        canSwitchRole={false}
        isSwitchingRole={false}
        onSwitchRole={vi.fn()}
        onLogout={vi.fn()}
      />
    </MemoryRouter>,
  );
}

describe('FloatingSidebar badges', () => {
  it('muestra el contador de mensajes nuevos en Chats, separado del de notificaciones', () => {
    renderSidebar(2, 5);

    expect(screen.getByTestId('sidebar-chat-unread-badge')).toHaveTextContent('5');
    expect(screen.getByTestId('sidebar-notification-unread-badge')).toHaveTextContent('2');
  });

  it('el badge de notificaciones queda separado del ícono de la campana', () => {
    renderSidebar(2, 0);

    const badge = screen.getByTestId('sidebar-notification-unread-badge');
    expect(badge.className).toMatch(/-right-3\.5/);
    expect(badge.className).not.toMatch(/-right-2(\s|$)/);
  });

  it('sin mensajes nuevos no muestra el badge de Chats', () => {
    renderSidebar(0, 0);

    expect(screen.queryByTestId('sidebar-chat-unread-badge')).not.toBeInTheDocument();
  });
});

describe('FloatingSidebar tutorial', () => {
  it('el menú de usuario ofrece "Ver tutorial" y lo abre', async () => {
    const user = userEvent.setup();
    const onStartTour = vi.fn();
    render(
      <MemoryRouter>
        <FloatingSidebar
          isProfessional={false}
          fullName="Ana Test"
          initials="AT"
          unreadCount={0}
          canSwitchRole={false}
          isSwitchingRole={false}
          onSwitchRole={vi.fn()}
          onLogout={vi.fn()}
          onStartTour={onStartTour}
        />
      </MemoryRouter>,
    );

    await user.click(screen.getByRole('button', { name: 'Menú de Ana Test' }));
    await user.click(screen.getByRole('menuitem', { name: 'Ver tutorial' }));

    expect(onStartTour).toHaveBeenCalledTimes(1);
  });

  it('sin onStartTour no muestra la opción', async () => {
    const user = userEvent.setup();
    renderSidebar(0, 0);

    await user.click(screen.getByRole('button', { name: 'Menú de Ana Test' }));

    expect(screen.queryByRole('menuitem', { name: 'Ver tutorial' })).not.toBeInTheDocument();
  });
});
