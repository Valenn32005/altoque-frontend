import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { EditSolicitudPage } from './EditSolicitudPage';
import { solicitudService } from '../services/solicitudService';
import { ServiceRequestApiError } from '../types/solicitud';
import type { ServiceRequest } from '../types/solicitud';
import { AuthProvider } from '../context/AuthContext';
import { SESSION_STORAGE_KEY } from '../services/apiClient';

vi.mock('../services/solicitudService', () => ({
  solicitudService: {
    create: vi.fn(),
    listMy: vi.fn(),
    getMy: vi.fn(),
    update: vi.fn(),
  },
}));

const mockedGetMy = vi.mocked(solicitudService.getMy);
const mockedUpdate = vi.mocked(solicitudService.update);

vi.mock('../hooks/useTradesCatalog', () => ({
  useTradesCatalog: () => ({
    status: 'success',
    trades: [
      { code: 'plomeria', name: 'Plomería' },
      { code: 'electricidad', name: 'Electricidad' },
    ],
    error: null,
    reload: vi.fn(),
  }),
}));

const solicitud: ServiceRequest = {
  id: 5001,
  title: 'Reparación canilla',
  description: 'Pérdida de agua continua',
  tradeCode: 'plomeria',
  tradeName: 'Plomería',
  serviceLocation: 'Palermo, CABA',
  availability: 'Lunes a viernes 9 a 18',
  status: 'OPEN',
  photos: [
    {
      id: 'b1111111-1111-1111-1111-111111111111',
      imageUrl: 'http://localhost:8080/media/foto.jpg',
      displayOrder: 0,
    },
  ],
  createdAt: '2026-10-23T12:00:00Z',
  cancelReason: null,
  cancelledAt: null,
  serviceAddressNormalized: 'Palermo, CABA',
  serviceLocationNotes: null,
  locationSource: 'GEOCODED',
  serviceLatitude: -34.58,
  serviceLongitude: -58.42,
  preferredDaysOfWeek: ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY'],
  preferredTimeSlots: ['MORNING'],
  preferredHours: [9],
};

const updatedSolicitud: ServiceRequest = {
  ...solicitud,
  title: 'Reparación con repaso de junta',
  description: 'También revisar el depósito',
};

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/solicitudes/5001/editar']}>
      <AuthProvider>
        <Routes>
          <Route path="/solicitudes/:id/editar" element={<EditSolicitudPage />} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe('EditSolicitudPage (US 17)', () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify({
        id: 101,
        fullName: 'Carlos Gómez',
        email: 'carlos@altoque.com',
        role: 'CLIENT',
        token: 'jwt-token-123',
        authenticatedAt: Date.now(),
      }),
    );
    mockedGetMy.mockReset();
    mockedUpdate.mockReset();
  });

  it('carga la solicitud con los valores actuales prefilled y sus fotos', async () => {
    mockedGetMy.mockResolvedValueOnce(solicitud);
    renderPage();

    const titleInput = (await screen.findByLabelText(/^Título/)) as HTMLInputElement;
    expect(titleInput.value).toBe('Reparación canilla');

    const descriptionInput = screen.getByLabelText(
      /Descripción del problema/,
    ) as HTMLTextAreaElement;
    expect(descriptionInput.value).toBe('Pérdida de agua continua');

    const tradeSelect = screen.getByLabelText(/Tipo de servicio \/ oficio/) as HTMLSelectElement;
    expect(tradeSelect.value).toBe('plomeria');

    expect(screen.getByText('Foto actual')).toBeInTheDocument();
    expect(screen.getByTestId('solicitud-status-badge')).toHaveTextContent('Abierta');
    expect(screen.getByText(/Seleccionar reemplaza por completo/)).toBeInTheDocument();
  });

  it('guarda cambios sin tocar fotos: envía photos null (conserva)', async () => {
    mockedGetMy.mockResolvedValueOnce(solicitud);
    mockedUpdate.mockResolvedValueOnce(updatedSolicitud);
    const user = userEvent.setup();
    renderPage();

    const titleInput = await screen.findByLabelText(/^Título/);
    await user.clear(titleInput);
    await user.type(titleInput, 'Reparación con repaso de junta');

    const descriptionInput = screen.getByLabelText(/Descripción del problema/);
    await user.clear(descriptionInput);
    await user.type(descriptionInput, 'También revisar el depósito');

    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    await waitFor(() => expect(mockedUpdate).toHaveBeenCalledTimes(1));
    const [requestId, input] = mockedUpdate.mock.calls[0];
    expect(requestId).toBe(5001);
    expect(input.title).toBe('Reparación con repaso de junta');
    expect(input.photos).toBeNull();
    expect(input.serviceLatitude).toBe(-34.58);
    expect(input.serviceLongitude).toBe(-58.42);
    expect(input.serviceAddressNormalized).toBe('Palermo, CABA');
    expect(input.preferredDaysOfWeek).toEqual([
      'MONDAY',
      'TUESDAY',
      'WEDNESDAY',
      'THURSDAY',
      'FRIDAY',
    ]);
    expect(input.preferredTimeSlots).toEqual(['MORNING']);
    expect(input.preferredHours).toEqual([9]);

    expect(
      await screen.findByText('Cambios guardados'),
    ).toBeInTheDocument();
  });

  it('el botón Cancelar está dentro del formulario, a la izquierda de Guardar cambios', async () => {
    mockedGetMy.mockResolvedValueOnce(solicitud);
    renderPage();

    const save = await screen.findByRole('button', { name: 'Guardar cambios' });
    const cancel = screen.getByTestId('cancel-edit');
    expect(cancel.closest('form')).not.toBeNull();
    expect(cancel).toHaveAttribute('type', 'button');
    expect(cancel.compareDocumentPosition(save) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('US 37 (FR-015): editar una solicitud urgente no envía ni altera isUrgent', async () => {
    mockedGetMy.mockResolvedValueOnce({ ...solicitud, isUrgent: true });
    mockedUpdate.mockResolvedValueOnce({ ...updatedSolicitud, isUrgent: true });
    const user = userEvent.setup();
    renderPage();

    const titleInput = await screen.findByLabelText(/^Título/);
    await user.clear(titleInput);
    await user.type(titleInput, 'Título editado');
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    await waitFor(() => expect(mockedUpdate).toHaveBeenCalledTimes(1));
    const [, input] = mockedUpdate.mock.calls[0];
    expect(Object.keys(input)).not.toContain('isUrgent');
    expect(await screen.findByText('Cambios guardados')).toBeInTheDocument();
  });

  it('reemplaza el conjunto de fotos cuando el usuario selecciona archivos nuevas', async () => {
    mockedGetMy.mockResolvedValueOnce(solicitud);
    mockedUpdate.mockResolvedValueOnce(updatedSolicitud);
    const user = userEvent.setup();
    renderPage();

    await screen.findByLabelText(/^Título/);

    await user.upload(
      screen.getByLabelText(/^Fotos/),
      new File([new Uint8Array(10)], 'nueva.jpg', { type: 'image/jpeg' }),
    );

    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    await waitFor(() => expect(mockedUpdate).toHaveBeenCalledTimes(1));
    const [, input] = mockedUpdate.mock.calls[0];
    expect(input.photos).toHaveLength(1);
    expect(input.photos?.[0]?.name).toBe('nueva.jpg');
  });

  it('al quitar la última foto nueva vuelve a conservar la galería actual', async () => {
    mockedGetMy.mockResolvedValueOnce(solicitud);
    mockedUpdate.mockResolvedValueOnce(updatedSolicitud);
    const user = userEvent.setup();
    renderPage();

    await screen.findByLabelText(/^Título/);
    await user.upload(
      screen.getByLabelText(/^Fotos/),
      new File([new Uint8Array(10)], 'nueva.jpg', { type: 'image/jpeg' }),
    );
    expect(screen.queryByText('Foto actual')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Quitar nueva.jpg' }));
    expect(await screen.findByText('Foto actual')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    await waitFor(() => expect(mockedUpdate).toHaveBeenCalledTimes(1));
    const [, input] = mockedUpdate.mock.calls[0];
    expect(input.photos).toBeNull();
  });

  it('bloquea la edición con mensaje claro cuando la solicitud no es editable', async () => {
    mockedGetMy.mockResolvedValueOnce({
      ...solicitud,
      status: 'HIRED',
    });
    renderPage();

    expect(
      await screen.findByText('La solicitud ya no puede editarse'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Guardar cambios' })).not.toBeInTheDocument();
    expect(screen.queryByTestId('back-to-requests')).not.toBeInTheDocument();
  });

  it('US 13: bloquea la edición de una solicitud CLOSED con su motivo', async () => {
    mockedGetMy.mockResolvedValueOnce({
      ...solicitud,
      status: 'CLOSED',
    });
    renderPage();

    expect(
      await screen.findByText('La solicitud ya no puede editarse'),
    ).toBeInTheDocument();
    expect(screen.getByText('Esta solicitud está cerrada y no puede editarse.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Guardar cambios' })).not.toBeInTheDocument();
  });

  it('muestra el mensaje de conflicto del backend al guardar', async () => {
    mockedGetMy.mockResolvedValueOnce(solicitud);
    mockedUpdate.mockRejectedValueOnce(
      new ServiceRequestApiError(
        'La solicitud tiene una cotización aceptada o el trabajo avanzó: ya no puede editarse.',
        'CONFLICT',
        409,
      ),
    );
    const user = userEvent.setup();
    renderPage();

    const titleInput = await screen.findByLabelText(/^Título/);
    await user.clear(titleInput);
    await user.type(titleInput, 'Otro título');

    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    expect(
      await screen.findByText(/ya no puede editarse/),
    ).toBeInTheDocument();
  });

  it('muestra mensaje de error cuando la solicitud no existe o es ajena', async () => {
    mockedGetMy.mockRejectedValueOnce(
      new ServiceRequestApiError('La solicitud solicitada no existe.', 'NOT_FOUND', 404),
    );
    renderPage();

    expect(
      await screen.findByText('La solicitud solicitada no existe.'),
    ).toBeInTheDocument();
    expect(screen.queryByTestId('back-to-requests')).not.toBeInTheDocument();
  });
});
