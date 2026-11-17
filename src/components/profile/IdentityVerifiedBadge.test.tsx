import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { IdentityVerifiedBadge } from './IdentityVerifiedBadge';

describe('IdentityVerifiedBadge', () => {
  it('se muestra solo si identityVerified es true', () => {
    render(<IdentityVerifiedBadge identityVerified />);
    expect(screen.getByLabelText('Cuenta con identidad verificada')).toHaveTextContent(
      'Identidad verificada',
    );
  });

  it.each([false, null, undefined])('no se muestra con %s', (value) => {
    const { container } = render(<IdentityVerifiedBadge identityVerified={value} />);
    expect(container).toBeEmptyDOMElement();
  });
});
