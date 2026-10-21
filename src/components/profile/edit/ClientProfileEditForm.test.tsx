import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ClientProfileEditForm } from './ClientProfileEditForm';
import type { UseMyClientProfileResult } from '../../../hooks/useMyClientProfile';
import type { ClientProfile } from '../../../types/clientProfile';

const mockAuthUser = {
  id: 101,
  fullName: 'Valentina Rossi',
  email: 'valentina.rossi@example.com',
  profilePhotoUrl: null,
  token: 'jwt-token-123',
  authenticatedAt: 1000,
};

vi.mock('../../../hooks/useAuth', () => ({
  useAuth: () => ({
    user: mockAuthUser,
    logout: vi.fn(),
    updateSessionUser: vi.fn(),
  }),
}));

const mockProfile: ClientProfile = {
  clientId: 101,
  fullName: 'Valentina Rossi',
  avatarUrl: 'https://cdn.altoque.com/avatars/valen.jpg',
  phone: '+54 11 4455-6677',
  approximateZone: 'Palermo, CABA',
  memberSince: '2026-01-10T12:00:00Z',
  averageRating: 4.8,
  totalReviewsCount: 3,
  totalRequestsCount: 8,
  completedHiringsCount: 6,
  reviews: [],
};

function createMockHook(overrides?: Partial<UseMyClientProfileResult>): UseMyClientProfileResult {
  return {
    profile: mockProfile,
    isFetching: false,
    isSubmitting: false,
    errorMessage: null,
    successMessage: null,
    updateProfile: vi.fn().mockResolvedValue(true),
    refetch: vi.fn().mockResolvedValue(undefined),
    clearMessages: vi.fn(),
    ...overrides,
  };
}

describe('ClientProfileEditForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renderiza el formulario con los datos iniciales del perfil y el email en solo lectura', () => {
    const hook = createMockHook();

    render(
      <ClientProfileEditForm
        hook={hook}
        userEmail="valentina.rossi@example.com"
      />,
    );

    const nameInput = screen.getByLabelText(/Nombre completo/i);
    expect(nameInput).toHaveValue('Valentina Rossi');

    const emailInput = screen.getByLabelText(/^Email/i);
    expect(emailInput).toHaveValue('valentina.rossi@example.com');
    expect(emailInput).toBeDisabled();

    expect(
      screen.getByText('Es el email con el que ingresás; no se puede cambiar desde acá.'),
    ).toBeInTheDocument();

    const phoneInput = screen.getByLabelText(/Teléfono/i);
    expect(phoneInput).toHaveValue('+54 11 4455-6677');

    const locationInput = screen.getByLabelText(/Ubicación/i);
    expect(locationInput).toHaveValue('Palermo, CABA');

    const photoInput = screen.getByLabelText(/URL de foto de perfil/i);
    expect(photoInput).toHaveValue('https://cdn.altoque.com/avatars/valen.jpg');
  });

  it('guarda exitosamente enviando los campos correspondientes en snake_case y excluyendo el email', async () => {
    const user = userEvent.setup();
    const updateProfileMock = vi.fn().mockResolvedValue(true);
    const hook = createMockHook({ updateProfile: updateProfileMock });

    render(
      <ClientProfileEditForm
        hook={hook}
        userEmail="valentina.rossi@example.com"
      />,
    );

    const nameInput = screen.getByLabelText(/Nombre completo/i);
    await user.clear(nameInput);
    await user.type(nameInput, 'Valentina María Rossi');

    const phoneInput = screen.getByLabelText(/Teléfono/i);
    await user.clear(phoneInput);
    await user.type(phoneInput, '+54 11 9988-7766');

    const submitBtn = screen.getByRole('button', { name: /Guardar cambios/i });
    await user.click(submitBtn);

    expect(updateProfileMock).toHaveBeenCalledTimes(1);
    expect(updateProfileMock).toHaveBeenCalledWith({
      full_name: 'Valentina María Rossi',
      phone: '+54 11 9988-7766',
      location_zone: 'Palermo, CABA',
      profile_photo_url: 'https://cdn.altoque.com/avatars/valen.jpg',
    });
  });

  it('bloquea el submit y muestra "El nombre no puede quedar vacío." ante un nombre vacío o con puros espacios', async () => {
    const user = userEvent.setup();
    const updateProfileMock = vi.fn();
    const hook = createMockHook({ updateProfile: updateProfileMock });

    render(
      <ClientProfileEditForm
        hook={hook}
        userEmail="valentina.rossi@example.com"
      />,
    );

    const nameInput = screen.getByLabelText(/Nombre completo/i);
    await user.clear(nameInput);
    await user.type(nameInput, '     ');

    const submitBtn = screen.getByRole('button', { name: /Guardar cambios/i });
    await user.click(submitBtn);

    expect(updateProfileMock).not.toHaveBeenCalled();
    const errorMessages = screen.getAllByText('El nombre no puede quedar vacío.');
    expect(errorMessages.length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByRole('alert').length).toBeGreaterThanOrEqual(1);
  });

  it('envía cadenas vacías "" al limpiar campos opcionales para solicitar el borrado', async () => {
    const user = userEvent.setup();
    const updateProfileMock = vi.fn().mockResolvedValue(true);
    const hook = createMockHook({ updateProfile: updateProfileMock });

    render(
      <ClientProfileEditForm
        hook={hook}
        userEmail="valentina.rossi@example.com"
      />,
    );

    const phoneInput = screen.getByLabelText(/Teléfono/i);
    await user.clear(phoneInput);

    const locationInput = screen.getByLabelText(/Ubicación/i);
    await user.clear(locationInput);

    const photoInput = screen.getByLabelText(/URL de foto de perfil/i);
    await user.clear(photoInput);

    const submitBtn = screen.getByRole('button', { name: /Guardar cambios/i });
    await user.click(submitBtn);

    expect(updateProfileMock).toHaveBeenCalledWith({
      full_name: 'Valentina Rossi',
      phone: '',
      location_zone: '',
      profile_photo_url: '',
    });
  });

  it('deshabilita el botón de guardado y muestra el texto de progreso mientras se ejecuta el submit', () => {
    const hook = createMockHook({ isSubmitting: true });

    render(
      <ClientProfileEditForm
        hook={hook}
        userEmail="valentina.rossi@example.com"
      />,
    );

    const submitBtn = screen.getByRole('button', { name: /Guardando\.\.\./i });
    expect(submitBtn).toBeDisabled();
  });

  it('muestra la imagen en el preview cuando existe una URL y hace fallback al avatar con iniciales si está vacío o falla', async () => {
    const user = userEvent.setup();
    const hook = createMockHook({
      profile: {
        ...mockProfile,
        avatarUrl: 'https://cdn.altoque.com/avatars/valen.jpg',
      },
    });

    render(
      <ClientProfileEditForm
        hook={hook}
        userEmail="valentina.rossi@example.com"
      />,
    );

    const previewImg = screen.getByAltText(/Vista previa del avatar de Valentina Rossi/i);
    expect(previewImg).toBeInTheDocument();
    expect(previewImg).toHaveAttribute('src', 'https://cdn.altoque.com/avatars/valen.jpg');

    // Simula fallo al cargar la imagen
    fireEvent.error(previewImg);

    expect(screen.getByTestId('avatar-preview-fallback')).toHaveTextContent('VR');

    // Al limpiar la URL de foto, se mantiene el fallback con iniciales
    const photoInput = screen.getByLabelText(/URL de foto de perfil/i);
    await user.clear(photoInput);

    expect(screen.getByTestId('avatar-preview-fallback')).toHaveTextContent('VR');
  });

  it('presenta de manera accesible el mensaje de error provisto por el hook', () => {
    const hook = createMockHook({
      errorMessage: 'No fue posible conectar con el servidor. Revisá tu conexión o intentá más tarde.',
    });

    render(
      <ClientProfileEditForm
        hook={hook}
        userEmail="valentina.rossi@example.com"
      />,
    );

    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent(
      'No fue posible conectar con el servidor. Revisá tu conexión o intentá más tarde.',
    );
  });

  it('presenta de manera accesible el mensaje de éxito exactamente "Cambios guardados."', () => {
    const hook = createMockHook({
      successMessage: 'Cambios guardados.',
    });

    render(
      <ClientProfileEditForm
        hook={hook}
        userEmail="valentina.rossi@example.com"
      />,
    );

    const statusBanner = screen.getByRole('status');
    expect(statusBanner).toHaveTextContent('Cambios guardados.');
  });

  it('muestra el esqueleto de carga cuando isFetching es true y el perfil aún no está disponible', () => {
    const hook = createMockHook({
      profile: null,
      isFetching: true,
    });

    render(
      <ClientProfileEditForm
        hook={hook}
        userEmail="valentina.rossi@example.com"
      />,
    );

    expect(screen.getByRole('status', { name: /Cargando perfil\.\.\./i })).toBeInTheDocument();
  });

  it('invoca el callback onSuccess al completar un submit exitoso', async () => {
    const user = userEvent.setup();
    const handleSuccess = vi.fn();
    const hook = createMockHook({
      updateProfile: vi.fn().mockResolvedValue(true),
    });

    render(
      <ClientProfileEditForm
        hook={hook}
        userEmail="valentina.rossi@example.com"
        onSuccess={handleSuccess}
      />,
    );

    const submitBtn = screen.getByRole('button', { name: /Guardar cambios/i });
    await user.click(submitBtn);

    await waitFor(() => {
      expect(handleSuccess).toHaveBeenCalledTimes(1);
    });
  });
});
