import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GuidedTour } from './GuidedTour';
import { tourStepsFor } from './tourSteps';
import {
  isTourPending,
  markTourDone,
  markTourPending,
} from '../../utils/guidedTour';

const CLIENT_LABELS = [
  'Dashboard',
  'Notificaciones',
  'Buscar profesionales',
  'Nueva solicitud',
  'Solicitud urgente',
  'Ver solicitudes',
  'Chats',
  'Trabajos activos',
  'Historial de trabajos',
  'Mis pagos',
  'Favoritos',
];

function mountPage(labels: readonly string[], sections: readonly string[]) {
  document.body.innerHTML = `
    <nav aria-label="Navegación principal">
      ${labels.map((label) => `<a href="#" aria-label="${label}">${label}</a>`).join('')}
    </nav>
    ${sections.map((section) => `<div data-tour="${section}">${section}</div>`).join('')}
  `;
}

describe('GuidedTour (burbuja que despeja)', () => {
  beforeEach(() => {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({
      top: 100,
      left: 20,
      width: 160,
      height: 40,
      right: 180,
      bottom: 140,
      x: 20,
      y: 100,
      toJSON: () => ({}),
    } as DOMRect);
    Element.prototype.scrollIntoView = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    document.body.innerHTML = '';
  });

  it('recorre cada botón del menú y cada sección del dashboard del cliente', () => {
    mountPage(CLIENT_LABELS, ['dash-overview', 'dash-favorites']);
    render(<GuidedTour role="CLIENT" onClose={vi.fn()} />);

    // Bienvenida + 11 botones del menú + 2 secciones del dashboard.
    expect(screen.getByText('Paso 1 de 14')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '¡Hola! Soy Zapi' })).toBeInTheDocument();
  });

  it('avanza paso a paso: la burbuja aparece y cada sección visitada queda despejada', async () => {
    const user = userEvent.setup();
    mountPage(CLIENT_LABELS, ['dash-overview', 'dash-favorites']);
    render(<GuidedTour role="CLIENT" onClose={vi.fn()} />);

    // Zapi habla desde el primer paso, con la colita del globo hacia él.
    expect(screen.getByTestId('tour-bubble')).toBeInTheDocument();
    expect(screen.getByTestId('tour-tail')).toBeInTheDocument();
    expect(screen.queryAllByTestId('tour-cleared')).toHaveLength(0);

    await user.click(screen.getByRole('button', { name: 'Siguiente' }));
    expect(screen.getByRole('heading', { name: 'Tu punto de partida' })).toBeInTheDocument();
    expect(screen.getByTestId('tour-bubble')).toBeInTheDocument();
    expect(screen.getAllByTestId('tour-cleared')).toHaveLength(1);

    await user.click(screen.getByRole('button', { name: 'Siguiente' }));
    expect(screen.getByRole('heading', { name: 'Todo lo que pasa, al toque' })).toBeInTheDocument();
    expect(screen.getAllByTestId('tour-cleared')).toHaveLength(2);

    await user.click(screen.getByRole('button', { name: 'Anterior' }));
    expect(screen.getByText(/Paso 2 de 14/)).toBeInTheDocument();
    expect(screen.getAllByTestId('tour-cleared')).toHaveLength(1);
  });

  it('el último paso ofrece Empezar y cierra el recorrido', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    mountPage(CLIENT_LABELS, ['dash-overview', 'dash-favorites']);
    render(<GuidedTour role="CLIENT" onClose={onClose} />);

    for (let i = 0; i < 13; i += 1) {
      await user.click(screen.getByRole('button', { name: 'Siguiente' }));
    }
    expect(screen.getByText('Paso 14 de 14')).toBeInTheDocument();
    expect(screen.getAllByTestId('tour-cleared')).toHaveLength(13);
    await user.click(screen.getByRole('button', { name: 'Empezar' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('Saltar y Escape cierran el recorrido', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    mountPage(CLIENT_LABELS, []);
    render(<GuidedTour role="CLIENT" onClose={onClose} />);

    await user.click(screen.getByRole('button', { name: 'Saltar' }));
    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('omite los pasos cuyo elemento no está en pantalla', () => {
    // Menú oculto (por ejemplo, pantalla angosta): solo queda la bienvenida.
    document.body.innerHTML = '';
    render(<GuidedTour role="CLIENT" onClose={vi.fn()} />);

    expect(screen.getByText('Paso 1 de 1')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Empezar' })).toBeInTheDocument();
  });

  it('el profesional ve sus botones y secciones (Métricas solo si el menú la tiene)', async () => {
    const user = userEvent.setup();
    mountPage(
      [
        'Dashboard',
        'Notificaciones',
        'Solicitudes',
        'Mis cotizaciones',
        'Chats',
        'Trabajos activos',
        'Historial de trabajos',
        'Mis liquidaciones',
        'Planes Premium',
      ],
      ['dash-quick', 'dash-overview', 'dash-offers', 'dash-urgent'],
    );
    render(<GuidedTour role="PROFESSIONAL" onClose={vi.fn()} />);

    // Bienvenida + 9 botones (sin Métricas) + 4 secciones.
    expect(screen.getByText('Paso 1 de 14')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Siguiente' }));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByRole('heading', { name: 'Tu punto de partida' })).toBeInTheDocument();
  });

  it('los pasos usan rótulos del menú que existen en la barra lateral', () => {
    const labels = new Set<string>();
    for (const role of ['CLIENT', 'PROFESSIONAL'] as const) {
      tourStepsFor(role).forEach((step) => {
        if (step.target && 'nav' in step.target) labels.add(step.target.nav);
      });
    }
    for (const label of CLIENT_LABELS) {
      expect(labels.has(label)).toBe(true);
    }
    expect(labels.has('Planes Premium')).toBe(true);
    expect(labels.has('Métricas')).toBe(true);
  });
});

describe('estado del recorrido', () => {
  beforeEach(() => localStorage.clear());

  it('queda pendiente al terminar el onboarding y se limpia al verlo', () => {
    expect(isTourPending(7, 'CLIENT')).toBe(false);
    markTourPending(7, 'CLIENT');
    expect(isTourPending(7, 'CLIENT')).toBe(true);
    expect(isTourPending(7, 'PROFESSIONAL')).toBe(false);
    expect(isTourPending(8, 'CLIENT')).toBe(false);
    markTourDone(7, 'CLIENT');
    expect(isTourPending(7, 'CLIENT')).toBe(false);
  });
});
