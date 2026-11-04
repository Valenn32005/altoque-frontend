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
    uploadPhoto: vi.fn().mockResolvedValue(true),
    refetch: vi.fn().mockResolvedValue(undefined),
    clearMessages: vi.fn(),
    ...overrides,
  };
}

function createImageFile(
  name = 'avatar.jpg',
  type = 'image/jpeg',
  sizeBytes = 1024,
): File {
  return new File([new Uint8Array(sizeBytes)], name, { type });
}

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
  fireEvent.drop(screen.getByTestId('client-photo-dropzone'), {
    dataTransfer: { files },
  });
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

    const photoInput = screen.getByLabelText(/Imagen de perfil/i);
    expect(photoInput).toHaveAttribute('type', 'file');
    expect(photoInput).toHaveAttribute('accept', '.jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp');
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

    const submitBtn = screen.getByRole('button', { name: /Guardar cambios/i });
    await user.click(submitBtn);

    expect(updateProfileMock).toHaveBeenCalledWith({
      full_name: 'Valentina Rossi',
      phone: '',
      location_zone: '',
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
  });

  it('muestra el fallback con iniciales cuando el perfil todavía no tiene foto', () => {
    const hook = createMockHook({
      profile: { ...mockProfile, avatarUrl: null },
    });

    render(
      <ClientProfileEditForm
        hook={hook}
        userEmail="valentina.rossi@example.com"
      />,
    );

    expect(screen.getByTestId('avatar-preview-fallback')).toHaveTextContent('VR');
    expect(
      screen.queryByRole('button', { name: /Quitar foto/i }),
    ).not.toBeInTheDocument();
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

  it('permite elegir una imagen válida, muestra la vista previa y la sube al backend', async () => {
    const user = userEvent.setup();
    const uploadPhotoMock = vi.fn().mockResolvedValue(true);
    const hook = createMockHook({ uploadPhoto: uploadPhotoMock });

    render(
      <ClientProfileEditForm
        hook={hook}
        userEmail="valentina.rossi@example.com"
      />,
    );

    const photoInput = screen.getByLabelText(/Imagen de perfil/i);
    const file = createImageFile('avatar.jpg', 'image/jpeg', 2048);

    fireEvent.change(photoInput, { target: { files: [file] } });

    // Vista previa local antes del envío
    const previewImg = screen.getByAltText(/Vista previa del avatar de Valentina Rossi/i);
    expect(previewImg.getAttribute('src')).toMatch(/^blob:/);

    const uploadBtn = screen.getByRole('button', { name: /Subir foto/i });
    expect(uploadBtn).not.toBeDisabled();

    await user.click(uploadBtn);

    await waitFor(() => {
      expect(uploadPhotoMock).toHaveBeenCalledTimes(1);
    });
    expect(uploadPhotoMock).toHaveBeenCalledWith(file);
  });

  it('muestra el error de formato y no sube el archivo cuando la imagen no es JPG, JPEG ni PNG', async () => {
    const uploadPhotoMock = vi.fn().mockResolvedValue(true);
    const hook = createMockHook({ uploadPhoto: uploadPhotoMock });

    render(
      <ClientProfileEditForm
        hook={hook}
        userEmail="valentina.rossi@example.com"
      />,
    );

    const photoInput = screen.getByLabelText(/Imagen de perfil/i);
    fireEvent.change(photoInput, {
      target: { files: [createImageFile('documento.pdf', 'application/pdf')] },
    });

    expect(
      await screen.findByText('Formato no permitido. Solo se aceptan imágenes JPG, JPEG, PNG o WEBP.'),
    ).toBeInTheDocument();

    expect(screen.getByRole('button', { name: /Subir foto/i })).toBeDisabled();
    expect(uploadPhotoMock).not.toHaveBeenCalled();
  });

  it('muestra el error de tamaño y no sube el archivo cuando la imagen supera los 5 MB', async () => {
    const uploadPhotoMock = vi.fn().mockResolvedValue(true);
    const hook = createMockHook({ uploadPhoto: uploadPhotoMock });

    render(
      <ClientProfileEditForm
        hook={hook}
        userEmail="valentina.rossi@example.com"
      />,
    );

    const photoInput = screen.getByLabelText(/Imagen de perfil/i);
    fireEvent.change(photoInput, {
      target: {
        files: [createImageFile('grande.png', 'image/png', 5 * 1024 * 1024 + 1)],
      },
    });

    expect(
      await screen.findByText('El archivo supera el tamaño máximo permitido de 5 MB.'),
    ).toBeInTheDocument();

    expect(screen.getByRole('button', { name: /Subir foto/i })).toBeDisabled();
    expect(uploadPhotoMock).not.toHaveBeenCalled();
  });

  it('permite pegar una imagen válida y la sube con el nombre normalizado', async () => {
    const user = userEvent.setup();
    const uploadPhotoMock = vi.fn().mockResolvedValue(true);
    const hook = createMockHook({ uploadPhoto: uploadPhotoMock });

    render(
      <ClientProfileEditForm
        hook={hook}
        userEmail="valentina.rossi@example.com"
      />,
    );

    pasteFiles(new File(['imagen'], 'image', { type: 'image/png' }));

    const previewImg = await screen.findByAltText(
      /Vista previa del avatar de Valentina Rossi/i,
    );
    expect(previewImg.getAttribute('src')).toMatch(/^blob:/);

    await user.click(screen.getByRole('button', { name: /Subir foto/i }));

    await waitFor(() => expect(uploadPhotoMock).toHaveBeenCalledTimes(1));
    const uploadedFile = uploadPhotoMock.mock.calls[0][0] as File;
    expect(uploadedFile.name).toBe('image.png');
  });

  it('rechaza una imagen pegada con formato inválido', async () => {
    const uploadPhotoMock = vi.fn().mockResolvedValue(true);
    const hook = createMockHook({ uploadPhoto: uploadPhotoMock });

    render(
      <ClientProfileEditForm
        hook={hook}
        userEmail="valentina.rossi@example.com"
      />,
    );

    pasteFiles(createImageFile('captura.gif', 'image/gif'));

    expect(
      await screen.findByText('Formato no permitido. Solo se aceptan imágenes JPG, JPEG, PNG o WEBP.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Subir foto/i })).toBeDisabled();
    expect(uploadPhotoMock).not.toHaveBeenCalled();
  });

  it('permite arrastrar una imagen válida a la zona de carga', async () => {
    const hook = createMockHook();

    render(
      <ClientProfileEditForm
        hook={hook}
        userEmail="valentina.rossi@example.com"
      />,
    );

    dropFiles(createImageFile('arrastrada.png', 'image/png'));

    const previewImg = await screen.findByAltText(
      /Vista previa del avatar de Valentina Rossi/i,
    );
    expect(previewImg.getAttribute('src')).toMatch(/^blob:/);
    expect(screen.getByRole('button', { name: /Subir foto/i })).not.toBeDisabled();
  });

  it('rechaza una imagen arrastrada con formato inválido', async () => {
    const uploadPhotoMock = vi.fn().mockResolvedValue(true);
    const hook = createMockHook({ uploadPhoto: uploadPhotoMock });

    render(
      <ClientProfileEditForm
        hook={hook}
        userEmail="valentina.rossi@example.com"
      />,
    );

    dropFiles(createImageFile('documento.pdf', 'application/pdf'));

    expect(
      await screen.findByText('Formato no permitido. Solo se aceptan imágenes JPG, JPEG, PNG o WEBP.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Subir foto/i })).toBeDisabled();
    expect(uploadPhotoMock).not.toHaveBeenCalled();
  });

  it('solicita el borrado de la foto actual al presionar "Quitar foto"', async () => {
    const user = userEvent.setup();
    const updateProfileMock = vi.fn().mockResolvedValue(true);
    const hook = createMockHook({ updateProfile: updateProfileMock });

    render(
      <ClientProfileEditForm
        hook={hook}
        userEmail="valentina.rossi@example.com"
      />,
    );

    await user.click(screen.getByRole('button', { name: /Quitar foto/i }));

    await waitFor(() => {
      expect(updateProfileMock).toHaveBeenCalledWith({ profile_photo_url: '' });
    });
  });
});
