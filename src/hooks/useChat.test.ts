import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import { chatService } from '../services/chatService';
import {
  subscribeChatStream,
  type ChatStreamEvent,
} from '../services/chatStream';
import { useChatConversations, useChatMessages } from '../hooks/useChat';
import { ChatApiError, type ChatMessage, type ConversationSummary } from '../types/chat';

vi.mock('../services/chatStream', () => ({
  subscribeChatStream: vi.fn(),
}));

vi.mock('../services/chatService', () => ({
  chatService: {
    listConversations: vi.fn(),
    listMessages: vi.fn(),
    sendMessage: vi.fn(),
    sendImage: vi.fn(),
  },
}));

const mockedSubscribe = vi.mocked(subscribeChatStream);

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

  it('descarta el historial anterior al cambiar de conversación', async () => {
    const messageFrom15: ChatMessage = {
      ...message,
      id: 900,
      conversationId: 15,
      content: 'Mensaje de la conversación 15',
    };
    const messageFrom16: ChatMessage = {
      ...message,
      id: 950,
      conversationId: 16,
      content: 'Mensaje de la conversación 16',
    };
    mockedChatService.listMessages
      .mockResolvedValueOnce([messageFrom15])
      .mockResolvedValueOnce([messageFrom16]);

    const { result, rerender } = renderHook(
      ({ conversationId }: { conversationId: number }) =>
        useChatMessages(conversationId),
      { initialProps: { conversationId: 15 } },
    );

    await waitFor(() => expect(result.current.status).toBe('success'));
    expect(result.current.messages.map((item) => item.content)).toEqual([
      'Mensaje de la conversación 15',
    ]);

    rerender({ conversationId: 16 });

    await waitFor(() => expect(result.current.status).toBe('success'));
    expect(result.current.messages.map((item) => item.conversationId)).toEqual([
      16,
    ]);
    expect(result.current.messages.map((item) => item.content)).toEqual([
      'Mensaje de la conversación 16',
    ]);
  });

  it('ignora una respuesta tardía de la conversación anterior', async () => {
    let resolveFirst!: (value: ChatMessage[]) => void;
    const firstResponse = new Promise<ChatMessage[]>((resolve) => {
      resolveFirst = resolve;
    });
    const messageFrom15: ChatMessage = {
      ...message,
      id: 900,
      conversationId: 15,
      content: 'Mensaje viejo de la conversación 15',
    };
    const messageFrom16: ChatMessage = {
      ...message,
      id: 950,
      conversationId: 16,
      content: 'Mensaje de la conversación 16',
    };
    mockedChatService.listMessages
      .mockReturnValueOnce(firstResponse)
      .mockResolvedValueOnce([messageFrom16]);

    const { result, rerender } = renderHook(
      ({ conversationId }: { conversationId: number }) =>
        useChatMessages(conversationId),
      { initialProps: { conversationId: 15 } },
    );

    rerender({ conversationId: 16 });

    await waitFor(() => expect(result.current.status).toBe('success'));
    expect(result.current.messages.map((item) => item.conversationId)).toEqual([
      16,
    ]);

    await act(async () => {
      resolveFirst([messageFrom15]);
      await firstResponse;
    });

    expect(result.current.messages.map((item) => item.conversationId)).toEqual([
      16,
    ]);
    expect(result.current.messages.map((item) => item.content)).toEqual([
      'Mensaje de la conversación 16',
    ]);
  });

  it('no agrega a la conversación nueva un mensaje enviado en la anterior', async () => {
    let resolveSend!: (value: ChatMessage) => void;
    const pendingSend = new Promise<ChatMessage>((resolve) => {
      resolveSend = resolve;
    });
    const messageFrom16: ChatMessage = {
      ...message,
      id: 950,
      conversationId: 16,
      content: 'Mensaje de la conversación 16',
    };
    const sentFrom15: ChatMessage = {
      ...message,
      id: 901,
      conversationId: 15,
      content: 'Mensaje enviado a la conversación 15',
    };
    mockedChatService.listMessages
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([messageFrom16]);
    mockedChatService.sendMessage.mockReturnValueOnce(pendingSend);

    const { result, rerender } = renderHook(
      ({ conversationId }: { conversationId: number }) =>
        useChatMessages(conversationId),
      { initialProps: { conversationId: 15 } },
    );

    await waitFor(() => expect(result.current.status).toBe('success'));

    let sendResult!: Promise<boolean>;
    act(() => {
      sendResult = result.current.send('Mensaje enviado a la conversación 15');
    });

    rerender({ conversationId: 16 });
    await waitFor(() => expect(result.current.status).toBe('success'));

    await act(async () => {
      resolveSend(sentFrom15);
      await sendResult;
    });

    expect(result.current.messages.map((item) => item.conversationId)).toEqual([
      16,
    ]);
    expect(result.current.messages.map((item) => item.content)).toEqual([
      'Mensaje de la conversación 16',
    ]);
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

describe('useChat con SSE (US 16)', () => {
  let streamListener: ((event: ChatStreamEvent) => void) | null = null;

  beforeEach(() => {
    vi.clearAllMocks();
    streamListener = null;
    mockedSubscribe.mockImplementation((listener) => {
      streamListener = listener;
      return () => {
        streamListener = null;
      };
    });
  });

  const emitStream = (event: ChatStreamEvent): void => {
    act(() => {
      streamListener?.(event);
    });
  };

  it('actualiza la bandeja al recibir un mensaje y la reordena', async () => {
    const other: ConversationSummary = {
      ...conversation,
      id: 16,
      serviceRequestTitle: 'Otra solicitud',
      lastMessageAt: '2026-10-30T21:10:00Z',
    };
    mockedChatService.listConversations.mockResolvedValue([other, conversation]);

    const { result } = renderHook(() => useChatConversations());
    await waitFor(() => expect(result.current.status).toBe('success'));

    emitStream({
      type: 'chat-message',
      payload: {
        ...message,
        id: 902,
        mine: false,
        content: 'Llego en 10 minutos.',
        createdAt: '2026-10-30T21:20:00Z',
      },
    });

    expect(result.current.conversations[0].id).toBe(15);
    expect(result.current.conversations[0].lastMessagePreview).toBe(
      'Llego en 10 minutos.',
    );
  });

  it('actualiza la presencia de la contraparte', async () => {
    mockedChatService.listConversations.mockResolvedValue([conversation]);

    const { result } = renderHook(() => useChatConversations());
    await waitFor(() => expect(result.current.status).toBe('success'));

    emitStream({
      type: 'presence',
      payload: { userId: 10, online: false },
    });

    expect(result.current.conversations[0].counterpartOnline).toBe(false);
  });

  it('resincroniza la bandeja al reconectar el stream', async () => {
    mockedChatService.listConversations.mockResolvedValue([conversation]);

    renderHook(() => useChatConversations());
    await waitFor(() =>
      expect(mockedChatService.listConversations).toHaveBeenCalledTimes(1),
    );

    emitStream({ type: 'connected', reconnected: true });

    await waitFor(() =>
      expect(mockedChatService.listConversations).toHaveBeenCalledTimes(2),
    );
  });

  it('agrega mensajes entrantes de la conversación abierta', async () => {
    mockedChatService.listMessages.mockResolvedValue([message]);

    const { result } = renderHook(() => useChatMessages(15));
    await waitFor(() => expect(result.current.status).toBe('success'));

    emitStream({
      type: 'chat-message',
      payload: {
        ...message,
        id: 903,
        mine: false,
        content: 'Perfecto.',
        createdAt: '2026-10-30T21:25:00Z',
      },
    });

    expect(result.current.messages).toHaveLength(2);
    expect(result.current.messages[1].content).toBe('Perfecto.');
  });

  it('ignora mensajes de otras conversaciones', async () => {
    mockedChatService.listMessages.mockResolvedValue([message]);

    const { result } = renderHook(() => useChatMessages(15));
    await waitFor(() => expect(result.current.status).toBe('success'));

    emitStream({
      type: 'chat-message',
      payload: { ...message, id: 904, conversationId: 16 },
    });

    expect(result.current.messages).toHaveLength(1);
  });

  it('resincroniza el historial al reconectar el stream', async () => {
    mockedChatService.listMessages.mockResolvedValue([message]);

    renderHook(() => useChatMessages(15));
    await waitFor(() =>
      expect(mockedChatService.listMessages).toHaveBeenCalledTimes(1),
    );

    emitStream({ type: 'connected', reconnected: true });

    await waitFor(() =>
      expect(mockedChatService.listMessages).toHaveBeenCalledTimes(2),
    );
  });
});
