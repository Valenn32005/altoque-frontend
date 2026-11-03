import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ClientQuotationsEmptyState } from './ClientQuotationsEmptyState';

describe('ClientQuotationsEmptyState (US 08 - Referencia 8.3)', () => {
  it('renderiza icono de reloj de arena, título y texto descriptivo', () => {
    render(<ClientQuotationsEmptyState />);

    expect(
      screen.getByRole('heading', { name: 'Todavía no recibiste cotizaciones' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Te avisamos apenas un profesional cotice tu solicitud.'),
    ).toBeInTheDocument();
  });
});
