/**
 * Tests de humo y flujo del chat interno mínimo (US 9): bandeja, thread con
 * polling y envío de mensajes.
 */
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../context/AuthContext';
import { chatService } from '../services/chatService';
import { SESSION_STORAGE_KEY } from '../services/apiClient';
import type { ChatMessage, ConversationSummary } from '../types/chat';
import { ChatPage } from './ChatPage';

vi.mock('../services/chatService', () => ({
  chatService: {
    listConversations: vi.fn(),
    listMessages: vi.fn(),
    sendMessage: vi.fn(),
  },
}));

const mockedChatService = vi.mocked(chatService);

const conversation: ConversationSummary = {
  id: 15,
  serviceRequestId: 2003,
  serviceRequestTitle: 'Reparación de parches',
  counterpartUserId: 10,
  counterpartName: 'Profesional Contratado',
  myRole: 'CLIENT',
  lastMessagePreview: '¿Cuándo podés empezar?',
  lastMessageAt: '2026-10-30T21:05:00Z',
  createdAt: '2026-10-30T21:00:00Z',
};

const message: ChatMessage = {
  id: 900,
  conversationId: 15,
  senderUserId: 303,
  mine: true,
  content: '¿Cuándo podés empezar?',
  readAt: null,
  createdAt: '2026-10-30T21:05:00Z',
};

function renderPage(initialEntry = '/chat') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <AuthProvider>
        <ChatPage />
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe('ChatPage (US 9)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    localStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify({
        id: 303,
        fullName: 'Cliente',
        email: 'cliente@altoque.com',
        role: 'CLIENT',
        token: 'jwt-token-789',
        authenticatedAt: Date.now(),
      }),
    );
    mockedChatService.listConversations.mockResolvedValue([conversation]);
    mockedChatService.listMessages.mockResolvedValue([message]);
    mockedChatService.sendMessage.mockResolvedValue({
      ...message,
      id: 901,
      mine: true,
      content: 'Mañana a la mañana.',
    });
  });

  it('lista las conversaciones con contraparte, solicitud y vista previa', async () => {
    renderPage();

    expect(
      await screen.findByRole('heading', { name: 'Chats' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Profesional Contratado')).toBeInTheDocument();
    expect(screen.getByText('Reparación de parches')).toBeInTheDocument();
    expect(
      screen.getAllByTestId('chat-conversation-item').length,
    ).toBeGreaterThan(0);
  });

  it('muestra el estado vacío sin conversaciones', async () => {
    mockedChatService.listConversations.mockResolvedValue([]);

    renderPage();

    expect(await screen.findByText('Todavía no tenés conversaciones')).toBeInTheDocument();
  });

  it('abre el thread por query param y envía un mensaje', async () => {
    renderPage('/chat?conversation=15');

    expect(await screen.findByTestId('chat-message')).toBeInTheDocument();
    expect(screen.getByText('¿Cuándo podés empezar?')).toBeInTheDocument();

    await userEvent.type(
      screen.getByLabelText('Nuevo mensaje'),
      'Mañana a la mañana.',
    );
    await userEvent.click(screen.getByTestId('send-chat-message'));

    await waitFor(() => {
      expect(mockedChatService.sendMessage).toHaveBeenCalledWith(
        15,
        'Mañana a la mañana.',
      );
    });
  });

  it('no permite enviar mensajes vacíos', async () => {
    renderPage('/chat?conversation=15');

    const sendButton = await screen.findByTestId('send-chat-message');
    expect(sendButton).toBeDisabled();
    expect(mockedChatService.sendMessage).not.toHaveBeenCalled();
  });
});
