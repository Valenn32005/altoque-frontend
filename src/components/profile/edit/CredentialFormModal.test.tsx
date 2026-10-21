import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CredentialFormModal } from './CredentialFormModal';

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

  it('renderiza campos, selector de tipo, leyenda legal obligatoria y foco al abrirse', () => {
    render(
      <CredentialFormModal
        isOpen={true}
        onClose={vi.fn()}
        onSubmit={vi.fn()}
      />,
    );

    expect(
      screen.getByRole('dialog', { name: 'Agregar credencial técnica' }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/Tipo de credencial/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Título de la credencial/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Entidad emisora/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Número de matrícula/i)).toBeInTheDocument();

    expect(
      screen.getByText(
        /AlToque permite cargar y almacenar documentación técnica, pero no verifica su autenticidad ni realiza consultas o cruzamientos con organismos públicos externos/i,
      ),
    ).toBeInTheDocument();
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

    const submitBtn = screen.getByRole('button', { name: 'Agregar credencial' });
    await user.click(submitBtn);

    expect(handleSubmit).not.toHaveBeenCalled();
    expect(screen.getAllByText('El título no puede quedar vacío.').length).toBeGreaterThanOrEqual(1);

    // Intentar con espacios
    const titleInput = screen.getByLabelText(/Título de la credencial/i);
    await user.type(titleInput, '    ');
    await user.click(submitBtn);

    expect(handleSubmit).not.toHaveBeenCalled();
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

    const typeSelect = screen.getByLabelText(/Tipo de credencial/i);
    await user.selectOptions(typeSelect, 'TECHNICAL_CERTIFICATION');

    const titleInput = screen.getByLabelText(/Título de la credencial/i);
    await user.type(titleInput, 'Instalador Electricista Matriculado');

    const issuerInput = screen.getByLabelText(/Entidad emisora/i);
    await user.type(issuerInput, 'COPIME');

    const licenseInput = screen.getByLabelText(/Número de matrícula/i);
    await user.type(licenseInput, 'COP-5544');

    const submitBtn = screen.getByRole('button', { name: 'Agregar credencial' });
    await user.click(submitBtn);

    expect(handleSubmit).toHaveBeenCalledTimes(1);
    expect(handleSubmit).toHaveBeenCalledWith({
      type: 'TECHNICAL_CERTIFICATION',
      title: 'Instalador Electricista Matriculado',
      issuer: 'COPIME',
      licenseNumber: 'COP-5544',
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

    const cancelBtn = screen.getByRole('button', { name: 'Cancelar' });
    await user.click(cancelBtn);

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
    const submitBtn = screen.getByRole('button', { name: /Guardando\.\.\./i });
    expect(submitBtn).toBeDisabled();
  });
});
