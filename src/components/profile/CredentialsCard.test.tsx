import { render, screen } from '@testing-library/react';
import { CredentialsCard } from './CredentialsCard';
import type { Credential } from '../../types/professional';

const officialLicense: Credential = {
  id: 'b7c2a10b-58cc-4372-a567-0e02b2c3d480',
  type: 'OFFICIAL_LICENSE',
  title: 'Matrícula Nacional Gasista de 1ra Categoría',
  issuer: 'ENARGAS',
  licenseNumber: 'MN-48291',
  isVerified: true,
};

describe('CredentialsCard', () => {
  it('muestra matrícula oficial verificada con emisor y número', () => {
    render(<CredentialsCard credentials={[officialLicense]} />);

    expect(screen.getByText('Matrícula Nacional Gasista de 1ra Categoría')).toBeInTheDocument();
    expect(screen.getByText(/ENARGAS/)).toBeInTheDocument();
    expect(screen.getByText(/MN-48291/)).toBeInTheDocument();
    expect(screen.getByText('Matrícula verificada')).toBeInTheDocument();
  });

  it('distingue una declaración jurada de una matrícula oficial', () => {
    const swornStatement: Credential = {
      id: 'c8d3b21c-69dd-5483-b678-1f13c3d4e591',
      type: 'SWORN_STATEMENT',
      title: 'Declaración Jurada de Antecedentes y Experiencia',
      issuer: 'Plataforma AlToque',
      licenseNumber: null,
      isVerified: true,
    };

    render(<CredentialsCard credentials={[swornStatement]} />);

    expect(screen.getByText(/Declaración jurada/)).toBeInTheDocument();
    expect(screen.queryByText('Matrícula verificada')).not.toBeInTheDocument();
    expect(screen.queryByText(/Matrícula oficial verificada/)).not.toBeInTheDocument();
  });

  it('no muestra insignia de matrícula verificada si la credencial no fue validada', () => {
    render(<CredentialsCard credentials={[{ ...officialLicense, isVerified: false }]} />);

    expect(screen.queryByText('Matrícula verificada')).not.toBeInTheDocument();
    expect(screen.getByText('Pendiente de verificación')).toBeInTheDocument();
  });

  it('muestra un estado vacío sin credenciales', () => {
    render(<CredentialsCard credentials={[]} />);

    expect(screen.getByText('Sin credenciales registradas.')).toBeInTheDocument();
  });
});
