import { AlertCircle, RotateCw } from 'lucide-react';
import { type AssistantChatMessage } from '../../types/assistantChat';
import { normalizeAssistantText } from '../../utils/assistantText';
import { QuotationCard } from './QuotationCard';

export interface ChatMessageProps {
  readonly message: AssistantChatMessage;
  readonly onRetry?: () => void;
  readonly onSelectQuotation?: (quotationId: number) => void;
  readonly onAcceptQuotation?: (quotationId: number) => void;
}

export function ChatMessage({
  message,
  onRetry,
  onSelectQuotation,
  onAcceptQuotation,
}: ChatMessageProps) {
  const isUser = message.role === 'user';
  const hasError = message.status === 'error';
  const hasCards =
    Boolean(message.quotationCards && message.quotationCards.length > 0);
  const content = isUser
    ? message.content
    : normalizeAssistantText(message.content);

  return (
    <div
      data-testid={`chat-message-${message.id}`}
      className={`flex w-full flex-col ${isUser ? 'items-end' : 'items-start'}`}
    >
      <div
        className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed shadow-sm ${
          isUser
            ? 'rounded-br-sm bg-emerald-800 text-white'
            : 'rounded-bl-sm border border-brand-line/70 bg-slate-100 text-brand-ink'
        }`}
      >
        <p className="whitespace-pre-wrap">{content}</p>

        {/* Tarjetas de cotizaciones recomendadas (solo asistente) */}
        {!isUser && hasCards && (
          <div className="mt-2 flex flex-col gap-2">
            {message.quotationCards?.map((card) => (
              <QuotationCard
                key={card.quotationId}
                quotation={card}
                onSelectQuotation={onSelectQuotation}
                onAcceptQuotation={onAcceptQuotation}
              />
            ))}
          </div>
        )}
      </div>

      {/* Alerta de error con botón de reintento */}
      {hasError && (
        <div className="mt-1 flex items-center gap-1.5 text-xs text-brand-red">
          <AlertCircle className="h-3.5 w-3.5" />
          <span>{message.errorMessage ?? 'No se pudo enviar el mensaje.'}</span>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="ml-1 inline-flex items-center gap-1 font-semibold text-emerald-800 hover:underline"
            >
              <RotateCw className="h-3 w-3" />
              Reintentar
            </button>
          )}
        </div>
      )}
    </div>
  );
}
