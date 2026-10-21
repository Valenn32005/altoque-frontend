import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { LoginPage } from './LoginPage';
import { AuthProvider } from '../context/AuthContext';
import { authService } from '../services/authService';
import type { UserSession } from '../types/auth';

vi.mock('../services/professionalService', () => ({
  professionalService: {
    getProfessionalProfile: vi.fn(),
    getMyProfessionalProfile: vi.fn().mockRejectedValue(new Error('not professional')),
  },
}));

vi.mock('../services/clientProfile', () => ({
  clientProfileService: {
    getMyClientProfile: vi.fn().mockRejectedValue(new Error('not client')),
  },
}));

vi.mock('../services/authService', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../services/authService')>();
  return {
    ...actual,
    authService: {
      ...actual.authService,
      login: vi.fn(),
      loginWithGoogle: vi.fn(),
      resendVerificationEmail: vi.fn(),
      saveSession: vi.fn(),
      getStoredSession: vi.fn(),
      clearSession: vi.fn(),
    },
  };
});

const mockAuthService = authService as unknown as {
  getStoredSession: ReturnType<typeof vi.fn>;
};

const storedSession: UserSession = {
  id: 1,
  fullName: 'Juan Pérez',
  email: 'usuario@ejemplo.com',
  profilePhotoUrl: null,
  token: 'jwt-token',
  authenticatedAt: 1700000000000,
};

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/login']}>
      <AuthProvider>
        <LoginPage />
        <Routes>
          <Route path="/" element={<p>marcador-home</p>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe('LoginPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('renderiza el formulario, el separador y el botón de Google', async () => {
    mockAuthService.getStoredSession.mockReturnValue(null);

    renderPage();

    await waitFor(() =>
      expect(screen.getByLabelText(/Correo electrónico/i)).toBeInTheDocument(),
    );
    expect(screen.getByText(/O continúa con/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Continuar con Google/i })).toBeInTheDocument();
  });

  it('redirige al Home si ya hay una sesión activa (FR-014)', async () => {
    mockAuthService.getStoredSession.mockReturnValue(storedSession);

    renderPage();

    expect(await screen.findByText('marcador-home')).toBeInTheDocument();
  });
});
