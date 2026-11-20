import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { X, AlertCircle, RotateCw } from 'lucide-react';
import { AssistantMascot } from './AssistantMascot';
import { useAssistantChat } from '../../hooks/useAssistantChat';
import { useFooterOffset } from '../../hooks/useFooterOffset';
import { ChatMessage } from './ChatMessage';
import { ChatInput } from './ChatInput';
import { TypingIndicator } from './TypingIndicator';

export interface AssistantChatWidgetProps {
  readonly requestId: number;
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly onSelectQuotation?: (quotationId: number) => void;
  readonly onAcceptQuotation?: (quotationId: number) => void;
}

const DEFAULT_SIZE = { width: 390, height: 580 };
const MIN_SIZE = { width: 320, height: 380 };
const VIEWPORT_MARGIN = 32;

const QUICK_SUGGESTIONS = [
  '¿Cuál es la más económica?',
  '¿Quién termina más rápido?',
  '¿Mejor relación precio/tiempo?',
];

export function AssistantChatWidget({
  requestId,
  isOpen,
  onClose,
  onSelectQuotation,
  onAcceptQuotation,
}: AssistantChatWidgetProps) {
  const {
    messages,
    isProcessing,
    error,
    sendMessage,
    retryLastMessage,
    resetChat,
  } = useAssistantChat(requestId);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);
  const wasOpenRef = useRef(false);

  const footerOffset = useFooterOffset();

  // Tamaño elegido por el usuario; el panel está anclado abajo a la derecha, así que
  // se redimensiona arrastrando la esquina superior izquierda.
  const [size, setSize] = useState(DEFAULT_SIZE);
  const dragRef = useRef<{ x: number; y: number; width: number; height: number } | null>(null);

  const handleResizeStart = (event: ReactPointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = { x: event.clientX, y: event.clientY, ...size };
  };

  const handleResizeMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const start = dragRef.current;
    if (!start) {
      return;
    }
    const maxWidth = window.innerWidth - VIEWPORT_MARGIN;
    const maxHeight = window.innerHeight - 96 - footerOffset - VIEWPORT_MARGIN;
    setSize({
      width: Math.round(
        Math.min(maxWidth, Math.max(MIN_SIZE.width, start.width + (start.x - event.clientX))),
      ),
      height: Math.round(
        Math.min(maxHeight, Math.max(MIN_SIZE.height, start.height + (start.y - event.clientY))),
      ),
    });
  };

  const handleResizeEnd = (event: ReactPointerEvent<HTMLDivElement>) => {
    dragRef.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  // Auto-scroll al final del hilo cuando cambian los mensajes o el estado de tipeo.
  // El scroll se acota al contenedor de mensajes para no mover la página.
  useEffect(() => {
    if (!isOpen) {
      return;
    }
    const container = messagesContainerRef.current;
    if (!container) {
      return;
    }
    // requestAnimationFrame asegura que el DOM ya reflejó los nuevos mensajes.
    const raf = requestAnimationFrame(() => {
      container.scrollTo({ top: container.scrollHeight, behavior: 'smooth' });
    });
    return () => cancelAnimationFrame(raf);
  }, [messages, isProcessing, isOpen]);

  // Cerrar por cualquier vía (X del panel o botón flotante) limpia la conversación.
  useEffect(() => {
    if (!isOpen) {
      resetChat();
    }
  }, [isOpen, resetChat]);

  /**
   * Accesibilidad (US-39): al abrir se guarda el elemento que tenía el foco y se
   * enfoca el input; al cerrar se restaura el foco en el disparador.
   */
  useEffect(() => {
    if (isOpen) {
      if (!wasOpenRef.current) {
        previouslyFocusedRef.current =
          typeof document !== 'undefined'
            ? (document.activeElement as HTMLElement | null)
            : null;
        wasOpenRef.current = true;
        panelRef.current
          ?.querySelector<HTMLTextAreaElement>('textarea')
          ?.focus();
      }
      return;
    }

    if (wasOpenRef.current) {
      previouslyFocusedRef.current?.focus?.();
      previouslyFocusedRef.current = null;
      wasOpenRef.current = false;
    }
  }, [isOpen]);

  // Manejo de cierre con reset del historial en memoria
  const handleClose = useCallback(() => {
    resetChat();
    onClose();
  }, [resetChat, onClose]);

  /**
   * Accesibilidad (US-39): Escape cierra el panel y Tab queda atrapado dentro
   * del diálogo mientras está abierto.
   */
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.stopPropagation();
      handleClose();
      return;
    }
    if (event.key !== 'Tab') {
      return;
    }

    const panel = panelRef.current;
    if (!panel) {
      return;
    }
    const focusable = Array.from(
      panel.querySelectorAll<HTMLElement>(
        'button:not([disabled]), textarea:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
    );
    if (focusable.length === 0) {
      return;
    }

    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  if (!isOpen) {
    return null;
  }

  return (
    <div
      ref={panelRef}
      role="dialog"
      aria-labelledby="assistant-widget-title"
      aria-modal="true"
      onKeyDown={handleKeyDown}
      style={{
        bottom: `${96 + footerOffset}px`,
        width: `${size.width}px`,
        height: `${size.height}px`,
        maxWidth: 'calc(100vw - 2rem)',
        maxHeight: `calc(100vh - ${96 + footerOffset + VIEWPORT_MARGIN}px)`,
      }}
      className="fixed right-4 z-50 flex flex-col overflow-hidden rounded-2xl border border-brand-line/80 bg-white shadow-2xl transition-[bottom,opacity,transform] sm:right-6"
    >
      {/* Tirador de redimensionado (esquina superior izquierda) */}
      <div
        role="separator"
        aria-label="Cambiar tamaño del asistente"
        data-testid="assistant-resize-handle"
        onPointerDown={handleResizeStart}
        onPointerMove={handleResizeMove}
        onPointerUp={handleResizeEnd}
        onPointerCancel={handleResizeEnd}
        onDoubleClick={() => setSize(DEFAULT_SIZE)}
        title="Arrastrá para cambiar el tamaño (doble clic para restaurar)"
        className="absolute left-0 top-0 z-10 h-5 w-5 cursor-nwse-resize touch-none"
      >
        <svg viewBox="0 0 20 20" className="h-5 w-5 text-white/70" aria-hidden="true">
          <path d="M3 13 L13 3 M3 8 L8 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      </div>

      {/* Header con estilo acorde a prototipo (bg verde oscuro AlToque) */}
      <div className="flex flex-shrink-0 items-center justify-between bg-emerald-800 px-4 py-3 text-white">
        <div className="flex items-center gap-2">
          <div className="ml-3 flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-700/80">
            <AssistantMascot size={26} />
          </div>
          <div>
            <h3
              id="assistant-widget-title"
              className="font-heading text-sm font-semibold leading-tight tracking-wide"
            >
              Zapi
            </h3>
            <p className="text-[11px] leading-tight text-emerald-100">
              Asistente de cotizaciones
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleClose}
          aria-label="Cerrar asistente"
          className="rounded-lg p-1 text-emerald-100 hover:bg-emerald-700/60 active:scale-95 transition"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Pill indicador contextual del prototipo */}
      <div className="flex-shrink-0 border-b border-brand-line/60 bg-slate-50/70 px-4 py-2">
        <span className="inline-block rounded-full bg-slate-200/80 px-2.5 py-0.5 text-[11px] font-medium text-brand-ink">
          Solo cotizaciones de esta solicitud
        </span>
      </div>

      {/* Área de mensajes con scroll */}
      <div
        ref={messagesContainerRef}
        role="log"
        aria-live="polite"
        aria-relevant="additions"
        aria-label="Conversación con el asistente"
        className="flex-1 min-h-0 overflow-y-auto p-4 space-y-3 bg-white"
      >
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center text-xs text-brand-muted px-4 space-y-2">
            <AssistantMascot size={64} />
            <p className="leading-relaxed">
              ¡Hola! Soy Zapi, tu asistente. Podés preguntarme qué cotización te conviene más según precio, tiempos, calificación o documentación.
            </p>
          </div>
        ) : (
          messages.map((msg) => (
            <ChatMessage
              key={msg.id}
              message={msg}
              onRetry={retryLastMessage}
              onSelectQuotation={onSelectQuotation}
              onAcceptQuotation={onAcceptQuotation}
            />
          ))
        )}

        {isProcessing && (
          <div className="flex justify-start">
            <TypingIndicator />
          </div>
        )}

        {/* Banner general de error si no está atado al último mensaje */}
        {error && messages.every((m) => m.status !== 'error') && (
          <div className="flex items-center justify-between rounded-xl border border-red-200 bg-red-50 p-2.5 text-xs text-brand-red">
            <div className="flex items-center gap-1.5">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={retryLastMessage}
              className="inline-flex items-center gap-1 font-semibold hover:underline"
            >
              <RotateCw className="h-3 w-3" />
              Reintentar
            </button>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Sugerencias rápidas (quick prompts) cuando hay pocos mensajes */}
      {messages.length <= 2 && !isProcessing && (
        <div className="flex flex-shrink-0 flex-col gap-1.5 px-3 pb-2 pt-1">
          {QUICK_SUGGESTIONS.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              onClick={() => sendMessage(suggestion)}
              className="w-full rounded-xl bg-slate-700 hover:bg-slate-800 text-white text-xs font-medium py-2 px-3 text-center transition active:scale-[0.99]"
            >
              {suggestion}
            </button>
          ))}
        </div>
      )}

      <p
        data-testid="assistant-disclaimer"
        className="flex-shrink-0 border-t border-brand-line/60 bg-slate-50/70 px-4 py-1.5 text-[11px] leading-snug text-brand-muted"
      >
        Zapi usa inteligencia artificial y puede equivocarse: verificá los datos antes de
        decidir. Hay un límite de consultas por minuto; si lo alcanzás, esperá unos segundos.
      </p>

      {/* Input inferior */}
      <ChatInput onSendMessage={sendMessage} isProcessing={isProcessing} />
    </div>
  );
}
