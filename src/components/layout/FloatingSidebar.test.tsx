import { render, screen } from '@testing-library/react';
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

  it('sin mensajes nuevos no muestra el badge de Chats', () => {
    renderSidebar(0, 0);

    expect(screen.queryByTestId('sidebar-chat-unread-badge')).not.toBeInTheDocument();
  });
});
