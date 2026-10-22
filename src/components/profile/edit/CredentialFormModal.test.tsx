import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CredentialFormModal } from './CredentialFormModal';
import type { Credential } from '../../../types/professional';

const editingCredential: Credential = {
  id: 'cred-1',
  type: 'OFFICIAL_LICENSE',
  title: 'Matrícula COPIME',
  issuer: 'COPIME',
  licenseNumber: 'COP-9876',
  year: 2018,
  isVerified: true,
};

describe('CredentialFormModal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('no renderiza nada cuando isOpen es false', () => {
    render(
      <CredentialFormModal
        isOpen={false}
        onClose={vi.fn()}
        onSubmit={vi.fn()}
      />,
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('renderiza campos, selector de tipo y año al abrirse', () => {
    render(
      <CredentialFormModal
        isOpen={true}
        onClose={vi.fn()}
        onSubmit={vi.fn()}
      />,
    );

    expect(
      screen.getByRole('dialog', { name: 'Agregar certificación o matrícula' }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/Tipo de acreditación/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Título de la certificación/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Entidad emisora/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Número de matrícula/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Año de emisión/i)).toBeInTheDocument();
  });

  it('precarga los datos y permite guardar cambios en modo edición', async () => {
    const user = userEvent.setup();
    const handleSubmit = vi.fn().mockResolvedValue(true);
    const handleClose = vi.fn();

    render(
      <CredentialFormModal
        isOpen={true}
        credential={editingCredential}
        onClose={handleClose}
        onSubmit={handleSubmit}
      />,
    );

    expect(
      screen.getByRole('dialog', { name: 'Editar certificación o matrícula' }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/Título de la certificación/i)).toHaveValue(
      'Matrícula COPIME',
    );
    expect(screen.getByLabelText(/Año de emisión/i)).toHaveValue(2018);

    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    expect(handleSubmit).toHaveBeenCalledWith({
      type: 'OFFICIAL_LICENSE',
      title: 'Matrícula COPIME',
      issuer: 'COPIME',
      licenseNumber: 'COP-9876',
      year: 2018,
    });
    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  it('bloquea el submit y muestra error si el título está vacío o contiene solo espacios', async () => {
    const user = userEvent.setup();
    const handleSubmit = vi.fn();

    render(
      <CredentialFormModal
        isOpen={true}
        onClose={vi.fn()}
        onSubmit={handleSubmit}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Agregar acreditación' }));

    expect(handleSubmit).not.toHaveBeenCalled();
    expect(screen.getAllByText('El título no puede quedar vacío.').length).toBeGreaterThanOrEqual(1);

    const titleInput = screen.getByLabelText(/Título de la certificación/i);
    await user.type(titleInput, '    ');
    await user.click(screen.getByRole('button', { name: 'Agregar acreditación' }));

    expect(handleSubmit).not.toHaveBeenCalled();
  });

  it('rechaza un año fuera de rango', async () => {
    const user = userEvent.setup();
    const handleSubmit = vi.fn();

    render(
      <CredentialFormModal
        isOpen={true}
        onClose={vi.fn()}
        onSubmit={handleSubmit}
      />,
    );

    await user.type(screen.getByLabelText(/Título de la certificación/i), 'Certificación');
    await user.type(screen.getByLabelText(/Año de emisión/i), '1800');
    await user.click(screen.getByRole('button', { name: 'Agregar acreditación' }));

    expect(handleSubmit).not.toHaveBeenCalled();
    expect(
      screen.getAllByText(/El año debe ser un número entero entre 1900 y 2100/).length,
    ).toBeGreaterThanOrEqual(1);
  });

  it('envía el payload en camelCase con los datos ingresados', async () => {
    const user = userEvent.setup();
    const handleSubmit = vi.fn().mockResolvedValue(true);
    const handleClose = vi.fn();

    render(
      <CredentialFormModal
        isOpen={true}
        onClose={handleClose}
        onSubmit={handleSubmit}
      />,
    );

    await user.selectOptions(
      screen.getByLabelText(/Tipo de acreditación/i),
      'TECHNICAL_CERTIFICATION',
    );
    await user.type(
      screen.getByLabelText(/Título de la certificación/i),
      'Instalador Electricista Matriculado',
    );
    await user.type(screen.getByLabelText(/Entidad emisora/i), 'COPIME');
    await user.type(screen.getByLabelText(/Número de matrícula/i), 'COP-5544');
    await user.type(screen.getByLabelText(/Año de emisión/i), '2024');

    await user.click(screen.getByRole('button', { name: 'Agregar acreditación' }));

    expect(handleSubmit).toHaveBeenCalledTimes(1);
    expect(handleSubmit).toHaveBeenCalledWith({
      type: 'TECHNICAL_CERTIFICATION',
      title: 'Instalador Electricista Matriculado',
      issuer: 'COPIME',
      licenseNumber: 'COP-5544',
      year: 2024,
    });
    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  it('cierra el diálogo al hacer clic en Cancelar', async () => {
    const user = userEvent.setup();
    const handleClose = vi.fn();

    render(
      <CredentialFormModal
        isOpen={true}
        onClose={handleClose}
        onSubmit={vi.fn()}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  it('se cierra con Escape invocando onClose', () => {
    const handleClose = vi.fn();

    render(
      <CredentialFormModal
        isOpen={true}
        onClose={handleClose}
        onSubmit={vi.fn()}
      />,
    );

    fireEvent.keyDown(document, { key: 'Escape' });

    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  it('deshabilita los botones y muestra estado de carga durante el submit', () => {
    render(
      <CredentialFormModal
        isOpen={true}
        isSubmitting={true}
        onClose={vi.fn()}
        onSubmit={vi.fn()}
      />,
    );

    expect(screen.getByRole('button', { name: 'Cancelar' })).toBeDisabled();
    expect(screen.getByRole('button', { name: /Guardando\.\.\./i })).toBeDisabled();
  });
});
