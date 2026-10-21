import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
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
  it('muestra la credencial declarada con emisor y número', () => {
    render(<CredentialsCard credentials={[officialLicense]} />);

    expect(screen.getByText('Matrícula Nacional Gasista de 1ra Categoría')).toBeInTheDocument();
    expect(screen.getByText(/ENARGAS/)).toBeInTheDocument();
    expect(screen.getByText(/MN-48291/)).toBeInTheDocument();
  });

  it('no menciona validación ni verificación por parte de AlToque', () => {
    render(<CredentialsCard credentials={[officialLicense]} />);

    expect(screen.queryByText(/Matrícula oficial verificada/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Matrícula verificada/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Pendiente de verificación/i)).not.toBeInTheDocument();
    expect(
      screen.getByText(/AlToque no las valida ni certifica su autenticidad/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /AlToque permite cargar y almacenar documentación técnica, pero no verifica su autenticidad ni realiza consultas o cruzamientos con organismos públicos externos/,
      ),
    ).toBeInTheDocument();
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
    expect(screen.queryByText(/Matrícula oficial/)).not.toBeInTheDocument();
  });

  it('muestra un estado vacío sin credenciales', () => {
    render(<CredentialsCard credentials={[]} />);

    expect(screen.getByText('Sin credenciales registradas.')).toBeInTheDocument();
    expect(screen.queryByText(/AlToque no las valida/)).not.toBeInTheDocument();
  });

  it('no renderiza el botón "Ver documento" si no se proporciona onViewDocument', () => {
    render(<CredentialsCard credentials={[officialLicense]} />);

    expect(screen.queryByRole('button', { name: /Ver documento/i })).not.toBeInTheDocument();
  });

  it('renderiza el botón "Ver documento" y llama a onViewDocument con el ID de la credencial', () => {
    const handleViewDocument = vi.fn();

    render(
      <CredentialsCard
        credentials={[officialLicense]}
        professionalPublicId="pro-123"
        onViewDocument={handleViewDocument}
      />,
    );

    const viewBtn = screen.getByRole('button', {
      name: `Ver documento de ${officialLicense.title}`,
    });
    expect(viewBtn).toBeInTheDocument();

    fireEvent.click(viewBtn);

    expect(handleViewDocument).toHaveBeenCalledTimes(1);
    expect(handleViewDocument).toHaveBeenCalledWith(officialLicense.id);
  });
});
