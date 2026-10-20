import { createRef } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PortfolioUploadForm } from './PortfolioUploadForm';
import type { CreatePortfolioItemRequest } from '../../types/portfolio';
import { MAX_FILE_SIZE_BYTES } from '../../utils/portfolioValidation';

function createFile(
  name = 'foto.jpg',
  type = 'image/jpeg',
  size = 1024,
): File {
  const file = new File(['contenido'], name, { type });
  Object.defineProperty(file, 'size', { value: size });
  return file;
}

function selectFile(file: File): void {
  fireEvent.change(screen.getByLabelText('Foto'), {
    target: { files: [file] },
  });
}

describe('PortfolioUploadForm', () => {
  const onUpload = vi.fn<(input: CreatePortfolioItemRequest) => Promise<boolean>>();
  const onError = vi.fn<(message: string) => void>();

  beforeEach(() => {
    vi.clearAllMocks();
    onUpload.mockResolvedValue(true);
  });

  it('muestra el contador y el botón deshabilitado sin archivo', () => {
    render(
      <PortfolioUploadForm
        currentCount={0}
        isUploading={false}
        onUpload={onUpload}
        onError={onError}
      />,
    );

    expect(screen.getByText('0/5')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Subir foto' })).toBeDisabled();
  });

  it('previsualiza un archivo válido y habilita el envío', () => {
    render(
      <PortfolioUploadForm
        currentCount={1}
        isUploading={false}
        onUpload={onUpload}
        onError={onError}
      />,
    );

    selectFile(createFile());

    const preview = screen.getByAltText('Previsualización de la foto seleccionada');

    expect(preview).toHaveAttribute('src', expect.stringMatching(/^blob:mock-url-/));
    expect(screen.getByRole('button', { name: 'Subir foto' })).toBeEnabled();
  });

  it('rechaza un formato inválido y notifica el error', () => {
    render(
      <PortfolioUploadForm
        currentCount={0}
        isUploading={false}
        onUpload={onUpload}
        onError={onError}
      />,
    );

    selectFile(createFile('foto.gif', 'image/gif'));

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Formato no válido. Solo se admiten JPG, JPEG o PNG.',
    );
    expect(onError).toHaveBeenCalledWith(
      'Formato no válido. Solo se admiten JPG, JPEG o PNG.',
    );
    expect(
      screen.queryByAltText('Previsualización de la foto seleccionada'),
    ).not.toBeInTheDocument();
  });

  it('rechaza un archivo que supera los 5 MB', () => {
    render(
      <PortfolioUploadForm
        currentCount={0}
        isUploading={false}
        onUpload={onUpload}
        onError={onError}
      />,
    );

    selectFile(createFile('foto.jpg', 'image/jpeg', MAX_FILE_SIZE_BYTES + 1));

    expect(screen.getByRole('alert')).toHaveTextContent(
      'El archivo supera el tamaño máximo permitido de 5 MB.',
    );
    expect(onError).toHaveBeenCalledWith(
      'El archivo supera el tamaño máximo permitido de 5 MB.',
    );
  });

  it('bloquea la carga cuando ya se alcanzó el límite', () => {
    render(
      <PortfolioUploadForm
        currentCount={5}
        isUploading={false}
        onUpload={onUpload}
        onError={onError}
      />,
    );

    expect(screen.getByText('Límite de 5 fotos alcanzado')).toBeInTheDocument();
    expect(screen.getByLabelText('Foto')).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Subir foto' })).toBeDisabled();
  });

  it('actualiza los contadores de título y descripción', () => {
    render(
      <PortfolioUploadForm
        currentCount={0}
        isUploading={false}
        onUpload={onUpload}
        onError={onError}
      />,
    );

    selectFile(createFile());
    fireEvent.change(screen.getByLabelText('Título (opcional)'), {
      target: { value: 'Hola' },
    });
    fireEvent.change(screen.getByLabelText('Descripción (opcional)'), {
      target: { value: 'Mundo' },
    });

    expect(screen.getByText('4/200')).toBeInTheDocument();
    expect(screen.getByText('5/200')).toBeInTheDocument();
  });

  it('envía los textos normalizados y limpia el formulario al completar', async () => {
    render(
      <PortfolioUploadForm
        currentCount={0}
        isUploading={false}
        onUpload={onUpload}
        onError={onError}
      />,
    );

    const file = createFile();
    selectFile(file);
    fireEvent.change(screen.getByLabelText('Título (opcional)'), {
      target: { value: '  Instalación  ' },
    });
    fireEvent.change(screen.getByLabelText('Descripción (opcional)'), {
      target: { value: '   ' },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Subir foto' }));

    await waitFor(() =>
      expect(onUpload).toHaveBeenCalledWith({
        file,
        title: 'Instalación',
        description: null,
      }),
    );

    await waitFor(() =>
      expect(screen.getByLabelText('Título (opcional)')).toHaveValue(''),
    );
    expect(screen.getByLabelText('Descripción (opcional)')).toHaveValue('');
    expect(
      screen.queryByAltText('Previsualización de la foto seleccionada'),
    ).not.toBeInTheDocument();
    expect((screen.getByLabelText('Foto') as HTMLInputElement).value).toBe('');
  });

  it('mantiene los datos si la carga devuelve false', async () => {
    onUpload.mockResolvedValueOnce(false);

    render(
      <PortfolioUploadForm
        currentCount={0}
        isUploading={false}
        onUpload={onUpload}
        onError={onError}
      />,
    );

    selectFile(createFile());
    fireEvent.change(screen.getByLabelText('Título (opcional)'), {
      target: { value: 'Título conservado' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Subir foto' }));

    await waitFor(() => expect(onUpload).toHaveBeenCalledTimes(1));
    expect(screen.getByLabelText('Título (opcional)')).toHaveValue('Título conservado');
    expect(
      screen.getByAltText('Previsualización de la foto seleccionada'),
    ).toBeInTheDocument();
  });

  it('deshabilita los controles mientras se está subiendo', () => {
    render(
      <PortfolioUploadForm
        currentCount={0}
        isUploading
        onUpload={onUpload}
        onError={onError}
      />,
    );

    expect(screen.getByLabelText('Foto')).toBeDisabled();
    expect(screen.getByLabelText('Título (opcional)')).toBeDisabled();
    expect(screen.getByLabelText('Descripción (opcional)')).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Subiendo...' })).toBeDisabled();
  });

  it('permite enfocar el input desde una referencia externa', () => {
    const inputRef = createRef<HTMLInputElement>();

    render(
      <PortfolioUploadForm
        currentCount={0}
        isUploading={false}
        onUpload={onUpload}
        onError={onError}
        inputRef={inputRef}
      />,
    );

    expect(inputRef.current).toBe(screen.getByLabelText('Foto'));
  });

  it('revoca la URL de previsualización al desmontar', () => {
    const { unmount } = render(
      <PortfolioUploadForm
        currentCount={0}
        isUploading={false}
        onUpload={onUpload}
        onError={onError}
      />,
    );

    selectFile(createFile());
    const preview = screen.getByAltText('Previsualización de la foto seleccionada');
    const previewUrl = preview.getAttribute('src') ?? '';

    unmount();

    expect(URL.revokeObjectURL).toHaveBeenCalledWith(previewUrl);
  });
});
