import { beforeEach, describe, expect, it, vi } from 'vitest';
import { chatMockService, resetChatMockState } from './chatService.mock';
import { ChatApiError, CHAT_ERROR_MESSAGES, type ChatMessage } from '../types/chat';

function createImageFile(): File {
  const file = new File(['x'], 'falla.jpg', { type: 'image/jpeg' });
  Object.defineProperty(file, 'size', { value: 1024 });
  return file;
}

function createTextMessage(content: string): ChatMessage {
  return {
    id: 999,
    conversationId: 1,
    senderUserId: 303,
    mine: true,
    type: 'TEXT',
    content,
    attachment: null,
    readAt: null,
    createdAt: new Date().toISOString(),
  };
}

describe('chatMockService (US 16)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetChatMockState();
  });

  it('lista las conversaciones del mock', async () => {
    const conversations = await chatMockService.listConversations();

    expect(conversations).toHaveLength(2);
    expect(
      conversations.find((conversation) => conversation.id === 1)
        ?.lastMessageType,
    ).toBe('TEXT');
    expect(
      conversations.find((conversation) => conversation.id === 2)
        ?.lastMessageType,
    ).toBe('TEXT');
  });

  it('devuelve los mensajes del hilo activo y rechaza id inexistente', async () => {
    const messages = await chatMockService.listMessages(1);
    expect(messages).toHaveLength(2);

    const error = await chatMockService.listMessages(999).then(
      () => null,
      (cause: unknown) => cause,
    );
    expect(error).toBeInstanceOf(ChatApiError);
    expect((error as ChatApiError).code).toBe('NOT_FOUND');
  });

  it('envía un mensaje de texto al hilo activo', async () => {
    const message = await chatMockService.sendMessage(1, 'Traigo la foto');
    expect(message.type).toBe('TEXT');
    expect(message.content).toBe('Traigo la foto');
    expect(message.mine).toBe(true);
  });

  it('bloquea el envío en la conversación finalizada con CHAT_READ_ONLY', async () => {
    const error = await chatMockService.sendMessage(2, 'Hola').then(
      () => null,
      (cause: unknown) => cause,
    );

    expect(error).toBeInstanceOf(ChatApiError);
    expect((error as ChatApiError).code).toBe('CHAT_READ_ONLY');
    expect((error as ChatApiError).statusCode).toBe(409);
    expect((error as ChatApiError).message).toBe(
      CHAT_ERROR_MESSAGES.CHAT_READ_ONLY,
    );
  });

  it('envía una imagen con adjunto a la conversación activa', async () => {
    const message = await chatMockService.sendImage(1, createImageFile());

    expect(message.type).toBe('IMAGE');
    expect(message.content).toBeNull();
    expect(message.attachment).not.toBeNull();
    expect(message.attachment?.sizeBytes).toBe(1024);
  });

  it('envía un texto para el tipo helper sin afectar el mock', () => {
    const message: ChatMessage = createTextMessage('x');
    expect(message.content).toBe('x');
  });
});
