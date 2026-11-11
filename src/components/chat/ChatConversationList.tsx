/**
 * Bandeja de conversaciones del chat (US 16) con estados de carga, vacío,
 * error y lista navegable.
 */
import { Image as ImageIcon, MessageCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { chatConversationPath } from '../../constants/routes';
import { useAuth } from '../../hooks/useAuth';
import type { ChatUiError, ConversationSummary } from '../../types/chat';
import { ChatAvatar } from './ChatAvatar';

const dateFormatter = new Intl.DateTimeFormat('es-AR', {
  dateStyle: 'short',
  timeStyle: 'short',
});

export interface ChatConversationListProps {
  readonly status: 'idle' | 'loading' | 'success' | 'error';
  readonly conversations: readonly ConversationSummary[];
  readonly error: ChatUiError | null;
  readonly selectedId: number | null;
  readonly onRetry: () => void;
}

export function ChatConversationList({
  status,
  conversations,
  error,
  selectedId,
  onRetry,
}: ChatConversationListProps) {
  const { user } = useAuth();
  const emptyStateMessage =
    user?.role === 'PROFESSIONAL'
      ? 'Cuando te acepten una cotización se abre el chat con el cliente.'
      : 'Cuando aceptes una cotización se abre el chat con el profesional.';

  return (
    <div className="flex h-full min-h-0 flex-col bg-white">
      <header className="flex-shrink-0 px-5 pb-3 pt-5">
        <h1 className="font-heading text-xl font-bold text-brand-ink">Mensajes</h1>
        <p className="mt-1 text-xs text-brand-muted">
          Solo ves chats de cotizaciones aceptadas.
        </p>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {status === 'loading' && (
          <p className="px-5 py-8 text-center text-sm text-brand-muted">
            Cargando conversaciones...
          </p>
        )}

        {status === 'error' && error !== null && (
          <div
            role="alert"
            className="mx-4 rounded-mark border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-800"
          >
            {error.message}
            <button
              type="button"
              onClick={onRetry}
              className="ml-2 font-semibold text-red-700 underline"
            >
              Reintentar
            </button>
          </div>
        )}

        {status === 'success' && conversations.length === 0 && (
          <div className="px-5 py-10 text-center">
            <MessageCircle
              className="mx-auto h-8 w-8 text-brand-line"
              aria-hidden="true"
            />
            <h2 className="mt-2 text-sm font-semibold text-brand-ink">
              Todavía no tenés conversaciones
            </h2>
            <p className="mt-1 text-xs text-brand-muted">
              {emptyStateMessage}
            </p>
          </div>
        )}

        {status === 'success' && conversations.length > 0 && (
          <ul aria-label="Conversaciones de chat">
            {conversations.map((conversation) => {
              const isSelected = conversation.id === selectedId;
              return (
                <li key={conversation.id}>
                  <Link
                    to={chatConversationPath(conversation.id)}
                    data-testid="chat-conversation-item"
                    aria-current={isSelected ? 'page' : undefined}
                    className={`flex items-start gap-3 px-4 py-3 transition-colors ${
                      isSelected
                        ? 'bg-brand-green-tint'
                        : 'hover:bg-brand-ice'
                    }`}
                  >
                    <ChatAvatar
                      name={conversation.counterpartName}
                      imageUrl={conversation.counterpartImageUrl ?? null}
                      size="sm"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <p
                          className={`truncate text-sm text-brand-ink ${
                            isSelected ? 'font-bold' : 'font-semibold'
                          }`}
                        >
                          {conversation.counterpartName}
                        </p>
                        {conversation.lastMessageAt !== null && (
                          <time className="shrink-0 text-xs text-brand-muted">
                            {dateFormatter.format(
                              new Date(conversation.lastMessageAt),
                            )}
                          </time>
                        )}
                      </div>
                      <p className="truncate text-xs text-brand-muted">
                        {conversation.serviceRequestTitle}
                      </p>
                      {conversation.lastMessagePreview !== null && (
                        <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-brand-muted">
                          {conversation.lastMessageType === 'IMAGE' && (
                            <ImageIcon
                              className="h-3 w-3 shrink-0"
                              aria-label="Último mensaje: imagen"
                            />
                          )}
                          <span className="truncate">
                            {conversation.lastMessagePreview}
                          </span>
                        </p>
                      )}
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
