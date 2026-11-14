import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { SettlementStatus } from '../../types/settlement';
import {
  SETTLEMENT_STATUS_BADGE_STYLES,
  SETTLEMENT_STATUS_LABELS,
  SettlementStatusBadge,
} from './SettlementStatusBadge';

const CASES: readonly [SettlementStatus, string, string][] = [
  ['TRANSFERRED', 'Transferida', 'bg-brand-blue-tint text-brand-blue-dark'],
  ['PENDING_TRANSFER', 'Sin transferir', 'bg-brand-warning-tint text-brand-warning-ink'],
  ['PENDING', 'Pendiente', 'bg-brand-warning-tint text-brand-warning-ink'],
];

describe('SettlementStatusBadge (colores de profesional: tabla del spec)', () => {
  it.each(CASES)('muestra %s como "%s" con los tokens definidos', (status, label, classes) => {
    render(<SettlementStatusBadge status={status} />);

    const badge = screen.getByTestId('settlement-status-badge');
    expect(badge).toHaveTextContent(label);
    for (const token of classes.split(' ')) {
      expect(badge).toHaveClass(token);
    }
  });

  it('no usa el verde de marca en pantallas de profesional', () => {
    for (const status of Object.keys(SETTLEMENT_STATUS_LABELS) as SettlementStatus[]) {
      expect(SETTLEMENT_STATUS_BADGE_STYLES[status]).not.toMatch(/brand-green|green-/);
    }
  });
});
