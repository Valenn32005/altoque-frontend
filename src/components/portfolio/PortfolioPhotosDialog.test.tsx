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

    const addButton = screen.getByRole('button', { name: /Agregar 1 foto/i });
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
      'captura.gif: Formato no válido. Solo se admiten JPG, JPEG, PNG o WEBP.',
    );
    expect(screen.getByRole('button', { name: /Agregar fotos/i })).toBeDisabled();
  });

  it('permite arrastrar una imagen al diálogo y agregarla', async () => {
    const { onAddPhoto } = renderDialog();

    dropFiles(new File(['imagen'], 'arrastrada.jpg', { type: 'image/jpeg' }));

    const addButton = screen.getByRole('button', { name: /Agregar 1 foto/i });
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
      'documento.pdf: Formato no válido. Solo se admiten JPG, JPEG, PNG o WEBP.',
    );
    expect(screen.getByRole('button', { name: /Agregar fotos/i })).toBeDisabled();
  });

  it('previsualiza y sube varias fotos, conservando las que fallan individualmente', async () => {
    const onAddPhoto = vi.fn(async (_workId: string, file: File) => file.name !== 'falla.png');
    const { onError } = renderDialog({ onAddPhoto });
    const input = screen.getByLabelText('Agregar fotos al trabajo');
    const first = new File(['a'], 'bien.jpg', { type: 'image/jpeg' });
    const second = new File(['b'], 'falla.png', { type: 'image/png' });

    fireEvent.change(input, { target: { files: [first, second] } });
    expect(await screen.findByAltText('Vista previa de bien.jpg')).toBeInTheDocument();
    expect(screen.getByAltText('Vista previa de falla.png')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Agregar 2 fotos/i }));

    await waitFor(() => expect(onAddPhoto).toHaveBeenCalledTimes(2));
    expect(await screen.findByRole('alert')).toHaveTextContent('falla.png: no se pudo subir');
    expect(onError).toHaveBeenCalledWith(expect.stringContaining('falla.png'));
    expect(screen.queryByAltText('Vista previa de bien.jpg')).not.toBeInTheDocument();
    expect(screen.getByAltText('Vista previa de falla.png')).toBeInTheDocument();
  });

  it('informa cuál archivo supera el límite de tamaño', () => {
    const { onError } = renderDialog();
    const oversized = new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'grande.jpg', { type: 'image/jpeg' });
    fireEvent.change(screen.getByLabelText('Agregar fotos al trabajo'), {
      target: { files: [oversized] },
    });
    expect(screen.getByRole('alert')).toHaveTextContent('grande.jpg');
    expect(onError).toHaveBeenCalledWith(expect.stringContaining('grande.jpg'));
  });
});
