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
});
