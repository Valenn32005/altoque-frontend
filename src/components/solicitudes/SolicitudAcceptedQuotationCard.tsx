import { Link } from 'react-router-dom';
import { Button } from '../ui/Button';
import { CHAT_PATH } from '../../constants/routes';

export interface SolicitudAcceptedQuotationCardProps {
  readonly amount: number;
  readonly estimatedMinutes: number;
  readonly professionalName: string;
  readonly professionalImageUrl?: string | null;
  readonly conversationId?: number | null;
}

function formatAmount(amount: number): string {
  return `$${amount.toLocaleString('es-AR')}`;
}

function formatPlazo(minutes: number): string {
  if (minutes <= 0) return 'A convenir';
  if (minutes >= 1440) {
    const days = Math.round(minutes / 1440);
    return `${days} ${days === 1 ? 'día' : 'días'}`;
  }
  const hours = Math.round(minutes / 60);
  return `${hours} ${hours === 1 ? 'hora' : 'horas'}`;
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function SolicitudAcceptedQuotationCard({
  amount,
  estimatedMinutes,
  professionalName,
  professionalImageUrl,
  conversationId,
}: SolicitudAcceptedQuotationCardProps) {
  const chatUrl = conversationId
    ? `${CHAT_PATH}?conversationId=${conversationId}`
    : CHAT_PATH;

  return (
    <section
      aria-labelledby="accepted-quotation-title"
      className="rounded-card border border-brand-line bg-white p-6 shadow-sm"
    >
      <div className="flex items-center justify-between">
        <h2 id="accepted-quotation-title" className="font-heading text-lg font-bold text-brand-ink">
          Cotización aceptada
        </h2>
        <span className="inline-flex items-center rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
          Aceptada
        </span>
      </div>

      <div className="mt-4 rounded-xl bg-slate-50 p-4">
        <div className="grid grid-cols-2 gap-4 border-b border-slate-200/60 pb-4">
          <div>
            <p className="text-xs text-slate-500">Importe acordado</p>
            <p className="mt-1 text-xl font-bold text-slate-900">{formatAmount(amount)}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Plazo acordado</p>
            <p className="mt-1 text-xl font-bold text-slate-900">{formatPlazo(estimatedMinutes)}</p>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {professionalImageUrl ? (
              <img
                src={professionalImageUrl}
                alt={professionalName}
                className="h-10 w-10 rounded-full object-cover"
              />
            ) : (
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-200 font-bold text-slate-700 text-xs">
                {getInitials(professionalName)}
              </div>
            )}
            <div>
              <p className="text-xs text-slate-500">Profesional contratado</p>
              <p className="text-sm font-bold text-slate-900">{professionalName}</p>
            </div>
          </div>

          <Link to={chatUrl} data-testid="open-chat-link">
            <Button variant="outline" className="rounded-xl px-4 py-2 text-sm font-semibold">
              Abrir chat
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
}
