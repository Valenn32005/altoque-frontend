import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { AssistantChatWidget } from './AssistantChatWidget';
import * as useAssistantChatModule from '../../hooks/useAssistantChat';

describe('AssistantChatWidget', () => {
  const mockResetChat = vi.fn();
  const mockSendMessage = vi.fn();
  const mockRetryLastMessage = vi.fn();
  const mockOnClose = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    window.HTMLElement.prototype.scrollIntoView = vi.fn();

    vi.spyOn(useAssistantChatModule, 'useAssistantChat').mockReturnValue({
      messages: [],
      isProcessing: false,
      error: null,
      sendMessage: mockSendMessage,
      retryLastMessage: mockRetryLastMessage,
      resetChat: mockResetChat,
    });
  });

  it('renders nothing when isOpen is false', () => {
    const { container } = render(
      <AssistantChatWidget requestId={1} isOpen={false} onClose={mockOnClose} />
    );
    expect(container).toBeEmptyDOMElement();
  });

  it('renders dialog when isOpen is true and shows initial empty state with quick prompts', () => {
    render(
      <AssistantChatWidget requestId={1} isOpen={true} onClose={mockOnClose} />
    );

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('Asistente de cotizaciones')).toBeInTheDocument();
    expect(
      screen.getByText('Solo cotizaciones de esta solicitud')
    ).toBeInTheDocument();
    expect(screen.getByText('¿Cuál es la más económica?')).toBeInTheDocument();
  });

  it('permite redimensionar el panel arrastrando el tirador', () => {
    render(
      <AssistantChatWidget requestId={1} isOpen={true} onClose={mockOnClose} />
    );
    const handle = screen.getByTestId('assistant-resize-handle');
    const dialog = screen.getByRole('dialog');
    handle.setPointerCapture = vi.fn();
    handle.hasPointerCapture = vi.fn().mockReturnValue(false);
    expect((dialog.getAttribute('style') ?? '')).toContain('390px');

    fireEvent.pointerDown(handle, { pointerId: 1, clientX: 500, clientY: 400 });
    fireEvent.pointerMove(handle, { pointerId: 1, clientX: 450, clientY: 350 });
    fireEvent.pointerUp(handle, { pointerId: 1 });

    expect((dialog.getAttribute('style') ?? '')).toContain('440px');
    expect((dialog.getAttribute('style') ?? '')).toContain('630px');

    fireEvent.doubleClick(handle);
    expect((dialog.getAttribute('style') ?? '')).toContain('390px');
  });

  it('calls resetChat and onClose when close button is clicked', () => {
    render(
      <AssistantChatWidget requestId={1} isOpen={true} onClose={mockOnClose} />
    );

    const closeBtn = screen.getByRole('button', { name: /Cerrar asistente/i });
    fireEvent.click(closeBtn);

    expect(mockResetChat).toHaveBeenCalledTimes(1);
    expect(mockOnClose).toHaveBeenCalledTimes(1);
  });

  it('resets the chat when closed from the floating trigger (isOpen becomes false)', () => {
    const { rerender } = render(
      <AssistantChatWidget requestId={1} isOpen={true} onClose={mockOnClose} />
    );

    rerender(
      <AssistantChatWidget requestId={1} isOpen={false} onClose={mockOnClose} />
    );

    expect(mockResetChat).toHaveBeenCalled();
  });

  it('sends prompt when quick suggestion button is clicked', () => {
    render(
      <AssistantChatWidget requestId={1} isOpen={true} onClose={mockOnClose} />
    );

    const quickBtn = screen.getByText('¿Cuál es la más económica?');
    fireEvent.click(quickBtn);

    expect(mockSendMessage).toHaveBeenCalledWith('¿Cuál es la más económica?');
  });

  it('exposes the conversation as a polite live region', () => {
    render(
      <AssistantChatWidget requestId={1} isOpen={true} onClose={mockOnClose} />
    );

    const log = screen.getByRole('log', { name: /Conversación con el asistente/i });
    expect(log).toHaveAttribute('aria-live', 'polite');
  });

  it('focuses the input on open and restores focus to the trigger on close', () => {
    const trigger = document.createElement('button');
    trigger.textContent = 'Abrir asistente';
    document.body.appendChild(trigger);
    trigger.focus();

    const { rerender } = render(
      <AssistantChatWidget requestId={1} isOpen={true} onClose={mockOnClose} />
    );

    const textarea = screen.getByLabelText(/Mensaje para el asistente/i);
    expect(textarea).toHaveFocus();

    rerender(
      <AssistantChatWidget requestId={1} isOpen={false} onClose={mockOnClose} />
    );

    expect(trigger).toHaveFocus();
    trigger.remove();
  });

  it('closes on Escape', () => {
    render(
      <AssistantChatWidget requestId={1} isOpen={true} onClose={mockOnClose} />
    );

    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });

    expect(mockResetChat).toHaveBeenCalled();
    expect(mockOnClose).toHaveBeenCalledTimes(1);
  });

  it('keeps keyboard focus inside the dialog when tabbing from the first element', () => {
    render(
      <AssistantChatWidget requestId={1} isOpen={true} onClose={mockOnClose} />
    );

    const closeBtn = screen.getByRole('button', { name: /Cerrar asistente/i });
    closeBtn.focus();
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Tab', shiftKey: true });

    expect(screen.getByLabelText(/Mensaje para el asistente/i)).toHaveFocus();
  });
});
