/**
 * Burbuja de un mensaje del chat (US 16): texto con enlaces clickeables o
 * imagen ampliable, más la hora de envío.
 */
import type { ChatAttachment, ChatMessage } from '../../types/chat';
import { toMediaSrc } from '../../utils/mediaUrl';
import { chatTheme } from '../../utils/chatTheme';

const timeFormatter = new Intl.DateTimeFormat('es-AR', {
  hour: '2-digit',
  minute: '2-digit',
});

const URL_PATTERN = /(https?:\/\/[^\s]+)/g;

function renderText(content: string) {
  return content.split(URL_PATTERN).map((part, index) => {
    if (index % 2 === 1) {
      return (
        <a
          key={`link-${index}`}
          href={part}
          target="_blank"
          rel="noopener noreferrer"
          className="break-all font-semibold underline underline-offset-2"
        >
          {part}
        </a>
      );
    }
    return <span key={`text-${index}`}>{part}</span>;
  });
}

export interface ChatMessageBubbleProps {
  readonly message: ChatMessage;
  readonly onOpenImage?: (attachment: ChatAttachment) => void;
  /** Rol activo: define el color de los mensajes propios (verde cliente, azul profesional). */
  readonly role?: string;
}

export function ChatMessageBubble({
  message,
  onOpenImage,
  role,
}: ChatMessageBubbleProps) {
  const theme = chatTheme(role);
  const attachment = message.attachment;
  const isImage = message.type === 'IMAGE' && attachment !== null;
  const authorLabel = message.mine ? 'vos' : 'la contraparte';

  return (
    <div
      data-testid="chat-message"
      className={`flex ${message.mine ? 'justify-end' : 'justify-start'}`}
    >
      <div
        className={`max-w-[78%] rounded-card px-4 py-2.5 text-sm shadow-sm sm:max-w-[70%] ${
          message.mine
            ? `rounded-br-lg ${theme.ownBubble}`
            : 'rounded-bl-lg border border-brand-line bg-white text-brand-ink'
        }`}
      >
        {isImage && attachment !== null ? (
          <button
            type="button"
            data-testid="chat-message-image"
            onClick={() => onOpenImage?.(attachment)}
            aria-label={`Ampliar imagen enviada por ${authorLabel}`}
            className="block overflow-hidden rounded-card focus:outline-none focus:ring-2 focus:ring-white/70"
          >
            <img
              src={toMediaSrc(attachment.imageUrl)}
              alt={`Imagen enviada por ${authorLabel}`}
              loading="lazy"
              className="max-h-64 w-full max-w-xs object-cover"
            />
          </button>
        ) : (
          <p className="whitespace-pre-line leading-relaxed">
            {message.content !== null ? renderText(message.content) : null}
          </p>
        )}
        <time
          className={`mt-1 block text-right text-xs ${
            message.mine ? 'text-white/70' : 'text-brand-muted'
          }`}
        >
          {timeFormatter.format(new Date(message.createdAt))}
        </time>
      </div>
    </div>
  );
}
