import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Hammer } from 'lucide-react';
import { describe, expect, it } from 'vitest';
import { DashboardAttentionList, DashboardMetricsRow } from './DashboardOverview';

function wrap(ui: React.ReactNode) {
  return render(<MemoryRouter>{ui}</MemoryRouter>);
}

describe('DashboardMetricsRow', () => {
  it('muestra cada métrica como enlace a su zona', () => {
    wrap(
      <DashboardMetricsRow
        accent="blue"
        metrics={[
          { key: 'active-jobs', label: 'Trabajos activos', value: '3', to: '/trabajos-activos', icon: Hammer },
          { key: 'urgent', label: 'Solicitudes urgentes', value: '7', to: '/solicitudes?filtro=urgentes', icon: Hammer, tone: 'urgent' },
        ]}
      />,
    );

    const active = screen.getByTestId('dashboard-metric-active-jobs');
    expect(active).toHaveAttribute('href', '/trabajos-activos');
    expect(active).toHaveTextContent('3');
    expect(active).toHaveTextContent('Trabajos activos');
    expect(screen.getByTestId('dashboard-metric-urgent').querySelector('span')?.className).toContain(
      'bg-brand-red-tint',
    );
  });

  it('muestra un indicador de carga en lugar del valor', () => {
    wrap(
      <DashboardMetricsRow
        accent="green"
        metrics={[{ key: 'a', label: 'A', value: '1', to: '/a', icon: Hammer, isLoading: true }]}
      />,
    );

    expect(screen.getByRole('status', { name: 'Cargando' })).toBeInTheDocument();
    expect(screen.queryByText('1')).not.toBeInTheDocument();
  });
});

describe('DashboardAttentionList', () => {
  it('lista los avisos como enlaces', () => {
    wrap(
      <DashboardAttentionList
        accent="blue"
        isLoading={false}
        items={[{ key: 'x', text: 'Tenés 2 trabajos activos', to: '/trabajos-activos', icon: Hammer }]}
      />,
    );

    expect(screen.getByTestId('dashboard-attention-x')).toHaveAttribute('href', '/trabajos-activos');
    expect(screen.getByText('Tenés 2 trabajos activos')).toBeInTheDocument();
  });

  it('muestra "Estás al día" cuando no hay pendientes', () => {
    wrap(<DashboardAttentionList accent="blue" isLoading={false} items={[]} />);

    expect(screen.getByTestId('dashboard-attention-empty')).toHaveTextContent('Estás al día');
  });

  it('muestra el esqueleto mientras carga', () => {
    wrap(<DashboardAttentionList accent="blue" isLoading items={[]} />);

    expect(screen.getByRole('status', { name: 'Cargando avisos' })).toBeInTheDocument();
    expect(screen.queryByTestId('dashboard-attention-empty')).not.toBeInTheDocument();
  });
});
