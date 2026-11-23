import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { SubscriptionPlan } from '../../types/subscription';
import { PlanCard } from './PlanCard';

const pro: SubscriptionPlan = {
  code: 'PRO', name: 'Plan Pro', monthlyPrice: 4999, annualPrice: 49990,
  maxTrades: null, visitCommissionDiscountPct: 50, searchPriorityWeight: 10,
  hasEarlyAlerts: true, hasUrgentPriority: false, hasMetricsDashboard: false, badge: 'PRO', mostPopular: true,
};

describe('PlanCard', () => {
  it('deriva los beneficios del catálogo y muestra el badge ¡Más Popular!', () => {
    render(<PlanCard plan={pro} cycle="MENSUAL" isCurrent={false} onSubscribe={vi.fn()} />);
    expect(screen.getByText('¡Más Popular!')).toBeInTheDocument();
    expect(screen.getByTestId('plan-benefits')).toHaveTextContent('Oficios ilimitados');
    expect(screen.getByTestId('plan-price-PRO')).toHaveTextContent('4.999');
  });

  it('no muestra ¡Más Popular! si el backend no marca el plan', () => {
    render(<PlanCard plan={{ ...pro, mostPopular: false }} cycle="MENSUAL" isCurrent={false} onSubscribe={vi.fn()} />);
    expect(screen.queryByText('¡Más Popular!')).not.toBeInTheDocument();
  });

  it('el plan vigente muestra Tu Plan Actual deshabilitado', () => {
    render(<PlanCard plan={pro} cycle="MENSUAL" isCurrent onSubscribe={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'Tu Plan Actual' })).toBeDisabled();
  });

  it('el CTA dispara suscripción con el plan elegido', async () => {
    const user = userEvent.setup();
    const onSubscribe = vi.fn();
    render(<PlanCard plan={pro} cycle="MENSUAL" isCurrent={false} onSubscribe={onSubscribe} />);
    await user.click(screen.getByRole('button', { name: 'Suscribirse' }));
    expect(onSubscribe).toHaveBeenCalledWith(pro);
  });

  it('el botón y los tildes de beneficios usan el azul de marca del profesional, sin verde', () => {
    const { container } = render(
      <PlanCard plan={pro} cycle="MENSUAL" isCurrent={false} onSubscribe={vi.fn()} />,
    );

    expect(screen.getByRole('button', { name: 'Suscribirse' })).toHaveClass('bg-brand-blue');
    expect(screen.getByTestId('plan-benefits').querySelector('svg')?.getAttribute('class')).toContain(
      'text-brand-blue',
    );
    expect(container.innerHTML).not.toMatch(/brand-green/);
  });
});
