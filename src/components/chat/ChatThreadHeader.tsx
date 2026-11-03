/**
 * Cabecera del hilo de chat (US 16): contraparte, trabajo contratado y
 * presencia estimada por el heartbeat.
 */
import { ArrowLeft } from 'lucide-react';
import type { ConversationSummary } from '../../types/chat';
import { ChatAvatar } from './ChatAvatar';

export interface ChatThreadHeaderProps {
  readonly conversation: ConversationSummary | null;
  readonly onBack: () => void;
}

export function ChatThreadHeader({ conversation, onBack }: ChatThreadHeaderProps) {
  const counterpartName = conversation?.counterpartName ?? 'Conversación';
  const serviceTitle = conversation?.serviceRequestTitle ?? null;
  const isOnline = conversation?.counterpartOnline === true;

  return (
    <header className="flex flex-shrink-0 items-center gap-3 border-b border-brand-line bg-white px-4 py-3">
      <button
        type="button"
        onClick={onBack}
        aria-label="Volver a los chats"
        className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full text-brand-muted transition hover:bg-brand-soft lg:hidden"
      >
        <ArrowLeft className="h-5 w-5" aria-hidden="true" />
      </button>

      <ChatAvatar name={counterpartName} />

      <div className="min-w-0 flex-1">
        <h2 className="truncate font-heading text-lg font-bold text-brand-ink">
          {counterpartName}
        </h2>
        <p className="truncate text-sm text-brand-muted">
          {serviceTitle !== null
            ? `${serviceTitle} · Cotización aceptada`
            : 'Cotización aceptada'}
        </p>
      </div>

      <span
        data-testid="chat-presence"
        className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${
          isOnline
            ? 'bg-brand-green-tint text-brand-green'
            : 'bg-brand-soft text-brand-muted'
        }`}
      >
        {isOnline ? 'En línea' : 'Desconectado'}
      </span>
    </header>
  );
}
