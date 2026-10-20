import { ClientProfileHeader } from './ClientProfileHeader';
import { ClientRatingSummary } from './ClientRatingSummary';
import { ClientActivityMetrics } from './ClientActivityMetrics';
import { ClientReviewsList } from './ClientReviewsList';
import type { ClientProfile } from '../../types/clientProfile';

export interface ClientProfileCardProps {
  profile: ClientProfile;
  onBack?: () => void;
}

export function ClientProfileCard({ profile, onBack }: ClientProfileCardProps) {
  return (
    <article className="mx-auto max-w-4xl space-y-6 rounded-xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
      {onBack && (
        <div className="border-b border-gray-100 pb-4">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-700 hover:text-blue-900 transition-colors"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Volver a la vista anterior
          </button>
        </div>
      )}

      {/* Cabecera del Cliente */}
      <ClientProfileHeader
        fullName={profile.fullName}
        avatarUrl={profile.avatarUrl}
        approximateZone={profile.approximateZone}
        memberSince={profile.memberSince}
      />

      {/* Resumen de Calificación y Estrellas */}
      <ClientRatingSummary
        averageRating={profile.averageRating}
        totalReviewsCount={profile.totalReviewsCount}
      />

      {/* Métricas de Historial y Actividad */}
      <ClientActivityMetrics
        totalRequestsCount={profile.totalRequestsCount}
        completedHiringsCount={profile.completedHiringsCount}
      />

      {/* Listado de Reseñas de otros Profesionales */}
      <ClientReviewsList
        reviews={profile.reviews}
        totalReviewsCount={profile.totalReviewsCount}
      />

      {/* Nota informativa para el Profesional */}
      <div className="rounded-lg border border-blue-100 bg-blue-50/60 p-4 text-xs text-blue-800">
        <p className="font-semibold">Información para Profesionales</p>
        <p className="mt-0.5 text-blue-700">
          Revisá el historial y la reputación antes de enviar tu cotización. Al cotizar, tu propuesta competirá de forma transparente dentro de la solicitud del cliente.
        </p>
      </div>
    </article>
  );
}
