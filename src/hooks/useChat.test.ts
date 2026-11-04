import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import { chatService } from '../services/chatService';
import { useChatConversations, useChatMessages } from '../hooks/useChat';
import { ChatApiError, type ChatMessage, type ConversationSummary } from '../types/chat';

vi.mock('../services/chatService', () => ({
  chatService: {
    listConversations: vi.fn(),
    listMessages: vi.fn(),
    sendMessage: vi.fn(),
    sendImage: vi.fn(),
  },
}));

const mockedChatService = chatService as unknown as {
  listConversations: ReturnType<typeof vi.fn>;
  listMessages: ReturnType<typeof vi.fn>;
  sendMessage: ReturnType<typeof vi.fn>;
  sendImage: ReturnType<typeof vi.fn>;
};

const conversation: ConversationSummary = {
  id: 15,
  serviceRequestId: 2003,
  serviceRequestTitle: 'Reparación de parches',
  counterpartUserId: 10,
  counterpartName: 'Profesional Contratado',
  myRole: 'CLIENT',
  lastMessageType: 'TEXT',
  lastMessagePreview: 'Perfecto, coordinamos.',
  lastMessageAt: '2026-10-30T21:05:00Z',
  createdAt: '2026-10-30T21:00:00Z',
  counterpartOnline: true,
};

const message: ChatMessage = {
  id: 900,
  conversationId: 15,
  senderUserId: 303,
  mine: true,
  type: 'TEXT',
  content: 'Mañana a la mañana.',
  attachment: null,
  readAt: null,
  createdAt: '2026-10-30T21:05:00Z',
};

describe('useChatConversations', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('carga las conversaciones al montar', async () => {
    mockedChatService.listConversations.mockResolvedValue([conversation]);

    const { result } = renderHook(() => useChatConversations());

    await waitFor(() => {
      expect(result.current.status).toBe('success');
    });
    expect(result.current.conversations).toHaveLength(1);
    expect(result.current.error).toBeNull();
  });

  it('expone error y reload cuando la carga falla', async () => {
    mockedChatService.listConversations.mockRejectedValue(
      new ChatApiError('Sin conexión', 'NETWORK_ERROR', undefined, true),
    );

    const { result } = renderHook(() => useChatConversations());

    await waitFor(() => {
      expect(result.current.status).toBe('error');
    });
    expect(result.current.error?.code).toBe('NETWORK_ERROR');
  });
});

describe('useChatMessages', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('carga el historial y agrega mensajes enviados', async () => {
    mockedChatService.listMessages.mockResolvedValue([message]);
    mockedChatService.sendMessage.mockResolvedValue({
      ...message,
      id: 901,
      content: 'Mañana a la mañana.',
    });

    const { result } = renderHook(() => useChatMessages(15));

    await waitFor(() => {
      expect(result.current.status).toBe('success');
    });
    expect(result.current.messages).toHaveLength(1);

    let ok: boolean | undefined;
    await act(async () => {
      ok = await result.current.send('Mañana a la mañana.');
    });

    expect(ok).toBe(true);
    expect(result.current.messages).toHaveLength(2);
    expect(mockedChatService.sendMessage).toHaveBeenCalledWith(15, 'Mañana a la mañana.');
  });

  it('marca solo lectura cuando el backend responde CHAT_READ_ONLY', async () => {
    mockedChatService.listMessages.mockResolvedValue([message]);
    mockedChatService.sendMessage.mockRejectedValue(
      new ChatApiError(
        'La contratación finalizó o fue cancelada: el chat es de solo lectura.',
        'CHAT_READ_ONLY',
        409,
      ),
    );

    const { result } = renderHook(() => useChatMessages(15));

    await waitFor(() => {
      expect(result.current.status).toBe('success');
    });

    let ok: boolean | undefined;
    await act(async () => {
      ok = await result.current.send('Hola');
    });

    expect(ok).toBe(false);
    expect(result.current.sendError?.code).toBe('CHAT_READ_ONLY');
    expect(result.current.readOnly).toBe(true);
  });

  it('no permite enviar ni texto ni imagen cuando está en solo lectura', async () => {
    mockedChatService.listMessages.mockResolvedValue([message]);
    mockedChatService.sendMessage.mockRejectedValue(
      new ChatApiError(
        'La contratación finalizó o fue cancelada: el chat es de solo lectura.',
        'CHAT_READ_ONLY',
        409,
      ),
    );

    const { result } = renderHook(() => useChatMessages(15));

    await waitFor(() => {
      expect(result.current.status).toBe('success');
    });

    let ok: boolean | undefined;
    await act(async () => {
      ok = await result.current.send('Hola');
    });
    expect(ok).toBe(false);

    let okImage: boolean | undefined;
    await act(async () => {
      okImage = await result.current.sendImage(
        new File(['x'], 'falla.jpg', { type: 'image/jpeg' }),
      );
    });
    expect(okImage).toBe(false);
  });
});
