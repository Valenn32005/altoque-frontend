import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PortfolioPhotosDialog } from './PortfolioPhotosDialog';
import type { PortfolioWork } from '../../types/professional';

const work: PortfolioWork = {
  id: 'work-1',
  title: 'Trabajo uno',
  displayOrder: 1,
  photos: [],
};

function renderDialog(overrides?: {
  onAddPhoto?: (workId: string, file: File) => Promise<boolean>;
  onError?: (message: string) => void;
}) {
  const onAddPhoto = vi.fn<(workId: string, file: File) => Promise<boolean>>(
    overrides?.onAddPhoto ?? (async () => true),
  );
  const onError = vi.fn<(message: string) => void>(overrides?.onError);

  render(
    <PortfolioPhotosDialog
      work={work}
      isBusy={false}
      onClose={vi.fn()}
      onAddPhoto={onAddPhoto}
      onDeletePhotoRequest={vi.fn()}
      onMovePhotoLeft={vi.fn()}
      onMovePhotoRight={vi.fn()}
      onError={onError}
    />,
  );

  return { onAddPhoto, onError };
}

function pasteFiles(...files: File[]): void {
  fireEvent.paste(document, {
    clipboardData: {
      files,
      items: files.map((file) => ({
        kind: 'file',
        type: file.type,
        getAsFile: () => file,
      })),
    },
  });
}

function dropFiles(...files: File[]): void {
  fireEvent.drop(screen.getByTestId('portfolio-photo-dropzone'), {
    dataTransfer: { files },
  });
}

describe('PortfolioPhotosDialog — carga de fotos', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('permite pegar una imagen y agregarla al trabajo', async () => {
    const { onAddPhoto } = renderDialog();

    pasteFiles(new File(['imagen'], 'image', { type: 'image/png' }));

    const addButton = screen.getByRole('button', { name: /Agregar foto/i });
    expect(addButton).not.toBeDisabled();

    fireEvent.click(addButton);

    await waitFor(() => expect(onAddPhoto).toHaveBeenCalledTimes(1));
    const [workId, file] = onAddPhoto.mock.calls[0] as [string, File];
    expect(workId).toBe('work-1');
    expect(file.name).toBe('image.png');
  });

  it('rechaza una imagen pegada con formato inválido', () => {
    const onError = vi.fn();
    renderDialog({ onError });

    pasteFiles(new File(['gif'], 'captura.gif', { type: 'image/gif' }));

    expect(
      screen.getByRole('alert'),
    ).toHaveTextContent('Formato no válido. Solo se admiten JPG, JPEG, PNG o WEBP.');
    expect(onError).toHaveBeenCalledWith(
      'Formato no válido. Solo se admiten JPG, JPEG, PNG o WEBP.',
    );
    expect(screen.getByRole('button', { name: /Agregar foto/i })).toBeDisabled();
  });

  it('permite arrastrar una imagen al diálogo y agregarla', async () => {
    const { onAddPhoto } = renderDialog();

    dropFiles(new File(['imagen'], 'arrastrada.jpg', { type: 'image/jpeg' }));

    const addButton = screen.getByRole('button', { name: /Agregar foto/i });
    expect(addButton).not.toBeDisabled();

    fireEvent.click(addButton);

    await waitFor(() => expect(onAddPhoto).toHaveBeenCalledTimes(1));
    const [, file] = onAddPhoto.mock.calls[0] as [string, File];
    expect(file.name).toBe('arrastrada.jpg');
  });

  it('rechaza una imagen arrastrada con formato inválido', () => {
    const onError = vi.fn();
    renderDialog({ onError });

    dropFiles(new File(['pdf'], 'documento.pdf', { type: 'application/pdf' }));

    expect(
      screen.getByRole('alert'),
    ).toHaveTextContent('Formato no válido. Solo se admiten JPG, JPEG, PNG o WEBP.');
    expect(onError).toHaveBeenCalledWith(
      'Formato no válido. Solo se admiten JPG, JPEG, PNG o WEBP.',
    );
    expect(screen.getByRole('button', { name: /Agregar foto/i })).toBeDisabled();
  });
});
