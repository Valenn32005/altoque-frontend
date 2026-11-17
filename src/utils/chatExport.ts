import type { ChatMessage, ConversationSummary } from '../types/chat';

const dateFormatter = new Intl.DateTimeFormat('es-AR', {
  dateStyle: 'short',
  timeStyle: 'short',
});

/**
 * Arma el texto plano de una conversación para adjuntarlo como evidencia
 * (por ejemplo en el descargo de un reclamo). Cada línea: `[fecha] Autor: mensaje`.
 */
export function buildChatExportText(
  conversation: ConversationSummary | null,
  messages: readonly ChatMessage[],
  myName: string,
): string {
  const counterpart = conversation?.counterpartName ?? 'Contraparte';
  const header = [
    'Exportación de chat - AlToque',
    conversation ? `Trabajo: ${conversation.serviceRequestTitle}` : null,
    `Conversación entre ${myName} y ${counterpart}`,
    `Exportado: ${dateFormatter.format(new Date())}`,
    '',
  ].filter((line): line is string => line !== null);

  const lines = messages.map((message) => {
    const author = message.mine ? myName : counterpart;
    const body =
      message.type === 'IMAGE'
        ? `[Imagen${message.attachment?.originalFilename ? `: ${message.attachment.originalFilename}` : ''}]`
        : (message.content ?? '');
    return `[${dateFormatter.format(new Date(message.createdAt))}] ${author}: ${body}`;
  });

  return [...header, ...lines].join('\n');
}

/** Nombre de archivo seguro para la descarga. */
export function chatExportFilename(conversationId: number): string {
  return `chat-altoque-${conversationId}.txt`;
}

/** Descarga el texto como archivo .txt en el navegador. */
export function downloadTextFile(filename: string, text: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
