/**
 * Chat interno mínimo (US 9): bandeja de conversaciones y thread con polling.
 * Accesible para CLIENT y PROFESSIONAL; la autorización la resuelve el
 * backend (404 a terceros).
 */
import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Send } from 'lucide-react';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { CHAT_PATH, chatConversationPath } from '../constants/routes';
import { useChatConversations, useChatMessages } from '../hooks/useChat';

const dateFormatter = new Intl.DateTimeFormat('es-AR', {
  dateStyle: 'medium',
  timeStyle: 'short',
});

export function ChatPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const rawConversationId = searchParams.get('conversation');
  const conversationId =
    rawConversationId !== null && /^\d+$/.test(rawConversationId)
      ? Number(rawConversationId)
      : null;

  return (
    <DashboardLayout searchPlaceholder={null}>
      <div className="mx-auto max-w-3xl">
        {conversationId === null ? (
          <ConversationList />
        ) : (
          <ConversationThread
            conversationId={conversationId}
            onBack={() => setSearchParams({})}
          />
        )}
      </div>
    </DashboardLayout>
  );
}

function ConversationList() {
  const { status, conversations, error, reload } = useChatConversations();

  return (
    <div>
      <header className="mt-3">
        <h1 className="font-heading text-2xl font-bold text-brand-ink">Chats</h1>
        <p className="mt-1 text-sm text-brand-muted">
          Conversaciones con los profesionales contratados (o los clientes que te contrataron).
        </p>
      </header>

      {status === 'loading' && (
        <div className="mt-8 rounded-card border border-brand-line bg-white p-8 text-center text-sm text-brand-muted shadow-sm">
          Cargando conversaciones...
        </div>
      )}

      {status === 'error' && error !== null && (
        <div
          role="alert"
          className="mt-6 rounded-mark border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800"
        >
          {error.message}
          <button
            type="button"
            onClick={reload}
            className="ml-3 font-semibold text-blue-700 hover:underline"
          >
            Reintentar
          </button>
        </div>
      )}

      {status === 'success' && conversations.length === 0 && (
        <div className="mt-8 rounded-card border border-brand-line bg-white p-8 text-center shadow-sm">
          <h2 className="text-base font-semibold text-slate-800">
            Todavía no tenés conversaciones
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Al aceptar una cotización se abre el chat con el profesional.
          </p>
        </div>
      )}

      {status === 'success' && conversations.length > 0 && (
        <ul aria-label="Conversaciones de chat" className="mt-6 space-y-3">
          {conversations.map((conversation) => (
            <li key={conversation.id}>
              <Link
                to={chatConversationPath(conversation.id)}
                data-testid="chat-conversation-item"
                className="block rounded-card border border-brand-line bg-white p-4 shadow-sm transition-colors hover:border-brand-green"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-800">
                      {conversation.counterpartName}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      {conversation.serviceRequestTitle}
                    </p>
                  </div>
                  {conversation.lastMessageAt !== null && (
                    <time className="shrink-0 text-xs text-slate-400">
                      {dateFormatter.format(new Date(conversation.lastMessageAt))}
                    </time>
                  )}
                </div>
                {conversation.lastMessagePreview !== null && (
                  <p className="mt-2 truncate text-sm text-slate-600">
                    {conversation.lastMessagePreview}
                  </p>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

interface ConversationThreadProps {
  readonly conversationId: number;
  readonly onBack: () => void;
}

function ConversationThread({ conversationId, onBack }: ConversationThreadProps) {
  const { status, messages, error, sendError, isSending, send, reload } =
    useChatMessages(conversationId);
  const [draft, setDraft] = useState('');
  const listEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    listEndRef.current?.scrollIntoView?.({ block: 'end' });
  }, [messages.length]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const content = draft.trim();
    if (content.length === 0) {
      return;
    }
    const ok = await send(content);
    if (ok) {
      setDraft('');
    }
  };

  return (
    <div className="flex h-[70vh] flex-col">
      <div className="flex items-center gap-2 py-2">
        <Link
          to={CHAT_PATH}
          onClick={onBack}
          className="inline-flex items-center gap-1 text-sm font-semibold text-brand-blue hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Volver a los chats
        </Link>
      </div>

      {status === 'error' && error !== null && (
        <div
          role="alert"
          className="mt-6 rounded-mark border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800"
        >
          {error.message}
          <button
            type="button"
            onClick={reload}
            className="ml-3 font-semibold text-blue-700 hover:underline"
          >
            Reintentar
          </button>
        </div>
      )}

      <div
        aria-label="Mensajes del chat"
        className="flex-1 space-y-2 overflow-y-auto rounded-card border border-brand-line bg-white p-4 shadow-sm"
      >
        {status === 'loading' && (
          <p className="text-center text-sm text-brand-muted">Cargando mensajes...</p>
        )}
        {status === 'success' && messages.length === 0 && (
          <p className="text-center text-sm text-slate-500">
            Escribí el primer mensaje para coordinar el trabajo.
          </p>
        )}
        {messages.map((message) => (
          <div
            key={message.id}
            data-testid="chat-message"
            className={`flex ${message.mine ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[75%] rounded-2xl px-3 py-2 text-sm ${
                message.mine
                  ? 'bg-brand-green text-white'
                  : 'bg-slate-100 text-slate-800'
              }`}
            >
              <p className="whitespace-pre-line">{message.content}</p>
              <time
                className={`mt-1 block text-[10px] ${message.mine ? 'text-white/70' : 'text-slate-400'}`}
              >
                {dateFormatter.format(new Date(message.createdAt))}
              </time>
            </div>
          </div>
        ))}
        <div ref={listEndRef} />
      </div>

      {sendError !== null && (
        <div
          role="alert"
          className="mt-2 rounded-mark border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-800"
        >
          {sendError.message}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-3 flex items-center gap-2">
        <input
          type="text"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Escribí un mensaje..."
          aria-label="Nuevo mensaje"
          maxLength={2000}
          className="flex-1 rounded-md border border-brand-line px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-green"
        />
        <button
          type="submit"
          data-testid="send-chat-message"
          disabled={isSending || draft.trim().length === 0}
          className="inline-flex items-center gap-2 rounded-md bg-brand-green px-4 py-2 text-sm font-semibold text-white hover:bg-brand-green-dark disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Send className="h-4 w-4" aria-hidden="true" />
          {isSending ? 'Enviando...' : 'Enviar'}
        </button>
      </form>
    </div>
  );
}
