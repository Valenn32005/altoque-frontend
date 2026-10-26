import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../context/AuthContext';
import { useProfessionalSolicitudDetail } from '../hooks/useProfessionalSolicitudDetail';
import type { UseProfessionalSolicitudDetailResult } from '../hooks/useProfessionalSolicitudDetail';
import {
  SOLICITUD_NOT_AVAILABLE_MESSAGE,
} from '../hooks/useProfessionalSolicitudDetail';
import { SESSION_STORAGE_KEY } from '../services/apiClient';
import type {
  ProfessionalServiceRequestDetail,
  ProfessionalSolicitudErrorCode,
  ProfessionalSolicitudUiError,
} from '../types/professionalSolicitud';
import {
  clearProfessionalSolicitudMockScenario,
  getProfessionalSolicitudMockScenario,
} from '../utils/professionalSolicitudMockScenario';
import { ProfessionalSolicitudDetailPage } from './ProfessionalSolicitudDetailPage';

vi.mock('../hooks/useProfessionalSolicitudDetail', () => ({
  useProfessionalSolicitudDetail: vi.fn(),
  SOLICITUD_NOT_AVAILABLE_MESSAGE: 'La solicitud ya no está disponible',
}));

const mockedUseProfessionalSolicitudDetail = vi.mocked(
  useProfessionalSolicitudDetail,
);

const detail: ProfessionalServiceRequestDetail = {
  id: 7,
  title: 'Pérdida de agua en la cocina',
  description:
    'Se rompió una cañería debajo de la pileta y pierde agua constantemente.',
  tradeCode: 'PLOMERIA',
  tradeName: 'Plomería',
  serviceLocation: 'Caballito',
  distanceKm: 2.4,
  status: 'OPEN',
  createdAt: '2026-10-24T12:00:00Z',
  clientId: 987654,
  availability: 'Mañanas de 8 a 12',
  photos: [
    {
      id: 'foto-1',
      imageUrl: 'https://cdn.altoque.com/foto-1.jpg',
      displayOrder: 0,
    },
    {
      id: 'foto-2',
      imageUrl: 'https://cdn.altoque.com/foto-2.jpg',
      displayOrder: 1,
    },
  ],
};

function createHookResult(
  overrides: Partial<UseProfessionalSolicitudDetailResult> = {},
): UseProfessionalSolicitudDetailResult {
  return {
    status: 'idle',
    solicitud: null,
    error: null,
    retry: vi.fn(),
    ...overrides,
  };
}

function createError(
  code: ProfessionalSolicitudErrorCode,
  statusCode?: number,
): ProfessionalSolicitudUiError {
  return { code, statusCode, message: `Mensaje de ${code}` };
}

function renderPage(id = '7') {
  return render(
    <MemoryRouter initialEntries={[`/solicitudes/${id}`]}>
      <AuthProvider>
        <Routes>
          <Route
            path="/solicitudes/:id"
            element={<ProfessionalSolicitudDetailPage />}
          />
          <Route path="/solicitudes" element={<p>Listado de solicitudes</p>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe('ProfessionalSolicitudDetailPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv('VITE_ENABLE_MOCK_API', 'true');
    clearProfessionalSolicitudMockScenario();
    localStorage.clear();
    localStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify({
        id: 202,
        fullName: 'Ana Profesional',
        email: 'ana@altoque.com',
        role: 'PROFESSIONAL',
        token: 'jwt-token-456',
        authenticatedAt: Date.now(),
      }),
    );
  });

  it.each(['abc', '1.5', '-2', '0'])(
    'con id inválido %s no pide datos y muestra Solicitud no encontrada',
    (invalidId) => {
      mockedUseProfessionalSolicitudDetail.mockReturnValue(createHookResult());

      renderPage(invalidId);

      expect(mockedUseProfessionalSolicitudDetail).toHaveBeenCalledWith(null);
      expect(
        screen.getByRole('heading', {
          level: 1,
          name: 'Solicitud no encontrada',
        }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole('link', { name: '← Volver al listado' }),
      ).toHaveAttribute('href', '/solicitudes');
      expect(
        screen.queryByRole('button', { name: 'Reintentar' }),
      ).not.toBeInTheDocument();
    },
  );

  it('llama al hook con el id numérico de la ruta', () => {
    mockedUseProfessionalSolicitudDetail.mockReturnValue(
      createHookResult({ status: 'loading' }),
    );

    renderPage('7');

    expect(mockedUseProfessionalSolicitudDetail).toHaveBeenCalledWith(7);
  });

  it('muestra el esqueleto durante la carga y mantiene Volver al listado', () => {
    mockedUseProfessionalSolicitudDetail.mockReturnValue(
      createHookResult({ status: 'loading' }),
    );

    renderPage();

    expect(
      screen.getByRole('status', { name: 'Cargando solicitud' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: '← Volver al listado' }),
    ).toBeInTheDocument();
  });

  it('muestra el mensaje de 404 sin reintento', () => {
    mockedUseProfessionalSolicitudDetail.mockReturnValue(
      createHookResult({
        status: 'not-found',
        error: createError('NOT_FOUND', 404),
      }),
    );

    renderPage();

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: SOLICITUD_NOT_AVAILABLE_MESSAGE,
      }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Reintentar' }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: '← Volver al listado' }),
    ).toBeInTheDocument();
  });

  it('no renderiza nada en unauthorized', () => {
    mockedUseProfessionalSolicitudDetail.mockReturnValue(
      createHookResult({ status: 'unauthorized' }),
    );

    const { container } = renderPage();

    expect(container).toBeEmptyDOMElement();
    expect(
      screen.queryByRole('button', { name: 'Reintentar' }),
    ).not.toBeInTheDocument();
  });

  it.each([
    ['VALIDATION_ERROR', 400],
    ['SERVER_ERROR', 500],
    ['NETWORK_ERROR', undefined],
  ] as const)(
    'muestra el error %s con reintento',
    (code, statusCode) => {
      const retry = vi.fn();
      mockedUseProfessionalSolicitudDetail.mockReturnValue(
        createHookResult({
          status: 'error',
          error: createError(code, statusCode),
          retry,
        }),
      );

      renderPage();

      expect(screen.getByRole('alert')).toHaveTextContent(`Mensaje de ${code}`);
      expect(
        screen.getByRole('link', { name: '← Volver al listado' }),
      ).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));

      expect(retry).toHaveBeenCalledTimes(1);
    },
  );

  it.each([
    ['FORBIDDEN', 403],
    ['COVERAGE_NOT_CONFIGURED', 409],
  ] as const)(
    'muestra el error %s sin reintento',
    (code, statusCode) => {
      mockedUseProfessionalSolicitudDetail.mockReturnValue(
        createHookResult({
          status: 'error',
          error: createError(code, statusCode),
        }),
      );

      renderPage();

      expect(screen.getByRole('alert')).toHaveTextContent(`Mensaje de ${code}`);
      expect(
        screen.queryByRole('button', { name: 'Reintentar' }),
      ).not.toBeInTheDocument();
    },
  );

  it('renderiza el detalle completo con metadatos, secciones y galería', () => {
    mockedUseProfessionalSolicitudDetail.mockReturnValue(
      createHookResult({ status: 'success', solicitud: detail }),
    );

    renderPage();

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'Pérdida de agua en la cocina',
      }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByText('Plomería')).toBeInTheDocument();
    expect(screen.getAllByText('Caballito')).toHaveLength(2);
    expect(screen.getAllByText('Mañanas de 8 a 12')).toHaveLength(2);
    expect(screen.getByText('2,4 km')).toBeInTheDocument();
    expect(screen.getByTestId('solicitud-status-badge')).toHaveTextContent(
      'Abierta',
    );
    expect(
      screen.getByRole('heading', {
        level: 2,
        name: 'Descripción del problema',
      }),
    ).toBeInTheDocument();
    expect(screen.getByText(detail.description)).toBeInTheDocument();
    expect(
      screen.getByRole('heading', {
        level: 2,
        name: 'Ubicación y disponibilidad',
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('img', {
        name: 'Foto 1 de la solicitud: Pérdida de agua en la cocina',
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: '← Volver al listado' }),
    ).toHaveAttribute('href', '/solicitudes');
  });

  it('no expone datos privados ni acciones prohibidas', () => {
    mockedUseProfessionalSolicitudDetail.mockReturnValue(
      createHookResult({ status: 'success', solicitud: detail }),
    );

    renderPage();

    expect(screen.queryByText('987654')).not.toBeInTheDocument();
    expect(screen.queryByText(/clientId/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/contacto/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/precio/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/urgencia/i)).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /cotizar/i }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText(/mapa/i)).not.toBeInTheDocument();
  });

  it('al cambiar el escenario del mock llama a retry', () => {
    const retry = vi.fn();
    mockedUseProfessionalSolicitudDetail.mockReturnValue(
      createHookResult({ status: 'success', solicitud: detail, retry }),
    );

    renderPage();

    fireEvent.change(screen.getByLabelText('Escenario de desarrollo'), {
      target: { value: 'detail-not-found' },
    });

    expect(retry).toHaveBeenCalledTimes(1);
    expect(getProfessionalSolicitudMockScenario()).toBe('detail-not-found');
  });

  it('no muestra el selector de escenarios con el mock apagado', () => {
    vi.stubEnv('VITE_ENABLE_MOCK_API', 'false');
    mockedUseProfessionalSolicitudDetail.mockReturnValue(
      createHookResult({ status: 'loading' }),
    );

    renderPage();

    expect(
      screen.queryByLabelText('Escenario de desarrollo'),
    ).not.toBeInTheDocument();
  });
});
