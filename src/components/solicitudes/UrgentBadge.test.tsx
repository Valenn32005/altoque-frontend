import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { UrgentBadge } from './UrgentBadge';

describe('UrgentBadge', () => {
  it('renderiza el texto "Urgente" con su test id', () => {
    render(<UrgentBadge />);

    const badge = screen.getByTestId('solicitud-urgent-badge');
    expect(badge).toHaveTextContent('Urgente');
  });

  it('usa los tokens de color de urgencia', () => {
    render(<UrgentBadge />);

    const badge = screen.getByTestId('solicitud-urgent-badge');
    expect(badge.className).toContain('border-brand-red/30');
    expect(badge.className).toContain('bg-brand-red-tint');
    expect(badge.className).toContain('text-brand-red');
  });

  it('es accesible por texto visible', () => {
    render(<UrgentBadge />);

    expect(screen.getByText('Urgente')).toBeVisible();
  });
});
