import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { StarRatingInput } from './StarRatingInput';

function radioName(stars: number): RegExp {
  return new RegExp(`${stars} ${stars === 1 ? 'estrella' : 'estrellas'}`);
}

/** Harness con estado para verificar el flujo completo controlado. */
function StarRatingHarness({ disabled = false }: { disabled?: boolean }) {
  const [value, setValue] = useState<number | null>(null);
  return (
    <StarRatingInput name="rating-test" value={value} onChange={setValue} disabled={disabled} />
  );
}

describe('StarRatingInput (US 6/7/25)', () => {
  it('renderiza cinco opciones de estrellas', () => {
    render(
      <StarRatingInput name="rating-test" value={null} onChange={vi.fn()} />,
    );

    const group = screen.getByRole('group', {
      name: /calificación.*obligatorio/i,
    });
    expect(group).toBeInTheDocument();
    expect(group).toHaveTextContent('Calificación');
    expect(group).toHaveTextContent('*');
    expect(group).not.toHaveTextContent(/opcional/i);

    for (const stars of [1, 2, 3, 4, 5]) {
      const radio = screen.getByRole('radio', { name: radioName(stars) });
      expect(radio).toBeInTheDocument();
      expect(radio).toHaveAttribute('aria-required', 'true');
    }
  });

  it('notifica y refleja la estrella seleccionada', async () => {
    const user = userEvent.setup();
    render(<StarRatingHarness />);

    await user.click(screen.getByRole('radio', { name: radioName(3) }));

    expect(screen.getByRole('radio', { name: radioName(3) })).toBeChecked();
    expect(screen.getByTestId('star-rating-value-rating-test')).toHaveTextContent('3 / 5');
  });

  it('mantiene seleccionada la estrella elegida', () => {
    render(
      <StarRatingInput name="rating-test" value={4} onChange={vi.fn()} />,
    );

    expect(screen.getByRole('radio', { name: radioName(4) })).toBeChecked();
    expect(screen.getByRole('radio', { name: radioName(5) })).not.toBeChecked();
  });

  it('deshabilita las estrellas cuando se pide', () => {
    render(
      <StarRatingInput name="rating-test" value={null} onChange={vi.fn()} disabled />,
    );

    for (const stars of [1, 2, 3, 4, 5]) {
      expect(screen.getByRole('radio', { name: radioName(stars) })).toBeDisabled();
    }
  });
});
