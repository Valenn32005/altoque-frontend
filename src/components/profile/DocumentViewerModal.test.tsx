import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DocumentViewerModal } from './DocumentViewerModal';

describe('DocumentViewerModal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('no renderiza nada cuando isOpen es false', () => {
    render(
      <DocumentViewerModal
        isOpen={false}
        title="Matrícula Oficial"
        blobUrl="blob:http://localhost/test"
        isLoading={false}
        errorMessage={null}
        onClose={vi.fn()}
      />,
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('renderiza estado de carga cuando isLoading es true', () => {
    render(
      <DocumentViewerModal
        isOpen={true}
        title="Matrícula Oficial"
        blobUrl={null}
        isLoading={true}
        errorMessage={null}
        onClose={vi.fn()}
      />,
    );

    expect(
      screen.getByRole('dialog', { name: 'Comprobante respaldatorio' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('status', { name: 'Cargando documento...' })).toBeInTheDocument();
  });

  it('renderiza mensaje cuando ocurre un error 404 ("El documento no está disponible")', () => {
    render(
      <DocumentViewerModal
        isOpen={true}
        title="Matrícula Oficial"
        blobUrl={null}
        isLoading={false}
        errorMessage="El documento no está disponible"
        onClose={vi.fn()}
      />,
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText('El documento no está disponible')).toBeInTheDocument();
  });

  it('renderiza un iframe y botón de descarga cuando el documento es un PDF', () => {
    render(
      <DocumentViewerModal
        isOpen={true}
        title="Matrícula Oficial Gasista"
        blobUrl="blob:http://localhost/sample-document.pdf"
        isLoading={false}
        errorMessage={null}
        onClose={vi.fn()}
        isPdf={true}
      />,
    );

    const iframe = screen.getByTitle('Documento respaldatorio');
    expect(iframe).toBeInTheDocument();
    expect(iframe).toHaveAttribute('src', 'blob:http://localhost/sample-document.pdf');

    const downloadLink = screen.getByRole('link', { name: 'Descargar documento' });
    expect(downloadLink).toBeInTheDocument();
    expect(downloadLink).toHaveAttribute('href', 'blob:http://localhost/sample-document.pdf');
  });

  it('renderiza una imagen cuando el documento no es PDF', () => {
    render(
      <DocumentViewerModal
        isOpen={true}
        title="Certificado de Trabajo"
        blobUrl="blob:http://localhost/comprobante-foto"
        isLoading={false}
        errorMessage={null}
        onClose={vi.fn()}
        isPdf={false}
      />,
    );

    const img = screen.getByRole('img', { name: 'Comprobante de credencial' });
    expect(img).toBeInTheDocument();
    expect(img).toHaveAttribute('src', 'blob:http://localhost/comprobante-foto');
    expect(screen.queryByTitle('Documento respaldatorio')).not.toBeInTheDocument();
  });

  it('invoca onClose al presionar el botón Cerrar o el botón de cruz', () => {
    const handleClose = vi.fn();

    render(
      <DocumentViewerModal
        isOpen={true}
        title="Matrícula Oficial"
        blobUrl="blob:http://localhost/comprobante"
        isLoading={false}
        errorMessage={null}
        onClose={handleClose}
      />,
    );

    const closeBtn = screen.getByRole('button', { name: 'Cerrar' });
    fireEvent.click(closeBtn);
    expect(handleClose).toHaveBeenCalledTimes(1);

    const crossBtn = screen.getByRole('button', { name: 'Cerrar visor' });
    fireEvent.click(crossBtn);
    expect(handleClose).toHaveBeenCalledTimes(2);
  });

  it('invoca onClose al presionar la tecla Escape', () => {
    const handleClose = vi.fn();

    render(
      <DocumentViewerModal
        isOpen={true}
        title="Matrícula Oficial"
        blobUrl="blob:http://localhost/comprobante"
        isLoading={false}
        errorMessage={null}
        onClose={handleClose}
      />,
    );

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(handleClose).toHaveBeenCalledTimes(1);
  });
});
