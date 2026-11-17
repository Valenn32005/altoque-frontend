import { Link } from 'react-router-dom';
import { Button } from '../ui/Button';
import { CHAT_PATH } from '../../constants/routes';
import { toMediaSrc } from '../../utils/mediaUrl';
import { ProfessionalPhoto } from '../plans/ProfessionalPhoto';

export interface SolicitudAcceptedQuotationCardProps {
  readonly amount: number;
  readonly estimatedMinutes: number;
  readonly professionalName: string;
  readonly professionalImageUrl?: string | null;
  readonly conversationId?: number | null;
  readonly badge?: 'PRO' | 'MAX' | null;
  readonly identityVerified?: boolean | null;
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
  badge,
  identityVerified,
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
        <span className="inline-flex items-center rounded-full bg-brand-green-tint px-3 py-1 text-xs font-semibold text-brand-green-dark">
          Aceptada
        </span>
      </div>

      <div className="mt-4 rounded-card bg-brand-ice p-4">
        <div className="grid grid-cols-2 gap-4 border-b border-brand-line/60 pb-4">
          <div>
            <p className="text-xs text-brand-muted">Importe acordado</p>
            <p className="mt-1 text-xl font-bold text-brand-ink">{formatAmount(amount)}</p>
          </div>
          <div>
            <p className="text-xs text-brand-muted">Plazo acordado</p>
            <p className="mt-1 text-xl font-bold text-brand-ink">{formatPlazo(estimatedMinutes)}</p>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <ProfessionalPhoto badge={badge} identityVerified={identityVerified} size="sm">
            {professionalImageUrl ? (
              <img loading="lazy"
                src={toMediaSrc(professionalImageUrl)}
                alt={professionalName}
                className="h-10 w-10 rounded-full object-cover"
              />
            ) : (
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-line font-bold text-brand-ink text-xs">
                {getInitials(professionalName)}
              </div>
            )}
            </ProfessionalPhoto>
            <div>
              <p className="text-xs text-brand-muted">Profesional contratado</p>
              <p className="text-sm font-bold text-brand-ink">{professionalName}</p>
            </div>
          </div>

          <Link to={chatUrl} data-testid="open-chat-link">
            <Button variant="outline" className="rounded-card px-4 py-2 text-sm font-semibold">
              Abrir chat
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
}
