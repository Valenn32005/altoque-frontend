import { AdminLayout } from '../../components/admin/AdminLayout';
import { AdminSummaryCards } from '../../components/admin/AdminSummaryCards';
import { TransactedVolumeChart } from '../../components/admin/TransactedVolumeChart';

export function AdminDashboardPage() {
  return (
    <AdminLayout>
      <div className="space-y-8">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-brand-ink tracking-tight">
            Panel de administración
          </h1>
          <p className="mt-1 text-sm text-brand-muted">
            Indicadores clave de la plataforma, actualizados automáticamente.
          </p>
        </div>

        <section aria-label="Métricas del sistema">
          <AdminSummaryCards />
        </section>

        <section aria-label="Volumen transaccionado">
          <TransactedVolumeChart />
        </section>
      </div>
    </AdminLayout>
  );
}
