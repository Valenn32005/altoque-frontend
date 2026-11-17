import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { MetricsLockedView } from './MetricsLockedView';

describe('MetricsLockedView', () => {
  it('muestra el preview y el CTA Hacete Max hacia /planes', () => {
    render(
      <MemoryRouter>
        <MetricsLockedView />
      </MemoryRouter>,
    );
    expect(screen.getByTestId('metrics-locked')).toBeInTheDocument();
    expect(screen.getByText(/Métricas exclusivas del Plan Max/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Hacete Max' })).toHaveAttribute('href', '/planes');
  });
});
