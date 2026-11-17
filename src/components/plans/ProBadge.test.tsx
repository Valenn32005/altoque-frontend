import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ProBadge } from './ProBadge';

describe('ProBadge', () => {
  it('no renderiza nada para el Plan Estándar', () => {
    const { container } = render(<ProBadge badge={null} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('muestra el texto accesible según la insignia', () => {
    render(<ProBadge badge="PRO" />);
    expect(screen.getByTestId('pro-badge')).toHaveAttribute('aria-label', 'Profesional PRO');
  });

  it('distingue la insignia Max', () => {
    render(<ProBadge badge="MAX" />);
    expect(screen.getByText('Profesional MAX')).toBeInTheDocument();
  });
});
