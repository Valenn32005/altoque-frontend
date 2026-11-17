import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { TradeLimitNotice } from './TradeLimitNotice';

const NOTICE = 'El Plan Estándar incluye hasta 2 oficios activos; podés sumar más con Plan Pro o Max';

function renderNotice(notice: string | null, showUpgradeCta: boolean) {
  return render(
    <MemoryRouter>
      <TradeLimitNotice notice={notice} showUpgradeCta={showUpgradeCta} />
    </MemoryRouter>,
  );
}

describe('TradeLimitNotice', () => {
  it('no renderiza nada sin aviso ni error', () => {
    const { container } = renderNotice(null, false);
    expect(container).toBeEmptyDOMElement();
  });

  it('muestra el aviso sin CTA en el registro', () => {
    renderNotice(NOTICE, false);
    expect(screen.getByTestId('trade-limit-notice')).toHaveTextContent(NOTICE);
    expect(screen.queryByText('Elegí tu Plan Premium')).not.toBeInTheDocument();
  });

  it('muestra el CTA solo en contextos autenticados', () => {
    renderNotice(NOTICE, true);
    expect(screen.getByRole('link', { name: 'Elegí tu Plan Premium' })).toHaveAttribute('href', '/planes');
  });

  it('muestra el mensaje del backend tal cual', () => {
    const message = 'El Plan Estándar permite un máximo de 2 oficios activos. Actualizá a Plan Pro o Max para oficios ilimitados.';
    render(
      <MemoryRouter>
        <TradeLimitNotice notice={null} error={message} />
      </MemoryRouter>,
    );
    expect(screen.getByTestId('trade-limit-notice')).toHaveTextContent(message);
  });
});
