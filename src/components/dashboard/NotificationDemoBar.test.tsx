import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { NotificationDemoBar } from './NotificationDemoBar';

describe('NotificationDemoBar (US 26)', () => {
  it('renderiza todos los botones de simulación', () => {
    render(<NotificationDemoBar onSimulate={vi.fn()} onReset={vi.fn()} />);

    expect(screen.getByTestId('demo-new-quote')).toHaveTextContent('Nueva cotización');
    expect(screen.getByTestId('demo-job-completed')).toHaveTextContent('Trabajo finalizado');
    expect(screen.getByTestId('demo-chat-message')).toHaveTextContent('Mensaje de chat');
    expect(screen.getByTestId('demo-payment-released')).toHaveTextContent('Pago liberado');
    expect(screen.getByTestId('demo-reset')).toHaveTextContent('Reiniciar');
  });

  it('dispara los eventos correspondientes al hacer clic', async () => {
    const handleSimulate = vi.fn();
    const handleReset = vi.fn();

    render(<NotificationDemoBar onSimulate={handleSimulate} onReset={handleReset} />);

    await userEvent.click(screen.getByTestId('demo-new-quote'));
    expect(handleSimulate).toHaveBeenCalledWith('quote');

    await userEvent.click(screen.getByTestId('demo-job-completed'));
    expect(handleSimulate).toHaveBeenCalledWith('completed');

    await userEvent.click(screen.getByTestId('demo-chat-message'));
    expect(handleSimulate).toHaveBeenCalledWith('chat');

    await userEvent.click(screen.getByTestId('demo-payment-released'));
    expect(handleSimulate).toHaveBeenCalledWith('payment');

    await userEvent.click(screen.getByTestId('demo-reset'));
    expect(handleReset).toHaveBeenCalledTimes(1);
  });
});
