/**
 * Trabajos activos. Profesional: cotización aceptada y solicitud contratada.
 * Cliente: solicitudes con un profesional contratado (estado "activo").
 */
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { ActiveJobsSection } from '../components/dashboard/ActiveJobsSection';
import { PageContainer } from '../components/ui/PageContainer';
import { useAuth } from '../hooks/useAuth';

export function ProfessionalActiveJobsPage() {
  const { user } = useAuth();
  const isProfessional = user?.role === 'PROFESSIONAL';

  return (
    <DashboardLayout variant={isProfessional ? 'professional' : undefined}>
      <PageContainer className="space-y-6">
        <header>
          <h1 className="font-heading text-2xl font-bold text-brand-ink">Trabajos activos</h1>
          <p className="mt-1 text-sm text-brand-muted">
            {isProfessional
              ? 'Los trabajos que tenés en curso. Cuando termines uno, marcalo como finalizado.'
              : 'Las solicitudes que ya tienen un profesional contratado y están en curso.'}
          </p>
        </header>

        <PageContainer variant="contained">
          <ActiveJobsSection isProfessional={isProfessional} pageSize={50} hideHeading />
        </PageContainer>
      </PageContainer>
    </DashboardLayout>
  );
}
