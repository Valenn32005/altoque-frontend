import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { BillingCycleToggle } from './BillingCycleToggle';

describe('BillingCycleToggle', () => {
  it('muestra la etiqueta anual literal y reporta el cambio', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<BillingCycleToggle value="MENSUAL" onChange={onChange} />);

    expect(screen.getByRole('radio', { name: 'Mensual' })).toHaveAttribute('aria-checked', 'true');
    const annual = screen.getByRole('radio', { name: 'Anual (Ahorrá 20%)' });
    await user.click(annual);
    expect(onChange).toHaveBeenCalledWith('ANUAL');
  });
});
