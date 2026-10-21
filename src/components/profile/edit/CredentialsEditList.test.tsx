import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CredentialsEditList } from './CredentialsEditList';
import type { Credential } from '../../../types/professional';

const mockCredentials: Credential[] = [
  {
    id: 'cred-1',
    type: 'OFFICIAL_LICENSE',
    title: 'Matrícula Nacional Gasista de 1ra Categoría',
    issuer: 'ENARGAS',
    licenseNumber: 'MN-48291',
    isVerified: true,
  },
  {
    id: 'cred-2',
    type: 'SWORN_STATEMENT',
    title: 'Declaración de Trabajo Seguro',
    issuer: null,
    licenseNumber: null,
    isVerified: true,
  },
];

describe('CredentialsEditList', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renderiza la lista de credenciales con datos completos y parciales', () => {
    render(<CredentialsEditList credentials={mockCredentials} />);

    expect(screen.getByText('Matrícula Nacional Gasista de 1ra Categoría')).toBeInTheDocument();
    expect(screen.getByText(/ENARGAS/)).toBeInTheDocument();
    expect(screen.getByText(/MN-48291/)).toBeInTheDocument();

    expect(screen.getByText('Declaración de Trabajo Seguro')).toBeInTheDocument();
    expect(screen.getByText(/Declaración jurada/)).toBeInTheDocument();
  });

  it('renderiza botones de acción "Subir o reemplazar documento" y "Ver documento"', () => {
    const handleUpload = vi.fn();
    const handleView = vi.fn();

    render(
      <CredentialsEditList
        credentials={mockCredentials}
        onUploadDocumentClick={handleUpload}
        onViewDocumentClick={handleView}
      />,
    );

    const uploadBtns = screen.getAllByRole('button', {
      name: /Subir o reemplazar documento/i,
    });
    expect(uploadBtns).toHaveLength(2);

    const viewBtns = screen.getAllByRole('button', {
      name: /Ver documento/i,
    });
    expect(viewBtns).toHaveLength(2);

    fireEvent.click(uploadBtns[0]);
    expect(handleUpload).toHaveBeenCalledWith(mockCredentials[0]);

    fireEvent.click(viewBtns[1]);
    expect(handleView).toHaveBeenCalledWith(mockCredentials[1]);
  });

  it('llama al callback onAddCredentialClick al presionar "Agregar credencial"', () => {
    const handleAdd = vi.fn();

    render(
      <CredentialsEditList
        credentials={mockCredentials}
        onAddCredentialClick={handleAdd}
      />,
    );

    const addBtn = screen.getByRole('button', { name: /Agregar credencial/i });
    fireEvent.click(addBtn);

    expect(handleAdd).toHaveBeenCalledTimes(1);
  });

  it('muestra la leyenda legal obligatoria y NUNCA muestra "Verificada"', () => {
    render(<CredentialsEditList credentials={mockCredentials} />);

    expect(
      screen.getByText(
        /AlToque permite cargar y almacenar documentación técnica, pero no verifica su autenticidad ni realiza consultas o cruzamientos con organismos públicos externos/i,
      ),
    ).toBeInTheDocument();

    expect(screen.queryByText(/Matrícula oficial verificada/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/^Verificada$/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Pendiente de verificación/i)).not.toBeInTheDocument();
  });

  it('muestra estado vacío cuando la lista de credenciales está vacía manteniendo la leyenda legal', () => {
    render(<CredentialsEditList credentials={[]} />);

    expect(screen.getByText('Sin credenciales registradas.')).toBeInTheDocument();
    expect(
      screen.getByText(
        /AlToque permite cargar y almacenar documentación técnica, pero no verifica su autenticidad ni realiza consultas o cruzamientos con organismos públicos externos/i,
      ),
    ).toBeInTheDocument();
  });
});
