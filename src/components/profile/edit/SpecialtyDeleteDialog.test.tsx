import { useState } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SpecialtyDeleteDialog } from './SpecialtyDeleteDialog';
import type { Specialty } from '../../../types/professional';

const mockSpecialty: Specialty = {
  id: 'sp-101',
  name: 'Instalación de calefacción',
  tradeName: 'Gas',
};

interface HarnessProps {
  readonly isDeleting?: boolean;
  readonly onCancel?: () => void;
  readonly onConfirm?: () => void;
}

function DialogHarness({
  isDeleting = false,
  onCancel = vi.fn(),
  onConfirm = vi.fn(),
}: HarnessProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div>
      <button type="button" onClick={() => setIsOpen(true)}>
        Abrir diálogo
      </button>
      {isOpen && (
        <SpecialtyDeleteDialog
          specialty={mockSpecialty}
          isDeleting={isDeleting}
          onCancel={() => {
            onCancel();
            setIsOpen(false);
          }}
          onConfirm={onConfirm}
        />
      )}
    </div>
  );
}

describe('SpecialtyDeleteDialog', () => {
  it('muestra el nombre de la especialidad, el texto de advertencia requerido y enfoca Cancelar al abrirse', () => {
    render(<DialogHarness />);

    fireEvent.click(screen.getByRole('button', { name: 'Abrir diálogo' }));

    expect(screen.getByRole('dialog', { name: 'Quitar especialidad' })).toBeInTheDocument();
    expect(screen.getByText('Instalación de calefacción')).toBeInTheDocument();
    expect(
      screen.getByText(
        /Al no contar con catálogo público de especialidades, no podrás volver a agregarla desde la plataforma\./i,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText((_content, element) => {
        return (
          element?.tagName.toLowerCase() === 'p' &&
          element.textContent?.includes(
            '¿Estás seguro de quitar la especialidad Instalación de calefacción? Al no contar con catálogo público de especialidades, no podrás volver a agregarla desde la plataforma.',
          ) === true
        );
      }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cancelar' })).toHaveFocus();
  });

  it('cancela y restaura el foco al elemento que abrió el diálogo', async () => {
    const onCancel = vi.fn();
    render(<DialogHarness onCancel={onCancel} />);

    const openButton = screen.getByRole('button', { name: 'Abrir diálogo' });
    openButton.focus();
    fireEvent.click(openButton);

    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(openButton).toHaveFocus();
  });

  it('confirma la eliminación al hacer clic en "Quitar especialidad"', () => {
    const onConfirm = vi.fn();
    render(
      <SpecialtyDeleteDialog
        specialty={mockSpecialty}
        isDeleting={false}
        onCancel={vi.fn()}
        onConfirm={onConfirm}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Quitar especialidad' }));

    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('se cierra con Escape invocando onCancel', () => {
    const onCancel = vi.fn();
    render(
      <SpecialtyDeleteDialog
        specialty={mockSpecialty}
        isDeleting={false}
        onCancel={onCancel}
        onConfirm={vi.fn()}
      />,
    );

    fireEvent.keyDown(document, { key: 'Escape' });

    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('deshabilita Cancelar y muestra estado de carga en "Quitar especialidad" mientras se está eliminando', () => {
    render(
      <SpecialtyDeleteDialog
        specialty={mockSpecialty}
        isDeleting={true}
        onCancel={vi.fn()}
        onConfirm={vi.fn()}
      />,
    );

    expect(screen.getByRole('button', { name: 'Cancelar' })).toBeDisabled();
    const confirmBtn = screen.getByRole('button', { name: 'Quitar especialidad' });
    expect(confirmBtn).toBeDisabled();
    expect(confirmBtn).toHaveAttribute('aria-busy', 'true');
  });
});
