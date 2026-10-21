import { fireEvent, render, screen } from '@testing-library/react';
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
      imageUrl: 'https://cdn.altoque.com/port/1.jpg',
      displayOrder: 1,
    },
    {
      id: 'port-2',
      title: 'Térmicas y disyuntor',
      imageUrl: 'https://cdn.altoque.com/port/2.jpg',
      displayOrder: 2,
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
    uploadDocument: vi.fn().mockResolvedValue(true),
    removeSpecialty: vi.fn().mockResolvedValue(true),
    refetch: vi.fn().mockResolvedValue(undefined),
    clearMessages: vi.fn(),
    ...overrides,
  };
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

    const photoInput = screen.getByLabelText(/URL de foto de perfil/i);
    expect(photoInput).toHaveValue('https://cdn.altoque.com/avatars/esteban.jpg');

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
      profile_image_url: 'https://cdn.altoque.com/avatars/esteban.jpg',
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

    const photoInput = screen.getByLabelText(/URL de foto de perfil/i);
    await user.clear(photoInput);

    const submitBtn = screen.getByRole('button', { name: /Guardar cambios/i });
    await user.click(submitBtn);

    expect(updateProfileMock).toHaveBeenCalledWith({
      full_name: 'Esteban Quito',
      phone: '',
      profile_image_url: '',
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

    const deleteButtons = screen.getAllByRole('button', { name: /^Quitar/i });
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
      name: 'Mi Portfolio (2 de 5 fotos)',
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
});
