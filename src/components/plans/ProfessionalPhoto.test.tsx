import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ProfessionalPhoto } from './ProfessionalPhoto';

describe('ProfessionalPhoto', () => {
  it('muestra ambas insignias sobre la foto: plan y identidad verificada', () => {
    render(
      <ProfessionalPhoto badge="MAX" identityVerified>
        <img alt="foto" />
      </ProfessionalPhoto>,
    );

    expect(screen.getByRole('img', { name: 'Profesional MAX' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Identidad verificada' })).toBeInTheDocument();
    expect(screen.getByTestId('photo-verified-badge').className).toMatch(/bg-brand-blue/);
  });

  it('sin insignias devuelve solo la foto', () => {
    render(
      <ProfessionalPhoto badge={null} identityVerified={false}>
        <img alt="foto" />
      </ProfessionalPhoto>,
    );

    expect(screen.queryByTestId('photo-plan-badge')).not.toBeInTheDocument();
    expect(screen.queryByTestId('photo-verified-badge')).not.toBeInTheDocument();
    expect(screen.getByAltText('foto')).toBeInTheDocument();
  });

  it('muestra solo la que corresponde', () => {
    render(
      <ProfessionalPhoto badge="PRO" identityVerified={null}>
        <img alt="foto" />
      </ProfessionalPhoto>,
    );

    expect(screen.getByRole('img', { name: 'Profesional PRO' })).toBeInTheDocument();
    expect(screen.queryByTestId('photo-verified-badge')).not.toBeInTheDocument();
  });
});
