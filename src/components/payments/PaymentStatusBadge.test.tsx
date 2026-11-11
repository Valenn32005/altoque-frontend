import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { PaymentStatus } from '../../types/payment';
import { PAYMENT_STATUS_BADGE_STYLES, PAYMENT_STATUS_LABELS, PaymentStatusBadge } from './PaymentStatusBadge';

const CASES: readonly [PaymentStatus, string, string][] = [
  ['RETAINED', 'Retenido', 'bg-brand-green-tint text-brand-green-dark'],
  ['PENDING_RELEASE', 'Pendiente de liberación', 'bg-amber-100 text-amber-800'],
  ['CREDITED', 'Acreditado', 'bg-brand-green text-white'],
  ['REFUNDED', 'Reembolsado', 'bg-brand-line text-brand-ink'],
];

describe('PaymentStatusBadge (colores de cliente: tabla del spec)', () => {
  it.each(CASES)('muestra %s como "%s" con los tokens definidos', (status, label, classes) => {
    render(<PaymentStatusBadge status={status} />);

    const badge = screen.getByTestId('payment-status-badge');
    expect(badge).toHaveTextContent(label);
    for (const token of classes.split(' ')) {
      expect(badge).toHaveClass(token);
    }
  });

  it('no usa azul de marca ni morado en ningún estado (pantallas de cliente)', () => {
    for (const status of Object.keys(PAYMENT_STATUS_LABELS) as PaymentStatus[]) {
      expect(PAYMENT_STATUS_BADGE_STYLES[status]).not.toMatch(/blue|purple|violet|indigo/);
    }
  });
});
