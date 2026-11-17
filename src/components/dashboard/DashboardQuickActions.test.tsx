import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { DashboardQuickActions } from './DashboardQuickActions';

const renderActions = (isProfessional: boolean) =>
  render(
    <MemoryRouter>
      <DashboardQuickActions isProfessional={isProfessional} />
    </MemoryRouter>,
  );

describe('DashboardQuickActions', () => {
  it('el Profesional tiene el acceso "Verificar identidad"', () => {
    renderActions(true);
    expect(screen.getByRole('link', { name: /Verificar identidad/ })).toHaveAttribute(
      'href',
      '/verificar-identidad',
    );
  });

  it('el Cliente no lo ve', () => {
    renderActions(false);
    expect(screen.queryByRole('link', { name: /Verificar identidad/ })).not.toBeInTheDocument();
  });
});
