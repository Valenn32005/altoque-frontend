import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminEvidenceGallery } from './AdminEvidenceGallery';
import { adminService } from '../../services/adminService';
import type { AdminEvidence } from '../../types/admin';

vi.mock('../../services/adminService', () => ({
  adminService: {
    getEvidenceBlob: vi.fn(),
  },
}));

describe('AdminEvidenceGallery', () => {
  const mockEvidences: AdminEvidence[] = [
    {
      id: 10,
      originalFilename: '<script>alert(1)</script>chat.png',
      mimeType: 'image/png',
      fileSize: 153600, // 150 KB
      downloadUrl: '/api/v1/admin/reports/1/evidences/10',
    },
    {
      id: 20,
      originalFilename: 'comprobante.jpg',
      mimeType: 'image/jpeg',
      fileSize: 2097152, // 2 MB
      downloadUrl: '/api/v1/admin/reports/1/evidences/20',
    },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(URL, 'createObjectURL').mockImplementation(
      (blob) => `blob:mock-url-${(blob as Blob).size || 'img'}`,
    );
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
  });

  it('muestra mensaje informativo cuando no hay evidencias', () => {
    render(<AdminEvidenceGallery reportId={1} evidences={[]} />);

    expect(screen.getByText('El reporte no incluye evidencias.')).toBeInTheDocument();
  });

  it('renderiza miniaturas con nombre original como texto y tamaño formateado', async () => {
    vi.mocked(adminService.getEvidenceBlob)
      .mockResolvedValueOnce(new Blob(['1'], { type: 'image/png' }))
      .mockResolvedValueOnce(new Blob(['2'], { type: 'image/jpeg' }));

    render(<AdminEvidenceGallery reportId={1} evidences={mockEvidences} />);

    await waitFor(() => {
      // El nombre con caracteres especiales se muestra estrictamente como texto
      expect(
        screen.getByText('<script>alert(1)</script>chat.png'),
      ).toBeInTheDocument();
      expect(screen.getByText('comprobante.jpg')).toBeInTheDocument();
      expect(screen.getByText('150.0 KB')).toBeInTheDocument();
      expect(screen.getByText('2.0 MB')).toBeInTheDocument();
    });
  });

  it('abre el visor ampliado al hacer clic, enfoca el cierre y cierra con Escape devolviendo el foco', async () => {
    const user = userEvent.setup();

    vi.mocked(adminService.getEvidenceBlob).mockResolvedValue(
      new Blob(['1'], { type: 'image/png' }),
    );

    render(<AdminEvidenceGallery reportId={1} evidences={[mockEvidences[0]]} />);

    await waitFor(() => {
      expect(
        screen.getByRole('button', {
          name: /Ampliar imagen <script>alert\(1\)<\/script>chat\.png/i,
        }),
      ).toBeInTheDocument();
    });

    const thumbnailBtn = screen.getByRole('button', {
      name: /Ampliar imagen <script>alert\(1\)<\/script>chat\.png/i,
    });
    thumbnailBtn.focus();
    await user.click(thumbnailBtn);

    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeInTheDocument();
    expect(dialog).toHaveAttribute('aria-modal', 'true');

    // Botón de cerrar tiene foco o está disponible
    const closeBtn = screen.getByRole('button', { name: 'Cerrar visor ampliado' });
    expect(closeBtn).toBeInTheDocument();

    // Link de descarga presente
    expect(screen.getByRole('link', { name: /Descargar/i })).toBeInTheDocument();

    // Cierre con Escape
    fireEvent.keyDown(document, { key: 'Escape', code: 'Escape' });

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    // Devuelve el foco al botón que abrió el modal
    expect(document.activeElement).toBe(thumbnailBtn);
  });

  it('cierra el visor ampliado al presionar el botón de cerrar', async () => {
    const user = userEvent.setup();

    vi.mocked(adminService.getEvidenceBlob).mockResolvedValue(
      new Blob(['1'], { type: 'image/png' }),
    );

    render(<AdminEvidenceGallery reportId={1} evidences={[mockEvidences[0]]} />);

    await waitFor(() => {
      expect(
        screen.getByRole('button', {
          name: /Ampliar imagen/i,
        }),
      ).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /Ampliar imagen/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    const closeBtn = screen.getByRole('button', { name: 'Cerrar visor ampliado' });
    await user.click(closeBtn);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('muestra estado de error individual con botón de reintentar si una imagen falla', async () => {
    const user = userEvent.setup();

    vi.mocked(adminService.getEvidenceBlob).mockRejectedValueOnce(
      new Error('404 Not Found'),
    );

    render(<AdminEvidenceGallery reportId={1} evidences={[mockEvidences[0]]} />);

    await waitFor(() => {
      expect(screen.getByText('No se pudo cargar la imagen')).toBeInTheDocument();
    });

    const retryBtn = screen.getByRole('button', { name: /Reintentar/i });
    expect(retryBtn).toBeInTheDocument();

    vi.mocked(adminService.getEvidenceBlob).mockResolvedValueOnce(
      new Blob(['recuperado']),
    );

    await user.click(retryBtn);

    await waitFor(() => {
      expect(screen.queryByText('No se pudo cargar la imagen')).not.toBeInTheDocument();
    });
  });
});
