/**
 * Mock en memoria del chat interno (US 16) para desarrollo sin backend.
 * Se activa con `VITE_ENABLE_MOCK_API=true`.
 *
 * Conversaciones de ejemplo:
 * - `1`: trabajo activo (texto e imágenes habilitados).
 * - `2`: trabajo finalizado (historial legible, envío bloqueado con 409).
 */
import {
  CHAT_ERROR_MESSAGES,
  ChatApiError,
  type ChatAttachment,
  type ChatMessage,
  type ConversationSummary,
} from '../types/chat';
import {
  getChatImageExtension,
  validateChatImage,
} from '../utils/chatValidation';

const ACTIVE_CONVERSATION_ID = 1;
const CLOSED_CONVERSATION_ID = 2;
const MAX_MESSAGE_LENGTH = 2000;

let nextMessageId = 1000;

let conversations: ConversationSummary[] = [
  {
    id: ACTIVE_CONVERSATION_ID,
    serviceRequestId: 2003,
    serviceRequestTitle: 'Reparación de parches',
    counterpartUserId: 10,
    counterpartName: 'Profesional de prueba',
    myRole: 'CLIENT',
    lastMessageType: 'TEXT',
    lastMessagePreview: 'Perfecto, coordinamos la llegada.',
    lastMessageAt: '2026-10-30T21:05:00Z',
    createdAt: '2026-10-30T21:00:00Z',
    counterpartOnline: true,
  },
  {
    id: CLOSED_CONVERSATION_ID,
    serviceRequestId: 2004,
    serviceRequestTitle: 'Instalación de grifería',
    counterpartUserId: 11,
    counterpartName: 'Profesional finalizado',
    myRole: 'CLIENT',
    lastMessageType: 'TEXT',
    lastMessagePreview: 'Trabajo finalizado. ¡Gracias!',
    lastMessageAt: '2026-10-25T18:30:00Z',
    createdAt: '2026-10-24T15:00:00Z',
    counterpartOnline: false,
  },
];

let messagesByConversation: Record<number, ChatMessage[]> = {
  [ACTIVE_CONVERSATION_ID]: [
    {
      id: 900,
      conversationId: ACTIVE_CONVERSATION_ID,
      senderUserId: 303,
      mine: true,
      type: 'TEXT',
      content: 'Hola, ¿podés llegar a las 10?',
      attachment: null,
      readAt: null,
      createdAt: '2026-10-30T21:00:00Z',
    },
    {
      id: 901,
      conversationId: ACTIVE_CONVERSATION_ID,
      senderUserId: 10,
      mine: false,
      type: 'TEXT',
      content: 'Perfecto, coordinamos la llegada.',
      attachment: null,
      readAt: '2026-10-30T21:06:00Z',
      createdAt: '2026-10-30T21:05:00Z',
    },
  ],
  [CLOSED_CONVERSATION_ID]: [
    {
      id: 800,
      conversationId: CLOSED_CONVERSATION_ID,
      senderUserId: 11,
      mine: false,
      type: 'TEXT',
      content: 'Trabajo finalizado. ¡Gracias!',
      attachment: null,
      readAt: '2026-10-25T18:31:00Z',
      createdAt: '2026-10-25T18:30:00Z',
    },
  ],
};

function isClosed(conversationId: number): boolean {
  return conversationId === CLOSED_CONVERSATION_ID;
}

function findConversation(conversationId: number): ConversationSummary {
  const conversation = conversations.find((item) => item.id === conversationId);
  if (!conversation) {
    throw new ChatApiError(CHAT_ERROR_MESSAGES.NOT_FOUND, 'NOT_FOUND', 404);
  }
  return conversation;
}

function assertWritable(conversationId: number): ConversationSummary {
  const conversation = findConversation(conversationId);
  if (isClosed(conversationId)) {
    throw new ChatApiError(
      CHAT_ERROR_MESSAGES.CHAT_READ_ONLY,
      'CHAT_READ_ONLY',
      409,
    );
  }
  return conversation;
}

function updateConversationPreview(
  conversation: ConversationSummary,
  message: ChatMessage,
): void {
  const index = conversations.findIndex((item) => item.id === conversation.id);
  if (index < 0) {
    return;
  }
  conversations[index] = {
    ...conversation,
    lastMessageType: message.type,
    lastMessagePreview:
      message.type === 'IMAGE' ? '[Imagen]' : message.content ?? null,
    lastMessageAt: message.createdAt,
  };
}

function appendMessage(
  conversation: ConversationSummary,
  message: ChatMessage,
): ChatMessage {
  const current = messagesByConversation[conversation.id] ?? [];
  messagesByConversation[conversation.id] = [...current, message];
  updateConversationPreview(conversation, message);
  return message;
}

function buildAttachment(file: File): ChatAttachment {
  const extension = getChatImageExtension(file);
  return {
    imageUrl: URL.createObjectURL(file),
    contentType: file.type === 'image/png' ? 'image/png' : 'image/jpeg',
    sizeBytes: file.size,
    originalFilename: file.name || `imagen.${extension}`,
  };
}

function nowIso(): string {
  return new Date().toISOString();
}

/** Reinicia el estado del mock (útil para tests). */
export function resetChatMockState(): void {
  nextMessageId = 1000;
  conversations = [
    {
      id: ACTIVE_CONVERSATION_ID,
      serviceRequestId: 2003,
      serviceRequestTitle: 'Reparación de parches',
      counterpartUserId: 10,
      counterpartName: 'Profesional de prueba',
      myRole: 'CLIENT',
      lastMessageType: 'TEXT',
      lastMessagePreview: 'Perfecto, coordinamos la llegada.',
      lastMessageAt: '2026-10-30T21:05:00Z',
      createdAt: '2026-10-30T21:00:00Z',
      counterpartOnline: true,
    },
    {
      id: CLOSED_CONVERSATION_ID,
      serviceRequestId: 2004,
      serviceRequestTitle: 'Instalación de grifería',
      counterpartUserId: 11,
      counterpartName: 'Profesional finalizado',
      myRole: 'CLIENT',
      lastMessageType: 'TEXT',
      lastMessagePreview: 'Trabajo finalizado. ¡Gracias!',
      lastMessageAt: '2026-10-25T18:30:00Z',
      createdAt: '2026-10-24T15:00:00Z',
      counterpartOnline: false,
    },
  ];
  messagesByConversation = {
    [ACTIVE_CONVERSATION_ID]: [
      {
        id: 900,
        conversationId: ACTIVE_CONVERSATION_ID,
        senderUserId: 303,
        mine: true,
        type: 'TEXT',
        content: 'Hola, ¿podés llegar a las 10?',
        attachment: null,
        readAt: null,
        createdAt: '2026-10-30T21:00:00Z',
      },
      {
        id: 901,
        conversationId: ACTIVE_CONVERSATION_ID,
        senderUserId: 10,
        mine: false,
        type: 'TEXT',
        content: 'Perfecto, coordinamos la llegada.',
        attachment: null,
        readAt: '2026-10-30T21:06:00Z',
        createdAt: '2026-10-30T21:05:00Z',
      },
    ],
    [CLOSED_CONVERSATION_ID]: [
      {
        id: 800,
        conversationId: CLOSED_CONVERSATION_ID,
        senderUserId: 11,
        mine: false,
        type: 'TEXT',
        content: 'Trabajo finalizado. ¡Gracias!',
        attachment: null,
        readAt: '2026-10-25T18:31:00Z',
        createdAt: '2026-10-25T18:30:00Z',
      },
    ],
  };
}

export const chatMockService = {
  async listConversations(): Promise<readonly ConversationSummary[]> {
    return [...conversations];
  },

  async listMessages(conversationId: number): Promise<readonly ChatMessage[]> {
    findConversation(conversationId);
    return [...(messagesByConversation[conversationId] ?? [])];
  },

  async sendMessage(
    conversationId: number,
    content: string,
  ): Promise<ChatMessage> {
    const conversation = assertWritable(conversationId);
    const trimmed = content.trim();
    if (trimmed.length === 0) {
      throw new ChatApiError(
        CHAT_ERROR_MESSAGES.VALIDATION_ERROR,
        'VALIDATION_ERROR',
        400,
      );
    }
    if (trimmed.length > MAX_MESSAGE_LENGTH) {
      throw new ChatApiError(
        'El mensaje no puede superar los 2000 caracteres.',
        'VALIDATION_ERROR',
        400,
      );
    }
    nextMessageId += 1;
    const message: ChatMessage = {
      id: nextMessageId,
      conversationId,
      senderUserId: 303,
      mine: true,
      type: 'TEXT',
      content: trimmed,
      attachment: null,
      readAt: null,
      createdAt: nowIso(),
    };
    return appendMessage(conversation, message);
  },

  async sendPresencePing(): Promise<void> {
    // Sin backend no hay presencia real: el mock no hace nada.
  },

  async sendImage(conversationId: number, file: File): Promise<ChatMessage> {
    const conversation = assertWritable(conversationId);
    const validation = validateChatImage(file);
    if (!validation.valid) {
      const code =
        validation.code === 'FILE_TOO_LARGE'
          ? 'IMAGE_TOO_LARGE'
          : validation.code === 'INVALID_FORMAT'
            ? 'UNSUPPORTED_IMAGE'
            : 'VALIDATION_ERROR';
      throw new ChatApiError(
        validation.message ?? CHAT_ERROR_MESSAGES[code],
        code,
        400,
      );
    }
    nextMessageId += 1;
    const message: ChatMessage = {
      id: nextMessageId,
      conversationId,
      senderUserId: 303,
      mine: true,
      type: 'IMAGE',
      content: null,
      attachment: buildAttachment(file),
      readAt: null,
      createdAt: nowIso(),
    };
    return appendMessage(conversation, message);
  },
};
