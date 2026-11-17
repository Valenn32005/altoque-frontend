import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { AssistantChatTrigger } from './AssistantChatTrigger';
import * as useAuthModule from '../../hooks/useAuth';
import type { UserSession } from '../../types/auth';

const createAuthMock = (role: 'CLIENT' | 'PROFESSIONAL' | 'ADMIN', isAuthenticated = true) => {
  const user: UserSession = {
    id: 1,
    token: 'fake-token',
    role,
    email: 'test@example.com',
    fullName: 'Test User',
    profilePhotoUrl: null,
    authenticatedAt: Date.now(),
  };
  return {
    user,
    role,
    isAuthenticated,
    isInitializing: false,
    isAuthenticating: false,
    authError: null,
    pendingRoleSelection: null,
    login: vi.fn(),
    loginWithGoogle: vi.fn(),
    logout: vi.fn(),
    selectRole: vi.fn(),
    cancelRoleSelection: vi.fn(),
    switchRole: vi.fn(),
    establishSession: vi.fn(),
    updateSessionUser: vi.fn(),
  };
};

describe('AssistantChatTrigger', () => {
  it('returns null if user is not authenticated or not CLIENT', () => {
    vi.spyOn(useAuthModule, 'useAuth').mockReturnValue(
      createAuthMock('PROFESSIONAL')
    );

    const { container } = render(
      <AssistantChatTrigger
        activeQuotationsCount={3}
        isRequestOpen
        isOpen={false}
        onToggle={vi.fn()}
      />
    );

    expect(container).toBeEmptyDOMElement();
  });

  it('returns null if there are no active quotations', () => {
    vi.spyOn(useAuthModule, 'useAuth').mockReturnValue(
      createAuthMock('CLIENT')
    );

    const { container } = render(
      <AssistantChatTrigger
        activeQuotationsCount={0}
        isRequestOpen
        isOpen={false}
        onToggle={vi.fn()}
      />
    );

    expect(container).toBeEmptyDOMElement();
  });

  it('returns null if the request is not open', () => {
    vi.spyOn(useAuthModule, 'useAuth').mockReturnValue(
      createAuthMock('CLIENT')
    );

    const { container } = render(
      <AssistantChatTrigger
        activeQuotationsCount={2}
        isRequestOpen={false}
        isOpen={false}
        onToggle={vi.fn()}
      />
    );

    expect(container).toBeEmptyDOMElement();
  });

  it('renders trigger button when user is CLIENT, request is open and there are active quotations', () => {
    const onToggle = vi.fn();
    vi.spyOn(useAuthModule, 'useAuth').mockReturnValue(
      createAuthMock('CLIENT')
    );

    render(
      <AssistantChatTrigger
        activeQuotationsCount={2}
        isRequestOpen
        isOpen={false}
        onToggle={onToggle}
      />
    );

    const button = screen.getByRole('button', {
      name: /Abrir asistente de cotizaciones/i,
    });
    expect(button).toBeInTheDocument();

    fireEvent.click(button);
    expect(onToggle).toHaveBeenCalledTimes(1);
  });
});
