import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { IdentityPrivacyNotice } from './IdentityPrivacyNotice';

describe('IdentityPrivacyNotice', () => {
  it('muestra el aviso de privacidad exacto', () => {
    render(<IdentityPrivacyNotice />);
    expect(
      screen.getByText(
        'Tus fotos son privadas: no se muestran en tu perfil público y se eliminan del sistema al finalizar la verificación. Solo se usan para validar tu identidad.'
      )
    ).toBeInTheDocument();
  });
});
