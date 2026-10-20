import { useState } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { vi } from 'vitest';
import { DeleteConfirmationDialog } from './DeleteConfirmationDialog';
import type { PortfolioItem } from '../../types/professional';

const item: PortfolioItem = {
  id: '11111111-1111-4111-8111-111111111111',
  title: 'Instalación de termotanque',
  description: null,
  imageUrl: 'https://cdn.altoque.com/portfolio/termotanque.jpg',
  displayOrder: 0,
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
        <DeleteConfirmationDialog
          item={item}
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
  it('muestra el nombre de la foto y enfoca Cancelar al abrirse', () => {
    render(<DialogHarness />);

    fireEvent.click(screen.getByRole('button', { name: 'Abrir diálogo' }));

    expect(screen.getByRole('dialog', { name: 'Eliminar foto' })).toBeInTheDocument();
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
        item={item}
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
        item={item}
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
        item={item}
        isDeleting
        onCancel={vi.fn()}
        onConfirm={vi.fn()}
      />,
    );

    const confirmButton = screen.getByRole('button', { name: 'Eliminar' });

    expect(confirmButton).toBeDisabled();
    expect(confirmButton).toHaveAttribute('aria-busy', 'true');
  });

  it('usa un texto de reemplazo cuando la foto no tiene título', () => {
    render(
      <DeleteConfirmationDialog
        item={{ ...item, title: null }}
        isDeleting={false}
        onCancel={vi.fn()}
        onConfirm={vi.fn()}
      />,
    );

    expect(screen.getByText('esta foto')).toBeInTheDocument();
    expect(screen.queryByText('null')).not.toBeInTheDocument();
  });
});
