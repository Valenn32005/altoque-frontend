import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ReleaseWindowNotice } from './ReleaseWindowNotice';

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-11-10T01:00:00Z'));
});

afterEach(() => {
  vi.useRealTimers();
});

describe('ReleaseWindowNotice', () => {
  it('PENDING_RELEASE muestra el tiempo restante tomado de releaseDueAt y el vencimiento en hora local de Argentina', () => {
    render(<ReleaseWindowNotice status="PENDING_RELEASE" releaseDueAt="2026-11-11T13:00:00Z" hasOpenDispute={false} />);

    expect(screen.getByTestId('release-window-remaining')).toHaveTextContent(
      'Quedan 36 horas para la liberación automática de los fondos.',
    );
    expect(screen.getByTestId('release-window-notice')).toHaveTextContent('Vence el 11/11/2026 10:00');
  });

  it('actualiza la cuenta regresiva con el paso del tiempo', () => {
    render(<ReleaseWindowNotice status="PENDING_RELEASE" releaseDueAt="2026-11-10T03:00:00Z" hasOpenDispute={false} />);
    expect(screen.getByTestId('release-window-remaining')).toHaveTextContent('Quedan 2 horas');

    act(() => {
      vi.advanceTimersByTime(60 * 60 * 1000);
    });

    expect(screen.getByTestId('release-window-remaining')).toHaveTextContent('Queda 1 hora');
  });

  it('indica que la ventana venció cuando ya pasó releaseDueAt', () => {
    render(<ReleaseWindowNotice status="PENDING_RELEASE" releaseDueAt="2026-11-09T13:00:00Z" hasOpenDispute={false} />);

    expect(screen.getByTestId('release-window-remaining')).toHaveTextContent('La ventana de revisión ya venció');
  });

  it('con un reclamo abierto muestra "En reclamo" y explica que el pago no cambia', () => {
    render(<ReleaseWindowNotice status="PENDING_RELEASE" releaseDueAt="2026-11-11T13:00:00Z" hasOpenDispute />);

    const banner = screen.getByTestId('dispute-banner');
    expect(banner).toHaveTextContent('En reclamo');
    expect(banner).toHaveTextContent('permanece retenido sin cambios');
    expect(screen.queryByTestId('release-window-notice')).not.toBeInTheDocument();
  });

  it.each(['RETAINED', 'CREDITED', 'REFUNDED'] as const)(
    'no muestra la ventana para el estado %s sin reclamo',
    (status) => {
      render(<ReleaseWindowNotice status={status} releaseDueAt="2026-11-11T13:00:00Z" hasOpenDispute={false} />);

      expect(screen.queryByTestId('release-window-notice')).not.toBeInTheDocument();
      expect(screen.queryByTestId('dispute-banner')).not.toBeInTheDocument();
    },
  );

  it('no muestra nada ni inventa un plazo si falta releaseDueAt', () => {
    const { container } = render(<ReleaseWindowNotice status="PENDING_RELEASE" releaseDueAt={null} hasOpenDispute={false} />);

    expect(container).toBeEmptyDOMElement();
  });
});
