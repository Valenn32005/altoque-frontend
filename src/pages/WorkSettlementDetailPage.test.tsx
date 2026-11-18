import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { workHistoryService } from '../services/workHistoryService';
import type {
  PagedProfessionalWorkHistoryDTO,
  WorkFinancialSummaryDTO,
} from '../types/workHistory';
import { WorkSettlementDetailPage } from './WorkSettlementDetailPage';

vi.mock('../services/workHistoryService', () => ({
  workHistoryService: {
    getWorkHistory: vi.fn(),
    getFinancialSummary: vi.fn(),
  },
}));

vi.mock('../hooks/useAuth', () => ({
  useAuth: () => ({
    user: { id: 1, role: 'PROFESSIONAL', name: 'Nicolás Herrera' },
    isAuthenticated: true,
    activeRole: 'PROFESSIONAL',
    isClient: false,
    isProfessional: true,
    isAdmin: false,
    logout: vi.fn(),
  }),
}));

const mockedGetFinancialSummary = vi.mocked(workHistoryService.getFinancialSummary);
const mockedGetWorkHistory = vi.mocked(workHistoryService.getWorkHistory);

const sampleHistoryPage: PagedProfessionalWorkHistoryDTO = {
  content: [
    {
      serviceRequestId: 2045,
      title: 'Cambio de válvula de agua',
      description: 'Reemplazo de válvula y ajuste de presión.',
      clientName: 'Ana López',
      status: 'COMPLETED',
      workDate: '2026-11-10',
      hasFinancialSummary: true,
    },
    {
      serviceRequestId: 2072,
      title: 'Instalación de grifería',
      description: 'Colocación de grifería monocomando en cocina.',
      clientName: 'Martín Ríos',
      status: 'HIRED',
      workDate: '2026-11-13',
      hasFinancialSummary: true,
    },
    {
      serviceRequestId: 2016,
      title: 'Colocación de cerámicos en baño',
      description: 'Reemplazo e implantado de cerámicos.',
      clientName: 'Hernán Suárez',
      status: 'CLOSED',
      workDate: '2026-11-06',
      hasFinancialSummary: true,
    },
  ],
  page: 0,
  size: 20,
  totalElements: 2,
  totalPages: 1,
};

const completedSummary: WorkFinancialSummaryDTO = {
  serviceRequestId: 2045,
  status: 'COMPLETED',
  visitCharge: 8000,
  settlement: {
    netAmount: 52000,
    status: 'TRANSFERRED',
    transferredAt: '2026-11-10T14:30:00Z',
  },
  directChargeAmount: null,
  totalCharged: 60000,
};

const hiredSummary: WorkFinancialSummaryDTO = {
  serviceRequestId: 2072,
  status: 'HIRED',
  visitCharge: 8000,
  settlement: null,
  directChargeAmount: null,
  totalCharged: null,
};

const closedSummary: WorkFinancialSummaryDTO = {
  serviceRequestId: 2016,
  status: 'CLOSED',
  visitCharge: 5000,
  settlement: {
    netAmount: 40000,
    status: 'TRANSFERRED',
    transferredAt: '2026-11-07T12:00:00Z',
  },
  directChargeAmount: null,
  totalCharged: 45000,
};

const pendingReleaseSummary: WorkFinancialSummaryDTO = {
  serviceRequestId: 2045,
  status: 'COMPLETED',
  visitCharge: null,
  settlement: null,
  directChargeAmount: null,
  totalCharged: 0,
  paymentStatus: 'PENDING_RELEASE',
};

const retainedSummary: WorkFinancialSummaryDTO = {
  serviceRequestId: 2045,
  status: 'COMPLETED',
  visitCharge: 8000,
  settlement: null,
  directChargeAmount: null,
  totalCharged: 8000,
  paymentStatus: 'RETAINED',
};

const refundedSummary: WorkFinancialSummaryDTO = {
  serviceRequestId: 2045,
  status: 'COMPLETED',
  visitCharge: null,
  settlement: null,
  directChargeAmount: null,
  totalCharged: 0,
  paymentStatus: 'REFUNDED',
};

function renderComponent(id: number) {
  return render(
    <MemoryRouter initialEntries={[`/mis-trabajos/${id}/liquidacion`]}>
      <Routes>
        <Route
          path="/mis-trabajos/:id/liquidacion"
          element={<WorkSettlementDetailPage />}
        />
      </Routes>
    </MemoryRouter>,
  );
}

describe('WorkSettlementDetailPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockedGetWorkHistory.mockResolvedValue(sampleHistoryPage);
  });

  it('renderiza la liquidación de un servicio completado con visita técnica', async () => {
    mockedGetFinancialSummary.mockResolvedValueOnce(completedSummary);

    renderComponent(2045);

    await waitFor(() => {
      expect(screen.getByText('Liquidación del servicio')).toBeInTheDocument();
      expect(screen.getByText('TOTAL COBRADO POR EL SERVICIO')).toBeInTheDocument();
    });

    expect(screen.getByText(/\$ 60\.000/)).toBeInTheDocument();
    expect(screen.getByText(/✓ Servicio completado/)).toBeInTheDocument();

    expect(screen.getByText(/\$ 8\.000/)).toBeInTheDocument();
    expect(screen.getByText(/\$ 52\.000/)).toBeInTheDocument();

    expect(screen.getByText('Cambio de válvula de agua')).toBeInTheDocument();
    expect(screen.getByText(/Ana López/)).toBeInTheDocument();

    const backLinks = screen.getAllByRole('link', { name: /Volver al historial/i });
    expect(backLinks.length).toBeGreaterThan(0);
    expect(backLinks[0]).toHaveAttribute('href', '/mis-trabajos');
  });

  it('renderiza la liquidación de un servicio en curso con cobro de cierre pendiente', async () => {
    mockedGetFinancialSummary.mockResolvedValueOnce(hiredSummary);

    renderComponent(2072);

    await waitFor(() => {
      expect(screen.getByText('TOTAL COBRADO HASTA EL MOMENTO')).toBeInTheDocument();
    });

    expect(screen.getByText(/• En curso · Aún no hay cobro de cierre/)).toBeInTheDocument();
    expect(screen.getByText('Pendiente de finalización')).toBeInTheDocument();
    expect(
      screen.getByText(/El importe se mostrará cuando se complete el servicio/),
    ).toBeInTheDocument();
  });

  it('trata un trabajo pagado (CLOSED) como finalizado en la liquidación', async () => {
    mockedGetFinancialSummary.mockResolvedValueOnce(closedSummary);

    renderComponent(2016);

    await waitFor(() => {
      expect(screen.getByText('TOTAL COBRADO POR EL SERVICIO')).toBeInTheDocument();
    });

    expect(screen.getByText(/\$ 45\.000/)).toBeInTheDocument();
    expect(screen.getByText(/✓ Servicio completado/)).toBeInTheDocument();
    expect(screen.queryByText(/• En curso/)).not.toBeInTheDocument();
    expect(screen.queryByText(/TOTAL COBRADO HASTA EL MOMENTO/)).not.toBeInTheDocument();

    // Desglose final (no pendiente) y badge "Pagado" en el panel lateral.
    expect(screen.queryByText('Pendiente de finalización')).not.toBeInTheDocument();
    expect(screen.getByText(/\$ 40\.000/)).toBeInTheDocument();
    expect(screen.getByText('Pagado')).toBeInTheDocument();
  });

  it('menciona una sola vez el pago pendiente de liberación y explica la acreditación automática cuando el pago está retenido (PENDING_RELEASE)', async () => {
    mockedGetFinancialSummary.mockResolvedValueOnce(pendingReleaseSummary);

    renderComponent(2045);

    await waitFor(() => {
      expect(screen.getByText('TOTAL COBRADO POR EL SERVICIO')).toBeInTheDocument();
    });

    const pendingLegends = screen.getAllByText(/Pago pendiente de liberación/i);
    expect(pendingLegends).toHaveLength(1);
    expect(
      screen.getByText(/La acreditación es automática una vez cumplido el plazo de liberación de fondos/i),
    ).toBeInTheDocument();
    expect(screen.getByText(/Acreditación automática al liberarse el pago/i)).toBeInTheDocument();
    expect(screen.getByText('Aún no acreditado')).toBeInTheDocument();
    expect(screen.queryByText(/Importes cobrados/)).not.toBeInTheDocument();
    expect(screen.queryByText('Pendiente de finalización')).not.toBeInTheDocument();
  });

  it('menciona una sola vez el pago pendiente de liberación cuando paymentStatus es RETAINED', async () => {
    mockedGetFinancialSummary.mockResolvedValueOnce(retainedSummary);

    renderComponent(2045);

    await waitFor(() => {
      expect(screen.getByText('TOTAL COBRADO POR EL SERVICIO')).toBeInTheDocument();
    });

    const pendingLegends = screen.getAllByText(/Pago pendiente de liberación/i);
    expect(pendingLegends).toHaveLength(1);
    expect(screen.getAllByText(/\$ 8\.000/).length).toBe(2);
  });

  it('muestra leyenda "Pago reembolsado" cuando el pago fue devuelto al cliente (REFUNDED)', async () => {
    mockedGetFinancialSummary.mockResolvedValueOnce(refundedSummary);

    renderComponent(2045);

    await waitFor(() => {
      expect(screen.getByText('TOTAL COBRADO POR EL SERVICIO')).toBeInTheDocument();
    });

    const refundedLegends = screen.getAllByText(/Pago reembolsado/i);
    expect(refundedLegends.length).toBeGreaterThan(0);
    expect(
      screen.getByText(/El pago asociado a este servicio fue reembolsado al cliente/i),
    ).toBeInTheDocument();
  });
});
