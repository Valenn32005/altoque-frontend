import { useState } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { vi } from 'vitest';
import { DeleteConfirmationDialog } from './DeleteConfirmationDialog';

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
        <DeleteConfirmationDialog
          target={{ kind: 'work', workTitle: 'Instalación de termotanque' }}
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

describe('DeleteConfirmationDialog', () => {
  it('muestra el nombre del trabajo y enfoca Cancelar al abrirse', () => {
    render(<DialogHarness />);

    fireEvent.click(screen.getByRole('button', { name: 'Abrir diálogo' }));

    expect(screen.getByRole('dialog', { name: 'Eliminar trabajo' })).toBeInTheDocument();
    expect(screen.getByText('Instalación de termotanque')).toBeInTheDocument();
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

  it('confirma la eliminación', () => {
    const onConfirm = vi.fn();
    render(
      <DeleteConfirmationDialog
        target={{ kind: 'work', workTitle: 'Trabajo' }}
        isDeleting={false}
        onCancel={vi.fn()}
        onConfirm={onConfirm}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Eliminar' }));

    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('se cierra con Escape', () => {
    const onCancel = vi.fn();
    render(
      <DeleteConfirmationDialog
        target={{ kind: 'work', workTitle: 'Trabajo' }}
        isDeleting={false}
        onCancel={onCancel}
        onConfirm={vi.fn()}
      />,
    );

    fireEvent.keyDown(document, { key: 'Escape' });

    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('deshabilita la confirmación mientras se está eliminando', () => {
    render(
      <DeleteConfirmationDialog
        target={{ kind: 'work', workTitle: 'Trabajo' }}
        isDeleting
        onCancel={vi.fn()}
        onConfirm={vi.fn()}
      />,
    );

    const confirmButton = screen.getByRole('button', { name: 'Eliminar' });

    expect(confirmButton).toBeDisabled();
    expect(confirmButton).toHaveAttribute('aria-busy', 'true');
  });

  it('usa un texto de reemplazo cuando el trabajo no tiene título', () => {
    render(
      <DeleteConfirmationDialog
        target={{ kind: 'work', workTitle: null }}
        isDeleting={false}
        onCancel={vi.fn()}
        onConfirm={vi.fn()}
      />,
    );

    expect(screen.getByText('este trabajo')).toBeInTheDocument();
    expect(screen.queryByText('null')).not.toBeInTheDocument();
  });

  it('describe la eliminación de una foto indicando su posición', () => {
    render(
      <DeleteConfirmationDialog
        target={{ kind: 'photo', workTitle: 'Trabajo', photoPosition: 2 }}
        isDeleting={false}
        onCancel={vi.fn()}
        onConfirm={vi.fn()}
      />,
    );

    expect(screen.getByRole('dialog', { name: 'Eliminar foto' })).toBeInTheDocument();
    expect(screen.getByText(/foto 2/)).toBeInTheDocument();
  });
});
