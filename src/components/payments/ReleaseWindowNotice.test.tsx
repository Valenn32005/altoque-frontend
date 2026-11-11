import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ReleaseWindowNotice } from './ReleaseWindowNotice';

describe('ReleaseWindowNotice', () => {
  it.each(['RETAINED', 'PENDING_RELEASE'] as const)(
    'con un reclamo abierto (%s) muestra "En reclamo" sin hablar de retención de fondos',
    (status) => {
      render(<ReleaseWindowNotice status={status} hasOpenDispute />);

      const banner = screen.getByTestId('dispute-banner');
      expect(banner).toHaveTextContent('En reclamo');
      expect(banner).toHaveTextContent('Te vamos a avisar cuando se resuelva');
      expect(banner).not.toHaveTextContent(/retenid|liberaci|ventana|acredit/i);
    },
  );

  it.each(['RETAINED', 'PENDING_RELEASE', 'CREDITED', 'REFUNDED'] as const)(
    'sin reclamo no muestra nada para el estado %s (nunca informa plazos de liberación)',
    (status) => {
      const { container } = render(<ReleaseWindowNotice status={status} hasOpenDispute={false} />);

      expect(container).toBeEmptyDOMElement();
    },
  );

  it.each(['CREDITED', 'REFUNDED'] as const)(
    'un reclamo abierto no muestra el aviso en el estado final %s',
    (status) => {
      const { container } = render(<ReleaseWindowNotice status={status} hasOpenDispute />);

      expect(container).toBeEmptyDOMElement();
    },
  );
});
