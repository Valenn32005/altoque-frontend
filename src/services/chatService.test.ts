import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import apiClient from './apiClient';
import {
  CHAT_BASE_PATH,
  chatRealService,
  chatService,
} from './chatService';
import type { ApiErrorResponse } from '../types/clientProfile';
import {
  CHAT_ERROR_MESSAGES,
  ChatApiError,
  type ChatMessage,
  type ConversationSummary,
} from '../types/chat';

vi.mock('./apiClient', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

const mockedGet = vi.mocked(apiClient.get);
const mockedPost = vi.mocked(apiClient.post);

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

const textMessage: ChatMessage = {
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

const imageMessage: ChatMessage = {
  id: 901,
  conversationId: 15,
  senderUserId: 303,
  mine: true,
  type: 'IMAGE',
  content: null,
  attachment: {
    imageUrl: 'http://localhost:8080/media/foto.jpg',
    contentType: 'image/jpeg',
    sizeBytes: 1024,
    originalFilename: 'falla.jpg',
  },
  readAt: null,
  createdAt: '2026-10-30T21:06:00Z',
};

interface MockAxiosError extends Error {
  isAxiosError: boolean;
  response?: { status: number; data: unknown };
  request?: unknown;
}

function createAxiosError(status?: number, data?: unknown): MockAxiosError {
  const error = new Error('Axios error') as MockAxiosError;
  error.isAxiosError = true;
  if (status !== undefined) {
    error.response = { status, data };
  } else {
    error.request = {};
  }
  return error;
}

function buildApiError(status: number, message: string): ApiErrorResponse {
  return {
    timestamp: '2026-11-01T18:00:00Z',
    status,
    error: 'Error',
    message,
    path: `${CHAT_BASE_PATH}/15/messages`,
  };
}

function createFile(name: string, type: string, size: number): File {
  const file = new File(['x'], name, { type });
  Object.defineProperty(file, 'size', { value: size });
  return file;
}

async function getRejectedError(promise: Promise<unknown>): Promise<ChatApiError> {
  try {
    await promise;
  } catch (error: unknown) {
    expect(error).toBeInstanceOf(ChatApiError);
    return error as ChatApiError;
  }
  throw new Error('La operación debía rechazar.');
}

describe('chatRealService (US 16)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('listConversations', () => {
    it('consulta el endpoint del contrato y devuelve las conversaciones', async () => {
      mockedGet.mockResolvedValueOnce({ data: [conversation], status: 200 });

      await expect(chatRealService.listConversations()).resolves.toEqual([
        conversation,
      ]);
      expect(mockedGet).toHaveBeenCalledWith(CHAT_BASE_PATH);
    });

    it('mapea 401 a UNAUTHORIZED', async () => {
      mockedGet.mockRejectedValueOnce(
        createAxiosError(401, buildApiError(401, 'Sesión vencida')),
      );

      const error = await getRejectedError(chatRealService.listConversations());

      expect(error.code).toBe('UNAUTHORIZED');
      expect(error.statusCode).toBe(401);
    });

    it('rechaza una respuesta con forma inválida', async () => {
      mockedGet.mockResolvedValueOnce({ data: [{ id: 'x' }], status: 200 });

      const error = await getRejectedError(chatRealService.listConversations());

      expect(error.code).toBe('UNKNOWN');
    });
  });

  describe('listMessages', () => {
    it('consulta el historial de la conversación', async () => {
      mockedGet.mockResolvedValueOnce({ data: [textMessage], status: 200 });

      await expect(chatRealService.listMessages(15)).resolves.toEqual([
        textMessage,
      ]);
      expect(mockedGet).toHaveBeenCalledWith(`${CHAT_BASE_PATH}/15/messages`);
    });

    it('mapea 404 a NOT_FOUND', async () => {
      mockedGet.mockRejectedValueOnce(
        createAxiosError(404, buildApiError(404, 'No participás de ella')),
      );

      const error = await getRejectedError(chatRealService.listMessages(15));

      expect(error.code).toBe('NOT_FOUND');
      expect(error.message).toBe('No participás de ella');
    });

    it('valida el identificador antes de llamar al API', async () => {
      const error = await getRejectedError(chatRealService.listMessages(0));

      expect(error.code).toBe('VALIDATION_ERROR');
      expect(mockedGet).not.toHaveBeenCalled();
    });
  });

  describe('sendMessage', () => {
    it('envía el texto recortado al endpoint correcto', async () => {
      mockedPost.mockResolvedValueOnce({ data: textMessage, status: 200 });

      await expect(
        chatRealService.sendMessage(15, '  Mañana a la mañana.  '),
      ).resolves.toEqual(textMessage);

      expect(mockedPost).toHaveBeenCalledWith(`${CHAT_BASE_PATH}/15/messages`, {
        content: 'Mañana a la mañana.',
      });
    });

    it('rechaza un mensaje vacío sin llamar al API', async () => {
      const error = await getRejectedError(chatRealService.sendMessage(15, '   '));

      expect(error.code).toBe('VALIDATION_ERROR');
      expect(error.message).toBe('El mensaje no puede estar vacío.');
      expect(mockedPost).not.toHaveBeenCalled();
    });

    it('rechaza un mensaje de más de 2000 caracteres sin llamar al API', async () => {
      const error = await getRejectedError(
        chatRealService.sendMessage(15, 'a'.repeat(2001)),
      );

      expect(error.code).toBe('VALIDATION_ERROR');
      expect(mockedPost).not.toHaveBeenCalled();
    });

    it('mapea 409 a CHAT_READ_ONLY', async () => {
      mockedPost.mockRejectedValueOnce(
        createAxiosError(
          409,
          buildApiError(409, 'La contratación finalizó o fue cancelada: el chat es de solo lectura.'),
        ),
      );

      const error = await getRejectedError(chatRealService.sendMessage(15, 'Hola'));

      expect(error.code).toBe('CHAT_READ_ONLY');
      expect(error.statusCode).toBe(409);
      expect(error.message).toBe(
        'La contratación finalizó o fue cancelada: el chat es de solo lectura.',
      );
    });

    it('prioriza el mensaje del backend sobre el default', async () => {
      mockedPost.mockRejectedValueOnce(
        createAxiosError(400, buildApiError(400, 'Texto inválido del backend')),
      );

      const error = await getRejectedError(chatRealService.sendMessage(15, 'Hola'));

      expect(error.code).toBe('VALIDATION_ERROR');
      expect(error.message).toBe('Texto inválido del backend');
    });
  });

  describe('sendImage', () => {
    it('sube la imagen como multipart al endpoint de imágenes', async () => {
      mockedPost.mockResolvedValueOnce({ data: imageMessage, status: 200 });
      const file = createFile('falla.jpg', 'image/jpeg', 1024);

      await expect(chatRealService.sendImage(15, file)).resolves.toEqual(
        imageMessage,
      );

      expect(mockedPost).toHaveBeenCalledWith(
        `${CHAT_BASE_PATH}/15/messages/images`,
        expect.any(FormData),
        {
          headers: { 'Content-Type': 'multipart/form-data' },
          timeout: 60000,
        },
      );
      const sentBody = mockedPost.mock.calls[0][1] as FormData;
      expect(sentBody.get('file')).toBe(file);
    });

    it('rechaza localmente una imagen de más de 5 MB sin llamar al API', async () => {
      const error = await getRejectedError(
        chatRealService.sendImage(
          15,
          createFile('grande.jpg', 'image/jpeg', 5 * 1024 * 1024 + 1),
        ),
      );

      expect(error.code).toBe('IMAGE_TOO_LARGE');
      expect(mockedPost).not.toHaveBeenCalled();
    });

    it('rechaza localmente un formato no permitido sin llamar al API', async () => {
      const error = await getRejectedError(
        chatRealService.sendImage(15, createFile('falla.gif', 'image/gif', 1024)),
      );

      expect(error.code).toBe('VALIDATION_ERROR');
      expect(mockedPost).not.toHaveBeenCalled();
    });

    it('mapea 413 a IMAGE_TOO_LARGE', async () => {
      mockedPost.mockRejectedValueOnce(
        createAxiosError(413, buildApiError(413, 'La imagen supera el tamaño máximo permitido de 5 MB.')),
      );

      const error = await getRejectedError(
        chatRealService.sendImage(15, createFile('falla.jpg', 'image/jpeg', 1024)),
      );

      expect(error.code).toBe('IMAGE_TOO_LARGE');
      expect(error.statusCode).toBe(413);
    });

    it('mapea 415 a UNSUPPORTED_IMAGE', async () => {
      mockedPost.mockRejectedValueOnce(
        createAxiosError(415, buildApiError(415, 'El archivo no es una imagen JPG o PNG válida.')),
      );

      const error = await getRejectedError(
        chatRealService.sendImage(15, createFile('falla.jpg', 'image/jpeg', 1024)),
      );

      expect(error.code).toBe('UNSUPPORTED_IMAGE');
      expect(error.statusCode).toBe(415);
    });

    it('mapea 409 a CHAT_READ_ONLY', async () => {
      mockedPost.mockRejectedValueOnce(
        createAxiosError(409, buildApiError(409, 'Solo lectura')),
      );

      const error = await getRejectedError(
        chatRealService.sendImage(15, createFile('falla.png', 'image/png', 1024)),
      );

      expect(error.code).toBe('CHAT_READ_ONLY');
    });

    it('mapea la caída de red a NETWORK_ERROR', async () => {
      mockedPost.mockRejectedValueOnce(createAxiosError());

      const error = await getRejectedError(
        chatRealService.sendImage(15, createFile('falla.png', 'image/png', 1024)),
      );

      expect(error.code).toBe('NETWORK_ERROR');
      expect(error.isNetworkError).toBe(true);
      expect(error.message).toBe(CHAT_ERROR_MESSAGES.NETWORK_ERROR);
    });
  });
});

describe('sendPresencePing', () => {
  it('registra actividad en el endpoint de presencia', async () => {
    mockedPost.mockResolvedValue({ status: 204, data: undefined });

    await chatRealService.sendPresencePing();

    expect(mockedPost).toHaveBeenCalledWith('/api/v1/chat/presence');
  });

  it('propaga la caída de red como NETWORK_ERROR', async () => {
    mockedPost.mockRejectedValue(createAxiosError());

    await expect(chatRealService.sendPresencePing()).rejects.toMatchObject({
      code: 'NETWORK_ERROR',
    });
  });
});

describe('selección de chatService', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it('usa el mock cuando VITE_ENABLE_MOCK_API es true', async () => {
    vi.stubEnv('VITE_ENABLE_MOCK_API', 'true');
    vi.resetModules();

    const [{ chatService: selected }, { chatMockService }] = await Promise.all([
      import('./chatService'),
      import('./chatService.mock'),
    ]);

    expect(selected).toBe(chatMockService);
  });

  it('usa el servicio real cuando VITE_ENABLE_MOCK_API no es true', async () => {
    vi.stubEnv('VITE_ENABLE_MOCK_API', 'false');
    vi.resetModules();

    const { chatService: selected, chatRealService: real } = await import(
      './chatService'
    );

    expect(selected).toBe(real);
    expect(chatService).toBeDefined();
  });
});
