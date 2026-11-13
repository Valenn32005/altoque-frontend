import { describe, expect, it } from 'vitest';
import type {
  ActiveSanction,
  AdminDashboardSummary,
  AdminEvidence,
  AdminReportDetail,
  AdminReportListItem,
  AdminReportsPageResponse,
  ApplySanctionRequest,
  RevokeSanctionResponse,
  SanctionResponse,
  SanctionType,
  UpdateReportStatusRequest,
  UpdateReportStatusResponse,
} from './admin';

describe('tipos y DTOs del panel de administración', () => {
  it('valida AdminDashboardSummary', () => {
    const summary: AdminDashboardSummary = {
      totalClients: 150,
      totalProfessionals: 85,
      pendingReports: 12,
      publishedRequests: 30,
      completedJobs: 12,
      transactedVolume: 150000,
    };

    expect(summary.totalClients).toBe(150);
    expect(summary.totalProfessionals).toBe(85);
    expect(summary.pendingReports).toBe(12);
  });

  it('valida AdminReportListItem para reporte contra profesional', () => {
    const item: AdminReportListItem = {
      id: 1,
      reporter: {
        id: 12,
        fullName: 'Juan Perez',
        email: 'juan@example.com',
      },
      reportedUser: {
        id: 45,
        fullName: 'Carlos Lopez',
        email: 'carlos@example.com',
        role: 'PROFESSIONAL',
        professionalPublicId: 'a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d',
      },
      status: 'PENDIENTE',
      reasons: ['FRAUDE'],
      createdAt: '2026-11-02T22:00:00Z',
    };

    expect(item.id).toBe(1);
    expect(item.reporter.fullName).toBe('Juan Perez');
    expect(item.reportedUser.professionalPublicId).toBe(
      'a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d',
    );
    expect(item.reportedUser.role).toBe('PROFESSIONAL');
    expect(item.status).toBe('PENDIENTE');
  });

  it('valida AdminReportsPageResponse', () => {
    const page: AdminReportsPageResponse = {
      content: [],
      page: 0,
      size: 20,
      totalElements: 0,
      totalPages: 0,
    };

    expect(page.content).toEqual([]);
    expect(page.page).toBe(0);
    expect(page.size).toBe(20);
    expect(page.totalElements).toBe(0);
    expect(page.totalPages).toBe(0);
  });

  it('valida AdminReportDetail con activeSanction y evidences', () => {
    const activeSanction: ActiveSanction = {
      id: 5,
      sanctionType: 'RESTRICCION',
      endsAt: '2026-12-17T23:15:00Z',
    };

    const evidence: AdminEvidence = {
      id: 10,
      originalFilename: 'captura_chat.png',
      mimeType: 'image/png',
      fileSize: 154200,
      downloadUrl: '/api/v1/admin/reports/1/evidences/10',
    };

    const detail: AdminReportDetail = {
      id: 1,
      reporter: {
        id: 12,
        fullName: 'Juan Perez',
        email: 'juan@example.com',
      },
      reportedUser: {
        id: 45,
        fullName: 'Carlos Lopez',
        email: 'carlos@example.com',
      },
      activeSanction,
      status: 'PENDIENTE',
      reasons: ['FRAUDE'],
      description: 'Detalle explicativo...',
      evidences: [evidence],
      createdAt: '2026-11-02T22:00:00Z',
    };

    expect(detail.id).toBe(1);
    expect(detail.activeSanction?.sanctionType).toBe('RESTRICCION');
    expect(detail.activeSanction?.endsAt).toBe('2026-12-17T23:15:00Z');
    expect(detail.evidences).toHaveLength(1);
    expect(detail.evidences[0].originalFilename).toBe('captura_chat.png');
    expect(detail.description).toBe('Detalle explicativo...');
  });

  it('valida AdminReportDetail sin activeSanction', () => {
    const detail: AdminReportDetail = {
      id: 2,
      reporter: { id: 1, fullName: 'A', email: 'a@a.com' },
      reportedUser: { id: 2, fullName: 'B', email: 'b@b.com' },
      activeSanction: null,
      status: 'REVISADO',
      reasons: ['INCUMPLIMIENTO'],
      description: null,
      evidences: [],
      createdAt: '2026-11-02T22:00:00Z',
    };

    expect(detail.activeSanction).toBeNull();
    expect(detail.status).toBe('REVISADO');
  });

  it('valida DTOs de mutación de estado', () => {
    const req: UpdateReportStatusRequest = { status: 'REVISADO' };
    const res: UpdateReportStatusResponse = {
      id: 1,
      status: 'REVISADO',
      updatedAt: '2026-11-02T23:15:00Z',
    };

    expect(req.status).toBe('REVISADO');
    expect(res.id).toBe(1);
    expect(res.status).toBe('REVISADO');
  });

  it('valida DTOs de sanciones (BAN y RESTRICCION) y revocación', () => {
    const banType: SanctionType = 'BAN';
    const restrictionType: SanctionType = 'RESTRICCION';

    const banReq: ApplySanctionRequest = {
      sanctionType: banType,
      reason: 'Fraude reiterado',
      originReportId: 1,
    };

    const restrictionReq: ApplySanctionRequest = {
      sanctionType: restrictionType,
      reason: 'Comportamiento abusivo',
      originReportId: 1,
      durationYears: 0,
      durationMonths: 1,
      durationDays: 15,
    };

    const sanctionRes: SanctionResponse = {
      id: 5,
      userId: 45,
      adminId: 2,
      originReportId: 1,
      sanctionType: 'RESTRICCION',
      reason: 'Comportamiento abusivo',
      endsAt: '2026-12-17T23:15:00Z',
      createdAt: '2026-11-02T23:15:00Z',
      revokedAt: null,
    };

    const revokeRes: RevokeSanctionResponse = {
      id: 5,
      userId: 45,
      sanctionType: 'RESTRICCION',
      revokedAt: '2026-11-02T23:20:00Z',
      revokedBy: 2,
    };

    expect(banReq.sanctionType).toBe('BAN');
    expect(restrictionReq.durationDays).toBe(15);
    expect(sanctionRes.id).toBe(5);
    expect(sanctionRes.revokedAt).toBeNull();
    expect(revokeRes.revokedBy).toBe(2);
  });
});
