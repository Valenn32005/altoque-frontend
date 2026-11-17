import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useAssistantChat } from './useAssistantChat';
import { assistantChatService } from '../services/assistantChatService';
import {
  AssistantChatApiError,
  type AssistantChatResponse,
} from '../types/assistantChat';

vi.mock('../services/assistantChatService', () => ({
  assistantChatService: {
    sendMessage: vi.fn(),
  },
}));

describe('useAssistantChat', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('starts with empty messages, isProcessing false and error null', () => {
    const { result } = renderHook(() => useAssistantChat(1));
    expect(result.current.messages).toEqual([]);
    expect(result.current.isProcessing).toBe(false);
    expect(result.current.error).toBeNull();
  });

  it('ignores empty message or whitespace', async () => {
    const { result } = renderHook(() => useAssistantChat(1));

    await act(async () => {
      await result.current.sendMessage('   ');
    });

    expect(assistantChatService.sendMessage).not.toHaveBeenCalled();
    expect(result.current.messages).toHaveLength(0);
  });

  it('sends message successfully and stores messages in memory', async () => {
    vi.mocked(assistantChatService.sendMessage).mockResolvedValueOnce({
      reply: 'Te recomiendo la opción A',
      quotationCards: [
        {
          quotationId: 10,
          professionalName: 'Ana',
          amount: 5000,
          estimatedDays: 1,
          rating: 5,
          hasDocumentation: true,
        },
      ],
    });

    const { result } = renderHook(() => useAssistantChat(1));

    await act(async () => {
      await result.current.sendMessage('¿Cuál es la más rápida?');
    });

    expect(assistantChatService.sendMessage).toHaveBeenCalledWith(1, {
      message: '¿Cuál es la más rápida?',
      conversationHistory: [],
    });

    expect(result.current.messages).toHaveLength(2);
    expect(result.current.messages[0].role).toBe('user');
    expect(result.current.messages[0].status).toBe('delivered');
    expect(result.current.messages[1].role).toBe('assistant');
    expect(result.current.messages[1].content).toBe('Te recomiendo la opción A');
    expect(result.current.messages[1].quotationCards).toHaveLength(1);
    expect(result.current.isProcessing).toBe(false);
  });

  it('handles service errors (e.g. 503) and marks message as error with retry option', async () => {
    vi.mocked(assistantChatService.sendMessage).mockRejectedValueOnce(
      new AssistantChatApiError('Servicio no disponible', 503, 'SERVICE_UNAVAILABLE')
    );

    const { result } = renderHook(() => useAssistantChat(1));

    await act(async () => {
      await result.current.sendMessage('¿Quién cobra menos?');
    });

    expect(result.current.messages).toHaveLength(1);
    expect(result.current.messages[0].status).toBe('error');
    expect(result.current.messages[0].errorMessage).toBe('Servicio no disponible');
    expect(result.current.error).toBe('Servicio no disponible');
    expect(result.current.isProcessing).toBe(false);

    // Now test retry
    vi.mocked(assistantChatService.sendMessage).mockResolvedValueOnce({
      reply: 'El más económico es Carlos',
      quotationCards: [],
    });

    await act(async () => {
      await result.current.retryLastMessage();
    });

    expect(assistantChatService.sendMessage).toHaveBeenCalledWith(1, {
      message: '¿Quién cobra menos?',
      conversationHistory: [],
    });
    expect(result.current.messages).toHaveLength(2);
    expect(result.current.messages[0].status).toBe('delivered');
    expect(result.current.messages[1].role).toBe('assistant');
    expect(result.current.messages[1].content).toBe('El más económico es Carlos');
    expect(result.current.error).toBeNull();
  });

  it('resets in-memory chat state on resetChat()', async () => {
    vi.mocked(assistantChatService.sendMessage).mockResolvedValueOnce({
      reply: 'Respuesta',
      quotationCards: [],
    });

    const { result } = renderHook(() => useAssistantChat(1));

    await act(async () => {
      await result.current.sendMessage('Hola');
    });

    expect(result.current.messages).toHaveLength(2);

    act(() => {
      result.current.resetChat();
    });

    expect(result.current.messages).toEqual([]);
    expect(result.current.error).toBeNull();
    expect(result.current.isProcessing).toBe(false);
  });

  it('discards an in-flight response if the chat is reset before it arrives', async () => {
    let resolveResponse!: (value: AssistantChatResponse) => void;
    const pendingResponse = new Promise<AssistantChatResponse>((resolve) => {
      resolveResponse = resolve;
    });
    vi.mocked(assistantChatService.sendMessage).mockReturnValueOnce(pendingResponse);

    const { result } = renderHook(() => useAssistantChat(1));

    let sendPromise!: Promise<void>;
    act(() => {
      sendPromise = result.current.sendMessage('Hola');
    });

    act(() => {
      result.current.resetChat();
    });

    await act(async () => {
      resolveResponse({ reply: 'Respuesta tardía', quotationCards: [] });
      await sendPromise;
    });

    expect(result.current.messages).toEqual([]);
    expect(result.current.error).toBeNull();
    expect(result.current.isProcessing).toBe(false);
  });
});
