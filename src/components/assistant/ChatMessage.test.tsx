import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ChatMessage } from './ChatMessage';
import { type AssistantChatMessage } from '../../types/assistantChat';

describe('ChatMessage', () => {
  it('renders user message aligned correctly without cards', () => {
    const userMsg: AssistantChatMessage = {
      id: 'm1',
      role: 'user',
      content: '¿Cuál es la propuesta más barata?',
      status: 'delivered',
      timestamp: Date.now(),
    };

    render(<ChatMessage message={userMsg} />);
    expect(screen.getByText('¿Cuál es la propuesta más barata?')).toBeInTheDocument();
    expect(screen.queryByTestId(/assistant-quotation-card/)).not.toBeInTheDocument();
  });

  it('renders assistant message with QuotationCard', () => {
    const assistantMsg: AssistantChatMessage = {
      id: 'm2',
      role: 'assistant',
      content: 'Te sugiero esta propuesta:',
      status: 'delivered',
      quotationCards: [
        {
          quotationId: 99,
          professionalName: 'Martín Fierro',
          amount: 22000,
          estimatedDays: 2,
          rating: 4.9,
          hasDocumentation: true,
        },
      ],
      timestamp: Date.now(),
    };

    render(<ChatMessage message={assistantMsg} />);
    expect(screen.getByText('Te sugiero esta propuesta:')).toBeInTheDocument();
    expect(screen.getByText('Martín Fierro')).toBeInTheDocument();
  });

  it('renders assistant markdown as plain text', () => {
    const assistantMsg: AssistantChatMessage = {
      id: 'm4',
      role: 'assistant',
      content: '**Juan Pérez** es la opción más económica.\n- Plazo: 2 días',
      status: 'delivered',
      timestamp: Date.now(),
    };

    render(<ChatMessage message={assistantMsg} />);

    expect(
      screen.getByText(/Juan Pérez es la opción más económica/)
    ).toBeInTheDocument();
    expect(screen.queryByText(/\*\*/)).not.toBeInTheDocument();
  });

  it('renders error indicator and triggers onRetry callback', () => {
    const errorMsg: AssistantChatMessage = {
      id: 'm3',
      role: 'user',
      content: 'Pregunta fallida',
      status: 'error',
      errorMessage: 'Error 503 temporal',
      timestamp: Date.now(),
    };

    const onRetry = vi.fn();
    render(<ChatMessage message={errorMsg} onRetry={onRetry} />);

    expect(screen.getByText('Error 503 temporal')).toBeInTheDocument();
    const retryBtn = screen.getByRole('button', { name: /Reintentar/i });
    fireEvent.click(retryBtn);

    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
