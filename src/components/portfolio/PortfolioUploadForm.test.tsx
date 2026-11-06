import { createRef } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PortfolioUploadForm } from './PortfolioUploadForm';
import type { CreatePortfolioWorkRequest } from '../../types/portfolio';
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

function selectFiles(...files: File[]): void {
  fireEvent.change(screen.getByLabelText('Fotos'), {
    target: { files },
  });
}

function pasteImages(...files: File[]): void {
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

function mockClipboardRead(read: () => Promise<ClipboardItem[]>): void {
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { read },
  });
}

function createClipboardItem(type: string): ClipboardItem {
  return {
    types: [type],
    getType: vi.fn().mockResolvedValue(new Blob(['contenido'], { type })),
    presentationStyle: 'unspecified',
  } as unknown as ClipboardItem;
}

describe('PortfolioUploadForm', () => {
  const onUpload = vi.fn<(input: CreatePortfolioWorkRequest) => Promise<boolean>>();
  const onError = vi.fn<(message: string) => void>();

  beforeEach(() => {
    vi.clearAllMocks();
    onUpload.mockResolvedValue(true);
  });

  afterEach(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: undefined,
    });
  });

  it('muestra la dropzone y no muestra el botón de envío sin archivos', () => {
    render(
      <PortfolioUploadForm
        currentWorkCount={0}
        isUploading={false}
        onUpload={onUpload}
        onError={onError}
      />,
    );

    expect(
      screen.getByText(
        'Arrastrá tus fotos, pegalas con Ctrl+V o clic derecho, o hacé clic para subirlas',
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/JPG, PNG, JPEG o WEBP · hasta 5 MB por archivo · máximo 5 fotos/),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Crear trabajo' }),
    ).not.toBeInTheDocument();
  });

  it('previsualiza varias fotos válidas y habilita el envío', () => {
    render(
      <PortfolioUploadForm
        currentWorkCount={1}
        isUploading={false}
        onUpload={onUpload}
        onError={onError}
      />,
    );

    selectFiles(
      createFile('foto-1.jpg'),
      createFile('foto-2.jpg'),
      createFile('foto-3.jpg'),
    );

    expect(screen.getByAltText('Previsualización de foto-1.jpg')).toHaveAttribute(
      'src',
      expect.stringMatching(/^blob:mock-url-/),
    );
    expect(screen.getByAltText('Previsualización de foto-2.jpg')).toBeInTheDocument();
    expect(screen.getByAltText('Previsualización de foto-3.jpg')).toBeInTheDocument();
    expect(screen.getByText('3/5 seleccionadas')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Crear trabajo' })).toBeEnabled();
  });

  it('acumula fotos cuando se seleccionan de a una', () => {
    render(
      <PortfolioUploadForm
        currentWorkCount={1}
        isUploading={false}
        onUpload={onUpload}
        onError={onError}
      />,
    );

    selectFiles(createFile('foto-1.jpg'));
    selectFiles(createFile('foto-2.jpg'));
    selectFiles(createFile('foto-3.jpg'));

    expect(screen.getByAltText('Previsualización de foto-1.jpg')).toBeInTheDocument();
    expect(screen.getByAltText('Previsualización de foto-2.jpg')).toBeInTheDocument();
    expect(screen.getByAltText('Previsualización de foto-3.jpg')).toBeInTheDocument();
    expect(screen.getByText('3/5 seleccionadas')).toBeInTheDocument();
  });

  it('permite pegar una foto desde el portapapeles y la suma a las seleccionadas', () => {
    render(
      <PortfolioUploadForm
        currentWorkCount={0}
        isUploading={false}
        onUpload={onUpload}
        onError={onError}
      />,
    );

    selectFiles(createFile('foto-1.jpg'));
    pasteImages(createFile('pegada.png', 'image/png'));

    expect(screen.getByAltText('Previsualización de foto-1.jpg')).toBeInTheDocument();
    expect(screen.getByAltText('Previsualización de pegada.png')).toBeInTheDocument();
    expect(screen.getByText('2/5 seleccionadas')).toBeInTheDocument();
    expect(onError).not.toHaveBeenCalled();
  });

  it('completa la extensión de una imagen pegada sin nombre de archivo', async () => {
    render(
      <PortfolioUploadForm
        currentWorkCount={0}
        isUploading={false}
        onUpload={onUpload}
        onError={onError}
      />,
    );

    pasteImages(createFile('image', 'image/png'));

    expect(screen.getByAltText('Previsualización de image.png')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Crear trabajo' }));

    await waitFor(() => expect(onUpload).toHaveBeenCalled());
    const uploadedInput = onUpload.mock.calls[0][0];
    expect(uploadedInput.files[0].name).toBe('image.png');
    expect(uploadedInput.files[0].type).toBe('image/png');
  });

  it('no supera el máximo de fotos al pegar una imagen extra', () => {
    render(
      <PortfolioUploadForm
        currentWorkCount={0}
        isUploading={false}
        onUpload={onUpload}
        onError={onError}
      />,
    );

    selectFiles(
      createFile('foto-1.jpg'),
      createFile('foto-2.jpg'),
      createFile('foto-3.jpg'),
      createFile('foto-4.jpg'),
      createFile('foto-5.jpg'),
    );
    pasteImages(createFile('foto-6.jpg'));

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Podés subir hasta 5 fotos por trabajo.',
    );
    expect(onError).toHaveBeenCalledWith('Podés subir hasta 5 fotos por trabajo.');
    expect(screen.getByText('5/5 seleccionadas')).toBeInTheDocument();
    expect(screen.queryByAltText('Previsualización de foto-6.jpg')).not.toBeInTheDocument();
  });

  it('ignora el pegado de texto y de imágenes mientras está deshabilitado', () => {
    const { rerender } = render(
      <PortfolioUploadForm
        currentWorkCount={0}
        isUploading={false}
        onUpload={onUpload}
        onError={onError}
      />,
    );

    fireEvent.paste(document, {
      clipboardData: { files: [], items: [] },
    });

    expect(screen.queryByText('Fotos seleccionadas')).not.toBeInTheDocument();

    rerender(
      <PortfolioUploadForm
        currentWorkCount={4}
        isUploading={false}
        onUpload={onUpload}
        onError={onError}
      />,
    );
    pasteImages(createFile('pegada.png', 'image/png'));

    expect(screen.queryByText('Fotos seleccionadas')).not.toBeInTheDocument();
    expect(onError).not.toHaveBeenCalled();
  });

  it('permite pegar una imagen desde el menú contextual', async () => {
    const read = vi
      .fn<() => Promise<ClipboardItem[]>>()
      .mockResolvedValue([createClipboardItem('image/png')]);
    mockClipboardRead(read);

    render(
      <PortfolioUploadForm
        currentWorkCount={0}
        isUploading={false}
        onUpload={onUpload}
        onError={onError}
      />,
    );

    fireEvent.contextMenu(screen.getByText(/Arrastrá tus fotos/));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Pegar imagen' }));

    await waitFor(() => expect(read).toHaveBeenCalled());
    expect(
      await screen.findByAltText(
        /Previsualización de imagen-pegada-\d+-\d+\.png/,
      ),
    ).toBeInTheDocument();
    expect(screen.getByText('1/5 seleccionadas')).toBeInTheDocument();
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('avisa cuando el navegador no permite leer el portapapeles', async () => {
    const read = vi
      .fn<() => Promise<ClipboardItem[]>>()
      .mockRejectedValue(new DOMException('denegado', 'NotAllowedError'));
    mockClipboardRead(read);

    render(
      <PortfolioUploadForm
        currentWorkCount={0}
        isUploading={false}
        onUpload={onUpload}
        onError={onError}
      />,
    );

    fireEvent.contextMenu(screen.getByText(/Arrastrá tus fotos/));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Pegar imagen' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'El navegador no permitió leer el portapapeles. Usá Ctrl+V o elegí un archivo.',
    );
    expect(onError).toHaveBeenCalledWith(
      'El navegador no permitió leer el portapapeles. Usá Ctrl+V o elegí un archivo.',
    );
  });

  it('permite quitar una foto seleccionada antes de enviar', () => {
    render(
      <PortfolioUploadForm
        currentWorkCount={0}
        isUploading={false}
        onUpload={onUpload}
        onError={onError}
      />,
    );

    selectFiles(createFile('foto-1.jpg'), createFile('foto-2.jpg'));
    fireEvent.click(screen.getByRole('button', { name: 'Quitar foto-1.jpg' }));

    expect(screen.queryByAltText('Previsualización de foto-1.jpg')).not.toBeInTheDocument();
    expect(screen.getByAltText('Previsualización de foto-2.jpg')).toBeInTheDocument();
    expect(screen.getByText('1/5 seleccionadas')).toBeInTheDocument();
  });

  it('rechaza un formato inválido y notifica el error', () => {
    render(
      <PortfolioUploadForm
        currentWorkCount={0}
        isUploading={false}
        onUpload={onUpload}
        onError={onError}
      />,
    );

    selectFiles(createFile('foto.gif', 'image/gif'));

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Formato no válido. Solo se admiten JPG, JPEG, PNG o WEBP.',
    );
    expect(onError).toHaveBeenCalledWith(
      'Formato no válido. Solo se admiten JPG, JPEG, PNG o WEBP.',
    );
    expect(
      screen.queryByAltText('Previsualización de foto.gif'),
    ).not.toBeInTheDocument();
  });

  it('rechaza más de 5 fotos en una misma selección', () => {
    render(
      <PortfolioUploadForm
        currentWorkCount={0}
        isUploading={false}
        onUpload={onUpload}
        onError={onError}
      />,
    );

    selectFiles(
      ...Array.from({ length: 6 }, (_, index) => createFile(`foto-${index}.jpg`)),
    );

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Podés subir hasta 5 fotos por trabajo.',
    );
    expect(onError).toHaveBeenCalledWith('Podés subir hasta 5 fotos por trabajo.');
    expect(screen.queryByText('Fotos seleccionadas')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Crear trabajo' })).not.toBeInTheDocument();
  });

  it('rechaza un archivo que supera los 5 MB', () => {
    render(
      <PortfolioUploadForm
        currentWorkCount={0}
        isUploading={false}
        onUpload={onUpload}
        onError={onError}
      />,
    );

    selectFiles(createFile('foto.jpg', 'image/jpeg', MAX_FILE_SIZE_BYTES + 1));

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
        currentWorkCount={4}
        isUploading={false}
        onUpload={onUpload}
        onError={onError}
      />,
    );

    expect(screen.getByText('Límite de 4 trabajos alcanzado')).toBeInTheDocument();
    expect(screen.getByLabelText('Fotos')).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'Crear trabajo' })).not.toBeInTheDocument();
  });

  it('actualiza los contadores de título y descripción', () => {
    render(
      <PortfolioUploadForm
        currentWorkCount={0}
        isUploading={false}
        onUpload={onUpload}
        onError={onError}
      />,
    );

    selectFiles(createFile());
    fireEvent.change(screen.getByLabelText('Título (opcional)'), {
      target: { value: 'Hola' },
    });
    fireEvent.change(screen.getByLabelText('Descripción (opcional)'), {
      target: { value: 'Mundo' },
    });

    expect(screen.getByText('4/200')).toBeInTheDocument();
    expect(screen.getByText('5/200')).toBeInTheDocument();
  });

  it('envía todas las fotos y los textos normalizados, y limpia el formulario', async () => {
    render(
      <PortfolioUploadForm
        currentWorkCount={0}
        isUploading={false}
        onUpload={onUpload}
        onError={onError}
      />,
    );

    const firstFile = createFile('foto-1.jpg');
    const secondFile = createFile('foto-2.jpg');
    selectFiles(firstFile, secondFile);
    fireEvent.change(screen.getByLabelText('Título (opcional)'), {
      target: { value: '  Instalación  ' },
    });
    fireEvent.change(screen.getByLabelText('Descripción (opcional)'), {
      target: { value: '   ' },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Crear trabajo' }));

    await waitFor(() =>
      expect(onUpload).toHaveBeenCalledWith({
        files: [firstFile, secondFile],
        title: 'Instalación',
        description: null,
      }),
    );

    await waitFor(() =>
      expect(screen.queryByLabelText('Título (opcional)')).not.toBeInTheDocument(),
    );
    expect(screen.queryByLabelText('Descripción (opcional)')).not.toBeInTheDocument();
    expect(screen.queryByText('Fotos seleccionadas')).not.toBeInTheDocument();
    expect(screen.queryByAltText('Previsualización de foto-1.jpg')).not.toBeInTheDocument();
    expect(screen.queryByAltText('Previsualización de foto-2.jpg')).not.toBeInTheDocument();
    expect((screen.getByLabelText('Fotos') as HTMLInputElement).value).toBe('');
  });

  it('mantiene los archivos si la carga devuelve false', async () => {
    onUpload.mockResolvedValueOnce(false);

    render(
      <PortfolioUploadForm
        currentWorkCount={0}
        isUploading={false}
        onUpload={onUpload}
        onError={onError}
      />,
    );

    selectFiles(createFile('foto-1.jpg'), createFile('foto-2.jpg'));
    fireEvent.change(screen.getByLabelText('Título (opcional)'), {
      target: { value: 'Título conservado' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Crear trabajo' }));

    await waitFor(() => expect(onUpload).toHaveBeenCalledTimes(1));
    expect(screen.getByLabelText('Título (opcional)')).toHaveValue('Título conservado');
    expect(screen.getByAltText('Previsualización de foto-1.jpg')).toBeInTheDocument();
    expect(screen.getByAltText('Previsualización de foto-2.jpg')).toBeInTheDocument();
  });

  it('deshabilita los controles mientras se está subiendo', () => {
    const { rerender } = render(
      <PortfolioUploadForm
        currentWorkCount={0}
        isUploading={false}
        onUpload={onUpload}
        onError={onError}
      />,
    );

    selectFiles(createFile('foto-1.jpg'));

    rerender(
      <PortfolioUploadForm
        currentWorkCount={0}
        isUploading
        onUpload={onUpload}
        onError={onError}
      />,
    );

    expect(screen.getByLabelText('Fotos')).toBeDisabled();
    expect(screen.getByLabelText('Título (opcional)')).toBeDisabled();
    expect(screen.getByLabelText('Descripción (opcional)')).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Creando...' })).toBeDisabled();
  });

  it('permite enfocar el input desde una referencia externa', () => {
    const inputRef = createRef<HTMLInputElement>();

    render(
      <PortfolioUploadForm
        currentWorkCount={0}
        isUploading={false}
        onUpload={onUpload}
        onError={onError}
        inputRef={inputRef}
      />,
    );

    expect(inputRef.current).toBe(screen.getByLabelText('Fotos'));
  });

  it('revoca las URLs de previsualización al desmontar', () => {
    const { unmount } = render(
      <PortfolioUploadForm
        currentWorkCount={0}
        isUploading={false}
        onUpload={onUpload}
        onError={onError}
      />,
    );

    selectFiles(createFile('foto-1.jpg'), createFile('foto-2.jpg'));
    const previewUrls = [
      screen.getByAltText('Previsualización de foto-1.jpg').getAttribute('src') ?? '',
      screen.getByAltText('Previsualización de foto-2.jpg').getAttribute('src') ?? '',
    ];

    unmount();

    expect(URL.revokeObjectURL).toHaveBeenCalledWith(previewUrls[0]);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith(previewUrls[1]);
  });
});
