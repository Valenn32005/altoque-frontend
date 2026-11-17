import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { DisputeEvidencePhotoUploader } from './DisputeEvidencePhotoUploader';
import type { LocalDisputeEvidenceFile } from '../../types/dispute';

describe('DisputeEvidencePhotoUploader', () => {
  it('renders empty state when no files are provided', () => {
    render(<DisputeEvidencePhotoUploader files={[]} onFilesChange={vi.fn()} />);
    expect(screen.getByText('Todavía no adjuntaste evidencias')).toBeInTheDocument();
    expect(screen.getByText('Seleccionar fotos')).toBeInTheDocument();
  });

  it('renders uploaded files with sizes and labels', () => {
    const mockFiles: LocalDisputeEvidenceFile[] = [
      {
        id: '1',
        name: 'antes_conexion.jpg',
        size: 1600000,
        isValid: true,
        label: 'Foto previa',
        file: new File([''], 'antes_conexion.jpg', { type: 'image/jpeg' }),
      },
    ];

    render(<DisputeEvidencePhotoUploader files={mockFiles} onFilesChange={vi.fn()} />);
    expect(screen.getByText('antes_conexion.jpg')).toBeInTheDocument();
    expect(screen.getByText(/1,5 MB • Foto previa/i)).toBeInTheDocument();
    expect(screen.getByText(/1 de 10 fotos adjuntas/i)).toBeInTheDocument();
  });

  it('renders invalid files with error messages', () => {
    const mockFiles: LocalDisputeEvidenceFile[] = [
      {
        id: '2',
        name: 'conexion_original.jpg',
        size: 6200000,
        isValid: false,
        error: 'El archivo supera los 5 MB',
        file: new File([''], 'conexion_original.jpg', { type: 'image/jpeg' }),
      },
    ];

    render(<DisputeEvidencePhotoUploader files={mockFiles} onFilesChange={vi.fn()} />);
    expect(screen.getByText('conexion_original.jpg')).toBeInTheDocument();
    expect(screen.getByText(/El archivo supera los 5 MB/i)).toBeInTheDocument();
  });
});
