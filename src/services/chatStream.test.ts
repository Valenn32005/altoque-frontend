/**
 * Tests del canal SSE del chat (US 16): URL con token, parsing de eventos,
 * reconexión con backoff y cierre manual.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import apiClient, { SESSION_STORAGE_KEY } from './apiClient';
import {
  connectChatStream,
  disconnectChatStream,
  isChatStreamConnected,
  resetChatStreamForTests,
  setEventSourceFactory,
  setStreamTicketForTests,
  subscribeChatStream,
  type ChatStreamEvent,
} from './chatStream';
import type { ChatMessage } from '../types/chat';
import type { AppNotification } from '../types/notification';

class FakeEventSource {
  static instances: FakeEventSource[] = [];

  readonly url: string;
  onopen: ((event: Event) => void) | null = null;
  onerror: ((event: Event) => void) | null = null;
  closed = false;
  private readonly listeners = new Map<string, Set<(event: Event) => void>>();

  constructor(url: string) {
    this.url = url;
    FakeEventSource.instances.push(this);
  }

  addEventListener(type: string, listener: EventListenerOrEventListenerObject): void {
    const handlers = this.listeners.get(type) ?? new Set();
    const handler =
      typeof listener === 'function'
        ? listener
        : (event: Event) => listener.handleEvent(event);
    handlers.add(handler);
    this.listeners.set(type, handlers);
  }

  close(): void {
    this.closed = true;
  }

  open(): void {
    this.onopen?.(new Event('open'));
  }

  fail(): void {
    this.onerror?.(new Event('error'));
  }

  emit(type: string, payload: unknown): void {
    const event = new MessageEvent(type, { data: JSON.stringify(payload) });
    this.listeners.get(type)?.forEach((handler) => handler(event));
  }

  emitRaw(type: string, data: string): void {
    const event = new MessageEvent(type, { data });
    this.listeners.get(type)?.forEach((handler) => handler(event));
  }
}

const message: ChatMessage = {
  id: 900,
  conversationId: 15,
  senderUserId: 10,
  mine: false,
  type: 'TEXT',
  content: 'Llego en 10 minutos.',
  attachment: null,
  readAt: null,
  createdAt: '2026-10-30T21:20:00Z',
};

const notification: AppNotification = {
  id: 42,
  type: 'CHAT_MESSAGE',
  title: 'Nuevo mensaje de Profesional Contratado',
  message: 'Llego en 10 minutos.',
  quotationId: null,
  serviceRequestId: 2003,
  conversationId: 15,
  readAt: null,
  createdAt: '2026-10-30T21:20:00Z',
};

function createSource(url: string): EventSource {
  return new FakeEventSource(url) as unknown as EventSource;
}

describe('chatStream (US 16)', () => {
  let events: ChatStreamEvent[];

  beforeEach(() => {
    resetChatStreamForTests();
    FakeEventSource.instances = [];
    events = [];
    localStorage.clear();
    localStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify({ token: 'jwt-token-123' }),
    );
    setEventSourceFactory(createSource);
    setStreamTicketForTests('stream-ticket-test', 300);
  });

  afterEach(() => {
    resetChatStreamForTests();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('abre el stream con el token de la sesión y avisa la conexión', () => {
    const unsubscribe = subscribeChatStream((event) => events.push(event));

    connectChatStream();

    expect(FakeEventSource.instances).toHaveLength(1);
    const source = FakeEventSource.instances[0];
    expect(source.url).toBe(
      'http://localhost:8080/api/v1/chat/stream?token=stream-ticket-test',
    );

    source.open();

    expect(events).toContainEqual({ type: 'connected', reconnected: false });
    expect(isChatStreamConnected()).toBe(true);
    unsubscribe();
  });

  it('dos conexiones simultáneas comparten un solo pedido de ticket', async () => {
    setStreamTicketForTests(null);
    const post = vi.spyOn(apiClient, 'post').mockResolvedValue({
      data: { ticket: 'ticket-unico', expiresInSeconds: 300 },
    } as never);

    connectChatStream();
    connectChatStream();

    await vi.waitFor(() => expect(FakeEventSource.instances).toHaveLength(1));
    expect(post).toHaveBeenCalledTimes(1);
    expect(FakeEventSource.instances[0].url).toContain('token=ticket-unico');
  });

  it('pide un ticket nuevo cuando no hay uno vigente en cache', async () => {
    setStreamTicketForTests(null);
    const post = vi.spyOn(apiClient, 'post').mockResolvedValue({
      data: { ticket: 'ticket-fresco', expiresInSeconds: 300 },
    } as never);

    connectChatStream();

    await vi.waitFor(() => expect(FakeEventSource.instances).toHaveLength(1));
    expect(post).toHaveBeenCalledWith('/api/v1/chat/stream-ticket');
    expect(FakeEventSource.instances[0].url).toContain('token=ticket-fresco');
  });

  it('reintenta pedir el ticket si falla y no abandona el stream', async () => {
    setStreamTicketForTests(null);
    const post = vi
      .spyOn(apiClient, 'post')
      .mockRejectedValueOnce(new Error('sin red'))
      .mockResolvedValue({
        data: { ticket: 'ticket-retry', expiresInSeconds: 300 },
      } as never);

    connectChatStream();

    await vi.waitFor(() => expect(post).toHaveBeenCalledTimes(1));
    await vi.waitFor(() => expect(post).toHaveBeenCalledTimes(2), { timeout: 3000 });
    await vi.waitFor(() => expect(FakeEventSource.instances).toHaveLength(1));
    expect(FakeEventSource.instances[0].url).toContain('token=ticket-retry');
  });

  it('no abre el stream sin sesión', () => {
    localStorage.clear();
    connectChatStream();
    expect(FakeEventSource.instances).toHaveLength(0);
  });

  it('tolera entornos sin EventSource', () => {
    setEventSourceFactory(() => null);
    expect(() => connectChatStream()).not.toThrow();
    expect(FakeEventSource.instances).toHaveLength(0);
  });

  it('emite los eventos tipados del backend', () => {
    subscribeChatStream((event) => events.push(event));
    connectChatStream();
    const source = FakeEventSource.instances[0];
    source.open();

    source.emit('chat-message', message);
    source.emit('notification', notification);
    source.emit('presence', { userId: 10, online: false });
    source.emit('notifications-read', { conversationId: 15 });
    source.emit('pending-review', {
      serviceRequestId: 21,
      serviceTitle: 'Cerradura',
      role: 'CLIENT',
      targetName: 'Juan Pérez',
    });
    source.emit('rating-submitted', {
      serviceRequestId: 21,
      role: 'CLIENT',
    });

    expect(events).toContainEqual({ type: 'chat-message', payload: message });
    expect(events).toContainEqual({ type: 'notification', payload: notification });
    expect(events).toContainEqual({
      type: 'presence',
      payload: { userId: 10, online: false },
    });
    expect(events).toContainEqual({
      type: 'notifications-read',
      payload: { conversationId: 15 },
    });
    expect(events).toContainEqual({
      type: 'pending-review',
      payload: {
        serviceRequestId: 21,
        serviceTitle: 'Cerradura',
        role: 'CLIENT',
        targetName: 'Juan Pérez',
      },
    });
    expect(events).toContainEqual({
      type: 'rating-submitted',
      payload: { serviceRequestId: 21, role: 'CLIENT' },
    });
  });

  it('ignora eventos con payload inválido o JSON roto', () => {
    subscribeChatStream((event) => events.push(event));
    connectChatStream();
    const source = FakeEventSource.instances[0];

    source.emit('chat-message', { id: 'no-es-numero' });
    source.emitRaw('chat-message', '{roto');
    source.emit('presence', { userId: '10' });
    source.emit('desconocido', message);

    expect(events.filter((event) => event.type !== 'connected')).toHaveLength(0);
  });

  it('reconecta con backoff y avisa que es una reconexión', () => {
    vi.useFakeTimers();
    subscribeChatStream((event) => events.push(event));
    connectChatStream();
    const first = FakeEventSource.instances[0];
    first.open();
    first.fail();

    expect(first.closed).toBe(true);
    expect(events).toContainEqual({ type: 'disconnected' });

    vi.advanceTimersByTime(1_000);
    expect(FakeEventSource.instances).toHaveLength(2);
    FakeEventSource.instances[1].open();

    expect(events).toContainEqual({ type: 'connected', reconnected: true });
  });

  it('deja de reconectar al cerrar manualmente', () => {
    vi.useFakeTimers();
    connectChatStream();
    FakeEventSource.instances[0].fail();

    disconnectChatStream();
    vi.advanceTimersByTime(60_000);

    expect(FakeEventSource.instances).toHaveLength(1);
    expect(isChatStreamConnected()).toBe(false);
  });
});
