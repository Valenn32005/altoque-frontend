import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DocumentUploadModal } from './DocumentUploadModal';

const mockCredential = {
  id: 'cred-123',
  title: 'Matrícula Nacional Gasista',
};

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
  fireEvent.drop(screen.getByTestId('document-upload-dropzone'), {
    dataTransfer: { files },
  });
}

describe('DocumentUploadModal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('no renderiza nada cuando isOpen es false o credential es null', () => {
    const { rerender } = render(
      <DocumentUploadModal
        isOpen={false}
        credential={mockCredential}
        onClose={vi.fn()}
        onUpload={vi.fn()}
      />,
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    rerender(
      <DocumentUploadModal
        isOpen={true}
        credential={null}
        onClose={vi.fn()}
        onUpload={vi.fn()}
      />,
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('renderiza título, nombre de la credencial y formatos aceptados', () => {
    render(
      <DocumentUploadModal
        isOpen={true}
        credential={mockCredential}
        onClose={vi.fn()}
        onUpload={vi.fn()}
      />,
    );

    expect(
      screen.getByRole('dialog', { name: 'Subir comprobante respaldatorio' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Matrícula Nacional Gasista')).toBeInTheDocument();
    expect(
      screen.getByText(/Formatos aceptados: PDF, JPG, JPEG, PNG, WEBP\. Tamaño máximo: 5 MB\./i),
    ).toBeInTheDocument();

    const input = screen.getByLabelText(/Archivo de comprobante/i);
    expect(input).toHaveAttribute(
      'accept',
      '.pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp',
    );
  });

  it('valida y rechaza un archivo vacío de 0 bytes', () => {
    render(
      <DocumentUploadModal
        isOpen={true}
        credential={mockCredential}
        onClose={vi.fn()}
        onUpload={vi.fn()}
      />,
    );

    const emptyFile = new File([], 'vacio.pdf', { type: 'application/pdf' });
    const input = screen.getByLabelText(/Archivo de comprobante/i);

    fireEvent.change(input, { target: { files: [emptyFile] } });

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText('Seleccioná un archivo no vacío.')).toBeInTheDocument();
  });

  it('valida y rechaza formatos no admitidos (ej. archivo .docx o .txt)', () => {
    render(
      <DocumentUploadModal
        isOpen={true}
        credential={mockCredential}
        onClose={vi.fn()}
        onUpload={vi.fn()}
      />,
    );

    const badFile = new File(['texto'], 'documento.txt', { type: 'text/plain' });
    const input = screen.getByLabelText(/Archivo de comprobante/i);

    fireEvent.change(input, { target: { files: [badFile] } });

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText('Formato no permitido')).toBeInTheDocument();
  });

  it('valida y rechaza archivos que superen los 5 MB', () => {
    render(
      <DocumentUploadModal
        isOpen={true}
        credential={mockCredential}
        onClose={vi.fn()}
        onUpload={vi.fn()}
      />,
    );

    // 5 MB + 1 byte
    const largeFile = new File(
      [new Uint8Array(5 * 1024 * 1024 + 1)],
      'grande.pdf',
      { type: 'application/pdf' },
    );
    const input = screen.getByLabelText(/Archivo de comprobante/i);

    fireEvent.change(input, { target: { files: [largeFile] } });

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText('El archivo supera el límite máximo de 5 MB')).toBeInTheDocument();
  });

  it('sube exitosamente un archivo válido y llama a onUpload con el id de la credencial', async () => {
    const handleUpload = vi.fn().mockResolvedValue(true);
    const handleClose = vi.fn();

    render(
      <DocumentUploadModal
        isOpen={true}
        credential={mockCredential}
        onClose={handleClose}
        onUpload={handleUpload}
      />,
    );

    const validFile = new File(['dummy-content'], 'matricula.pdf', {
      type: 'application/pdf',
    });
    const input = screen.getByLabelText(/Archivo de comprobante/i);

    fireEvent.change(input, { target: { files: [validFile] } });

    expect(screen.getByText(/matricula\.pdf/)).toBeInTheDocument();

    const submitBtn = screen.getByRole('button', { name: 'Subir comprobante' });
    expect(submitBtn).not.toBeDisabled();

    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(handleUpload).toHaveBeenCalledTimes(1);
    });
    expect(handleUpload).toHaveBeenCalledWith('cred-123', validFile);

    expect(
      await screen.findByText('Comprobante subido exitosamente.'),
    ).toBeInTheDocument();
  });

  it('permite pegar un comprobante válido desde el portapapeles', async () => {
    const handleUpload = vi.fn().mockResolvedValue(true);

    render(
      <DocumentUploadModal
        isOpen={true}
        credential={mockCredential}
        onClose={vi.fn()}
        onUpload={handleUpload}
      />,
    );

    const pdf = new File(['contenido'], 'matricula-pegada.pdf', {
      type: 'application/pdf',
    });

    pasteFiles(pdf);

    expect(screen.getByText(/matricula-pegada\.pdf/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Subir comprobante' })).not.toBeDisabled();
  });

  it('rechaza un archivo pegado con formato inválido', () => {
    render(
      <DocumentUploadModal
        isOpen={true}
        credential={mockCredential}
        onClose={vi.fn()}
        onUpload={vi.fn()}
      />,
    );

    pasteFiles(new File(['texto'], 'documento.txt', { type: 'text/plain' }));

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText('Formato no permitido')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Subir comprobante' })).toBeDisabled();
  });

  it('permite arrastrar una imagen válida a la zona de carga', () => {
    render(
      <DocumentUploadModal
        isOpen={true}
        credential={mockCredential}
        onClose={vi.fn()}
        onUpload={vi.fn()}
      />,
    );

    dropFiles(new File(['imagen'], 'comprobante.png', { type: 'image/png' }));

    expect(screen.getByText(/comprobante\.png/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Subir comprobante' })).not.toBeDisabled();
  });

  it('rechaza un archivo arrastrado con formato inválido', () => {
    render(
      <DocumentUploadModal
        isOpen={true}
        credential={mockCredential}
        onClose={vi.fn()}
        onUpload={vi.fn()}
      />,
    );

    dropFiles(new File(['texto'], 'documento.docx', { type: 'text/plain' }));

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText('Formato no permitido')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Subir comprobante' })).toBeDisabled();
  });

  it('bloquea los botones y muestra estado de subida mientras isUploading es true', () => {
    render(
      <DocumentUploadModal
        isOpen={true}
        credential={mockCredential}
        isUploading={true}
        onClose={vi.fn()}
        onUpload={vi.fn()}
      />,
    );

    expect(screen.getByRole('button', { name: 'Cancelar' })).toBeDisabled();
    const submitBtn = screen.getByRole('button', { name: /Subiendo comprobante\.\.\./i });
    expect(submitBtn).toBeDisabled();
  });
});
