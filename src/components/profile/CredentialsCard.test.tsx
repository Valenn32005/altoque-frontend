import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CredentialsCard } from './CredentialsCard';
import type { Credential } from '../../types/professional';

const officialLicense: Credential = {
  id: 'b7c2a10b-58cc-4372-a567-0e02b2c3d480',
  type: 'OFFICIAL_LICENSE',
  title: 'Matrícula Nacional Gasista de 1ra Categoría',
  issuer: 'ENARGAS',
  licenseNumber: 'MN-48291',
  year: 2019,
  isVerified: true,
};

describe('CredentialsCard', () => {
  it('muestra la certificación o matrícula como tarjeta de texto con emisor, número y año', () => {
    render(<CredentialsCard credentials={[officialLicense]} />);

    expect(screen.getByText('Matrícula Nacional Gasista de 1ra Categoría')).toBeInTheDocument();
    expect(screen.getByText('Matrícula oficial')).toBeInTheDocument();
    expect(screen.getByText(/Entidad emisora: ENARGAS/)).toBeInTheDocument();
    expect(screen.getByText(/N.º de matrícula: MN-48291/)).toBeInTheDocument();
    expect(screen.getByText(/Año: 2019/)).toBeInTheDocument();
  });

  it('muestra el aviso explicativo exacto junto al título de la sección', () => {
    render(<CredentialsCard credentials={[officialLicense]} />);

    expect(
      screen.getByRole('heading', { name: 'Certificaciones y matrículas' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        'Información y documentos provistos directamente por el profesional. AlToque no verifica ni valida la autenticidad de estas acreditaciones.',
      ),
    ).toBeInTheDocument();
  });

  it('no expone verificaciones ni botones para ver documentos', () => {
    render(<CredentialsCard credentials={[officialLicense]} />);

    expect(screen.queryByText(/Matrícula oficial verificada/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Pendiente de verificación/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('muestra un estado vacío sin certificaciones ni matrículas', () => {
    render(<CredentialsCard credentials={[]} />);

    expect(
      screen.getByText('Sin certificaciones ni matrículas registradas.'),
    ).toBeInTheDocument();
  });
});
