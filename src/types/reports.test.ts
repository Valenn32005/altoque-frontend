import { describe, expect, it } from 'vitest';
import {
  ALLOWED_REPORT_IMAGE_EXTENSIONS,
  ALLOWED_REPORT_IMAGE_MIME_TYPES,
  MAX_REPORT_DESCRIPTION_LENGTH,
  MAX_REPORT_FILES,
  MAX_REPORT_FILE_SIZE_BYTES,
  type CreateReportPayload,
  type ReportReason,
  type ReportStatus,
  type ReportSummaryResponse,
  type ReportTarget,
} from './reports';

describe('tipos y límites de reportes de usuario', () => {
  it('valida las constantes de límites del contrato', () => {
    expect(MAX_REPORT_FILES).toBe(5);
    expect(MAX_REPORT_FILE_SIZE_BYTES).toBe(5242880);
    expect(MAX_REPORT_DESCRIPTION_LENGTH).toBe(1000);
    expect(ALLOWED_REPORT_IMAGE_EXTENSIONS).toEqual(['jpg', 'jpeg', 'png', 'webp']);
    expect(ALLOWED_REPORT_IMAGE_MIME_TYPES).toEqual(['image/jpeg', 'image/png', 'image/webp']);
  });

  it('valida motivos admitidos (ReportReason)', () => {
    const reasons: ReportReason[] = [
      'COMPORTAMIENTO_INADECUADO',
      'INCUMPLIMIENTO',
      'FRAUDE',
      'OTRO',
    ];

    expect(reasons).toHaveLength(4);
    expect(reasons).toContain('COMPORTAMIENTO_INADECUADO');
    expect(reasons).toContain('INCUMPLIMIENTO');
    expect(reasons).toContain('FRAUDE');
    expect(reasons).toContain('OTRO');
  });

  it('valida estados admitidos (ReportStatus)', () => {
    const statuses: ReportStatus[] = ['PENDIENTE', 'REVISADO', 'DESESTIMADO'];

    expect(statuses).toHaveLength(3);
    expect(statuses).toContain('PENDIENTE');
    expect(statuses).toContain('REVISADO');
    expect(statuses).toContain('DESESTIMADO');
  });

  it('valida CreateReportPayload contra cliente', () => {
    const payload: CreateReportPayload = {
      reportedClientId: 45,
      reasons: ['FRAUDE'],
      description: 'Cobro indebido por fuera de la plataforma',
    };

    expect(payload.reportedClientId).toBe(45);
    expect(payload.reportedProfessionalId).toBeUndefined();
    expect(payload.reasons).toEqual(['FRAUDE']);
    expect(payload.description).toBe('Cobro indebido por fuera de la plataforma');
    expect(payload.files).toBeUndefined();
  });

  it('valida CreateReportPayload contra profesional con archivos', () => {
    const file = new File(['mock'], 'evidencia.png', { type: 'image/png' });
    const payload: CreateReportPayload = {
      reportedProfessionalId: 'a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d',
      reasons: ['COMPORTAMIENTO_INADECUADO', 'OTRO'],
      description: 'Lenguaje inapropiado',
      files: [file],
    };

    expect(payload.reportedProfessionalId).toBe('a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d');
    expect(payload.reportedClientId).toBeUndefined();
    expect(payload.reasons).toHaveLength(2);
    expect(payload.files).toHaveLength(1);
    expect(payload.files?.[0].name).toBe('evidencia.png');
  });

  it('valida estructura de ReportSummaryResponse', () => {
    const response: ReportSummaryResponse = {
      id: 1,
      reporterId: 12,
      reportedUserId: 45,
      status: 'PENDIENTE',
      reasons: ['FRAUDE', 'COMPORTAMIENTO_INADECUADO'],
      description: 'Detalle de la denuncia',
      evidenceCount: 2,
      createdAt: '2026-11-02T23:00:00Z',
    };

    expect(response.id).toBe(1);
    expect(response.reporterId).toBe(12);
    expect(response.reportedUserId).toBe(45);
    expect(response.status).toBe('PENDIENTE');
    expect(response.reasons).toEqual(['FRAUDE', 'COMPORTAMIENTO_INADECUADO']);
    expect(response.description).toBe('Detalle de la denuncia');
    expect(response.evidenceCount).toBe(2);
    expect(response.createdAt).toBe('2026-11-02T23:00:00Z');
  });

  it('valida el tipo discriminado ReportTarget para cliente y profesional', () => {
    const clientTarget: ReportTarget = { type: 'client', clientId: 105 };
    const proTarget: ReportTarget = {
      type: 'professional',
      professionalId: '123e4567-e89b-12d3-a456-426614174000',
    };

    expect(clientTarget.type).toBe('client');
    expect(clientTarget.clientId).toBe(105);
    expect(proTarget.type).toBe('professional');
    expect(proTarget.professionalId).toBe('123e4567-e89b-12d3-a456-426614174000');
  });
});
