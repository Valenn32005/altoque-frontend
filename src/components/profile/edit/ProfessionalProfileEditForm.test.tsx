import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ProfessionalProfileEditForm } from './ProfessionalProfileEditForm';
import type { UseMyProfessionalProfileResult } from '../../../hooks/useMyProfessionalProfile';
import type { ProfessionalProfileOwnResponse } from '../../../types/professional';

const mockAuthUser = {
  id: 201,
  fullName: 'Esteban Quito',
  email: 'esteban.profesional@example.com',
  profilePhotoUrl: null,
  token: 'jwt-token-pro-123',
  authenticatedAt: 1000,
};

vi.mock('../../../hooks/useAuth', () => ({
  useAuth: () => ({
    user: mockAuthUser,
    logout: vi.fn(),
    updateSessionUser: vi.fn(),
  }),
}));

const mockProfile: ProfessionalProfileOwnResponse = {
  id: 'pro-201',
  fullName: 'Esteban Quito',
  profileImageUrl: 'https://cdn.altoque.com/avatars/esteban.jpg',
  phone: '+54 11 5566-7788',
  active: true,
  trades: [{ id: 'trade-1', name: 'Electricidad' }],
  specialties: [
    { id: 'sp-1', name: 'Instalaciones monofásicas', tradeName: 'Electricidad' },
    { id: 'sp-2', name: 'Tableros eléctricos', tradeName: 'Electricidad' },
  ],
  credentials: [],
  ratingSummary: {
    averageRating: 4.7,
    totalReviews: 5,
    hasReviews: true,
  },
  recentReviews: [],
  portfolio: [
    {
      id: 'port-1',
      title: 'Tablero principal',
      displayOrder: 1,
      photos: [
        { id: 'photo-1', imageUrl: 'https://cdn.altoque.com/port/1.jpg', displayOrder: 1 },
      ],
    },
    {
      id: 'port-2',
      title: 'Térmicas y disyuntor',
      displayOrder: 2,
      photos: [
        { id: 'photo-2', imageUrl: 'https://cdn.altoque.com/port/2.jpg', displayOrder: 1 },
      ],
    },
  ],
};

function createMockHook(
  overrides?: Partial<UseMyProfessionalProfileResult>,
): UseMyProfessionalProfileResult {
  return {
    profile: mockProfile,
    isFetching: false,
    isSubmitting: false,
    errorMessage: null,
    successMessage: null,
    updateProfile: vi.fn().mockResolvedValue(true),
    addCredential: vi.fn().mockResolvedValue(null),
    updateCredential: vi.fn().mockResolvedValue(null),
    deleteCredential: vi.fn().mockResolvedValue(true),
    uploadDocument: vi.fn().mockResolvedValue(true),
    uploadPhoto: vi.fn().mockResolvedValue(true),
    removeSpecialty: vi.fn().mockResolvedValue(true),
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

describe('ProfessionalProfileEditForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renderiza el formulario con los datos iniciales del perfil y el email en solo lectura', () => {
    const hook = createMockHook();

    render(
      <MemoryRouter>
        <ProfessionalProfileEditForm
          hook={hook}
          userEmail="esteban.profesional@example.com"
        />
      </MemoryRouter>,
    );

    const nameInput = screen.getByLabelText(/Nombre completo/i);
    expect(nameInput).toHaveValue('Esteban Quito');

    const emailInput = screen.getByLabelText(/^Email/i);
    expect(emailInput).toHaveValue('esteban.profesional@example.com');
    expect(emailInput).toBeDisabled();
    expect(
      screen.getByText('Es el email con el que ingresás; no se puede cambiar desde acá.'),
    ).toBeInTheDocument();

    const phoneInput = screen.getByLabelText(/Teléfono/i);
    expect(phoneInput).toHaveValue('+54 11 5566-7788');

    const photoInput = screen.getByLabelText(/Imagen de perfil/i);
    expect(photoInput).toHaveAttribute('type', 'file');
    expect(photoInput).toHaveAttribute('accept', '.jpg,.jpeg,.png,image/jpeg,image/png');

    const toggle = screen.getByLabelText(/Disponibilidad operativa/i);
    expect(toggle).toBeChecked();
    expect(screen.getByText('Disponible para recibir solicitudes de clientes.')).toBeInTheDocument();
  });

  it('guarda exitosamente datos y disponibilidad enviando campos snake_case', async () => {
    const user = userEvent.setup();
    const updateProfileMock = vi.fn().mockResolvedValue(true);
    const hook = createMockHook({ updateProfile: updateProfileMock });

    render(
      <MemoryRouter>
        <ProfessionalProfileEditForm hook={hook} />
      </MemoryRouter>,
    );

    const nameInput = screen.getByLabelText(/Nombre completo/i);
    await user.clear(nameInput);
    await user.type(nameInput, 'Esteban Julio Quito');

    const toggle = screen.getByLabelText(/Disponibilidad operativa/i);
    await user.click(toggle); // Conmuta a false

    const submitBtn = screen.getByRole('button', { name: /Guardar cambios/i });
    await user.click(submitBtn);

    expect(updateProfileMock).toHaveBeenCalledTimes(1);
    expect(updateProfileMock).toHaveBeenCalledWith({
      full_name: 'Esteban Julio Quito',
      phone: '+54 11 5566-7788',
      active: false,
    });
  });

  it('bloquea el submit y muestra error si el nombre está vacío o con puros espacios', async () => {
    const user = userEvent.setup();
    const updateProfileMock = vi.fn();
    const hook = createMockHook({ updateProfile: updateProfileMock });

    render(
      <MemoryRouter>
        <ProfessionalProfileEditForm hook={hook} />
      </MemoryRouter>,
    );

    const nameInput = screen.getByLabelText(/Nombre completo/i);
    await user.clear(nameInput);
    await user.type(nameInput, '    ');

    const submitBtn = screen.getByRole('button', { name: /Guardar cambios/i });
    await user.click(submitBtn);

    expect(updateProfileMock).not.toHaveBeenCalled();
    expect(screen.getAllByText('El nombre no puede quedar vacío.').length).toBeGreaterThanOrEqual(1);
  });

  it('tolera teléfono ausente y envía cadenas vacías al limpiar campos opcionales', async () => {
    const user = userEvent.setup();
    const updateProfileMock = vi.fn().mockResolvedValue(true);
    const hook = createMockHook({
      profile: { ...mockProfile, phone: null },
      updateProfile: updateProfileMock,
    });

    render(
      <MemoryRouter>
        <ProfessionalProfileEditForm hook={hook} />
      </MemoryRouter>,
    );

    const phoneInput = screen.getByLabelText(/Teléfono/i);
    expect(phoneInput).toHaveValue('');

    const submitBtn = screen.getByRole('button', { name: /Guardar cambios/i });
    await user.click(submitBtn);

    expect(updateProfileMock).toHaveBeenCalledWith({
      full_name: 'Esteban Quito',
      phone: '',
      active: true,
    });
  });

  it('muestra la lista de especialidades y permite quitar una abriendo el diálogo de confirmación', async () => {
    const user = userEvent.setup();
    const removeSpecialtyMock = vi.fn().mockResolvedValue(true);
    const hook = createMockHook({ removeSpecialty: removeSpecialtyMock });

    render(
      <MemoryRouter>
        <ProfessionalProfileEditForm hook={hook} />
      </MemoryRouter>,
    );

    expect(screen.getByText('Instalaciones monofásicas')).toBeInTheDocument();
    expect(screen.getByText('Tableros eléctricos')).toBeInTheDocument();

    const deleteButtons = screen.getAllByRole('button', { name: /^Quitar especialidad/i });
    expect(deleteButtons).toHaveLength(2);

    // Abrir diálogo para la primera especialidad
    await user.click(deleteButtons[0]);

    expect(
      screen.getByRole('dialog', { name: 'Quitar especialidad' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/¿Estás seguro de quitar la especialidad/i),
    ).toBeInTheDocument();

    // Confirmar en el diálogo
    const confirmBtn = screen.getByRole('button', { name: 'Quitar especialidad' });
    await user.click(confirmBtn);

    expect(removeSpecialtyMock).toHaveBeenCalledWith('sp-1');
  });

  it('deshabilita el botón "Quitar" y muestra advertencia cuando solo queda 1 especialidad', () => {
    const singleSpecialtyProfile: ProfessionalProfileOwnResponse = {
      ...mockProfile,
      specialties: [
        { id: 'sp-single', name: 'Instalaciones monofásicas', tradeName: 'Electricidad' },
      ],
    };
    const hook = createMockHook({ profile: singleSpecialtyProfile });

    render(
      <MemoryRouter>
        <ProfessionalProfileEditForm hook={hook} />
      </MemoryRouter>,
    );

    const deleteBtn = screen.getByRole('button', { name: /Quitar especialidad/i });
    expect(deleteBtn).toBeDisabled();

    expect(
      screen.getByText('Debés conservar al menos una especialidad.'),
    ).toBeInTheDocument();
  });

  it('renderiza enlace a /mi-portfolio mostrando la cantidad de fotos actual', () => {
    const hook = createMockHook();

    render(
      <MemoryRouter>
        <ProfessionalProfileEditForm hook={hook} />
      </MemoryRouter>,
    );

    const portfolioLink = screen.getByRole('link', {
      name: 'Mi Portfolio (2 de 4 trabajos)',
    });
    expect(portfolioLink).toBeInTheDocument();
    expect(portfolioLink).toHaveAttribute('href', '/mi-portfolio');
  });

  it('deshabilita el botón de guardado y muestra "Guardando..." durante el submit', () => {
    const hook = createMockHook({ isSubmitting: true });

    render(
      <MemoryRouter>
        <ProfessionalProfileEditForm hook={hook} />
      </MemoryRouter>,
    );

    const submitBtn = screen.getByRole('button', { name: /Guardando\.\.\./i });
    expect(submitBtn).toBeDisabled();
  });

  it('muestra banner de error cuando errorMessage está presente', () => {
    const hook = createMockHook({ errorMessage: 'Error al actualizar el perfil' });

    render(
      <MemoryRouter>
        <ProfessionalProfileEditForm hook={hook} />
      </MemoryRouter>,
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText('Error al actualizar el perfil')).toBeInTheDocument();
  });

  it('muestra banner de éxito cuando successMessage está presente', () => {
    const hook = createMockHook({ successMessage: 'Cambios guardados.' });

    render(
      <MemoryRouter>
        <ProfessionalProfileEditForm hook={hook} />
      </MemoryRouter>,
    );

    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(screen.getByText('Cambios guardados.')).toBeInTheDocument();
  });

  it('hace fallback al avatar con iniciales cuando la URL de foto es inválida o falla', () => {
    const hook = createMockHook({
      profile: {
        ...mockProfile,
        profileImageUrl: 'https://cdn.altoque.com/avatars/esteban.jpg',
      },
    });

    render(
      <MemoryRouter>
        <ProfessionalProfileEditForm hook={hook} />
      </MemoryRouter>,
    );

    const img = screen.getByRole('img', { name: /Vista previa del avatar/i });
    fireEvent.error(img);

    expect(screen.getByTestId('avatar-preview-fallback')).toBeInTheDocument();
    expect(screen.getByText('EQ')).toBeInTheDocument();
  });

  it('permite elegir una imagen válida, muestra la vista previa y la sube al backend', async () => {
    const user = userEvent.setup();
    const uploadPhotoMock = vi.fn().mockResolvedValue(true);
    const hook = createMockHook({ uploadPhoto: uploadPhotoMock });

    render(
      <MemoryRouter>
        <ProfessionalProfileEditForm hook={hook} />
      </MemoryRouter>,
    );

    const photoInput = screen.getByLabelText(/Imagen de perfil/i);
    const file = createImageFile('avatar.jpg', 'image/jpeg', 2048);

    fireEvent.change(photoInput, { target: { files: [file] } });

    const previewImg = screen.getByAltText(/Vista previa del avatar de Esteban Quito/i);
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
      <MemoryRouter>
        <ProfessionalProfileEditForm hook={hook} />
      </MemoryRouter>,
    );

    const photoInput = screen.getByLabelText(/Imagen de perfil/i);
    fireEvent.change(photoInput, {
      target: { files: [createImageFile('documento.pdf', 'application/pdf')] },
    });

    expect(
      await screen.findByText('Formato no permitido. Solo se aceptan imágenes JPG, JPEG o PNG.'),
    ).toBeInTheDocument();

    expect(screen.getByRole('button', { name: /Subir foto/i })).toBeDisabled();
    expect(uploadPhotoMock).not.toHaveBeenCalled();
  });

  it('muestra el error de tamaño y no sube el archivo cuando la imagen supera los 5 MB', async () => {
    const uploadPhotoMock = vi.fn().mockResolvedValue(true);
    const hook = createMockHook({ uploadPhoto: uploadPhotoMock });

    render(
      <MemoryRouter>
        <ProfessionalProfileEditForm hook={hook} />
      </MemoryRouter>,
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

  it('solicita el borrado de la foto actual al presionar "Quitar foto"', async () => {
    const user = userEvent.setup();
    const updateProfileMock = vi.fn().mockResolvedValue(true);
    const hook = createMockHook({ updateProfile: updateProfileMock });

    render(
      <MemoryRouter>
        <ProfessionalProfileEditForm hook={hook} />
      </MemoryRouter>,
    );

    await user.click(screen.getByRole('button', { name: /Quitar foto/i }));

    await waitFor(() => {
      expect(updateProfileMock).toHaveBeenCalledWith({ profile_image_url: '' });
    });
  });
});

describe('ProfessionalProfileEditForm - radio de cobertura', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const profileWithCoverage = (
    overrides?: Partial<ProfessionalProfileOwnResponse>,
  ): ProfessionalProfileOwnResponse => ({
    ...mockProfile,
    coverageLatitude: -34.6037,
    coverageLongitude: -58.3816,
    coverageRadiusKm: 12,
    ...overrides,
  });

  it('precarga el valor guardado del radio y ya no muestra el campo de zona textual', () => {
    const hook = createMockHook({ profile: profileWithCoverage() });

    render(
      <MemoryRouter>
        <ProfessionalProfileEditForm hook={hook} />
      </MemoryRouter>,
    );

    const slider = screen.getByLabelText('Radio de cobertura (km)') as HTMLInputElement;
    expect(slider).toHaveAttribute('type', 'range');
    expect(slider).toHaveValue('12');
    expect(screen.getByText('12 km')).toBeInTheDocument();

    // La zona en texto ya no existe en el formulario.
    expect(screen.queryByLabelText(/Zona descriptiva/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Palermo, CABA/i)).not.toBeInTheDocument();
  });

  it('usa 10 km por defecto cuando el perfil no tiene radio guardado', () => {
    const hook = createMockHook({
      profile: profileWithCoverage({ coverageRadiusKm: null }),
    });

    render(
      <MemoryRouter>
        <ProfessionalProfileEditForm hook={hook} />
      </MemoryRouter>,
    );

    const slider = screen.getByLabelText('Radio de cobertura (km)') as HTMLInputElement;
    expect(slider).toHaveValue('10');
    expect(screen.getByText('10 km')).toBeInTheDocument();
  });

  it('envía el radio al guardar después de mover el slider', async () => {
    const user = userEvent.setup();
    const updateProfileMock = vi.fn().mockResolvedValue(true);
    const hook = createMockHook({
      profile: profileWithCoverage(),
      updateProfile: updateProfileMock,
    });

    render(
      <MemoryRouter>
        <ProfessionalProfileEditForm hook={hook} />
      </MemoryRouter>,
    );

    const slider = screen.getByLabelText('Radio de cobertura (km)');
    fireEvent.change(slider, { target: { value: '45' } });
    expect(screen.getByText('45 km')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Guardar cambios/i }));

    await waitFor(() => {
      expect(updateProfileMock).toHaveBeenCalledWith(
        expect.objectContaining({ coverage_radius_km: 45 }),
      );
    });
    expect(
      updateProfileMock.mock.calls[0][0],
    ).not.toHaveProperty('coverage_zone');
  });

  it('envía el límite inferior del radio (0 km)', async () => {
    const user = userEvent.setup();
    const updateProfileMock = vi.fn().mockResolvedValue(true);
    const hook = createMockHook({
      profile: profileWithCoverage(),
      updateProfile: updateProfileMock,
    });

    render(
      <MemoryRouter>
        <ProfessionalProfileEditForm hook={hook} />
      </MemoryRouter>,
    );

    const slider = screen.getByLabelText('Radio de cobertura (km)');
    fireEvent.change(slider, { target: { value: '0' } });

    await user.click(screen.getByRole('button', { name: /Guardar cambios/i }));

    await waitFor(() => {
      expect(updateProfileMock).toHaveBeenCalledWith(
        expect.objectContaining({ coverage_radius_km: 0 }),
      );
    });
  });

  it('envía el límite superior del radio (100 km)', async () => {
    const user = userEvent.setup();
    const updateProfileMock = vi.fn().mockResolvedValue(true);
    const hook = createMockHook({
      profile: profileWithCoverage(),
      updateProfile: updateProfileMock,
    });

    render(
      <MemoryRouter>
        <ProfessionalProfileEditForm hook={hook} />
      </MemoryRouter>,
    );

    const slider = screen.getByLabelText('Radio de cobertura (km)');
    fireEvent.change(slider, { target: { value: '100' } });

    await user.click(screen.getByRole('button', { name: /Guardar cambios/i }));

    await waitFor(() => {
      expect(updateProfileMock).toHaveBeenCalledWith(
        expect.objectContaining({ coverage_radius_km: 100 }),
      );
    });
  });

  it('exige ubicación capturada antes de enviar un radio configurado', async () => {
    const user = userEvent.setup();
    const updateProfileMock = vi.fn().mockResolvedValue(true);
    const hook = createMockHook({
      profile: profileWithCoverage({ coverageLatitude: null, coverageLongitude: null }),
      updateProfile: updateProfileMock,
    });

    render(
      <MemoryRouter>
        <ProfessionalProfileEditForm hook={hook} />
      </MemoryRouter>,
    );

    const slider = screen.getByLabelText('Radio de cobertura (km)');
    fireEvent.change(slider, { target: { value: '30' } });

    await user.click(screen.getByRole('button', { name: /Guardar cambios/i }));

    expect(
      await screen.findAllByText(
        'Para definir el radio de cobertura primero capturá tu ubicación actual.',
      ),
    ).toHaveLength(2);
    expect(updateProfileMock).not.toHaveBeenCalled();
  });

  it('no envía el radio si el usuario no tocó el slider (conserva null = sin límite)', async () => {
    const user = userEvent.setup();
    const updateProfileMock = vi.fn().mockResolvedValue(true);
    const hook = createMockHook({
      profile: profileWithCoverage({ coverageRadiusKm: null, coverageLatitude: null, coverageLongitude: null }),
      updateProfile: updateProfileMock,
    });

    render(
      <MemoryRouter>
        <ProfessionalProfileEditForm hook={hook} />
      </MemoryRouter>,
    );

    await user.click(screen.getByRole('button', { name: /Guardar cambios/i }));

    await waitFor(() => {
      expect(updateProfileMock).toHaveBeenCalled();
    });
    expect(updateProfileMock.mock.calls[0][0]).not.toHaveProperty('coverage_radius_km');
  });
});
