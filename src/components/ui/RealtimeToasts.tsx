/**
 * Toasts in-app para mensajes de chat entrantes (US 16).
 *
 * Se alimentan del bus de eventos de UI; se auto-cierran a los 5 s y al
 * hacer clic navegan a la conversación.
 */
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MessageCircle, X } from 'lucide-react';
import { chatConversationPath } from '../../constants/routes';
import {
  subscribeRealtimeToasts,
  type RealtimeToast,
} from '../../services/realtimeEvents';

const TOAST_TTL_MS = 5_000;

export function RealtimeToasts() {
  const [toasts, setToasts] = useState<readonly RealtimeToast[]>([]);
  const navigate = useNavigate();

  useEffect(() => {
    const timers = new Map<number, number>();
    const unsubscribe = subscribeRealtimeToasts((toast) => {
      setToasts((current) => [
        ...current.filter((item) => item.id !== toast.id),
        toast,
      ]);
      const timer = window.setTimeout(() => {
        setToasts((current) => current.filter((item) => item.id !== toast.id));
        timers.delete(toast.id);
      }, TOAST_TTL_MS);
      timers.set(toast.id, timer);
    });
    return () => {
      unsubscribe();
      timers.forEach((timer) => window.clearTimeout(timer));
    };
  }, []);

  const dismiss = (toastId: number): void => {
    setToasts((current) => current.filter((item) => item.id !== toastId));
  };

  const openConversation = (toast: RealtimeToast): void => {
    dismiss(toast.id);
    if (toast.conversationId !== null) {
      navigate(chatConversationPath(toast.conversationId));
    }
  };

  if (toasts.length === 0) {
    return null;
  }

  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 right-4 z-50 flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          data-testid="realtime-toast"
          className="flex items-start gap-3 rounded-card border border-brand-line bg-white p-3 shadow-lg"
        >
          <span className="mt-0.5 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-brand-green-tint text-brand-green">
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
          </span>
          <button
            type="button"
            onClick={() => openConversation(toast)}
            className="min-w-0 flex-1 text-left"
          >
            <p className="truncate text-sm font-semibold text-brand-ink">
              {toast.title}
            </p>
            <p className="mt-0.5 line-clamp-2 text-xs text-brand-muted">
              {toast.message}
            </p>
          </button>
          <button
            type="button"
            aria-label="Cerrar notificación"
            onClick={() => dismiss(toast.id)}
            className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full text-brand-muted transition hover:bg-brand-ice hover:text-brand-muted"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      ))}
    </div>
  );
}
