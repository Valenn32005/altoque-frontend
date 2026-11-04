/**
 * Tests de los toasts de chat en tiempo real (US 16): render, auto-cierre,
 * descarte manual y navegación a la conversación.
 */
import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { subscribeRealtimeToasts } from '../../services/realtimeEvents';
import type { RealtimeToast } from '../../services/realtimeEvents';
import { RealtimeToasts } from './RealtimeToasts';

vi.mock('../../services/realtimeEvents', () => ({
  subscribeRealtimeToasts: vi.fn(),
}));

const mockedSubscribe = vi.mocked(subscribeRealtimeToasts);

const toast: RealtimeToast = {
  id: 7,
  title: 'Nuevo mensaje de Profesional Contratado',
  message: 'Llego en 10 minutos.',
  conversationId: 15,
};

describe('RealtimeToasts (US 16)', () => {
  let listener: ((toast: RealtimeToast) => void) | null = null;

  beforeEach(() => {
    vi.clearAllMocks();
    listener = null;
    mockedSubscribe.mockImplementation((next) => {
      listener = next;
      return () => {
        listener = null;
      };
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const renderToasts = () =>
    render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route path="/" element={<RealtimeToasts />} />
          <Route path="/chat" element={<div>página de chat</div>} />
        </Routes>
      </MemoryRouter>,
    );

  const emit = (next: RealtimeToast): void => {
    act(() => {
      listener?.(next);
    });
  };

  it('muestra el toast entrante', () => {
    renderToasts();
    emit(toast);

    expect(screen.getByTestId('realtime-toast')).toBeInTheDocument();
    expect(screen.getByText(toast.title)).toBeInTheDocument();
    expect(screen.getByText(toast.message)).toBeInTheDocument();
  });

  it('se cierra solo a los 5 segundos', () => {
    vi.useFakeTimers();
    renderToasts();
    emit(toast);

    act(() => {
      vi.advanceTimersByTime(5_000);
    });

    expect(screen.queryByTestId('realtime-toast')).not.toBeInTheDocument();
  });

  it('se descarta manualmente', () => {
    renderToasts();
    emit(toast);

    fireEvent.click(screen.getByLabelText('Cerrar notificación'));

    expect(screen.queryByTestId('realtime-toast')).not.toBeInTheDocument();
  });

  it('navega a la conversación al hacer clic', () => {
    renderToasts();
    emit(toast);

    fireEvent.click(screen.getByText(toast.title));

    expect(screen.getByText('página de chat')).toBeInTheDocument();
  });
});
