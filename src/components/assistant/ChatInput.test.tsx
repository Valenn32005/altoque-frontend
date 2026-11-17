import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ChatInput } from './ChatInput';

describe('ChatInput', () => {
  it('disables submit button when text is empty or only whitespace', () => {
    render(<ChatInput onSendMessage={vi.fn()} isProcessing={false} />);
    const submitBtn = screen.getByRole('button', { name: /Enviar/i });
    expect(submitBtn).toBeDisabled();

    const textarea = screen.getByLabelText(/Mensaje para el asistente/i);
    fireEvent.change(textarea, { target: { value: '    ' } });
    expect(submitBtn).toBeDisabled();
  });

  it('submits message on click when valid', () => {
    const onSend = vi.fn();
    render(<ChatInput onSendMessage={onSend} isProcessing={false} />);

    const textarea = screen.getByLabelText(/Mensaje para el asistente/i);
    fireEvent.change(textarea, { target: { value: '¿Cuál conviene más?' } });

    const submitBtn = screen.getByRole('button', { name: /Enviar/i });
    expect(submitBtn).toBeEnabled();

    fireEvent.click(submitBtn);
    expect(onSend).toHaveBeenCalledWith('¿Cuál conviene más?');
    expect(textarea).toHaveValue('');
  });

  it('submits on Enter and allows Shift+Enter for newlines', () => {
    const onSend = vi.fn();
    render(<ChatInput onSendMessage={onSend} isProcessing={false} />);

    const textarea = screen.getByLabelText(/Mensaje para el asistente/i);
    fireEvent.change(textarea, { target: { value: 'Primera línea' } });

    // Shift + Enter should not submit
    fireEvent.keyDown(textarea, { key: 'Enter', shiftKey: true });
    expect(onSend).not.toHaveBeenCalled();

    // Enter without Shift should submit
    fireEvent.keyDown(textarea, { key: 'Enter', shiftKey: false });
    expect(onSend).toHaveBeenCalledWith('Primera línea');
  });

  it('disables textarea and button during isProcessing', () => {
    render(<ChatInput onSendMessage={vi.fn()} isProcessing={true} />);
    const textarea = screen.getByLabelText(/Mensaje para el asistente/i);
    const submitBtn = screen.getByRole('button', { name: /Enviar/i });

    expect(textarea).toBeDisabled();
    expect(submitBtn).toBeDisabled();
  });
});
