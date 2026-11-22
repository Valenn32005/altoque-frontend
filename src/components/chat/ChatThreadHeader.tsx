/**
 * Cabecera del hilo de chat (US 16): contraparte, trabajo contratado y
 * presencia estimada por el heartbeat. La contraparte muestra su foto y su
 * ficha pública, y puede reportarse sin salir del chat.
 */
import { ArrowLeft, Download } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { ConversationSummary } from '../../types/chat';
import type { ReportTarget } from '../../types/reports';
import { ReportUserButton } from '../reports/ReportUserButton';
import { ChatAvatar } from './ChatAvatar';
import { chatTheme } from '../../utils/chatTheme';

export interface ChatThreadHeaderProps {
  readonly conversation: ConversationSummary | null;
  readonly onBack: () => void;
  /** Si se informa, muestra el botón para exportar la conversación a .txt. */
  readonly onExport?: () => void;
  /** Rol activo: define los colores de acento (verde cliente, azul profesional). */
  readonly role?: string;
}

export function ChatThreadHeader({ conversation, onBack, onExport, role }: ChatThreadHeaderProps) {
  const theme = chatTheme(role);
  const counterpartName = conversation?.counterpartName ?? 'Conversación';
  const serviceTitle = conversation?.serviceRequestTitle ?? null;
  const isOnline = conversation?.counterpartOnline === true;
  const counterpartIsProfessional = conversation?.myRole === 'CLIENT';

  const counterpartProfilePath = counterpartIsProfessional
    ? conversation?.counterpartPublicId
      ? `/profesionales/${conversation.counterpartPublicId}`
      : null
    : conversation?.counterpartUserId != null
      ? `/clientes/${conversation.counterpartUserId}`
      : null;

  const reportTarget: ReportTarget | null = counterpartIsProfessional
    ? conversation?.counterpartPublicId
      ? { type: 'professional', professionalId: conversation.counterpartPublicId }
      : null
    : conversation?.counterpartUserId != null
      ? { type: 'client', clientId: conversation.counterpartUserId }
      : null;

  const avatar = (
    <ChatAvatar
      name={counterpartName}
      imageUrl={conversation?.counterpartImageUrl ?? null}
      badge={conversation?.counterpartBadge}
      identityVerified={conversation?.counterpartIdentityVerified}
      role={role}
    />
  );

  return (
    <header className="flex flex-shrink-0 items-center gap-3 border-b border-brand-line bg-white px-4 py-3">
      <button
        type="button"
        onClick={onBack}
        aria-label="Volver a los chats"
        className={`flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full text-brand-muted transition hover:bg-brand-soft lg:hidden focus:outline-none focus-visible:ring-2 ${theme.focusRing}`}
      >
        <ArrowLeft className="h-5 w-5" aria-hidden="true" />
      </button>

      {counterpartProfilePath ? (
        <Link to={counterpartProfilePath} aria-label={`Ver perfil de ${counterpartName}`}>
          {avatar}
        </Link>
      ) : (
        avatar
      )}

      <div className="min-w-0 flex-1">
        <h2 className="truncate font-heading text-lg font-bold text-brand-ink">
          {counterpartProfilePath ? (
            <Link to={counterpartProfilePath} className="hover:underline">
              {counterpartName}
            </Link>
          ) : (
            counterpartName
          )}
        </h2>
        <p className="truncate text-sm italic text-brand-muted">
          {serviceTitle !== null
            ? `${serviceTitle} · Cotización aceptada`
            : 'Cotización aceptada'}
        </p>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {onExport && (
          <button
            type="button"
            onClick={onExport}
            data-testid="chat-export-button"
            title="Exportar el chat como archivo .txt"
            className={`inline-flex items-center gap-1.5 rounded-full border border-brand-line bg-white px-3 py-1 text-xs font-semibold text-brand-ink transition hover:bg-brand-ice focus:outline-none focus-visible:ring-2 ${theme.focusRing}`}
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Exportar chat
          </button>
        )}
        {reportTarget !== null && (
          <ReportUserButton target={reportTarget} targetFullName={counterpartName} />
        )}
        <span
          data-testid="chat-presence"
          className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${
            isOnline
              ? theme.presenceOnline
              : 'bg-brand-soft text-brand-muted'
          }`}
        >
          {isOnline ? 'En línea' : 'Desconectado'}
        </span>
      </div>
    </header>
  );
}
