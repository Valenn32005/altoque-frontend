/**
 * Chat interno Cliente–Profesional (US 9, extendido en US 16):
 * bandeja de conversaciones y thread con polling, texto, imágenes y modo
 * solo lectura cuando la contratación finalizó.
 */
import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { MessageCircle } from 'lucide-react';
import { ChatComposer } from '../components/chat/ChatComposer';
import { ChatConversationList } from '../components/chat/ChatConversationList';
import { ChatImageLightbox } from '../components/chat/ChatImageLightbox';
import { ChatMessageBubble } from '../components/chat/ChatMessageBubble';
import { ChatThreadHeader } from '../components/chat/ChatThreadHeader';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { useAuth } from '../hooks/useAuth';
import {
  buildChatExportText,
  chatExportFilename,
  downloadTextFile,
} from '../utils/chatExport';
import { useChatConversations, useChatMessages } from '../hooks/useChat';
import {
  emitChatOpened,
  setActiveConversationId,
} from '../services/realtimeEvents';
import type { ChatAttachment, ConversationSummary } from '../types/chat';
import { chatTheme } from '../utils/chatTheme';

export function ChatPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const rawConversationId = searchParams.get('conversation');
  const conversationId =
    rawConversationId !== null && /^\d+$/.test(rawConversationId)
      ? Number(rawConversationId)
      : null;

  const { user } = useAuth();
  const { status, conversations, error, reload } = useChatConversations();
  const selectedConversation =
    conversationId !== null
      ? conversations.find((conversation) => conversation.id === conversationId) ??
        null
      : null;

  return (
    <DashboardLayout
      fullBleed
      mobileImmersive={conversationId !== null}
      fullBleedHeader={
        <header className={`mb-4 flex-shrink-0 ${conversationId !== null ? 'max-md:hidden' : ''}`}>
          <h1 className="font-heading text-2xl font-bold text-brand-ink">
            Mensajes
          </h1>
          <p className="mt-1 text-sm text-brand-muted">
            Solo ves chats de cotizaciones aceptadas.
          </p>
        </header>
      }
    >
      <div className="flex h-full min-h-0">
        <aside
          className={`min-h-0 w-full flex-col border-r border-brand-line lg:flex lg:w-[420px] lg:min-w-[360px] ${
            conversationId !== null ? 'hidden lg:flex' : 'flex'
          }`}
        >
          <ChatConversationList
            status={status}
            conversations={conversations}
            error={error}
            selectedId={conversationId}
            onRetry={reload}
            role={user?.role}
          />
        </aside>

        <section
          className={`min-h-0 min-w-0 flex-1 flex-col ${
            conversationId === null ? 'hidden lg:flex' : 'flex'
          }`}
        >
          {conversationId === null ? (
            <EmptyThread role={user?.role} />
          ) : (
            <ConversationThread
              key={conversationId}
              conversationId={conversationId}
              conversation={selectedConversation}
              onBack={() => setSearchParams({})}
            />
          )}
        </section>
      </div>
    </DashboardLayout>
  );
}

function EmptyThread({ role }: { readonly role?: string }) {
  const theme = chatTheme(role);
  return (
    <div className="flex h-full flex-col items-center justify-center px-6 text-center">
      <span className={`flex h-16 w-16 items-center justify-center rounded-full bg-white ${theme.emptyIcon} shadow-sm`}>
        <MessageCircle className="h-7 w-7" aria-hidden="true" />
      </span>
      <h2 className="mt-4 font-heading text-lg font-bold text-brand-ink">
        Elegí una conversación
      </h2>
      <p className="mt-1 max-w-sm text-sm text-brand-muted">
        Seleccioná un chat de la lista para coordinar los detalles del trabajo.
      </p>
    </div>
  );
}

interface ConversationThreadProps {
  readonly conversationId: number;
  readonly conversation: ConversationSummary | null;
  readonly onBack: () => void;
}

function ConversationThread({
  conversationId,
  conversation,
  onBack,
}: ConversationThreadProps) {
  const {
    status,
    messages,
    error,
    sendError,
    isSending,
    isUploading,
    readOnly,
    send,
    sendImage,
    reload,
  } = useChatMessages(conversationId);
  const { user } = useAuth();
  const [lightbox, setLightbox] = useState<ChatAttachment | null>(null);
  const listEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setActiveConversationId(conversationId);
    emitChatOpened(conversationId);
    return () => {
      setActiveConversationId(null);
    };
  }, [conversationId]);

  useEffect(() => {
    listEndRef.current?.scrollIntoView?.({ block: 'end' });
  }, [messages.length]);

  const handleExport = (): void => {
    downloadTextFile(
      chatExportFilename(conversationId),
      buildChatExportText(conversation, messages, user?.fullName ?? 'Yo'),
    );
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <ChatThreadHeader
        conversation={conversation}
        onBack={onBack}
        onExport={messages.length > 0 ? handleExport : undefined}
        role={user?.role}
      />

      {status === 'error' && error !== null && (
        <div
          role="alert"
          className="m-3 rounded-card border border-brand-danger-line bg-brand-danger-tint p-3 text-sm font-medium text-brand-danger-ink"
        >
          {error.message}
          <button
            type="button"
            onClick={reload}
            className={`ml-3 font-semibold text-brand-danger-ink underline focus:outline-none focus-visible:ring-2 ${chatTheme(user?.role).focusRing}`}
          >
            Reintentar
          </button>
        </div>
      )}

      <div
        aria-label="Mensajes del chat"
        aria-live="polite"
        className="min-h-0 flex-1 space-y-3 overflow-y-auto bg-brand-ice p-4"
      >
        {status === 'loading' && (
          <p className="text-center text-sm text-brand-muted">
            Cargando mensajes...
          </p>
        )}
        {status === 'success' && messages.length === 0 && (
          <p className="text-center text-sm text-brand-muted">
            Escribí el primer mensaje para coordinar el trabajo.
          </p>
        )}
        {messages.map((message) => (
          <ChatMessageBubble
            key={message.id}
            message={message}
            onOpenImage={setLightbox}
            role={user?.role}
          />
        ))}
        <div ref={listEndRef} />
      </div>

      {sendError !== null && (
        <div
          role="alert"
          className="border-t border-brand-danger-line bg-brand-danger-tint px-4 py-2 text-sm font-medium text-brand-danger-ink"
        >
          {sendError.message}
        </div>
      )}

      <ChatComposer
        isSending={isSending}
        isUploading={isUploading}
        readOnly={readOnly}
        onSendText={send}
        onSendImage={sendImage}
        role={user?.role}
      />

      {lightbox !== null && (
        <ChatImageLightbox
          attachment={lightbox}
          onClose={() => setLightbox(null)}
          role={user?.role}
        />
      )}
    </div>
  );
}
