import { useState } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ProfessionalProfileEditForm } from './ProfessionalProfileEditForm';
import type { UseMyProfessionalProfileResult } from '../../../hooks/useMyProfessionalProfile';
import type { ProfessionalProfileOwnResponse } from '../../../types/professional';

vi.mock('../../../services/platformConfigService', () => ({
  platformConfigService: {
    getCommissionRate: vi.fn(async () => 0.1),
    updateCommissionRate: vi.fn(),
  },
  PLATFORM_CONFIG_ERROR_MESSAGES: { LOAD: 'No pudimos obtener la comisión de la plataforma.' },
}));

const mocks = vi.hoisted(() => ({
  /** Mock del hook de geolocalización que consume CoverageRadiusSection. */
  geolocation: {
    latitude: null as number | null,
    longitude: null as number | null,
    accuracy: null as number | null,
    isLoading: false,
    error: null as string | null,
    isSupported: true,
    requestLocation: vi.fn(),
    clearError: vi.fn(),
  },
  /** Mock del hook de tracking para espiar cómo se arma la sección. */
  locationSync: {
    status: 'idle' as const,
    lastSyncedAt: null as number | null,
    sync: vi.fn(async () => true),
  },
  useProfessionalLocationSync: vi.fn(),
}));

vi.mock('../../../hooks/useGeolocation', () => ({
  useGeolocation: () => mocks.geolocation,
}));

vi.mock('../../../hooks/useProfessionalLocationSync', () => ({
  PROFESSIONAL_LOCATION_SYNC_INTERVAL_MS: 5 * 60 * 1000,
  useProfessionalLocationSync: (options: unknown) => {
    mocks.useProfessionalLocationSync(options);
    return mocks.locationSync;
  },
}));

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

vi.mock('../../../services/authService', () => ({
  authService: {
    listTrades: vi.fn().mockResolvedValue([
      { code: 'electricidad', name: 'Electricidad' },
      { code: 'plomeria', name: 'Plomería' },
    ]),
  },
}));

const mockProfile: ProfessionalProfileOwnResponse = {
  id: 'pro-201',
  fullName: 'Esteban Quito',
  profileImageUrl: 'https://cdn.altoque.com/avatars/esteban.jpg',
  phone: '+54 11 5566-7788',
  visitCost: 12500,
  active: true,
  trades: [{ id: 'trade-1', name: 'Electricidad', code: 'electricidad' }],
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
    changeTrades: vi.fn().mockResolvedValue(true),
    addCredential: vi.fn().mockResolvedValue(null),
    updateCredential: vi.fn().mockResolvedValue(null),
    deleteCredential: vi.fn().mockResolvedValue(true),
    uploadDocument: vi.fn().mockResolvedValue(true),
    uploadPhoto: vi.fn().mockResolvedValue(true),
    removeSpecialty: vi.fn().mockResolvedValue(true),
    addSpecialty: vi.fn().mockResolvedValue(true),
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
  fireEvent.drop(screen.getByTestId('professional-photo-dropzone'), {
    dataTransfer: { files },
  });
}

describe('ProfessionalProfileEditForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.geolocation.isLoading = false;
    mocks.geolocation.error = null;
    mocks.geolocation.isSupported = true;
    mocks.geolocation.requestLocation.mockReset();
    mocks.geolocation.requestLocation.mockResolvedValue({
      latitude: -34.6037,
      longitude: -58.3816,
      accuracy: 10,
    });
    mocks.useProfessionalLocationSync.mockReset();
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
    expect(photoInput).toHaveAttribute('accept', '.jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp');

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
      description: '',
      visit_cost: 12500,
      active: false,
    });
  });

  it.each([
    ['12500.10', 12500.1],
    ['100.1', 100.1],
    ['0.07', 0.07],
  ])('guarda el costo de visita %s sin rechazarlo por aritmética flotante', async (typed, expected) => {
    const user = userEvent.setup();
    const updateProfileMock = vi.fn().mockResolvedValue(true);
    render(
      <MemoryRouter>
        <ProfessionalProfileEditForm hook={createMockHook({ updateProfile: updateProfileMock })} />
      </MemoryRouter>,
    );
    const costField = screen.getByLabelText(/Costo de visita/);
    await user.clear(costField);
    await user.type(costField, typed);
    await user.click(screen.getByRole('button', { name: /Guardar cambios/i }));
    expect(updateProfileMock).toHaveBeenCalledWith(expect.objectContaining({ visit_cost: expected }));
  });

  it('marca el costo de visita como obligatorio con asterisco', () => {
    render(
      <MemoryRouter>
        <ProfessionalProfileEditForm hook={createMockHook()} />
      </MemoryRouter>,
    );
    const field = screen.getByLabelText(/Costo de visita/);
    expect(field).toBeRequired();
    expect(field.closest('div')?.querySelector('label span[aria-hidden="true"]')).toHaveTextContent('*');
  });

  it('informa la comisión de la plataforma y el neto estimado según el costo de visita', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <ProfessionalProfileEditForm hook={createMockHook()} />
      </MemoryRouter>,
    );
    const field = screen.getByLabelText(/Costo de visita/);
    await waitFor(() =>
      expect(field).toHaveAccessibleDescription(
        /Se aplicará una comisión del 10% sobre el valor de la visita técnica\. Si cobrás \$ 12\.500,00, la plataforma retiene \$ 1\.250,00 \(10%\) y recibís \$ 11\.250,00\./
      )
    );

    await user.clear(field);
    await user.type(field, '20000');
    expect(field).toHaveAccessibleDescription(/recibís \$ 18\.000,00\./);
  });

  it.each(['', '0', '-5', '10.001'])(
    'bloquea el guardado si el costo de visita es "%s" (obligatorio, mayor a cero, hasta 2 decimales)',
    async (typed) => {
      const user = userEvent.setup();
      const updateProfileMock = vi.fn().mockResolvedValue(true);
      render(
        <MemoryRouter>
          <ProfessionalProfileEditForm hook={createMockHook({ updateProfile: updateProfileMock })} />
        </MemoryRouter>,
      );
      const costField = screen.getByLabelText(/Costo de visita/);
      await user.clear(costField);
      if (typed) await user.type(costField, typed);
      await user.click(screen.getByRole('button', { name: /Guardar cambios/i }));
      expect(updateProfileMock).not.toHaveBeenCalled();
      expect(screen.getByText(/El costo de visita es obligatorio/)).toBeInTheDocument();
    },
  );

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
      description: '',
      visit_cost: 12500,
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

  it('agrega una especialidad técnica asociada a uno de los oficios del profesional', async () => {
    const user = userEvent.setup();
    const addSpecialtyMock = vi.fn().mockResolvedValue(true);
    const hook = createMockHook({ addSpecialty: addSpecialtyMock });

    render(
      <MemoryRouter>
        <ProfessionalProfileEditForm hook={hook} />
      </MemoryRouter>,
    );

    await user.selectOptions(screen.getByLabelText('Oficio de la nueva especialidad'), 'electricidad');
    await user.type(screen.getByLabelText('Nueva especialidad técnica'), 'Bombas presurizadoras');
    await user.click(screen.getByRole('button', { name: 'Agregar especialidad' }));

    await waitFor(() => {
      expect(addSpecialtyMock).toHaveBeenCalledWith({
        trade_code: 'electricidad',
        name: 'Bombas presurizadoras',
      });
    });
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

    const uploadBtn = screen.getByRole('button', { name: /(Subir|Reemplazar) foto/i });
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
      await screen.findByText('Formato no permitido. Solo se aceptan imágenes JPG, JPEG, PNG o WEBP.'),
    ).toBeInTheDocument();

    expect(screen.getByRole('button', { name: /(Subir|Reemplazar) foto/i })).toBeDisabled();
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

    expect(screen.getByRole('button', { name: /(Subir|Reemplazar) foto/i })).toBeDisabled();
    expect(uploadPhotoMock).not.toHaveBeenCalled();
  });

  it('permite pegar una imagen válida y la sube con el nombre normalizado', async () => {
    const user = userEvent.setup();
    const uploadPhotoMock = vi.fn().mockResolvedValue(true);
    const hook = createMockHook({ uploadPhoto: uploadPhotoMock });

    render(
      <MemoryRouter>
        <ProfessionalProfileEditForm hook={hook} />
      </MemoryRouter>,
    );

    pasteFiles(new File(['imagen'], 'image', { type: 'image/png' }));

    const previewImg = await screen.findByAltText(
      /Vista previa del avatar de Esteban Quito/i,
    );
    expect(previewImg.getAttribute('src')).toMatch(/^blob:/);

    await user.click(screen.getByRole('button', { name: /(Subir|Reemplazar) foto/i }));

    await waitFor(() => expect(uploadPhotoMock).toHaveBeenCalledTimes(1));
    const uploadedFile = uploadPhotoMock.mock.calls[0][0] as File;
    expect(uploadedFile.name).toBe('image.png');
  });

  it('rechaza una imagen pegada con formato inválido', async () => {
    const uploadPhotoMock = vi.fn().mockResolvedValue(true);
    const hook = createMockHook({ uploadPhoto: uploadPhotoMock });

    render(
      <MemoryRouter>
        <ProfessionalProfileEditForm hook={hook} />
      </MemoryRouter>,
    );

    pasteFiles(createImageFile('captura.gif', 'image/gif'));

    expect(
      await screen.findByText('Formato no permitido. Solo se aceptan imágenes JPG, JPEG, PNG o WEBP.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /(Subir|Reemplazar) foto/i })).toBeDisabled();
    expect(uploadPhotoMock).not.toHaveBeenCalled();
  });

  it('permite arrastrar una imagen válida a la zona de carga', async () => {
    const hook = createMockHook();

    render(
      <MemoryRouter>
        <ProfessionalProfileEditForm hook={hook} />
      </MemoryRouter>,
    );

    dropFiles(createImageFile('arrastrada.png', 'image/png'));

    const previewImg = await screen.findByAltText(
      /Vista previa del avatar de Esteban Quito/i,
    );
    expect(previewImg.getAttribute('src')).toMatch(/^blob:/);
    expect(screen.getByRole('button', { name: /(Subir|Reemplazar) foto/i })).not.toBeDisabled();
  });

  it('rechaza una imagen arrastrada con formato inválido', async () => {
    const uploadPhotoMock = vi.fn().mockResolvedValue(true);
    const hook = createMockHook({ uploadPhoto: uploadPhotoMock });

    render(
      <MemoryRouter>
        <ProfessionalProfileEditForm hook={hook} />
      </MemoryRouter>,
    );

    dropFiles(createImageFile('documento.pdf', 'application/pdf'));

    expect(
      await screen.findByText('Formato no permitido. Solo se aceptan imágenes JPG, JPEG, PNG o WEBP.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /(Subir|Reemplazar) foto/i })).toBeDisabled();
    expect(uploadPhotoMock).not.toHaveBeenCalled();
  });

  it('no permite eliminar la foto de perfil: solo reemplazarla', async () => {
    const updateProfileMock = vi.fn().mockResolvedValue(true);
    const hook = createMockHook({ updateProfile: updateProfileMock });

    render(
      <MemoryRouter>
        <ProfessionalProfileEditForm hook={hook} />
      </MemoryRouter>,
    );

    expect(
      screen.queryByRole('button', { name: /Quitar foto/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByText(/podés reemplazarla, pero no eliminarla/i),
    ).toBeInTheDocument();

    const file = createImageFile('nueva.jpg', 'image/jpeg', 2048);
    fireEvent.change(screen.getByLabelText(/Imagen de perfil/i), {
      target: { files: [file] },
    });

    expect(screen.getByRole('button', { name: /Reemplazar foto/i })).not.toBeDisabled();
    expect(updateProfileMock).not.toHaveBeenCalledWith({ profile_image_url: '' });
  });
});

describe('ProfessionalProfileEditForm - zona de cobertura', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.geolocation.isLoading = false;
    mocks.geolocation.error = null;
    mocks.geolocation.isSupported = true;
    mocks.geolocation.requestLocation.mockReset();
    mocks.geolocation.requestLocation.mockResolvedValue({
      latitude: -34.6037,
      longitude: -58.3816,
      accuracy: 10,
    });
    mocks.useProfessionalLocationSync.mockReset();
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

  it('muestra el toggle activo con el radio guardado y sin capturas manuales ni coordenadas crudas', () => {
    const hook = createMockHook({ profile: profileWithCoverage() });

    render(
      <MemoryRouter>
        <ProfessionalProfileEditForm hook={hook} />
      </MemoryRouter>,
    );

    expect(screen.getByLabelText(/Zona de cobertura activa/i)).toBeChecked();
    expect(screen.getByText('Activa')).toBeInTheDocument();

    const slider = screen.getByLabelText('Radio de cobertura (km)') as HTMLInputElement;
    expect(slider).toHaveAttribute('type', 'range');
    expect(slider).toHaveValue('12');
    expect(slider).not.toBeDisabled();
    expect(screen.getByText('12 km')).toBeInTheDocument();

    // Los elementos manuales/técnicos ya no existen.
    expect(screen.queryByRole('button', { name: /Obtener mi ubicación actual/i })).not.toBeInTheDocument();
    expect(screen.queryByText('Latitud')).not.toBeInTheDocument();
    expect(screen.queryByText('Longitud')).not.toBeInTheDocument();
    // La zona descriptiva en texto sigue sin existir.
    expect(screen.queryByLabelText(/Zona descriptiva/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Palermo, CABA/i)).not.toBeInTheDocument();

    // El tracking pasivo arranca ligado al toggle activo.
    expect(mocks.useProfessionalLocationSync).toHaveBeenCalledWith({
      enabled: true,
      intervalEnabled: true,
    });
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

  it('no envía el radio si el toggle activo queda sin tocar (conserva su valor actual)', async () => {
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

    await user.click(screen.getByRole('button', { name: /Guardar cambios/i }));

    await waitFor(() => {
      expect(updateProfileMock).toHaveBeenCalled();
    });
    expect(updateProfileMock.mock.calls[0][0]).not.toHaveProperty('coverage_radius_km');
    // Sin tocar nada, las coordenadas del perfil se reenvían como centro.
    expect(updateProfileMock.mock.calls[0][0]).toMatchObject({
      coverage_latitude: -34.6037,
      coverage_longitude: -58.3816,
    });
  });

  it('apaga el toggle: slider inhabilitado en 0 km y PATCH con radio 0', async () => {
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

    const toggle = screen.getByLabelText(/Zona de cobertura activa/i);
    await user.click(toggle);
    expect(toggle).not.toBeChecked();
    expect(screen.getByText('Inactiva')).toBeInTheDocument();

    const slider = screen.getByLabelText('Radio de cobertura (km)') as HTMLInputElement;
    expect(slider).toBeDisabled();
    expect(slider).toHaveValue('0');
    expect(screen.getByText('0 km')).toBeInTheDocument();

    // El tracking quedó pausado al desactivar la zona.
    expect(mocks.useProfessionalLocationSync).toHaveBeenLastCalledWith({
      enabled: false,
      intervalEnabled: false,
    });

    await user.click(screen.getByRole('button', { name: /Guardar cambios/i }));

    await waitFor(() => {
      expect(updateProfileMock).toHaveBeenCalledWith(
        expect.objectContaining({
          coverage_radius_km: 0,
          coverage_latitude: -34.6037,
          coverage_longitude: -58.3816,
        }),
      );
    });
  });

  it('activa el toggle: pide geolocalización sin clics extra, habilita el slider y arranca el tracking', async () => {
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

    const toggle = screen.getByLabelText(/Zona de cobertura activa/i);
    const slider = screen.getByLabelText('Radio de cobertura (km)') as HTMLInputElement;
    expect(slider).toBeDisabled();

    await user.click(toggle);

    // Permiso del navegador solicitado automáticamente por el toggle.
    expect(mocks.geolocation.requestLocation).toHaveBeenCalledTimes(1);
    expect(toggle).toBeChecked();
    expect(screen.getByText('Activa')).toBeInTheDocument();

    const enabledSlider = screen.getByLabelText('Radio de cobertura (km)') as HTMLInputElement;
    expect(enabledSlider).not.toBeDisabled();
    expect(enabledSlider).toHaveValue('10');
    expect(screen.getByText('10 km')).toBeInTheDocument();

    // El tracking arranca con la zona activa y fuerza el primer envío.
    expect(mocks.useProfessionalLocationSync).toHaveBeenLastCalledWith({
      enabled: true,
      intervalEnabled: true,
    });
    expect(mocks.locationSync.sync).toHaveBeenCalledWith(true);

    await user.click(screen.getByRole('button', { name: /Guardar cambios/i }));

    await waitFor(() => {
      expect(updateProfileMock).toHaveBeenCalledWith(
        expect.objectContaining({
          coverage_latitude: -34.6037,
          coverage_longitude: -58.3816,
          coverage_radius_km: 10,
        }),
      );
    });
  });

  it('mantiene el radio previo del perfil si es mayor a 0 al reactivar la zona', async () => {
    const user = userEvent.setup();
    const hook = createMockHook({ profile: profileWithCoverage() });

    render(
      <MemoryRouter>
        <ProfessionalProfileEditForm hook={hook} />
      </MemoryRouter>,
    );

    const toggle = screen.getByLabelText(/Zona de cobertura activa/i);
    await user.click(toggle); // apagar
    await user.click(toggle); // reactivar

    const slider = screen.getByLabelText('Radio de cobertura (km)') as HTMLInputElement;
    expect(slider).toHaveValue('10'); // el radio de 12 se había puesto en 0 al apagar
    expect(mocks.geolocation.requestLocation).toHaveBeenCalledTimes(1);
  });

  it('no activa la zona si el permiso del navegador falla y muestra la explicación', async () => {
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

    mocks.geolocation.error = 'No autorizaste el acceso a tu ubicación.';
    mocks.geolocation.requestLocation.mockResolvedValue(null);

    const toggle = screen.getByLabelText(/Zona de cobertura activa/i);
    await user.click(toggle);

    expect(toggle).not.toBeChecked();
    expect(
      await screen.findByText('No autorizaste el acceso a tu ubicación.'),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Guardar cambios/i }));
    await waitFor(() => {
      expect(updateProfileMock).toHaveBeenCalled();
    });
    expect(updateProfileMock.mock.calls[0][0]).not.toHaveProperty('coverage_latitude');
    expect(updateProfileMock.mock.calls[0][0]).not.toHaveProperty('coverage_longitude');
    expect(updateProfileMock.mock.calls[0][0]).not.toHaveProperty('coverage_radius_km');
  });

  it('no activa la zona si el navegador no soporta geolocalización', async () => {
    const user = userEvent.setup();
    const hook = createMockHook({
      profile: profileWithCoverage({ coverageLatitude: null, coverageLongitude: null }),
    });

    render(
      <MemoryRouter>
        <ProfessionalProfileEditForm hook={hook} />
      </MemoryRouter>,
    );

    mocks.geolocation.isSupported = false;

    const toggle = screen.getByLabelText(/Zona de cobertura activa/i);
    await user.click(toggle);

    expect(mocks.geolocation.requestLocation).not.toHaveBeenCalled();
    expect(
      await screen.findByText(
        'Tu navegador no soporta geolocalización. Configurá tu zona desde un dispositivo con GPS o con un navegador compatible.',
      ),
    ).toBeInTheDocument();
    expect(toggle).not.toBeChecked();
  });

  it('no envía nada de cobertura cuando el profile no tiene zona y el toggle queda apagado', async () => {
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

    expect(screen.getByLabelText('Radio de cobertura (km)')).toBeDisabled();
    expect(mocks.useProfessionalLocationSync).toHaveBeenCalledWith({
      enabled: false,
      intervalEnabled: false,
    });

    await user.click(screen.getByRole('button', { name: /Guardar cambios/i }));

    await waitFor(() => {
      expect(updateProfileMock).toHaveBeenCalled();
    });
    const payload = updateProfileMock.mock.calls[0][0];
    expect(payload).not.toHaveProperty('coverage_latitude');
    expect(payload).not.toHaveProperty('coverage_longitude');
    expect(payload).not.toHaveProperty('coverage_radius_km');
  });

  it('cambia de profesión reutilizando el selector de oficios y la nueva declaración jurada', async () => {
    const user = userEvent.setup();
    const changeTradesMock = vi.fn().mockResolvedValue(true);
    const hook = createMockHook({ changeTrades: changeTradesMock });

    render(
      <MemoryRouter>
        <ProfessionalProfileEditForm hook={hook} />
      </MemoryRouter>,
    );

    await user.click(screen.getByRole('button', { name: /Cambiar profesión/i }));

    const dialog = await screen.findByRole('dialog', { name: /Cambiar profesión/i });
    expect(dialog).toBeInTheDocument();
    expect(
      screen.getByText(/Hasta que la aceptes, tu perfil conserva la profesión actual/i),
    ).toBeInTheDocument();

    // El oficio actual aparece preseleccionado en el selector.
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Electricidad/i })).toBeEnabled();
    });
    await user.click(screen.getByRole('button', { name: /Electricidad/i }));
    expect(screen.getByRole('checkbox', { name: 'Electricidad' })).toBeChecked();
    await user.click(screen.getByRole('checkbox', { name: 'Plomería' }));
    await user.click(
      screen.getByRole('checkbox', {
        name: /Acepto la declaración jurada con los oficios seleccionados/i,
      }),
    );

    expect(
      screen.getByText(/declaro bajo juramento que cuento con la experiencia/i),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Firmar y cambiar profesión/i }));

    await waitFor(() => {
      expect(changeTradesMock).toHaveBeenCalledWith(
        ['electricidad', 'plomeria'],
        true,
      );
    });
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });
});

describe('ProfessionalProfileEditForm — 409 de límite por plan (US 30, T031)', () => {
  const BACKEND_MESSAGE =
    'El Plan Estándar permite un máximo de 2 oficios activos. Actualizá a Plan Pro o Max para oficios ilimitados.';

  it('muestra el message del backend tal cual, conserva la selección y no cierra el diálogo', async () => {
    const user = userEvent.setup();

    function Wrapper() {
      const [hook, setHook] = useState(() =>
        createMockHook({
          changeTrades: vi.fn(async () => {
            setHook((current) => ({ ...current, errorMessage: BACKEND_MESSAGE }));
            return false;
          }),
        }),
      );
      return <ProfessionalProfileEditForm hook={hook} />;
    }

    render(
      <MemoryRouter>
        <Wrapper />
      </MemoryRouter>,
    );

    await user.click(screen.getByRole('button', { name: /Cambiar profesión/i }));
    const dialog = await screen.findByRole('dialog', { name: /Cambiar profesión/i });

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Electricidad/i })).toBeEnabled();
    });
    await user.click(screen.getByRole('button', { name: /Electricidad/i }));
    await user.click(screen.getByRole('checkbox', { name: 'Plomería' }));
    await user.click(
      screen.getByRole('checkbox', {
        name: /Acepto la declaración jurada con los oficios seleccionados/i,
      }),
    );
    await user.click(screen.getByRole('button', { name: /Firmar y cambiar profesión/i }));

    await waitFor(() => {
      expect(screen.getByText(BACKEND_MESSAGE)).toBeInTheDocument();
    });
    expect(dialog).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Electricidad/i }));
    expect(screen.getByRole('checkbox', { name: 'Plomería' })).toBeChecked();
    expect(
      screen.getByRole('checkbox', {
        name: /Acepto la declaración jurada con los oficios seleccionados/i,
      }),
    ).toBeChecked();
  });
});
