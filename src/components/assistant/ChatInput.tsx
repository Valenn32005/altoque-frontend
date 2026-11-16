import { useState, type KeyboardEvent, type FormEvent } from 'react';
import { Send } from 'lucide-react';

export interface ChatInputProps {
  readonly onSendMessage: (message: string) => void;
  readonly isProcessing: boolean;
  readonly placeholder?: string;
}

export function ChatInput({
  onSendMessage,
  isProcessing,
  placeholder = 'Preguntá sobre tus cotizaciones...',
}: ChatInputProps) {
  const [text, setText] = useState('');

  const canSubmit = text.trim().length > 0 && !isProcessing;

  const handleSubmit = (e?: FormEvent) => {
    if (e) {
      e.preventDefault();
    }
    if (!canSubmit) {
      return;
    }
    onSendMessage(text);
    setText('');
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <form onSubmit={handleSubmit} className="relative flex flex-shrink-0 items-end gap-2 border-t border-brand-line/70 bg-white p-3">
      <textarea
        aria-label="Mensaje para el asistente"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        disabled={isProcessing}
        maxLength={1000}
        rows={1}
        className="max-h-28 min-h-[42px] flex-1 resize-none rounded-xl border border-brand-line bg-slate-50/50 px-3.5 py-2.5 text-sm text-brand-ink placeholder:text-brand-muted/70 focus:border-emerald-700 focus:bg-white focus:outline-none focus:ring-1 focus:ring-emerald-700 disabled:opacity-60"
      />

      <button
        type="submit"
        disabled={!canSubmit}
        aria-label="Enviar mensaje"
        className="inline-flex h-[42px] items-center justify-center gap-1.5 rounded-xl bg-emerald-800 px-4 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-900 active:scale-95 disabled:pointer-events-none disabled:opacity-40"
      >
        <span className="hidden sm:inline">Enviar</span>
        <Send className="h-3.5 w-3.5" />
      </button>
    </form>
  );
}
