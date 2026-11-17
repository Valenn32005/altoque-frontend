import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ProfessionalAccountStep } from './ProfessionalAccountStep';

/**
 * US 30 / FR-006: el registro usa el tope fijo del Plan Estándar (2 oficios),
 * resuelto en el flujo y pasado al selector compartido.
 */
describe('ProfessionalRegistrationFlow — límite de oficios (US 30)', () => {
  const renderStep = () =>
    render(
      <ProfessionalAccountStep
        values={{ full_name: '', email: '', password: '', dni: '' }}
        errors={{}}
        catalog={{
          status: 'success',
          trades: [
            { code: 'electricidad', name: 'Electricidad', active: true },
            { code: 'plomeria', name: 'Plomería', active: true },
            { code: 'gas', name: 'Gas', active: true },
          ] as never,
          error: null,
        }}
        selectedCodes={['electricidad', 'plomeria']}
        method="email"
        google={{ status: 'idle' } as never}
        onChange={vi.fn()}
        onBlur={vi.fn()}
        onToggleTrade={vi.fn()}
        onRetryCatalog={vi.fn()}
        onContinue={vi.fn()}
        onGoogleIdentity={vi.fn()}
        onGoogleStatusChange={vi.fn()}
        maxTrades={2}
      />,
    );

  it('muestra el aviso del Plan Estándar al alcanzar 2 oficios', () => {
    renderStep();
    expect(screen.getByTestId('trade-limit-notice')).toHaveTextContent(
      'El Plan Estándar incluye hasta 2 oficios activos; podés sumar más con Plan Pro o Max',
    );
  });

  it('no ofrece el CTA a planes porque el visitante no tiene sesión', () => {
    renderStep();
    expect(screen.queryByText('Elegí tu Plan Premium')).not.toBeInTheDocument();
  });
});
