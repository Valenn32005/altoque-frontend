import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { TypingIndicator } from './TypingIndicator';

describe('TypingIndicator', () => {
  it('renders status container with accessible label', () => {
    render(<TypingIndicator />);
    const status = screen.getByRole('status');
    expect(status).toHaveAttribute('aria-label', 'El asistente está escribiendo');
    expect(screen.getByText('El asistente está escribiendo...')).toBeInTheDocument();
  });
});
