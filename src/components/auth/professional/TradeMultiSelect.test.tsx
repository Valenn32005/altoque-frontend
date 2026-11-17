import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { Trade } from '../../../types/auth';
import { TradeMultiSelect } from './TradeMultiSelect';

const trades = [
  { code: 'electricidad', name: 'Electricidad', active: true },
  { code: 'plomeria', name: 'Plomería', active: true },
  { code: 'gas', name: 'Gas', active: true },
] as unknown as Trade[];

describe('TradeMultiSelect — límite por plan (US 30)', () => {
  it('deshabilita las opciones no seleccionadas al alcanzar maxTrades', async () => {
    const user = userEvent.setup();
    const onToggle = vi.fn();
    render(
      <TradeMultiSelect
        trades={trades}
        selectedCodes={['electricidad', 'plomeria']}
        status="success"
        error={null}
        maxTrades={2}
        onToggle={onToggle}
        onRetry={vi.fn()}
      />,
    );

    await user.click(screen.getByRole('button', { name: /Elegí tus oficios|Electricidad|Plomería/ }));
    const checkboxes = screen.getAllByRole('checkbox');
    expect(checkboxes).toHaveLength(3);
    expect(checkboxes.filter((box) => (box as HTMLInputElement).checked)).toHaveLength(2);
    expect(checkboxes.filter((box) => !(box as HTMLInputElement).disabled)).toHaveLength(2);
  });

  it('no limita nada cuando maxTrades es null (Plan Pro/Max)', async () => {
    const user = userEvent.setup();
    render(
      <TradeMultiSelect
        trades={trades}
        selectedCodes={['electricidad', 'plomeria']}
        status="success"
        error={null}
        maxTrades={null}
        onToggle={vi.fn()}
        onRetry={vi.fn()}
      />,
    );
    await user.click(screen.getByRole('button', { name: /Electricidad|Plomería|Elegí tus oficios/ }));
    expect(screen.getAllByRole('checkbox').every((box) => !(box as HTMLInputElement).disabled)).toBe(true);
  });
});
